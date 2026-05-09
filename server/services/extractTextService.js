const fs = require("fs")
const path = require("path")
const pdfParse = require("pdf-parse")
const mammoth = require("mammoth")

const extractText = async (filePath) => {
  const ext = path.extname(filePath).toLowerCase()

  if (ext === ".pdf") {
    const buffer = fs.readFileSync(filePath)
    const data = await pdfParse(buffer)
    return data.text
  }

  if (ext === ".docx") {
    const buffer = fs.readFileSync(filePath)
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }

  if (ext === ".txt") {
    return fs.readFileSync(filePath, "utf-8")
  }

  throw new Error(`Unsupported file type: ${ext}`)
}

module.exports = { extractText }