"use client"

import type React from "react"

import { useEffect, useState, useRef } from "react"
import { decryptMessageFromTransport, decryptMediaFile, blobToDataURL } from "@/lib/encryption"
import { Flag, Trash2 } from "lucide-react"

interface Message {
  _id: string
  senderId: string
  recipientId: string
  content: string
  iv?: string
  encrypted?: boolean
  messageType: "text" | "image" | "video" | "voice" | "document"
  mediaCiphertext?: string
  mediaIV?: string
  mediaFileName?: string
  mediaFileType?: string
  mediaUrl?: string
  isRead: boolean
  createdAt: string
}

export default function MessageBubble({
  message,
  currentUserId,
  onImageClick,
  onDelete,
}: {
  message: Message
  currentUserId: string
  onImageClick: (url: string, sender: string) => void
  onDelete?: () => void
}) {
  const [displayContent, setDisplayContent] = useState(message.content)
  const [decryptedMediaUrl, setDecryptedMediaUrl] = useState<string | null>(null)
  const [showFlagModal, setShowFlagModal] = useState(false)
  const [flagReason, setFlagReason] = useState("")
  const [flagNotes, setFlagNotes] = useState("")
  const [flagging, setFlagging] = useState(false)

  const [showActionMenu, setShowActionMenu] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const actionMenuRef = useRef<HTMLDivElement>(null)

  const isMine = message.senderId === currentUserId

  // Decrypt message or media
  useEffect(() => {
    const run = async () => {
      if (message.messageType === "text") {
        if (message.encrypted && message.iv && message.content) {
          const res = await decryptMessageFromTransport(message.content, message.iv)
          setDisplayContent(res.success ? res.plaintext : message.content)
        } else {
          setDisplayContent(message.content)
        }
        return
      }

      if (message.mediaCiphertext && message.mediaIV && message.mediaFileType) {
        const res = await decryptMediaFile(
          message.mediaCiphertext,
          message.mediaIV,
          message.mediaFileName || "file",
          message.mediaFileType,
        )
        if (res.success && res.blob) {
          const url = await blobToDataURL(res.blob)
          setDecryptedMediaUrl(url)
          return
        }
      }

      if (message.mediaUrl) setDecryptedMediaUrl(message.mediaUrl)
    }

    run()
  }, [message])

  const handleFlagMessage = async () => {
    if (!flagReason.trim()) {
      alert("Please select a reason for flagging")
      return
    }

    setFlagging(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/flag-content`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messageId: message._id,
          reason: flagReason,
          notes: flagNotes,
          reportedUserId: message.senderId,
        }),
      })

      if (response.ok) {
        alert("Message flagged successfully.")
        setShowFlagModal(false)
        setFlagReason("")
        setFlagNotes("")
      } else {
        throw new Error("Failed to flag message")
      }
    } catch (error) {
      console.error("[v0] Error flagging message:", error)
      alert("Failed to flag message. Please try again.")
    } finally {
      setFlagging(false)
    }
  }

  // Hide menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setShowActionMenu(false)
      }
    }

    document.addEventListener("click", handleClickOutside)
    return () => document.removeEventListener("click", handleClickOutside)
  }, [])

  // Left-click on message shows action menu
  const handleMessageClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowActionMenu(!showActionMenu)
  }

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div className="group relative" ref={actionMenuRef}>
        <div
          onClick={handleMessageClick}
          className={`max-w-xs sm:max-w-sm px-4 py-2 rounded-lg cursor-pointer transition-all ${
            isMine
              ? "bg-primary text-white rounded-br-none shadow-md hover:shadow-lg"
              : "bg-secondary/20 text-foreground rounded-bl-none shadow-sm hover:shadow-md hover:bg-secondary/30"
          }`}
        >
          {message.messageType === "text" && <p className="break-words">{displayContent}</p>}

          {message.messageType === "image" && decryptedMediaUrl && (
            <img
              src={decryptedMediaUrl || "/placeholder.svg"}
              alt={message.mediaFileName || "Image"}
              className="max-w-xs rounded cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                onImageClick(decryptedMediaUrl, message.senderId)
              }}
              onError={(e) => {
                console.error("[v0] Image failed to load:", message._id)
                e.currentTarget.src = "/placeholder.svg"
              }}
            />
          )}

          {message.messageType === "video" && decryptedMediaUrl && (
            <video
              src={decryptedMediaUrl}
              controls
              className="max-w-xs rounded"
              onClick={(e) => e.stopPropagation()}
              onError={() => console.error("[v0] Video failed to load:", message._id)}
            />
          )}

          {message.messageType === "voice" && decryptedMediaUrl && (
            <audio
              src={decryptedMediaUrl}
              controls
              className="max-w-xs"
              onClick={(e) => e.stopPropagation()}
              onError={() => console.error("[v0] Audio failed to load:", message._id)}
            />
          )}

          {message.messageType === "document" && decryptedMediaUrl && (
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <a
                href={decryptedMediaUrl}
                download={message.mediaFileName || "file"}
                className="truncate max-w-[160px] text-sm font-medium underline hover:opacity-80"
                title={message.mediaFileName || "Download file"}
              >
                {message.mediaFileName || "Download file"}
              </a>
            </div>
          )}

          <p className="text-xs mt-1 opacity-70">{new Date(message.createdAt).toLocaleTimeString()}</p>

          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </div>
        </div>

        {/* Action Menu - Only shows when clicked */}
        {showActionMenu && (
          <div
            className={`absolute top-0 z-10 w-36 p-1 bg-background border border-border rounded-lg shadow-lg ${
              isMine ? "right-0 mr-1" : "left-0 ml-1"
            }`}
          >
            {/* For own messages: show Delete */}
            {isMine && onDelete && (
              <button
                onClick={() => {
                  setShowDeleteConfirm(true)
                  setShowActionMenu(false)
                }}
                className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-secondary/10 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4 text-destructive" />
                <span>Delete</span>
              </button>
            )}
            {/* For other's messages: show Flag/Report - only shows in this menu */}
            {!isMine && (
              <button
                onClick={() => {
                  setShowFlagModal(true)
                  setShowActionMenu(false)
                }}
                className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-secondary/10 flex items-center gap-2"
              >
                <Flag className="w-4 h-4 text-destructive" />
                <span>Flag/Report</span>
              </button>
            )}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-background border border-border rounded-lg shadow-lg w-full max-w-sm p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">Delete Message</h2>
              <p>Do you want to delete this message?</p>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 border border-border rounded-md text-foreground hover:bg-secondary/10 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onDelete && onDelete()
                    setShowDeleteConfirm(false)
                  }}
                  className="flex-1 px-4 py-2 bg-destructive text-white rounded-md hover:opacity-90 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Flag Modal */}
        {showFlagModal && !isMine && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-background border border-border rounded-lg shadow-lg w-full max-w-md p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">Report Message</h2>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">Reason for reporting *</label>
                <select
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  className="w-full px-3 py-2 bg-secondary/10 border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a reason</option>
                  <option value="harassment">Harassment or Bullying</option>
                  <option value="inappropriate">Inappropriate Content</option>
                  <option value="spam">Spam</option>
                  <option value="abuse">Abuse or Threats</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">Additional notes (optional)</label>
                <textarea
                  value={flagNotes}
                  onChange={(e) => setFlagNotes(e.target.value)}
                  placeholder="Provide any additional context..."
                  className="w-full px-3 py-2 bg-secondary/10 border border-border rounded-md text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowFlagModal(false)
                    setFlagReason("")
                    setFlagNotes("")
                  }}
                  className="flex-1 px-4 py-2 border border-border rounded-md text-foreground hover:bg-secondary/10 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFlagMessage}
                  disabled={flagging}
                  className="flex-1 px-4 py-2 bg-destructive text-white rounded-md hover:opacity-90 transition disabled:opacity-50"
                >
                  {flagging ? "Reporting..." : "Report"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
