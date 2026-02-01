
// components/chat/chat-window.tsx
"use client"

import { useEffect, useState, useRef } from "react"
import Image from "next/image"
import MessageList from "./message-list"
import MessageInput from "./message-input"
import CallModal from "./call-modal"
import IncomingCallModal from "./incoming-call-modal"
import { formatLastSeen } from "@/lib/format-last-seen"
import { getSocket } from "@/lib/socket"
import { createPeerConnection, getLocalStream, stopStream } from "@/lib/webrtc"
import type SimplePeer from "simple-peer"

// ✅ Import history + detail components
import CallHistoryList, { CallHistoryItem } from "./call-history-list"
import CallDetailPanel from "./call-detail-panel"

// --- INTERFACES ---

interface Contact {
  _id: string
  name: string
  phoneNumber: string
  profilePicture?: string
  isOnline: boolean
  lastSeen?: Date
  privacySettings?: {
    lastSeenVisible: boolean
    profilePictureVisible: boolean
    statusVisible: boolean
    allowUnknownContacts: boolean
    activeStatusVisible: boolean
  }
}

interface ChatWindowProps {
  userId: string // The person we're chatting *with*
  initialCallDetail?: CallHistoryItem | null
}

// Helper function to call the API
const fetchApi = async (url: string, options: RequestInit = {}) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
  return fetch(`${process.env.NEXT_PUBLIC_API_URL}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
      ...options.headers,
    },
  })
}

// ---- helpers for signaling ----
function normalizeSignalPayload(input: any) {
  const maybe = input?.answer ?? input?.signal ?? input
  if (maybe && typeof maybe === "object" && "type" in maybe && "sdp" in maybe) {
    return maybe
  }
  return null
}

function isPeerAlive(sp: SimplePeer.Instance | null | undefined): sp is SimplePeer.Instance {
  if (!sp) return false
  // @ts-ignore simple-peer has a private destroyed flag
  if ((sp as any).destroyed) return false
  return true
}

export default function ChatWindow({ userId, initialCallDetail }: ChatWindowProps) {
  const [contact, setContact] = useState<Contact | null>(null)
  const [loading, setLoading] = useState(true)

  const [activeCall, setActiveCall] = useState<"voice" | "video" | null>(null)
  const [incomingCall, setIncomingCall] = useState<any>(null)
  const [isMounted, setIsMounted] = useState(false)

  const [peer, setPeer] = useState<SimplePeer.Instance | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [dbCallId, setDbCallId] = useState<string | null>(null)
  const [activeRecipientId, setActiveRecipientId] = useState<string | null>(null)
  const [activeRecipientName, setActiveRecipientName] = useState<string | null>(null)

  const callStartTimeRef = useRef<number>(0)
  const pendingIceRef = useRef<any[]>([])

  const socket = getSocket()

  // 🔎 Call history UI state
  const [selectedCallDetail, setSelectedCallDetail] = useState<CallHistoryItem | null>(
    initialCallDetail || null,
  )
  const [showCallHistory, setShowCallHistory] = useState(!!initialCallDetail)

  const flushPendingIce = () => {
    if (!isPeerAlive(peer)) return
    if (pendingIceRef.current.length) {
      try {
        for (const cand of pendingIceRef.current) {
          peer.signal(cand as any)
        }
      } catch (e) {
        console.warn("[signal] flush ICE error", e)
      }
      pendingIceRef.current = []
    }
  }

  // --- CALL LOGIC ---

  const endCall = (notifyApi = true, rejected = false) => {
    try {
      if (peer) {
        // @ts-ignore
        if (!(peer as any).destroyed) peer.destroy()
      }
    } catch {
      // ignore
    }
    setPeer(null)

    if (localStream) {
      stopStream(localStream)
      setLocalStream(null)
    }
    setRemoteStream(null)
    setActiveCall(null)
    setIncomingCall(null)
    setActiveRecipientId(null)
    setActiveRecipientName(null)
    pendingIceRef.current = []

    if (notifyApi && dbCallId) {
      const status = rejected ? "rejected" : "ended"

      fetchApi(`/api/calls/end/${dbCallId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      })
      setDbCallId(null)
    }
  }

  const startCall = async (type: "voice" | "video") => {
    if (activeCall) return

    try {
      const stream = await getLocalStream(true, type === "video")
      setLocalStream(stream)
      setActiveCall(type)
      callStartTimeRef.current = Date.now()

      setActiveRecipientId(userId)
      setActiveRecipientName(contact?.name || "User")

      const currentUser = JSON.parse(localStorage.getItem("user") || "{}")
      const callerId = currentUser._id || currentUser.id

      if (!callerId) {
        throw new Error("Caller ID missing.")
      }

      const res = await fetchApi("/api/calls/initiate", {
        method: "POST",
        body: JSON.stringify({ recipientId: userId, callType: type }),
      })
      const callRecord = await res.json()
      setDbCallId(callRecord._id)

      const newPeer = createPeerConnection(
        true,
        stream,
        (signal) => {
          if ("sdp" in signal) {
            const payload = {
              recipientId: userId,
              callData: {
                dbCallId: callRecord._id,
                callerId,
                callerName: currentUser.name || "Unknown",
                callType: type,
                signal,
              },
            }

            console.log("[ChatWindow] emitting call-user with payload:", payload)
            socket.emit("call-user", payload)
          } else if ("candidate" in signal) {
            socket.emit("ice-candidate", {
              recipientId: userId,
              candidate: signal,
            })
          }
        },
        (remoteStream: MediaStream) => {
          setRemoteStream(remoteStream)
        },
        (error) => {
          if (error.message.includes("Close called")) {
            console.warn("[v0] Peer connection closed, ignoring expected error.")
            return
          }
          console.error("[v0] Peer error:", error)
          endCall()
        },
      )

      setPeer(newPeer)
      flushPendingIce()
    } catch (error) {
      console.error("[v0] Error starting call:", error)
      endCall()
    }
  }

  const handleAcceptCall = (newPeer: SimplePeer.Instance, stream: MediaStream, callId: string) => {
    setActiveRecipientId(incomingCall.callerId)
    setActiveRecipientName(incomingCall.callerName)

    setPeer(newPeer)
    setLocalStream(stream)
    setActiveCall(incomingCall.callType)
    setDbCallId(callId)

    newPeer.on("stream", (stream: MediaStream) => {
      setRemoteStream(stream)
    })

    flushPendingIce()
    setIncomingCall(null)
  }

  const handleRejectCall = () => {
    endCall(true, true)
    setIncomingCall(null)
  }

  // --- EFFECTS ---

  useEffect(() => {
    const handleUserStatus = (data: { userId: string; status: "online" | "offline" }) => {
      if (data.userId === userId) {
        setContact((prev) => (prev ? { ...prev, isOnline: data.status === "online" } : prev))
      }
    }

    socket.on("user-status", handleUserStatus)

    return () => {
      socket.off("user-status", handleUserStatus)
    }
  }, [socket, userId])

  useEffect(() => {
    if (!userId) return
    fetchContactDetails()

    setIsMounted(true)

    if (initialCallDetail) {
      setSelectedCallDetail(initialCallDetail)
      setShowCallHistory(true)
    } else {
      setSelectedCallDetail(null)
    }

    return () => {
      endCall(false)
    }
  }, [userId, initialCallDetail])

  // 🔑 MAIN signaling effect (NO ICE HERE – ICE handled in CallModal / IncomingCallModal)
  useEffect(() => {
    const handleIncomingCall = (payload: any) => {
      // Support both: { callData: {...} } and plain callData
      const callData = payload?.callData ?? payload
      if (!callData) return

      console.log("[ChatWindow] incoming-call raw payload:", payload)
      console.log("[ChatWindow] normalized callData:", callData, {
        activeCall,
        chatUserId: userId,
      })

      if (activeCall) {
        console.log("[ChatWindow] ignoring incoming call because a call is already active")
        return
      }

      // Server should only send this to the real recipient
      setIncomingCall(callData)
    }

    const handleCallAnswered = (payload: any) => {
      const sig = normalizeSignalPayload(payload)
      if (!sig) {
        console.warn("[signal] Ignored malformed answer payload:", payload)
        return
      }
      if (!isPeerAlive(peer)) {
        console.warn("[signal] Peer not ready/destroyed; dropping answer")
        return
      }
      try {
        peer.signal(sig)
      } catch (e) {
        console.error("[signal] Error applying answer:", e)
      }
    }

    const handleCallRejected = () => {
      endCall(true, true)
    }

    const handleCallEndedRemote = () => {
      endCall(false)
    }

    socket.on("incoming-call", handleIncomingCall)
    socket.on("call-answered", handleCallAnswered)
    socket.on("call-rejected", handleCallRejected)
    socket.on("call-ended-remote", handleCallEndedRemote)

    return () => {
      socket.off("incoming-call", handleIncomingCall)
      socket.off("call-answered", handleCallAnswered)
      socket.off("call-rejected", handleCallRejected)
      socket.off("call-ended-remote", handleCallEndedRemote)
    }
  }, [socket, peer, userId, activeCall])

  // --- UTILITY ---

  const fetchContactDetails = async () => {
    try {
      const response = await fetchApi(`/api/users/${userId}`, { method: "GET" })
      if (!response.ok) throw new Error("Failed to fetch contact info")
      const data = await response.json()
      setContact(data)
    } catch (error) {
      console.error("[v0] Error fetching contact:", error)
    } finally {
      setLoading(false)
    }
  }

  const getDisplayStatus = (): string => {
    if (!contact) return "Offline"
    if (contact.privacySettings?.activeStatusVisible === false) return " "
    if (contact.privacySettings?.lastSeenVisible === false || !contact.lastSeen) {
      return contact.isOnline ? "Online" : "Offline"
    }
    if (contact.isOnline) return "Online"
    return formatLastSeen(contact.lastSeen || null, contact.isOnline)
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-foreground/60">Loading chat...</p>
      </div>
    )
  }

  if (!contact) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-foreground/60">User not found or unavailable</p>
      </div>
    )
  }

  // --- RENDER ---

  return (
    <div className="flex-1 flex flex-col h-full bg-background/50">
      {/* Header */}
      <div className="p-3 sm:p-4 border-b border-border bg-background flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold flex-shrink-0 overflow-hidden">
            {contact.profilePicture ? (
              <Image
                src={contact.profilePicture || "/placeholder.svg"}
                alt={contact.name}
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{contact.name.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">{contact.name}</p>
            <p className="text-xs text-foreground/60">{getDisplayStatus()}</p>
          </div>
        </div>

        <div className="flex gap-1 flex-shrink-0">
          {/* Toggle Call History / Chat */}
          <button
            onClick={() => {
              setShowCallHistory((prev) => {
                const next = !prev
                // when closing call history, clear selection
                if (!next) {
                  setSelectedCallDetail(null)
                }
                return next
              })
            }}
            className="p-2 text-primary hover:bg-secondary/20 rounded-full transition"
            title={showCallHistory ? "Show Chat" : `Show Call History with ${contact.name}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {showCallHistory ? (
                // chat icon
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 4v-4z"
                />
              ) : (
                // clock icon
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              )}
            </svg>
          </button>

          {/* Voice Call */}
          <button
            onClick={() => startCall("voice")}
            className="p-2 hover:bg-secondary/10 rounded-full transition"
            title="Voice call"
            aria-label="Voice call"
          >
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
          </button>

          {/* Video Call */}
          <button
            onClick={() => startCall("video")}
            className="p-2 hover:bg-secondary/10 rounded-full transition"
            title="Video call"
            aria-label="Video call"
          >
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 flex flex-row overflow-hidden">
        {showCallHistory ? (
          <div className="flex flex-1 flex-row overflow-hidden">
            {/* Left: list – full width until a call is selected */}
            <div
              className={`border-r border-border ${
                selectedCallDetail ? "w-full md:w-2/3" : "w-full"
              }`}
            >
              <CallHistoryList
                peerId={userId}
                title={`Call History with ${contact.name}`}
                onSelectCall={setSelectedCallDetail}
                reloadToken={dbCallId}
              />
            </div>

            {/* Right: detail – only when a call is selected (desktop) */}
            {selectedCallDetail && (
              <div className="hidden md:flex md:w-1/3">
                <CallDetailPanel
                  call={selectedCallDetail}
                  onBack={() => setSelectedCallDetail(null)}
                  onMessage={() => {
                    // close detail + go back to chat
                    setSelectedCallDetail(null)
                    setShowCallHistory(false)
                  }}
                  onCall={(_, type) => {
                    // close detail, switch to chat, and start call
                    setSelectedCallDetail(null)
                    setShowCallHistory(false)
                    startCall(type)
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-y-auto">
            <MessageList userId={userId} />
            <MessageInput userId={userId} />
          </div>
        )}
      </div>

      {/* For small screens, show detail instead of list when a call is selected */}
      {showCallHistory && selectedCallDetail && (
        <div className="md:hidden fixed inset-x-0 bottom-0 top-20 bg-background border-t border-border z-30">
          <CallDetailPanel
            call={selectedCallDetail}
            onBack={() => setSelectedCallDetail(null)}
            onMessage={() => {
              setSelectedCallDetail(null)
              setShowCallHistory(false)
            }}
            onCall={(_, type) => {
              setSelectedCallDetail(null)
              setShowCallHistory(false)
              startCall(type)
            }}
          />
        </div>
      )}

      {/* Active Call Modal */}
      {activeCall && localStream && activeRecipientId && activeRecipientName && isMounted && (
        <CallModal
          recipientId={activeRecipientId}
          recipientName={activeRecipientName}
          callType={activeCall}
          onClose={() => endCall(true, false)}
          peer={peer}
          localStream={localStream}
          remoteStream={remoteStream}
          dbCallId={dbCallId}
        />
      )}

      {/* Incoming Call Modal */}
      {incomingCall && !activeCall && isMounted && (
        <IncomingCallModal
          callerId={incomingCall.callerId}
          callerName={incomingCall.callerName}
          callType={incomingCall.callType}
          callData={incomingCall}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}
    </div>
  )
}
