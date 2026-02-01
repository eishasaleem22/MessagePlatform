"use client"

import { useParams } from "next/navigation"
import ChatWindow from "@/components/chat/chat-window"

export default function ChatPage() {
  const params = useParams()
  const userId = params.userId as string

  return <ChatWindow userId={userId} />
}
