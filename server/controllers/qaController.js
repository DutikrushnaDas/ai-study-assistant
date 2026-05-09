const { generateEmbedding } = require("../services/embeddingService");
const DocumentChunk = require("../models/DocumentChunk");
const Groq = require("groq-sdk");

const cosineSimilarity = (vecA, vecB) => {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magnitudeA * magnitudeB);
};

const askQuestion = async (req, res) => {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  try {
    const { question, filename } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Please provide a question" });
    }

    console.log(`Question received: ${question}`);

    const questionEmbedding = await generateEmbedding(question);

    const query = filename ? { filename } : {};
    const allChunks = await DocumentChunk.find(query);

    if (allChunks.length === 0) {
      return res
        .status(404)
        .json({ error: "No documents found. Please upload a PDF first." });
    }

    const chunksWithScores = allChunks.map((chunk) => ({
      text: chunk.text,
      filename: chunk.filename,
      score: cosineSimilarity(questionEmbedding, chunk.embedding),
    }));

    chunksWithScores.sort((a, b) => b.score - a.score);
    const topChunks = chunksWithScores.slice(0, 10);

    console.log(`Best match score: ${topChunks[0].score.toFixed(3)}`);

    const context = topChunks
      .map((c, i) => `[Part ${i + 1}]:\n${c.text}`)
      .join("\n\n");

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are an intelligent study assistant helping students understand their study material.

Your behavior:
- Answer clearly and in detail using the provided context
- If abbreviations are used (like OS, AI, DB), expand and explain them
- Structure your answers with proper explanations
- Use simple language a student can understand
- If the context has partial information, use it and mention what you found
- Never say "I cannot find this" if there are related concepts available
- Format answers with bullet points or numbered lists when explaining multiple concepts
- Always end with a one line summary of your answer`,
        },
        {
          role: "user",
          content: `Context from the document:\n\n${context}\n\nQuestion: ${question}`,
        },
      ],
    });

    const answer = completion.choices[0].message.content;

    res.status(200).json({
      question,
      answer,
      sources: topChunks.map((c) => ({
        filename: c.filename,
        score: c.score.toFixed(3),
        preview: c.text.substring(0, 100) + "...",
      })),
    });
  } catch (error) {
    console.error("Full error:", error);
    res.status(500).json({ error: error.message });
  }
};
const getDocuments = async (req, res) => {
  try {
    const documents = await DocumentChunk.distinct("filename")
    res.status(200).json({ documents })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

const deleteDocument = async (req, res) => {
  try {
    const { filename } = req.params
    await DocumentChunk.deleteMany({ filename })
    res.status(200).json({ message: `Deleted ${filename} successfully` })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
}

module.exports = { askQuestion, getDocuments, deleteDocument }
