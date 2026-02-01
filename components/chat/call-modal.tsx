
// components/call-modal.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import type SimplePeer from "simple-peer"
import { getSocket } from "@/lib/socket"
import { stopStream, PeerSignalData } from "@/lib/webrtc"
import { encryptJSONForTransport, decryptJSONFromTransport } from "@/lib/encryption"

interface CallModalProps {
  recipientId: string
  recipientName: string
  callType: "voice" | "video"
  peer: SimplePeer.Instance | null
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  dbCallId: string | null
  onClose: () => void
}

export default function CallModal({
  recipientId,
  recipientName,
  callType,
  peer,
  localStream,
  remoteStream,
  dbCallId,
  onClose,
}: CallModalProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null)
  const socketRef = useRef(getSocket())

  const [micEnabled, setMicEnabled] = useState(true)
  const [videoEnabled, setVideoEnabled] = useState(callType === "video")
  const [seconds, setSeconds] = useState(0)
  const [isConnected, setIsConnected] = useState(false)

  const [mode, setMode] = useState<"voice" | "video">(callType)
  const [incomingVideoRequest, setIncomingVideoRequest] = useState(false)
  const [videoRequestPending, setVideoRequestPending] = useState(false)

  const getCurrentUserId = () => {
    if (typeof window === "undefined") return null
    const raw = window.localStorage.getItem("user")
    if (!raw) return null
    try {
      const u = JSON.parse(raw)
      return u._id || u.id || null
    } catch {
      return null
    }
  }

  useEffect(() => {
    if (remoteStream && !isConnected) {
      setIsConnected(true)
    }
  }, [remoteStream, isConnected])

  useEffect(() => {
    if (!isConnected) return
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(interval)
  }, [isConnected])

  const formatTime = (total: number) => {
    const m = Math.floor(total / 60)
    const s = total % 60
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  }

  useEffect(() => {
    if (mode === "video" && localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream, mode])

  useEffect(() => {
    if (mode === "video" && remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [remoteStream, mode])

  useEffect(() => {
    if (!remoteAudioRef.current || !remoteStream) return
    remoteAudioRef.current.srcObject = remoteStream
    const el = remoteAudioRef.current as HTMLMediaElement
    el
      .play()
      .then(() => console.log("[CallModal] playing remote audio"))
      .catch((err) => console.warn("[CallModal] autoplay audio error:", err))
  }, [remoteStream])

  // ---- ICE from remote (encrypted + legacy) ----
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return

    const handleIceCandidate = (data: any) => {
      ;(async () => {
        if (!peer) return

        const isSignalLike = (v: any) =>
          v && typeof v === "object" && ("candidate" in v || "sdp" in v || "type" in v)

        let candidate: PeerSignalData | null = null

        // 1) Try decrypted candidate first
        if (data?.encryptedCandidate && data?.encryptedCandidateIv) {
          const res = await decryptJSONFromTransport(
            data.encryptedCandidate,
            data.encryptedCandidateIv,
          )

          if (res.success && res.value && isSignalLike(res.value)) {
            candidate = res.value as PeerSignalData
          } else if (res.success) {
            console.warn(
              "[CallModal] Decrypted ICE payload has unexpected shape, falling back to plain candidate:",
              res.value,
            )
          }
        }

        // 2) Fallback to plain/legacy payload
        if (!candidate) {
          const plain = (data?.candidate ?? data) as any
          if (isSignalLike(plain)) {
            candidate = plain as PeerSignalData
          } else {
            console.warn(
              "[CallModal] ICE candidate event has no valid signal payload, ignoring:",
              data,
            )
            return
          }
        }

        try {
          peer.signal(candidate)
        } catch (err) {
          console.error("[CallModal] error applying remote ICE candidate:", err, candidate)
        }
      })()
    }

    socket.on("ice-candidate", handleIceCandidate)
    return () => {
      socket.off("ice-candidate", handleIceCandidate)
    }
  }, [peer])

  // call-updated → rejected
  useEffect(() => {
    const socket = socketRef.current
    if (!socket || !dbCallId) return
    const handleCallUpdated = (payload: { dbCallId?: string; callId?: string; status: string }) => {
      const id = payload.dbCallId || payload.callId
      if (!id || id !== dbCallId) return
      if (payload.status === "rejected") {
        stopStream(localStream || undefined)
        stopStream(remoteStream || undefined)
        peer?.destroy()
        onClose()
      }
    }
    socket.on("call-updated", handleCallUpdated)
    return () => {
      socket.off("call-updated", handleCallUpdated)
    }
  }, [dbCallId, localStream, remoteStream, peer, onClose])

  // remote call-end
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return
    const handleRemoteEnd = () => {
      console.log("[CallModal] call-ended-remote")
      stopStream(localStream || undefined)
      stopStream(remoteStream || undefined)
      peer?.destroy()
      onClose()
    }
    socket.on("call-ended-remote", handleRemoteEnd)
    return () => {
      socket.off("call-ended-remote", handleRemoteEnd)
    }
  }, [localStream, remoteStream, peer, onClose])

  // ---- video-upgrade socket handling ----
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return

    const handleUpgradeRequest = (data: {
      fromUserId: string
      toUserId: string
      encryptedPayload?: string
      encryptedIv?: string
    }) => {
      ;(async () => {
        let effective = data as { fromUserId: string; toUserId: string }

        if (data.encryptedPayload && data.encryptedIv) {
          const res = await decryptJSONFromTransport(data.encryptedPayload, data.encryptedIv)
          if (res.success && res.value) {
            effective = res.value as { fromUserId: string; toUserId: string }
          }
        }

        const myId = getCurrentUserId()
        if (!myId || effective.toUserId !== myId) return
        console.log("[CallModal] video-upgrade-request", effective)
        setIncomingVideoRequest(true)
      })()
    }

    socket.on("video-upgrade-request", handleUpgradeRequest)
    return () => {
      socket.off("video-upgrade-request", handleUpgradeRequest)
    }
  }, [])

  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return

    const handleUpgradeResponse = (data: {
      fromUserId: string
      toUserId: string
      accepted: boolean
      encryptedPayload?: string
      encryptedIv?: string
    }) => {
      ;(async () => {
        let effective = data as { fromUserId: string; toUserId: string; accepted: boolean }

        if (data.encryptedPayload && data.encryptedIv) {
          const res = await decryptJSONFromTransport(data.encryptedPayload, data.encryptedIv)
          if (res.success && res.value) {
            effective = res.value as {
              fromUserId: string
              toUserId: string
              accepted: boolean
            }
          }
        }

        const myId = getCurrentUserId()
        if (!myId || effective.toUserId !== myId) return
        console.log("[CallModal] video-upgrade-response", effective)
        setVideoRequestPending(false)
      })()
    }

    socket.on("video-upgrade-response", handleUpgradeResponse)
    return () => {
      socket.off("video-upgrade-response", handleUpgradeResponse)
    }
  }, [])

  // ---- controls ----

  const toggleMic = () => {
    if (!localStream) return
    const next = !micEnabled
    localStream.getAudioTracks().forEach((t) => {
      t.enabled = next
    })
    setMicEnabled(next)
  }

  const enableLocalVideo = () => {
    if (!localStream) return
    const tracks = localStream.getVideoTracks()
    if (!tracks.length) {
      console.warn("[CallModal] enableLocalVideo: no video tracks in stream")
      return
    }
    tracks.forEach((t) => {
      t.enabled = true
    })
    setVideoEnabled(true)
    setMode("video")
  }

  const disableLocalVideo = () => {
    if (!localStream) return
    const tracks = localStream.getVideoTracks()
    tracks.forEach((t) => {
      t.enabled = false
    })
    setVideoEnabled(false)
    if (callType === "voice") {
      setMode("voice")
    }
  }

  const handleVideoButton = async () => {
    if (!localStream) return

    if (mode === "video") {
      if (videoEnabled) {
        disableLocalVideo()
      } else {
        enableLocalVideo()
      }
      return
    }

    // VOICE → VIDEO upgrade
    enableLocalVideo()

    const socket = socketRef.current
    const myId = getCurrentUserId()
    if (!socket || !myId) return

    const payload = {
      fromUserId: myId,
      toUserId: recipientId,
    }

    try {
      const encrypted = await encryptJSONForTransport(payload)
      socket.emit("video-upgrade-request", {
        ...payload,
        encryptedPayload: encrypted.ciphertext,
        encryptedIv: encrypted.iv,
      })
    } catch (err) {
      console.error("[CallModal] failed to encrypt video-upgrade-request:", err)
      socket.emit("video-upgrade-request", payload)
    }

    setVideoRequestPending(true)
  }

  const handleAcceptVideoUpgrade = async () => {
    const socket = socketRef.current
    const myId = getCurrentUserId()
    if (!socket || !myId) return

    setIncomingVideoRequest(false)

    const payload = {
      fromUserId: myId,
      toUserId: recipientId,
      accepted: true,
    }

    try {
      const encrypted = await encryptJSONForTransport(payload)
      socket.emit("video-upgrade-response", {
        ...payload,
        encryptedPayload: encrypted.ciphertext,
        encryptedIv: encrypted.iv,
      })
    } catch (err) {
      console.error("[CallModal] failed to encrypt video-upgrade-response (accept):", err)
      socket.emit("video-upgrade-response", payload)
    }

    enableLocalVideo()
  }

  const handleRejectVideoUpgrade = async () => {
    const socket = socketRef.current
    const myId = getCurrentUserId()
    if (!socket || !myId) return

    setIncomingVideoRequest(false)

    const payload = {
      fromUserId: myId,
      toUserId: recipientId,
      accepted: false,
    }

    try {
      const encrypted = await encryptJSONForTransport(payload)
      socket.emit("video-upgrade-response", {
        ...payload,
        encryptedPayload: encrypted.ciphertext,
        encryptedIv: encrypted.iv,
      })
    } catch (err) {
      console.error("[CallModal] failed to encrypt video-upgrade-response (reject):", err)
      socket.emit("video-upgrade-response", payload)
    }
  }

  const handleEndCall = () => {
    const socket = socketRef.current
    try {
      if (dbCallId) {
        socket?.emit("call-end", { recipientId })
      }
      peer?.destroy()
      stopStream(localStream || undefined)
      stopStream(remoteStream || undefined)
    } catch (e) {
      console.error("[CallModal] error while ending call:", e)
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-background shadow-2xl border border-border overflow-hidden flex flex-col relative">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <p className="text-xs text-foreground/60">
              {mode === "video" ? "Video call with" : "Voice call with"}
            </p>
            <p className="text-lg font-semibold">{recipientName}</p>
          </div>
          <div className="text-sm text-foreground/70">
            {isConnected ? formatTime(seconds) : "Ringing..."}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col items-center justify-center bg-black/60 relative">
          {mode === "video" ? (
            <>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-32 h-48 object-cover rounded-xl border border-white/30 shadow-lg absolute bottom-4 right-4 bg-black"
              />
            </>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10">
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-3xl">
                {recipientName?.[0]?.toUpperCase() || "📞"}
              </div>
              <p className="text-sm text-foreground/70">
                {isConnected ? "In voice call..." : "Calling..."}
              </p>
            </div>
          )}

          <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

          {incomingVideoRequest && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <div className="rounded-2xl bg-background p-4 shadow-xl border border-border w-72 text-center space-y-3">
                <p className="text-sm font-medium">
                  The other person wants to switch to a video call.
                </p>
                <div className="flex justify-center gap-3 mt-2">
                  <button
                    onClick={handleRejectVideoUpgrade}
                    className="px-3 py-1.5 rounded-full bg-gray-500 text-white text-sm"
                  >
                    Decline
                  </button>
                  <button
                    onClick={handleAcceptVideoUpgrade}
                    className="px-3 py-1.5 rounded-full bg-green-500 text-white text-sm"
                  >
                    Accept
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 flex items-center justify-center gap-6 bg-background border-t border-border">
          {/* Mic */}
          <button
            onClick={toggleMic}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow ${
              micEnabled ? "bg-emerald-500 hover:bg-emerald-600" : "bg-gray-500 hover:bg-gray-600"
            }`}
            title={micEnabled ? "Mute microphone" : "Unmute microphone"}
          >
            {micEnabled ? "🎙️" : "🔇"}
          </button>

          {/* Video switch */}
          <button
            onClick={handleVideoButton}
            disabled={videoRequestPending}
            className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow ${
              videoEnabled ? "bg-blue-500 hover:bg-blue-600" : "bg-gray-500 hover:bg-gray-600"
            } disabled:opacity-60`}
            title={
              mode === "voice" && !videoEnabled
                ? videoRequestPending
                  ? "Requesting video..."
                  : "Switch to video call"
                : videoEnabled
                ? "Turn camera off"
                : "Turn camera on"
            }
          >
            {mode === "voice" && videoRequestPending ? "⏳" : videoEnabled ? "📹" : "🎥"}
          </button>

          {/* End */}
          <button
            onClick={handleEndCall}
            className="w-12 h-12 rounded-full flex items-center justify-center bg-red-500 hover:bg-red-600 text-white shadow"
            title="End call"
          >
            ⛔
          </button>
        </div>
      </div>
    </div>
  )
}
