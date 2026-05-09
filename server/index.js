const express = require("express")
const cors = require("cors")
const dotenv = require("dotenv")
const mongoose = require("mongoose")

const uploadRoutes = require("./routes/uploadRoutes")
const qaRoutes = require("./routes/qaRoutes")

dotenv.config()

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// Routes
app.use("/upload", uploadRoutes)
app.use("/ask", qaRoutes)

// Test Route
app.get("/", (req, res) => {
  res.send("AI study assistant running")
})

// Config
const PORT = process.env.PORT || 5000
const MONGODB_URI = process.env.MONGODB_URI

// MongoDB Connection
console.log("Mongo URI:", MONGODB_URI)
mongoose
  .connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    family: 4
  })
  .then(() => {
    console.log("✅ Connected to MongoDB")
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`)
    })
  })
  .catch((err) => {
    console.error("❌ Failed to connect to MongoDB:", err.message)
    process.exit(1)
  })