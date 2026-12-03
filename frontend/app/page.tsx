"use client";

import { useState, useRef, useEffect } from "react";
import {
  FileText,
  UploadCloud,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Bot,
  User,
  Loader2,
  Trash2,
} from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [indexedFileName, setIndexedFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleUpload = async (selectedFile?: File) => {
    const targetFile = selectedFile || file;
    if (!targetFile) return;

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append("file", targetFile);

    try {
      const res = await fetch("http://127.0.0.1:8000/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setUploadStatus({
          type: "error",
          text: data.detail || "Upload failed.",
        });
      } else {
        setIndexedFileName(targetFile.name);
        setUploadStatus({
          type: "success",
          text: data.message,
        });
      }
    } catch {
      setUploadStatus({
        type: "error",
        text: "Cannot reach backend. Is FastAPI running on port 8000?",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && dropped.type === "application/pdf") {
      setFile(dropped);
      handleUpload(dropped);
    } else {
      setUploadStatus({ type: "error", text: "Please drop a valid .pdf file." });
    }
  };

  const handleAsk = async (e?: React.FormEvent, customPrompt?: string) => {
    e?.preventDefault();
    const query = (customPrompt ?? question).trim();
    if (!query || loading) return;

    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", content: query }]);
    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.detail || "Something went wrong.",
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.answer },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Error connecting to FastAPI backend.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const starterPrompts = [
    "Summarize the key points of this document",
    "What are the most important dates or numbers?",
    "List all main topics covered in this PDF",
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-indigo-50/70 to-rose-50/80 text-slate-800 flex flex-col md:flex-row font-sans">
      {/* LEFT SIDEBAR: Frosted Light Ombré Knowledge Base */}
      <aside className="w-full md:w-80 lg:w-96 bg-gradient-to-b from-white/85 via-indigo-50/60 to-purple-50/70 backdrop-blur-xl border-b md:border-b-0 md:border-r border-indigo-100/80 p-6 flex flex-col justify-between shrink-0 shadow-xs">
        <div>
          {/* Brand Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 text-white shadow-md shadow-indigo-200">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                DocuMind AI
              </h1>
              <p className="text-xs text-slate-500">RAG Knowledge Assistant</p>
            </div>
          </div>

          {/* Drag & Drop Upload Card */}
          <div className="space-y-4">
            <label className="text-xs font-semibold uppercase tracking-wider text-indigo-900/60">
              Knowledge Base
            </label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                dragActive
                  ? "border-indigo-400 bg-gradient-to-br from-blue-100/70 to-purple-100/70 scale-[1.01]"
                  : "border-indigo-200/90 bg-white/75 hover:border-indigo-300 hover:bg-white/95 shadow-xs"
              }`}
            >
              <input
                id="pdf-upload"
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const picked = e.target.files?.[0] || null;
                  setFile(picked);
                  if (picked) handleUpload(picked);
                }}
                className="hidden"
              />

              <label
                htmlFor="pdf-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <div className="p-3 rounded-full bg-gradient-to-tr from-blue-100 via-indigo-100 to-rose-100 text-indigo-600 mb-3 shadow-2xs">
                  {uploading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <UploadCloud className="w-6 h-6" />
                  )}
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  {uploading
                    ? "Embedding & Indexing..."
                    : "Click to upload or drag & drop"}
                </span>
                <span className="text-xs text-slate-400 mt-1">
                  PDF documents up to 50MB
                </span>
              </label>
            </div>

            {/* Active Document Pill */}
            {indexedFileName && (
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-white/90 to-indigo-50/90 border border-indigo-100 shadow-2xs">
                <div className="p-2 rounded-lg bg-indigo-100/80 text-indigo-600 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    {indexedFileName}
                  </p>
                  <p className="text-xs font-medium text-emerald-600">
                    Active in ChromaDB
                  </p>
                </div>
              </div>
            )}

            {/* Status Toast */}
            {uploadStatus && (
              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-xl text-xs leading-relaxed border ${
                  uploadStatus.type === "success"
                    ? "bg-emerald-50/90 border-emerald-200 text-emerald-800"
                    : "bg-rose-50/90 border-rose-200 text-rose-800"
                }`}
              >
                {uploadStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                )}
                <span>{uploadStatus.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Tech Stack Badge */}
        <div className="hidden md:block pt-6 border-t border-indigo-100/80">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Powered by <span className="font-medium text-slate-700">FastAPI</span>,{" "}
            <span className="font-medium text-slate-700">ChromaDB</span> &{" "}
            <span className="font-medium text-slate-700">Gemini 3.5 Flash</span>
          </p>
        </div>
      </aside>

      {/* RIGHT MAIN AREA: Airy Light Ombré Chat Interface */}
      <main className="flex-1 flex flex-col h-[calc(100vh-220px)] md:h-screen bg-gradient-to-tr from-white/70 via-sky-50/40 to-purple-50/60">
        {/* Top Bar */}
        <header className="h-14 border-b border-indigo-100/80 px-6 flex items-center justify-between bg-white/60 backdrop-blur-md">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 animate-pulse" />
            <span>Document Q&A Session</span>
          </div>
          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-50/80 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          )}
        </header>

        {/* Scrollable Chat History */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 ? (
              <div className="text-center py-16 space-y-6">
                <div className="inline-flex p-4 rounded-2xl bg-gradient-to-br from-blue-100 via-indigo-100 to-rose-100 border border-white text-indigo-600 shadow-sm">
                  <Bot className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-rose-500 bg-clip-text text-transparent">
                    Ask anything about your PDF
                  </h2>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Upload a document in the sidebar, then ask questions to get
                    grounded answers directly from your file.
                  </p>
                </div>

                {/* Suggested Prompt Chips */}
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  {starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleAsk(undefined, prompt)}
                      className="text-xs font-medium text-slate-700 bg-white/85 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 border border-indigo-100 hover:border-indigo-300 px-4 py-2.5 rounded-full shadow-2xs transition cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex gap-4 ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 flex items-center justify-center text-white shrink-0 mt-1 shadow-xs">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-200/70"
                        : msg.isError
                        ? "bg-rose-50 border border-rose-200 text-rose-800"
                        : "bg-white/90 backdrop-blur-sm border border-indigo-100/90 text-slate-700 shadow-xs"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-xl bg-white border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 mt-1 shadow-2xs">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {/* Animated Thinking Indicator */}
            {loading && (
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-xs">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white/90 border border-indigo-100 rounded-2xl px-4 py-3 flex items-center gap-1.5 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-rose-400 animate-bounce" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Bottom Input Bar */}
        <div className="p-4 md:px-10 md:pb-6 bg-gradient-to-t from-white/90 via-white/50 to-transparent">
          <form
            onSubmit={handleAsk}
            className="max-w-3xl mx-auto relative flex items-center bg-white/95 backdrop-blur-md border border-indigo-100 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100/70 rounded-2xl shadow-lg shadow-indigo-100/60 transition"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about your uploaded PDF..."
              className="flex-1 bg-transparent px-5 py-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!question.trim() || loading}
              className="mr-2.5 p-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-90 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 text-white shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}