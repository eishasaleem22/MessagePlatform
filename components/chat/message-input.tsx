"use client"

import { useState } from "react"
import { getSocket } from "@/lib/socket"
import { encryptMessageForTransport, encryptMediaFile } from "@/lib/encryption"
import MediaPicker from "./media-picker"

interface MessageInputProps {
  userId: string
}

export default function MessageInput({ userId }: MessageInputProps) {
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSendMessage = async () => {
    if (!message.trim()) return

    setLoading(true)
    try {
      const encryptionResult = await encryptMessageForTransport(message)
      if (!encryptionResult.success) {
        console.error("❌ Encryption failed:", encryptionResult.error)
        return
      }

      const token = localStorage.getItem("token")
      const currentUser = JSON.parse(localStorage.getItem("user") || "{}")
      const meId = currentUser._id || currentUser.id

      const socket = getSocket()

      // Send encrypted to API
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/messages/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          recipientId: userId,
          content: encryptionResult.ciphertext,
          iv: encryptionResult.iv,
          messageType: "text",
          encrypted: true,
        }),
      })

      if (!response.ok) throw new Error("Failed to send message")
      const messageData = await response.json()

      // ✅ Optimistic local event
      const clientTempId = `tmp-${Date.now()}`
      const localMsg = {
        ...messageData,
        _id: messageData._id || messageData.id || clientTempId,
        clientTempId,
        senderId: messageData.senderId || meId,
        recipientId: messageData.recipientId || userId,
        messageType: "text",
        encrypted: false,
        content: message,
        createdAt: messageData.createdAt || new Date().toISOString(),
      }
      window.dispatchEvent(new CustomEvent("local-message-created", { detail: localMsg }))

      // Notify server
      socket.emit("send-message", {
        recipientId: userId,
        message: messageData,
      })

      setMessage("")
    } catch (error) {
      console.error("❌ Error sending message:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleMediaSelect = async (
    file: File,
    type: "image" | "video" | "voice" | "document"
  ) => {
    setLoading(true)
    try {
      const enc = await encryptMediaFile(file)
      if (!enc.success) {
        console.error("❌ Media encryption failed:", enc.error)
        setLoading(false)
        return
      }

      const token = localStorage.getItem("token")
      const currentUser = JSON.parse(localStorage.getItem("user") || "{}")
      const meId = currentUser._id || currentUser.id

      const messagePayload = {
        recipientId: userId,
        messageType: type,
        encrypted: true,
        content: "",
        mediaCiphertext: enc.encryptedData,
        mediaIV: enc.iv,
        mediaFileName: enc.fileName,
        mediaFileType: enc.fileType || "application/octet-stream",
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/messages/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(messagePayload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Send error response:", response.status, errorText)
        throw new Error("Failed to send message")
      }

      const messageData = await response.json()

      // Lightweight optimistic row
      const clientTempId = `tmp-${Date.now()}`
      const localMsg = {
        ...messageData,
        _id: messageData._id || messageData.id || clientTempId,
        clientTempId,
        senderId: messageData.senderId || meId,
        recipientId: messageData.recipientId || userId,
        encrypted: false,
        messageType: type,
        createdAt: messageData.createdAt || new Date().toISOString(),
      }
      window.dispatchEvent(new CustomEvent("local-message-created", { detail: localMsg }))

      const socket = getSocket()
      socket.emit("send-message", { recipientId: userId, message: messageData })
    } catch (error) {
      console.error("Error sending encrypted media:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-3 sm:p-4 border-t border-border bg-background flex-shrink-0">
      <div className="flex gap-2 items-end">
        {/* Media Picker */}
        <MediaPicker onMediaSelect={handleMediaSelect} disabled={loading} />

        {/* Text Input */}
        <input
          type="text"
          placeholder="Type a message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
          className="flex-1 px-4 py-2 border border-border rounded-full focus:outline-none focus:ring-2 focus:ring-primary bg-background text-sm sm:text-base transition"
        />

        {/* Send Button */}
        <button
          onClick={handleSendMessage}
          disabled={!message.trim() || loading}
          className="p-2 bg-primary hover:bg-primary-dark text-white rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          title="Send message"
          aria-label="Send message"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  )
}
