// components/Reusables/NexusCopilot.js
import React, { useState, useRef, useContext, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Sparkles,
  Send,
  Mic,
  Square,
  X,
  Loader2,
  Bot,
  User,
} from "lucide-react"
import Axios from "axios"
import StateContext from "../../StateContext"
import DispatchContext from "../../DispatchContext"

function renderInlineMarkdown(text) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-gray-900">
          {token.slice(2, -2)}
        </strong>
      )
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 bg-slate-100 text-indigo-700 rounded font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      )
    }
    return token
  })
}

function FormattedMessage({ text }) {
  const lines = String(text || "").split("\n")
  const elements = []
  let listItems = []
  let listType = null // "ul" | "ol"

  const flushList = keyPrefix => {
    if (listItems.length === 0) return
    if (listType === "ol") {
      elements.push(
        <ol
          key={`ol-${keyPrefix}`}
          className="list-decimal pl-4 space-y-1 my-1.5 text-gray-800"
        >
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>,
      )
    } else {
      elements.push(
        <ul
          key={`ul-${keyPrefix}`}
          className="list-disc pl-4 space-y-1 my-1.5 text-gray-800"
        >
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      )
    }
    listItems = []
    listType = null
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()

    if (!line) {
      flushList(index)
      return
    }

    const headingMatch = line.match(/^#{1,4}\s+(.*)$/)
    if (headingMatch) {
      flushList(index)
      elements.push(
        <p
          key={`h-${index}`}
          className="font-extrabold text-gray-900 text-xs mt-2 mb-1"
        >
          {renderInlineMarkdown(headingMatch[1])}
        </p>,
      )
      return
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/)
    if (bulletMatch) {
      if (listType && listType !== "ul") flushList(index)
      listType = "ul"
      listItems.push(bulletMatch[1])
      return
    }

    const numMatch = line.match(/^\d+\.\s+(.*)$/)
    if (numMatch) {
      if (listType && listType !== "ol") flushList(index)
      listType = "ol"
      listItems.push(numMatch[1])
      return
    }

    flushList(index)
    elements.push(
      <p key={`p-${index}`} className="my-1 leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>,
    )
  })

  flushList("end")

  return <div className="space-y-0.5">{elements}</div>
}

export default function NexusCopilot() {
  const appState = useContext(StateContext)
  const appDispatch = useContext(DispatchContext)

  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: "model",
      text:
        appState.user?.role === "cashier"
          ? "Hi! Type or record a voice note like: **Sell 2 Peak milk and 1 Indomie carton paid via transfer** and I'll prepare the checkout basket for you."
          : "Hello! Ask me about **today's revenue**, **low-stock items**, **customer debts**, or record a voice sale.",
    },
  ])

  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const chatEndRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isOpen])

  const sendToAgent = async ({
    text = "",
    audioBase64 = null,
    audioMimeType = "",
  }) => {
    if (loading) return

    const userDisplayText = text || "🎤 Voice Note"
    const nextMessages = [...messages, { role: "user", text: userDisplayText }]
    setMessages(nextMessages)
    setInput("")
    setLoading(true)

    try {
      const response = await Axios.post(`${appState.backendURL}/ai/assistant`, {
        token: appState.user?.token,
        locationId: localStorage.getItem("locationId") || "",
        message: text,
        audioBase64,
        audioMimeType,
        history: messages.slice(-6),
      })

      const { reply, action } = response.data || {}
      setMessages(prev => [...prev, { role: "model", text: reply || "Done." }])

      if (action?.type === "OPEN_SALES_DRAFT" && action.payload) {
        appDispatch({
          type: "openSalesDraft",
          payload: action.payload,
        })
        setIsOpen(false)
      }
      if (action?.type === "OPEN_SALES_DRAFT" && action.payload) {
        appDispatch({
          type: "openSalesDraft",
          payload: action.payload,
        })
        setIsOpen(false)
      }

      if (action?.type === "OPEN_CUSTOMER_DRAFT" && action.payload) {
        appDispatch({
          type: "openCustomerDraft",
          payload: action.payload,
        })
        setIsOpen(false)
      }
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: "model",
          text:
            err.response?.data?.message ||
            "Sorry, I couldn't process that right now. Please try again.",
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const startVoiceNote = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/ogg"
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 32000,
      })
      audioChunksRef.current = []

      recorder.ondataavailable = e => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: mimeType })
        const reader = new FileReader()
        reader.onloadend = () => {
          const base64 = String(reader.result || "").split(",")[1]
          if (base64) {
            sendToAgent({ audioBase64: base64, audioMimeType: mimeType })
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
    } catch (err) {
      appDispatch({
        type: "addFlashMessage",
        payload: {
          type: "error",
          msg: "Microphone permission is required to record voice notes.",
        },
      })
    }
  }

  const stopVoiceNote = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  if (!appState.user?.token) return null

  return (
    <>
      {/* Floating Trigger Button (Positioned above mobile bottom nav bar) */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-[180] flex items-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-xl shadow-indigo-600/30 text-xs font-bold transition active:scale-95"
      >
        <Sparkles size={16} />
        <span>NexusAI</span>
      </button>

      {/* Copilot Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            className="fixed bottom-36 md:bottom-20 right-4 sm:right-5 z-[190] w-[calc(100vw-2rem)] sm:w-96 h-[65vh] md:h-[70vh] max-h-[540px] bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-400" />
                <div>
                  <h3 className="text-xs font-bold tracking-tight">
                    NexusAI Copilot
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Live Store Intelligence & Voice POS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/60">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex gap-2 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "model" && (
                    <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot size={13} />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                      m.role === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm font-medium whitespace-pre-line"
                        : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm"
                    }`}
                  >
                    {m.role === "user" ? (
                      m.text
                    ) : (
                      <FormattedMessage text={m.text} />
                    )}
                  </div>
                  {m.role === "user" && (
                    <div className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      <User size={13} />
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold px-2">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Analyzing store data...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Composer + Voice Note Button */}
            <form
              onSubmit={e => {
                e.preventDefault()
                if (input.trim()) sendToAgent({ text: input.trim() })
              }}
              className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-1.5 shrink-0"
            >
              <button
                type="button"
                onClick={isRecording ? stopVoiceNote : startVoiceNote}
                title={
                  isRecording ? "Stop & send voice note" : "Record voice note"
                }
                className={`p-2.5 rounded-xl transition shrink-0 ${
                  isRecording
                    ? "bg-rose-600 text-white animate-pulse"
                    : "bg-gray-100 hover:bg-indigo-50 text-gray-700 hover:text-indigo-600"
                }`}
              >
                {isRecording ? <Square size={15} /> : <Mic size={15} />}
              </button>

              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={
                  isRecording
                    ? "Recording voice note..."
                    : "Ask business stats or dictate a sale..."
                }
                disabled={isRecording || loading}
                className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-base sm:text-xs font-medium text-gray-900 outline-none focus:border-indigo-500 focus:bg-white"
              />

              <button
                type="submit"
                disabled={!input.trim() || loading || isRecording}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-40 transition shrink-0"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
