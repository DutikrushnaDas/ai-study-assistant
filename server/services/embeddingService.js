let embedder = null

const getEmbedder = async () => {
  if (!embedder) {
    console.log("Loading embedding model... (first time only)")
    const { pipeline } = await import("@xenova/transformers")
    embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2")
    console.log("Embedding model loaded!")
  }
  return embedder
}

const generateEmbedding = async (text) => {
  const embed = await getEmbedder()
  const result = await embed(text, { pooling: "mean", normalize: true })
  return Array.from(result.data)
}

module.exports = { generateEmbedding }