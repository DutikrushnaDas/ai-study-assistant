const path = require("path")
const { extractText } = require("../services/extractTextService")
const { generateEmbedding } = require("../services/embeddingService")
const { chunkText } = require("../utils/chunkText")
const DocumentChunk = require("../models/DocumentChunk")

const uploadAndProcessPDF = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" })
    }

    const filename = req.file.originalname
    const filePath = path.join(__dirname, "../uploads", req.file.filename)

    console.log(`Processing file: ${filename}`)

    // Extract text based on file type
    const rawText = await extractText(filePath)
    console.log(`Extracted ${rawText.length} characters`)

    // Split into chunks
    const chunks = chunkText(rawText, 500, 100)
    console.log(`Split into ${chunks.length} chunks`)

    // Generate embeddings and save
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await generateEmbedding(chunks[i])
      await DocumentChunk.create({
        filename,
        text: chunks[i],
        embedding,
        chunkIndex: i,
      })
      console.log(`Saved chunk ${i + 1} of ${chunks.length}`)
    }

    res.status(200).json({
      message: "File processed successfully",
      filename,
      totalChunks: chunks.length,
    })

  } catch (error) {
    console.error("Full error:", error)
    res.status(500).json({ error: error.message })
  }
}

module.exports = { uploadAndProcessPDF }