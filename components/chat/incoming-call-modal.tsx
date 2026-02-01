
// components/incoming-call-modal.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import type SimplePeer from "simple-peer"
import { getSocket } from "@/lib/socket"
import {
  createPeerConnection,
  getLocalStream,
  stopStream,
  PeerSignalData,
} from "@/lib/webrtc"
import { encryptJSONForTransport, decryptJSONFromTransport } from "@/lib/encryption"

interface IncomingCallModalProps {
  callerId: string
  callerName: string
  callType: "voice" | "video"
  callData: {
    dbCallId: string
    signal?: PeerSignalData // plain offer from caller
    encryptedSignal?: string // encrypted offer (optional)
    encryptedSignalIv?: string
  }
  onAccept: (peer: SimplePeer.Instance, localStream: MediaStream, callId: string) => void
  onReject: () => void
}

export default function IncomingCallModal({
  callerId,
  callerName,
  callType,
  callData,
  onAccept,
  onReject,
}: IncomingCallModalProps) {
  const [accepting, setAccepting] = useState(false)
  const [rejecting, setRejecting] = useState(false)

  const localStreamRef = useRef<MediaStream | null>(null)
  const peerRef = useRef<SimplePeer.Instance | null>(null)
  const socketRef = useRef(getSocket())

  const callId = callData?.dbCallId

  const cleanup = () => {
    stopStream(localStreamRef.current || undefined)
    localStreamRef.current = null
    peerRef.current?.destroy()
    peerRef.current = null
  }

  // caller cancelled
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return

    const handleRemoteEnd = () => {
      console.log("[IncomingCallModal] call-ended-remote (caller cancelled)")
      cleanup()
      onReject()
    }

    socket.on("call-ended-remote", handleRemoteEnd)
    return () => {
      socket.off("call-ended-remote", handleRemoteEnd)
    }
  }, [onReject])

  // ---- Encrypted ICE from remote (caller → callee) ----
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return

    const handleIceCandidate = (data: any) => {
      ;(async () => {
        const peer = peerRef.current
        if (!peer) return

        const isSignalLike = (v: any) =>
          v && typeof v === "object" && ("candidate" in v || "sdp" in v || "type" in v)

        let candidate: PeerSignalData | null = null

        // 1) Try encrypted ICE first
        if (data?.encryptedCandidate && data?.encryptedCandidateIv) {
          const res = await decryptJSONFromTransport(
            data.encryptedCandidate,
            data.encryptedCandidateIv,
          )

          if (res.success && res.value && typeof res.value === "object") {
            const v: any = res.value
            if (isSignalLike(v)) {
              candidate = v as PeerSignalData
            } else {
              console.warn(
                "[IncomingCallModal] Decrypted ICE payload shape unexpected, fallback to plain:",
                v,
              )
            }
          }
        }

        // 2) Fallback to legacy/plain ICE
        if (!candidate) {
          const plain = (data?.candidate ?? data) as any
          if (!isSignalLike(plain)) {
            console.warn(
              "[IncomingCallModal] ICE candidate event has no valid signal payload, ignoring:",
              data,
            )
            return
          }
          candidate = plain as PeerSignalData
        }

        try {
          peer.signal(candidate)
        } catch (err) {
          console.error(
            "[IncomingCallModal] error applying remote ICE candidate:",
            err,
            candidate,
          )
        }
      })()
    }

    socket.on("ice-candidate", handleIceCandidate)
    return () => {
      socket.off("ice-candidate", handleIceCandidate)
    }
  }, [])

  const resolveOffer = async (): Promise<PeerSignalData | null> => {
    const isSignalLike = (v: any) =>
      v && typeof v === "object" && "type" in v && "sdp" in v

    // 1) prefer plain offer if present
    if (callData.signal && isSignalLike(callData.signal)) {
      return callData.signal
    }

    // 2) otherwise decrypt encryptedSignal (if backend only sends encrypted)
    if (callData.encryptedSignal && callData.encryptedSignalIv) {
      try {
        const res = await decryptJSONFromTransport(
          callData.encryptedSignal,
          callData.encryptedSignalIv,
        )
        if (res.success && res.value && isSignalLike(res.value)) {
          return res.value as PeerSignalData
        }
        console.warn(
          "[IncomingCallModal] decrypted offer has unexpected shape:",
          res.value,
        )
      } catch (err) {
        console.error("[IncomingCallModal] error decrypting offer:", err)
      }
    }

    console.error("[IncomingCallModal] no usable offer (signal/encryptedSignal) in callData")
    return null
  }

  const handleAccept = async () => {
    if (!callId) return
    setAccepting(true)
    setRejecting(false)

    const socket = socketRef.current

    try {
      const offer = await resolveOffer()
      if (!offer) {
        setAccepting(false)
        return
      }

      // Always get audio + video
      const localStream = await getLocalStream(true, true)

      // If VOICE call, keep video track disabled initially
      if (callType === "voice") {
        localStream.getVideoTracks().forEach((t) => {
          t.enabled = false
        })
      }

      localStreamRef.current = localStream

      const peer = createPeerConnection(
        false, // callee
        localStream,
        (signal: PeerSignalData) => {
          if (!socket) return

          ;(async () => {
            try {
              if ((signal as any).type === "answer") {
                const encrypted = await encryptJSONForTransport(signal)

                socket.emit("call-answer", {
                  callerId,
                  answer: signal,
                  callId,
                  encryptedAnswer: encrypted.ciphertext,
                  encryptedAnswerIv: encrypted.iv,
                })
              } else {
                const encrypted = await encryptJSONForTransport(signal)

                socket.emit("ice-candidate", {
                  recipientId: callerId,
                  candidate: signal,
                  encryptedCandidate: encrypted.ciphertext,
                  encryptedCandidateIv: encrypted.iv,
                })
              }
            } catch (err) {
              console.error("[IncomingCallModal] error encrypting signaling data:", err)

              // Fallback: send unencrypted if something goes wrong
              if ((signal as any).type === "answer") {
                socket.emit("call-answer", {
                  callerId,
                  answer: signal,
                  callId,
                })
              } else {
                socket.emit("ice-candidate", {
                  recipientId: callerId,
                  candidate: signal,
                })
              }
            }
          })()
        },
        (remoteStream) => {
          console.log("[IncomingCallModal] remote stream (callee)", remoteStream)
        },
        (err) => {
          console.error("[IncomingCallModal] peer error", err)
        },
        () => {
          console.log("[IncomingCallModal] peer closed (callee)")
          cleanup()
        },
      )

      peerRef.current = peer
      peer.signal(offer) // apply caller's offer (plain or decrypted)

      onAccept(peer, localStream, callId)
    } catch (err) {
      console.error("[IncomingCallModal] error accepting call", err)
      cleanup()
    } finally {
      setAccepting(false)
    }
  }

  const handleReject = async () => {
    if (!callId) return
    setRejecting(true)
    setAccepting(false)

    const socket = socketRef.current
    try {
      socket?.emit("call-reject", {
        callerId,
        dbCallId: callId,
      })

      cleanup()
      onReject()
    } catch (err) {
      console.error("[IncomingCallModal] error rejecting call", err)
    } finally {
      setRejecting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-background p-6 shadow-xl border border-border">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl">
            {callerName?.[0]?.toUpperCase() || "📞"}
          </div>
          <div className="text-center">
            <p className="text-sm text-foreground/60 mb-1">
              Incoming {callType === "video" ? "video" : "voice"} call
            </p>
            <p className="text-lg font-semibold">{callerName}</p>
          </div>

          <div className="mt-4 flex gap-4">
            <button
              onClick={handleReject}
              disabled={accepting || rejecting}
              className="px-4 py-2 rounded-full bg-red-500 text-white font-medium shadow hover:bg-red-600 disabled:opacity-50"
            >
              {rejecting ? "Declining..." : "Decline"}
            </button>
            <button
              onClick={handleAccept}
              disabled={accepting || rejecting}
              className="px-4 py-2 rounded-full bg-green-500 text-white font-medium shadow hover:bg-green-600 disabled:opacity-50"
            >
              {accepting ? "Connecting..." : "Accept"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
