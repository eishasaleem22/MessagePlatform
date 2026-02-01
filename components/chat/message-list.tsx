
"use client"

import { useEffect, useState, useRef } from "react"
import { getSocket } from "@/lib/socket"
import { initializeSharedKey } from "@/lib/encryption"
import MessageBubble from "./message-bubble"

interface Message {
  _id: string
  clientTempId?: string
  senderId: string
  recipientId: string
  content: string
  messageType: "text" | "image" | "video" | "voice" | "document"
  isRead: boolean
  createdAt: string
  encrypted?: boolean
  iv?: string
  mediaCiphertext?: string
  mediaIV?: string
  mediaFileName?: string
  mediaFileType?: string
  mediaUrl?: string
}

interface MessageListProps {
  userId: string // peer id
}

export default function MessageList({ userId }: MessageListProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<{ url: string; sender: string } | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // robustly read my id
  const currentUserRaw = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "{}") : {}
  const currentUserId: string = currentUserRaw._id || currentUserRaw.id || ""

  useEffect(() => {
    initializeSharedKey()
  }, [])

  const handleImageClick = (url: string, sender: string) => {
    setSelectedImage({ url, sender })
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedImage(null)
  }

  useEffect(() => {
    fetchMessages()
    const socket = getSocket()

    const meId = currentUserId
    const belongsToThisChat = (msg: Message) =>
      (msg.senderId === meId && msg.recipientId === userId) ||
      (msg.senderId === userId && msg.recipientId === meId)

    const dedupeHas = (arr: Message[], incoming: Message) =>
      arr.some(m =>
        (m._id && incoming._id && m._id === incoming._id) ||
        (m.clientTempId && incoming.clientTempId && m.clientTempId === incoming.clientTempId)
      )

    const onSocketMessage = (message: Message) => {
      if (!belongsToThisChat(message)) return
      setMessages((prev) => {
        if (dedupeHas(prev, message)) return prev
        return [...prev, message]
      })
    }

    socket.on("receive-message", onSocketMessage)

    socket.on("delete-message", (messageId: string) => {
      setMessages((prev) => prev.filter((msg) => msg._id !== messageId))
    })

    // Local optimistic insert
    const onLocal = (e: any) => {
      const msg: Message = e.detail
      if (!belongsToThisChat(msg)) return
      setMessages((prev) => {
        if (dedupeHas(prev, msg)) return prev
        return [...prev, msg]
      })
    }
    window.addEventListener("local-message-created", onLocal)

    return () => {
      socket.off("receive-message", onSocketMessage)
      socket.off("delete-message")
      window.removeEventListener("local-message-created", onLocal)
    }
  }, [userId, currentUserId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchMessages = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/messages/conversation/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      if (!response.ok) throw new Error("Failed to fetch messages")
      const data = (await response.json()) as Message[]
      setMessages(data)
    } catch (error) {
      console.error("Error fetching messages:", error)
    } finally {
      setLoading(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/messages/delete/${messageId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      )
      if (!response.ok) throw new Error("Failed to delete message")

      setMessages((prev) => prev.filter((msg) => msg._id !== messageId))
      const socket = getSocket()
      socket.emit("delete-message", messageId)
    } catch (error) {
      console.error("Error deleting message:", error)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-foreground/60">Loading messages...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4 bg-gradient-to-b from-background to-secondary/5">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="text-4xl mb-2">💬</div>
            <p className="text-foreground/60">No messages yet. Start the conversation!</p>
          </div>
        </div>
      ) : (
        messages.map((message) => (
          <MessageBubble
            key={message._id || message.clientTempId}
            message={message}
            currentUserId={currentUserId}
            onImageClick={handleImageClick}
            onDelete={() => handleDeleteMessage(message._id)}
          />
        ))
      )}

      <div ref={messagesEndRef} />

      {isModalOpen && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex flex-col justify-center items-center z-50">
          <button onClick={closeModal} className="absolute top-5 left-5 text-white text-xl font-bold">
            ← Back
          </button>

          <div className="absolute top-5 right-5 text-white text-lg">{selectedImage.sender}</div>

          <img
            src={selectedImage.url || "/placeholder.svg"}
            alt="Fullscreen"
            className="max-h-[90%] max-w-[90%] object-contain rounded-md shadow-lg"
          />
        </div>
      )}
    </div>
  )
}
