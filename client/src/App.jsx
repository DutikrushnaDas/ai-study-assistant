import { useState, useEffect, useRef } from "react"
import axios from "axios"
import ReactMarkdown from "react-markdown"

const API = "http://localhost:5000"

function App() {
  const [dark, setDark] = useState(false)
  const [fontSize, setFontSize] = useState(13)
  const [file, setFile] = useState(null)
  const [uploadStatus, setUploadStatus] = useState("")
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [question, setQuestion] = useState("")
  const [chatHistory, setChatHistory] = useState([])
  const [asking, setAsking] = useState(false)
  const [documents, setDocuments] = useState([])
  const [selectedDoc, setSelectedDoc] = useState("")
  const [copied, setCopied] = useState(null)
  const chatEndRef = useRef(null)

  useEffect(() => { fetchDocuments() }, [])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }) }, [chatHistory, asking])

  const fetchDocuments = async () => {
    try {
      const res = await axios.get(`${API}/ask/documents`)
      setDocuments(res.data.documents)
    } catch (err) { console.error("Failed to fetch documents") }
  }

  const handleUpload = async () => {
    if (!file) return setUploadStatus("Please select a PDF file first!")
    const formData = new FormData()
    formData.append("pdf", file)
    setUploading(true)
    setUploadProgress(0)
    setUploadStatus("Uploading...")
    try {
      const res = await axios.post(`${API}/upload`, formData, {
        onUploadProgress: (e) => {
          const pct = Math.round((e.loaded * 100) / e.total)
          setUploadProgress(pct)
          if (pct === 100) setUploadStatus("Processing chunks and embeddings...")
        }
      })
      setUploadProgress(100)
      setUploadStatus(`✅ Done! ${res.data.totalChunks} chunks saved!`)
      fetchDocuments()
    } catch (err) {
      setUploadStatus("❌ " + err.response?.data?.error)
    }
    setUploading(false)
  }

  const handleDelete = async (filename) => {
    if (!window.confirm(`Delete "${filename}"?`)) return
    try {
      await axios.delete(`${API}/ask/documents/${encodeURIComponent(filename)}`)
      fetchDocuments()
      if (selectedDoc === filename) setSelectedDoc("")
    } catch (err) { alert("Failed to delete") }
  }

  const handleAsk = async () => {
    if (!question.trim()) return
    const q = question
    setQuestion("")
    setAsking(true)
    setChatHistory(prev => [...prev, { role: "user", text: q }])
    try {
      const res = await axios.post(`${API}/ask`, { question: q, filename: selectedDoc || undefined })
      setChatHistory(prev => [...prev, { role: "assistant", text: res.data.answer, sources: res.data.sources }])
    } catch (err) {
      setChatHistory(prev => [...prev, { role: "error", text: err.response?.data?.error || "Something went wrong" }])
    }
    setAsking(false)
  }

  const handleCopy = (text, i) => {
    navigator.clipboard.writeText(text)
    setCopied(i)
    setTimeout(() => setCopied(null), 2000)
  }

  const t = dark ? themes.dark : themes.light
  const f = fontSize

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', sans-serif; }
        html, body, #root { height: 100%; overflow: hidden; font-size: ${f}px; }
        input:focus { outline: 2px solid #6366f1; outline-offset: 1px; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #6366f1; border-radius: 10px; }
        .markdown { text-align: left; }
.markdown p { margin-bottom: 8px; text-align: left; }
.markdown ul { padding-left: 18px; margin-bottom: 8px; text-align: left; }
.markdown ol { padding-left: 18px; margin-bottom: 8px; text-align: left; }
.markdown li { margin-bottom: 4px; text-align: left; }
.markdown strong { font-weight: 600; }
.markdown h1,.markdown h2,.markdown h3 { margin: 10px 0 6px; font-weight: 600; text-align: left;  }
      `}</style>

      <div style={{ display:"flex", flexDirection:"column", height:"100vh", background: t.bg, color: t.text }}>

        {/* Navbar */}
        <nav style={{ height:"52px", flexShrink:0, background: t.card, borderBottom:`1px solid ${t.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 20px", zIndex:100 }}>
          <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
            <span>📚</span>
            <span style={{ fontWeight:"700", color: t.text }}>AI Study Assistant</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
            {/* Font size slider */}
            <div style={{ display:"flex", alignItems:"center", gap:"6px", color: t.muted }}>
              <span style={{ fontSize:"0.8em" }}>A</span>
              <input
                type="range"
                min="11"
                max="20"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                style={{ width:"70px", accentColor:"#6366f1", cursor:"pointer" }}
              />
              <span style={{ fontSize:"1.2em" }}>A</span>
            </div>
            {chatHistory.length > 0 && (
              <button onClick={() => setChatHistory([])} style={{ ...s.navBtn, background: t.hover, color: t.muted }}>
                🗑 Clear Chat
              </button>
            )}
            <button onClick={() => setDark(!dark)} style={{ ...s.navBtn, background: t.hover, color: t.text }}>
              {dark ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </nav>

        {/* Body */}
        <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

          {/* LEFT SIDEBAR */}
          <div style={{ width:"280px", flexShrink:0, borderRight:`1px solid ${t.border}`, background: t.card, display:"flex", flexDirection:"column", overflow:"hidden" }}>

            {/* Upload */}
            <div style={{ padding:"16px", borderBottom:`1px solid ${t.border}` }}>
              <p style={{ fontWeight:"600", marginBottom:"10px", color: t.text }}>📄 Upload File</p>
              <label style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:"6px", padding:"14px 8px", borderRadius:"10px", border:`2px dashed ${t.border}`, background: t.hover, cursor:"pointer", marginBottom:"10px", color: t.muted, textAlign:"center" }}>
                <span>📁</span>
                {file ? file.name.slice(0,28)+"..." : "Click to choose a File"}
                <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => { setFile(e.target.files[0]); setUploadStatus("") }} style={{ display:"none" }} />
              </label>
              {uploading && (
                <>
                  <div style={{ height:"4px", background: t.border, borderRadius:"10px", marginBottom:"4px", overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${uploadProgress}%`, background:"linear-gradient(90deg,#6366f1,#8b5cf6)", borderRadius:"10px", transition:"width 0.3s" }}></div>
                  </div>
                  <p style={{ color: t.muted, marginBottom:"6px", textAlign:"center" }}>
                    {uploadProgress < 100 ? `${uploadProgress}%` : "Processing..."}
                  </p>
                </>
              )}
              <button onClick={handleUpload} disabled={uploading} style={{ ...s.btn, opacity: uploading ? 0.7 : 1 }}>
                {uploading ? "⏳ Processing..." : "Upload & Process"}
              </button>
              {uploadStatus && (
                <p style={{ marginTop:"8px", color: uploadStatus.startsWith("✅") ? "#22c55e" : uploadStatus.startsWith("❌") ? "#ef4444" : t.muted, lineHeight:"1.4" }}>
                  {uploadStatus}
                </p>
              )}
            </div>

            {/* Documents */}
            <div style={{ flex:1, overflowY:"auto", padding:"16px" }}>
              <p style={{ fontWeight:"600", marginBottom:"10px", color: t.text }}>📁 Documents</p>
              {documents.length === 0 ? (
                <div style={{ textAlign:"center", color: t.muted, padding:"20px 0" }}>
                  <div style={{ marginBottom:"6px" }}>📭</div>
                  No documents yet
                </div>
              ) : documents.map((doc, i) => (
                <div key={i} onClick={() => setSelectedDoc(selectedDoc === doc ? "" : doc)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 10px", borderRadius:"8px", marginBottom:"6px", cursor:"pointer", background: selectedDoc === doc ? "#6366f115" : t.hover, border:`1px solid ${selectedDoc === doc ? "#6366f1" : t.border}` }}>
                  <span style={{ color: t.text, flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                    {selectedDoc === doc ? "✅ " : "📄 "}{doc.length > 22 ? doc.slice(0,22)+"..." : doc}
                  </span>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(doc) }} style={{ background:"none", border:"none", cursor:"pointer", padding:"0 2px", flexShrink:0 }}>🗑️</button>
                </div>
              ))}
              {selectedDoc && (
                <p style={{ color:"#6366f1", marginTop:"8px" }}>
                  Filtering by doc
                  <span onClick={() => setSelectedDoc("")} style={{ cursor:"pointer", marginLeft:"6px", opacity:0.6 }}>✕ clear</span>
                </p>
              )}
            </div>
          </div>

          {/* RIGHT — Chat */}
          <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>

            {/* Messages */}
            <div style={{ flex:1, overflowY:"auto", padding:"20px", display:"flex", flexDirection:"column", gap:"14px" }}>
              {chatHistory.length === 0 && (
                <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", color: t.muted, gap:"10px", textAlign:"center" }}>
                  <span style={{ fontSize:"3em" }}>🤖</span>
                  <p style={{ fontWeight:"600" }}>Ask me anything!</p>
                  <p style={{ color: t.muted }}>Upload a PDF and start asking questions about it</p>
                </div>
              )}

              {chatHistory.map((msg, i) => (
                <div key={i} style={{ display:"flex", gap:"8px", justifyContent: msg.role === "user" ? "flex-end" : "flex-start", animation:"fadeIn 0.3s ease" }}>
                  {msg.role !== "user" && <div style={{ flexShrink:0, marginTop:"2px" }}>🤖</div>}
                  <div style={{ padding:"10px 14px", borderRadius:"14px", maxWidth:"75%", background: msg.role === "user" ? "#6366f1" : msg.role === "error" ? "#fee2e2" : t.card, color: msg.role === "user" ? "white" : msg.role === "error" ? "#ef4444" : t.text, border: msg.role === "assistant" ? `1px solid ${t.border}` : "none" }}>

                    <div className="markdown" style={{ lineHeight:"1.7" }}>
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>

                    {msg.sources && msg.sources.length > 0 && (
                      <div style={{ marginTop:"10px", paddingTop:"8px", borderTop:`1px solid ${t.border}` }}>
                        <p style={{ color: t.muted, marginBottom:"5px", fontWeight:"600" }}>📌 Sources</p>
                        {msg.sources.slice(0,3).map((src, j) => (
                          <div key={j} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"3px 8px", borderRadius:"6px", marginBottom:"3px", background: t.hover, border:`1px solid ${t.border}` }}>
                            <span style={{ color: t.muted, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:"75%" }}>📄 {src.filename}</span>
                            <span style={{ background:"#6366f115", color:"#6366f1", padding:"1px 6px", borderRadius:"20px", fontWeight:"600", flexShrink:0 }}>{(src.score*100).toFixed(0)}%</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.role === "assistant" && (
                      <button onClick={() => handleCopy(msg.text, i)} style={{ marginTop:"8px", background: t.hover, border:`1px solid ${t.border}`, color: t.muted, padding:"3px 10px", borderRadius:"6px", cursor:"pointer", fontWeight:"500" }}>
                        {copied === i ? "✅ Copied!" : "📋 Copy"}
                      </button>
                    )}
                  </div>
                  {msg.role === "user" && <div style={{ flexShrink:0, marginTop:"2px" }}>👤</div>}
                </div>
              ))}

              {asking && (
                <div style={{ display:"flex", gap:"8px", alignItems:"flex-end", animation:"fadeIn 0.3s ease" }}>
                  <div>🤖</div>
                  <div style={{ padding:"10px 14px", borderRadius:"14px", background: t.card, border:`1px solid ${t.border}` }}>
                    <div style={{ display:"flex", gap:"4px" }}>
                      <span style={{ animation:"pulse 1s infinite 0s" }}>●</span>
                      <span style={{ animation:"pulse 1s infinite 0.2s" }}>●</span>
                      <span style={{ animation:"pulse 1s infinite 0.4s" }}>●</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input bar */}
            <div style={{ padding:"14px 20px", borderTop:`1px solid ${t.border}`, background: t.card, display:"flex", gap:"10px" }}>
              <input
                type="text"
                placeholder="Ask a question... (Press Enter)"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAsk()}
                style={{ flex:1, padding:"10px 14px", borderRadius:"10px", border:`1px solid ${t.border}`, background: t.hover, color: t.text }}
              />
              <button onClick={handleAsk} disabled={asking} style={{ ...s.btn, width:"auto", padding:"10px 20px", opacity: asking ? 0.7 : 1 }}>
                {asking ? "⏳" : "Send →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

const themes = {
  light: { bg:"#f1f5f9", card:"#ffffff", text:"#1e293b", muted:"#64748b", border:"#e2e8f0", hover:"#f8fafc" },
  dark:  { bg:"#000000", card:"#111111", text:"#f1f5f9", muted:"#888888", border:"#222222", hover:"#1a1a1a" },
}

const s = {
  navBtn: { border:"none", padding:"6px 14px", borderRadius:"20px", cursor:"pointer", fontWeight:"500" },
  btn: { width:"100%", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"white", border:"none", padding:"10px", borderRadius:"10px", cursor:"pointer", fontWeight:"600" },
}

export default App