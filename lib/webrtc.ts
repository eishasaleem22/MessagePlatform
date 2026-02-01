
// lib/webrtc.ts
"use client"

import SimplePeer, { SignalData } from "simple-peer"

export type PeerSignalData = SignalData

/**
 * Hum hamesha audio + video dono mangwate hain.
 * Voice call ke case me video track baad me disable kar denge (UI side pe).
 *
 * NOTE: WebRTC media (audio/video) is already end-to-end encrypted at the
 * browser level using DTLS-SRTP. On top of that, we now also encrypt/decrypt
 * signaling messages at the app layer in the call components.
 */
export async function getLocalStream(
  audioEnabled: boolean = true,
  videoEnabled: boolean = true,
): Promise<MediaStream> {
  if (!audioEnabled) {
    throw new Error("getLocalStream: audio must be enabled for calls")
  }

  try {
    const constraints: MediaStreamConstraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: videoEnabled
        ? {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }
        : {
            // voice call ke liye bhi stream structure same rakhne ko
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
    }

    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    console.log("[webrtc] Got local stream", stream)

    // audio tracks pe extra constraints
    const audioTracks = stream.getAudioTracks()
    await Promise.all(
      audioTracks.map(async (track) => {
        try {
          await track.applyConstraints({
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          } as MediaTrackConstraints)
        } catch (e) {
          console.warn("[webrtc] Could not apply extra audio constraints:", e)
        }
      }),
    )

    return stream
  } catch (err) {
    console.error("[webrtc] Error getting local stream:", err)
    throw err
  }
}

export function createPeerConnection(
  initiator: boolean,
  localStream: MediaStream,
  onSignal: (signal: PeerSignalData) => void,
  onRemoteStream: (remoteStream: MediaStream) => void,
  onError?: (err: any) => void,
  onClose?: () => void,
): SimplePeer.Instance {
  const peer = new SimplePeer({
    initiator,
    trickle: true,
    stream: localStream,
  })

  peer.on("signal", (signal: PeerSignalData) => {
    console.log("[webrtc] peer signal", signal)
    onSignal(signal)
  })

  peer.on("stream", (remoteStream: MediaStream) => {
    console.log("[webrtc] remote stream received", remoteStream)
    onRemoteStream(remoteStream)
  })

  peer.on("error", (err) => {
    console.error("[webrtc] peer error", err)
    onError?.(err)
  })

  peer.on("close", () => {
    console.log("[webrtc] peer closed")
    onClose?.()
  })

  return peer
}

export function stopStream(stream: MediaStream | null | undefined) {
  if (!stream) return
  stream.getTracks().forEach((t) => {
    try {
      t.stop()
    } catch (e) {
      console.warn("[webrtc] Error stopping media track:", e)
    }
  })
}
