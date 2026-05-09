const mongoose = require("mongoose")

const documentChunkSchema= new mongoose.Schema(
    {
        filename:{
            type:String,
            required:true,
        },
        text:{
            type:String,
            required:true,
        },
        embedding:{
            type:[Number],
            required:true,
        },
        chunkIndex:{
            type:Number,
            required:true,
        },
    },
    {timestamps:true}
)

const DocumentChunk = mongoose.model("DocumentChunk",documentChunkSchema)

module.exports=DocumentChunk