const express = require("express")
const { askQuestion, getDocuments, deleteDocument } = require("../controllers/qaController")

const router = express.Router()

router.post("/", askQuestion)
router.get("/documents", getDocuments)
router.delete("/documents/:filename", deleteDocument)

module.exports = router