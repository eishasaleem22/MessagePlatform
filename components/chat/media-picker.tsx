"use client"

import { useRef, useState } from "react"

interface MediaPickerProps {
  onMediaSelect: (file: File, type: "image" | "video" | "voice" | "document") => void
  disabled?: boolean
}

export default function MediaPicker({ onMediaSelect, disabled }: MediaPickerProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)

  const [isRecording, setIsRecording] = useState(false)
  const [recordDuration, setRecordDuration] = useState(0)
  const timerRef = useRef<number | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<BlobPart[]>([])

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false)
  const videoStreamRef = useRef<MediaStream | null>(null)
  const videoElementRef = useRef<HTMLVideoElement | null>(null)

  // Video recording
  const [isVideoRecording, setIsVideoRecording] = useState(false)
  const [videoRecordDuration, setVideoRecordDuration] = useState(0)
  const videoTimerRef = useRef<number | null>(null)
  const videoCanceledRef = useRef(false)
  const [videoChunks, setVideoChunks] = useState<BlobPart[]>([])

  // NEW: Photo preview state
  const [capturedPhoto, setCapturedPhoto] = useState<File | null>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)

  // 📸 Image
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onMediaSelect(file, "image")
  }

  // 🎥 Video
  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onMediaSelect(file, "video")
  }

  // 📄 Document
  const handleDocumentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onMediaSelect(file, "document")
  }

  // 🎙️ Voice recording
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (e) => audioChunksRef.current.push(e.data)
      mediaRecorder.onstop = () => stream.getTracks().forEach((track) => track.stop())

      mediaRecorder.start()
      setIsRecording(true)
      setRecordDuration(0)
      timerRef.current = window.setInterval(() => setRecordDuration(prev => prev + 1), 1000)
    } catch (error) {
      console.error("Error starting voice recording:", error)
      alert("Microphone access denied or unavailable.")
    }
  }

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setIsRecording(false)
      if (timerRef.current) clearInterval(timerRef.current)
      audioChunksRef.current = []
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current = null
      setRecordDuration(0)
    }
  }

  const sendVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setIsRecording(false)
      if (timerRef.current) clearInterval(timerRef.current)

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        const file = new File([blob], "voice-message.webm", { type: "audio/webm" })
        onMediaSelect(file, "voice")
        audioChunksRef.current = []
      }

      mediaRecorderRef.current.stop()
      mediaRecorderRef.current = null
      setRecordDuration(0)
    }
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0")
    const s = (seconds % 60).toString().padStart(2, "0")
    return `${m}:${s}`
  }

  // 📷 Open camera
  const openCamera = async () => {
    videoCanceledRef.current = false
    setCameraOpen(true)
    setCapturedPhoto(null)
    setPhotoPreviewUrl(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      videoStreamRef.current = stream
      if (videoElementRef.current) videoElementRef.current.srcObject = stream
    } catch (err) {
      console.error("Camera access denied:", err)
      alert("Camera access denied or unavailable.")
      setCameraOpen(false)
    }
  }

  const closeCamera = () => {
    videoCanceledRef.current = true
    stopVideoRecording(true)

    if (videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach(track => track.stop())
      videoStreamRef.current = null
    }

    setCameraOpen(false)
    setCapturedPhoto(null)
    setPhotoPreviewUrl(null)
  }

  // Capture photo
  const capturePhoto = () => {
    if (!videoElementRef.current) return
    const video = videoElementRef.current
    const canvas = document.createElement("canvas")
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "camera-capture.png", { type: "image/png" })
        setCapturedPhoto(file)
        setPhotoPreviewUrl(URL.createObjectURL(file))
      }
    })
  }

  // Send captured photo
  const sendCapturedPhoto = () => {
    if (capturedPhoto) {
      onMediaSelect(capturedPhoto, "image")
      // Cleanup and close camera modal
      closeCamera()
    }
  }

  // Re-capture photo
  const recapturePhoto = () => {
    if (!capturedPhoto) return
    const confirmDiscard = window.confirm("Do you want to discard the previous picture?")
    if (!confirmDiscard) return
    setCapturedPhoto(null)
    setPhotoPreviewUrl(null)
    // Reopen camera stream
    openCamera()
  }

  // 🎥 Start video recording
  const startVideoRecording = () => {
    if (!videoStreamRef.current) return

    videoCanceledRef.current = false

    const mediaRecorder = new MediaRecorder(videoStreamRef.current)
    mediaRecorderRef.current = mediaRecorder
    const chunks: BlobPart[] = []
    setVideoChunks(chunks)

    mediaRecorder.ondataavailable = e => chunks.push(e.data)

    mediaRecorder.onstop = () => {
      if (videoCanceledRef.current) {
        setIsVideoRecording(false)
        setVideoRecordDuration(0)
        if (videoTimerRef.current) clearInterval(videoTimerRef.current)
        return
      }

      const blob = new Blob(chunks, { type: "video/webm" })
      const file = new File([blob], "camera-video.webm", { type: "video/webm" })
      onMediaSelect(file, "video")

      setIsVideoRecording(false)
      setVideoRecordDuration(0)
      if (videoTimerRef.current) clearInterval(videoTimerRef.current)

      closeCamera()
    }

    mediaRecorder.start()
    setIsVideoRecording(true)
    setVideoRecordDuration(0)
    videoTimerRef.current = window.setInterval(() => setVideoRecordDuration(prev => prev + 1), 1000)
  }

  const stopVideoRecording = (forceStop = false) => {
    if (mediaRecorderRef.current && isVideoRecording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current = null
      setIsVideoRecording(false)
      if (videoTimerRef.current) clearInterval(videoTimerRef.current)
      if (forceStop) setVideoRecordDuration(0)
    }
  }

  return (
    <div className="flex gap-1 items-end relative">

      {/* Image */}
      <button
        onClick={() => imageInputRef.current?.click()}
        disabled={disabled}
        className="p-2 hover:bg-secondary/10 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
        </svg>
      </button>
      <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />

      {/* Video */}
      <button
        onClick={() => videoInputRef.current?.click()}
        disabled={disabled}
        className="p-2 hover:bg-secondary/10 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 10.5V7c0 .55-.45 1-1 1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
        </svg>
      </button>
      <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />

      {/* Document */}
      <button
        onClick={() => docInputRef.current?.click()}
        disabled={disabled}
        className="p-2 hover:bg-secondary/10 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M14 2H6a2 2 0 0 0-2 2v16c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V8l-6-6zM14 9V3.5L18.5 8H15a1 1 0 0 1-1-1z" />
        </svg>
      </button>
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt"
        onChange={handleDocumentSelect}
        className="hidden"
      />

      {/* Camera Button */}
      <button
        onClick={openCamera}
        disabled={disabled}
        className="p-2 hover:bg-secondary/10 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 5c-3.86 0-7 3.14-7 7s3.14 7 7 7 7-3.14 7-7-3.14-7-7-7zm0 12a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm9-12h-3.17l-1.84-2H9.01L7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V5z" />
        </svg>
      </button>

      {/* Camera Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="relative bg-white rounded-md p-2 flex flex-col items-center">
            {/* Show preview if captured, otherwise live video */}
            {photoPreviewUrl ? (
              <img
                src={photoPreviewUrl}
                className="w-96 h-64 object-contain rounded-md bg-black"
                alt="Captured preview"
              />
            ) : (
              <video
                ref={videoElementRef}
                autoPlay
                playsInline
                className="w-96 h-64 bg-black rounded-md"
              />
            )}

            {isVideoRecording && (
              <div className="mt-1 text-xs font-mono text-red-600">
                Recording: {formatTime(videoRecordDuration)}
              </div>
            )}

            <div className="flex justify-between mt-2 gap-2">
              {/* Photo preview buttons */}
              {photoPreviewUrl ? (
                <>
                  <button
                    onClick={sendCapturedPhoto}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                  >
                    Send
                  </button>
                  <button
                    onClick={recapturePhoto}
                    className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition"
                  >
                    Re-Capture
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={capturePhoto}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
                  >
                    Capture
                  </button>
                  {!isVideoRecording ? (
                    <button
                      onClick={startVideoRecording}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                    >
                      Record Video
                    </button>
                  ) : (
                    <button
                      onClick={() => stopVideoRecording(false)}
                      className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 transition"
                    >
                      Stop & Send
                    </button>
                  )}
                  <button
                    onClick={closeCamera}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
                  >
                    Close
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Voice Recording */}
      <div className="flex flex-col items-center relative">
        {isRecording && (
          <div className="flex items-center gap-2 absolute -top-10 bg-black/70 px-3 py-1 rounded-md">
            <span className="text-xs font-mono text-white">{formatTime(recordDuration)}</span>
            <button
              onClick={cancelVoiceRecording}
              className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition"
            >
              Cancel
            </button>
            <button
              onClick={sendVoiceRecording}
              className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 transition"
            >
              Send
            </button>
          </div>
        )}

        <button
          onClick={startVoiceRecording}
          disabled={disabled || isRecording}
          className="p-2 rounded-full transition hover:bg-secondary/10 text-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3s-3 1.34-3 3v6c0 1.66 1.34 3 3 3zm4-3c0 2.21-1.79 4-4 4s-4-1.79-4-4H6c0 3.31 2.69 6 6 6s6-2.69 6-6h-2zm-4 8c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
          </svg>
        </button>
      </div>
    </div>
  )
}


