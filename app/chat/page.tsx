"use client"

import { useEffect, useState } from "react"
import ChatWindow from "@/components/chat/chat-window"

export default function ChatPage() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)

  useEffect(() => {
    // Load last selected chat from localStorage
    const lastChat = localStorage.getItem("lastChat")
    if (lastChat) {
      setSelectedUserId(lastChat)
    }
  }, [])

  return (
    <>
      {selectedUserId ? (
        <ChatWindow userId={selectedUserId} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-primary/5 to-secondary/5">
          <div className="text-center">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-2xl font-bold text-text mb-2">Select a chat to start messaging</h2>
            <p className="text-text-secondary">Choose a contact from the list to begin</p>
          </div>
        </div>
      )}
    </>
  )
}
