// components/chat/call-detail-panel.tsx
"use client"

import React from "react"
import Image from "next/image"
import { formatDurationToHHMMSS } from "@/lib/duration"
import { CallHistoryItem, mapDisplay } from "./call-history-list"

interface CallDetailPanelProps {
  call: CallHistoryItem
  onBack?: () => void
  onMessage?: (userId: string) => void
  onCall?: (userId: string, callType: "voice" | "video") => void
}
// Helper component for displaying a detail row
const DetailRow = ({
  label,
  value,
  valueClass = "font-semibold",
  icon = null,
  monospace = false,
}: {
  label: string
  value: string
  valueClass?: string
  icon?: React.ReactNode
  monospace?: boolean
}) => (
  <div className="flex justify-between items-center text-foreground">
    <span className="text-foreground/60">{label}</span>
    <div className="flex items-center gap-2">
      {icon}
      <span className={`${valueClass} ${monospace ? "font-mono" : ""}`}>{value}</span>
    </div>
  </div>
)

export default function CallDetailPanel({
  call,
  onBack,
  onMessage,
  onCall,
}: CallDetailPanelProps) {
  // use mapDisplay to get status text + class
  const displayInfo = mapDisplay(call)
  const userFriendlyStatus = displayInfo.text
  const statusTextColorClass = `${displayInfo.className} font-medium`

  const CallTypeIcon =
    call.callType === "video" ? (
      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
        />
      </svg>
    ) : (
      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.128a11.042 11.042 0 005.474 5.474l1.128-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
        />
      </svg>
    )

  return (
    // 👇 Fill all available width/height of the right column (no fixed 1/3 here)
    <div className="w-full h-full flex flex-col p-4 bg-card border-l border-border">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border flex-shrink-0">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-secondary/10 rounded-full transition text-foreground"
            title="Close details"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        <h2 className="text-xl font-bold truncate">Call details</h2>
      </div>

      <div className="flex-1 overflow-y-auto pt-6 space-y-6">
        {/* Contact info */}
        <div className="flex flex-col items-center text-center pb-4 border-b border-border">
          <p className="text-2xl font-bold text-foreground">{call.otherUser.name}</p>
          <p className="text-sm text-foreground/60">
            {call.otherUser.phoneNumber || "Phone number unavailable"}
          </p>
        </div>

        {/* Call details */}
        <div className="space-y-4">
          <DetailRow
            label="Type"
            value={call.callType === "voice" ? "Voice call" : "Video call"}
            icon={CallTypeIcon}
          />
          <DetailRow label="Status" value={userFriendlyStatus} valueClass={statusTextColorClass} />
          <DetailRow label="Direction" value={call.direction} />
          <DetailRow
            label="Date & time"
            value={new Date(call.startTime).toLocaleString([], {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          />
          <DetailRow
            label="Duration"
            value={call.duration > 0 ? formatDurationToHHMMSS(call.duration) : "—"}
            monospace
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-around p-4 bg-background border-t border-border mt-auto flex-shrink-0">
        {/* Message */}
        <button
          onClick={() => onMessage?.(call.otherUser._id)}
          className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-secondary/10 transition text-primary font-medium"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.787-1.16M3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          Message
        </button>

        {/* Call back */}
        <button
          onClick={() => onCall?.(call.otherUser._id, call.callType)}
          className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-secondary/10 transition text-primary font-medium"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.128a11.042 11.042 0 005.474 5.474l1.128-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
            />
          </svg>
          Call back
        </button>
      </div>
    </div>
  )
}
