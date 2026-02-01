"use client"

import React, { useEffect, useMemo, useState } from "react"

export interface CallHistoryItem {
  _id: string
  callType: "voice" | "video"
  startTime: string
  duration: number
  status:
    | "initiated"
    | "ringing"
    | "accepted"
    | "rejected"
    | "ended"
    | "missed"
    | "unanswered"
  direction: "Outgoing" | "Incoming"
  otherUser: {
    _id: string
    name: string
    profilePicture?: string
    phoneNumber?: string
  }
}

interface RawUser {
  _id?: string
  name?: string
  profilePicture?: string
  phoneNumber?: string
}

interface RawCallFromApi {
  _id: string
  callType: "voice" | "video"
  status: CallHistoryItem["status"]
  duration: number
  startTime: string
  acceptedTime?: string | null
  endTime?: string | null
  callerId: RawUser | null
  recipientId: RawUser | null
}

interface CallHistoryListProps {
  title?: string
  onSelectCall: (call: CallHistoryItem) => void
  /** Optional: show history only with this peer (1:1) */
  peerId?: string
  /** Optional: when this changes, we re-fetch (e.g. dbCallId from chat-window) */
  reloadToken?: string | null
}

/**
 * Helper used by CallDetailPanel for user-friendly status text + color.
 */
export function mapDisplay(call: CallHistoryItem) {
  const missed =
    call.status === "missed" ||
    call.status === "unanswered" ||
    (call.status !== "accepted" && call.duration === 0)

  if (missed) {
    return {
      text: "Missed",
      className: "text-red-500",
    }
  }

  if (call.status === "rejected") {
    return {
      text: "Rejected",
      className: "text-red-500",
    }
  }

  if (call.status === "accepted" || call.status === "ended") {
    return {
      text: "Completed",
      className: "text-emerald-500",
    }
  }

  if (call.status === "initiated" || call.status === "ringing") {
    return {
      text: call.direction === "Outgoing" ? "Outgoing call" : "Incoming call",
      className: "text-amber-500",
    }
  }

  const text = call.status.charAt(0).toUpperCase() + call.status.slice(1)
  return { text, className: "text-foreground/80" }
}

// ✅ Base URL is just host (no /api at the end)
const apiBase =
  (typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")) ||
  "http://localhost:5000"

// Helper to always prefix with /api
const apiFetch = async (path: string, options: RequestInit = {}) => {
  return fetch(`${apiBase}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  })
}

type ConfirmMode = "single" | "all"

interface ConfirmState {
  open: boolean
  mode: ConfirmMode
  targetId?: string
}

export default function CallHistoryList({
  title = "Call History",
  onSelectCall,
  peerId,
  reloadToken,
}: CallHistoryListProps) {
  const [calls, setCalls] = useState<CallHistoryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // new: soft UI confirm
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    mode: "single",
  })

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true)
        setError(null)

        const token =
          typeof window !== "undefined" ? localStorage.getItem("token") : null
        const userData =
          typeof window !== "undefined" ? localStorage.getItem("user") : null

        if (!token || !userData) {
          setError("Not authenticated")
          setLoading(false)
          return
        }

        const user = JSON.parse(userData)
        const myId: string | undefined = user._id || user.id
        if (!myId) {
          setError("User id not found")
          setLoading(false)
          return
        }

        // ✅ Correct paths: backend is mounted at /api/calls/...
        const path = peerId
          ? `/api/calls/history/${peerId}`
          : `/api/calls/history`

        const res = await apiFetch(path, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (res.status === 404) {
          setCalls([])
          setError("No call history found.")
          setLoading(false)
          return
        }

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || "Failed to fetch call history")
        }

        const raw: RawCallFromApi[] = await res.json()

        const mapped: CallHistoryItem[] = (raw || [])
          .filter((c) => !!c)
          .map((call) => {
            const caller = call.callerId
            const recipient = call.recipientId

            const callerIdStr = caller?._id ? String(caller._id) : ""
            const isCaller = callerIdStr && callerIdStr === String(myId)

            let other: RawUser | null = isCaller ? recipient : caller

            if (!other) {
              other = {
                _id: "unknown",
                name: "Unknown user",
              }
            }

            const direction: CallHistoryItem["direction"] = isCaller
              ? "Outgoing"
              : "Incoming"

            return {
              _id: call._id,
              callType: call.callType,
              startTime: call.startTime,
              duration: call.duration || 0,
              status: call.status,
              direction,
              otherUser: {
                _id: other._id || "unknown",
                name: other.name || "Unknown user",
                profilePicture: other.profilePicture,
                phoneNumber: other.phoneNumber,
              },
            }
          })

        setCalls(mapped)
      } catch (err: any) {
        console.error("[CallHistoryList] error:", err)
        setError(err.message || "Something went wrong")
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [peerId, reloadToken])

  // ---- Actual delete operations (no UI confirm here) ----

  const performDelete = async (callId: string) => {
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null
      if (!token) throw new Error("Not authenticated")

      const res = await apiFetch(`/api/calls/${callId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Failed to delete call")
      }

      setCalls((prev) => prev.filter((c) => c._id !== callId))
    } catch (err: any) {
      console.error("[CallHistoryList] delete error:", err)
      setError(err.message || "Failed to delete call")
    }
  }

  const performDeleteAll = async () => {
    try {
      setBulkDeleting(true)
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null
      if (!token) throw new Error("Not authenticated")

      const path = peerId
        ? `/api/calls/history/${peerId}`
        : `/api/calls/history`

      const res = await apiFetch(path, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Failed to delete call history")
      }

      setCalls([])
    } catch (err: any) {
      console.error("[CallHistoryList] bulk delete error:", err)
      setError(err.message || "Failed to delete call history")
    } finally {
      setBulkDeleting(false)
    }
  }

  // ---- Handlers that open the nice confirmation dialog ----

  const requestDeleteSingle = (
    e: React.MouseEvent<HTMLButtonElement>,
    callId: string,
  ) => {
    e.stopPropagation()
    setConfirmState({
      open: true,
      mode: "single",
      targetId: callId,
    })
  }

  const requestDeleteAll = () => {
    setConfirmState({
      open: true,
      mode: "all",
      targetId: undefined,
    })
  }

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, open: false, targetId: undefined }))
  }

  const confirmDelete = async () => {
    if (confirmState.mode === "single" && confirmState.targetId) {
      await performDelete(confirmState.targetId)
    } else if (confirmState.mode === "all") {
      await performDeleteAll()
    }
    closeConfirm()
  }

  // ---- Helpers for UI ----

  const formatDateHeader = (iso: string) => {
    const d = new Date(iso)
    const today = new Date()
    const yesterday = new Date()
    yesterday.setDate(today.getDate() - 1)

    const isSameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()

    if (isSameDay(d, today)) return "Today"
    if (isSameDay(d, yesterday)) return "Yesterday"
    return d.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  const formatTime = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0:00"
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, "0")}`
  }

  const grouped = useMemo(() => {
    const groups: { [label: string]: CallHistoryItem[] } = {}
    for (const call of calls) {
      const label = formatDateHeader(call.startTime)
      if (!groups[label]) groups[label] = []
      groups[label].push(call)
    }
    const sortedEntries = Object.entries(groups).sort(
      (a, b) =>
        new Date(b[1][0].startTime).getTime() -
        new Date(a[1][0].startTime).getTime(),
    )
    return sortedEntries
  }, [calls])

  const renderDirectionIcon = (call: CallHistoryItem) => {
    const missed =
      call.status === "missed" ||
      call.status === "unanswered" ||
      (call.status !== "accepted" && call.duration === 0)

    if (missed) {
      return (
        <span className="text-red-500" title="Missed call">
          ⮝
        </span>
      )
    }

    if (call.direction === "Outgoing") {
      return (
        <span className="text-emerald-500" title="Outgoing call">
          ↗
        </span>
      )
    }

    return (
      <span className="text-blue-500" title="Incoming call">
        ↙
      </span>
    )
  }

  const renderTypeIcon = (call: CallHistoryItem) => {
    return call.callType === "video" ? "📹" : "📞"
  }

  // ---- UI states ----

  if (loading && !calls.length) {
    return (
      <div className="p-4 text-sm text-foreground/60">
        Loading call history...
      </div>
    )
  }

  if (error && !calls.length) {
    return (
      <div className="p-4 text-sm text-red-500">
        {error}
      </div>
    )
  }

  if (!calls.length) {
    return (
      <div className="p-4 text-sm text-foreground/60">
        {title}
        <div className="mt-2 text-xs text-foreground/50">No calls yet.</div>
      </div>
    )
  }

  return (
    <div className="relative h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground truncate">
          {title}
        </h2>
        <div className="flex items-center gap-2 text-[11px] text-foreground/50">
          {loading && <span>Refreshing...</span>}
          {bulkDeleting && <span>Deleting...</span>}
          {calls.length > 0 && !bulkDeleting && (
            <button
              onClick={requestDeleteAll}
              className="p-1 rounded-full hover:bg-secondary/30 text-foreground/40 hover:text-red-500 transition"
              title={
                peerId
                  ? "Delete all calls with this contact"
                  : "Delete all call history"
              }
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 7h12M10 11v6m4-6v6M9 7V4h6v3"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Scroll area – thin & subtle scrollbar */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-foreground/10 scrollbar-track-transparent">
        {grouped.map(([dateLabel, items]) => (
          <div key={dateLabel}>
            <div className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wide text-foreground/50">
              {dateLabel}
            </div>
            {items.map((call) => {
              const missed =
                call.status === "missed" ||
                call.status === "unanswered" ||
                (call.status !== "accepted" && call.duration === 0)

              return (
                <button
                  key={call._id}
                  onClick={() => onSelectCall(call)}
                  className="w-full flex items-center gap-3 px-4 py-2 hover:bg-secondary/20 transition text-left"
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold overflow-hidden flex-shrink-0">
                    {call.otherUser.profilePicture ? (
                      <img
                        src={call.otherUser.profilePicture || "/placeholder.svg"}
                        alt={call.otherUser.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>
                        {call.otherUser.name?.[0]?.toUpperCase() || "U"}
                      </span>
                    )}
                  </div>

                  {/* Middle */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 text-sm font-medium text-foreground">
                      <span className="truncate">
                        {call.otherUser.name}
                      </span>
                      <span className="text-xs">
                        {renderDirectionIcon(call)}
                      </span>
                      <span className="text-xs">
                        {renderTypeIcon(call)}
                      </span>
                    </div>
                    <div className="text-[11px] text-foreground/60 flex items-center gap-2">
                      <span className={missed ? "text-red-500" : ""}>
                        {missed
                          ? "Missed"
                          : `Duration ${formatDuration(call.duration)}`}
                      </span>
                    </div>
                  </div>

                  {/* Right: time + delete */}
                  <div className="flex flex-col items-end text-[11px] text-foreground/60 gap-1">
                    <span>{formatTime(call.startTime)}</span>
                    <button
                      onClick={(e) => requestDeleteSingle(e, call._id)}
                      className="p-1 rounded-full hover:bg-secondary/30 text-foreground/40 hover:text-red-500 transition"
                      title="Delete this call"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 7h12M10 11v6m4-6v6M9 7V4h6v3"
                        />
                      </svg>
                    </button>
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* 💬 Soft confirmation dialog matching your UI */}
      {confirmState.open && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-xl bg-card border border-border shadow-lg p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-1 rounded-full bg-red-100 text-red-500 p-2">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 7h12M10 11v6m4-6v6M9 7V4h6v3"
                  />
                </svg>
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {confirmState.mode === "single"
                    ? "Delete this call?"
                    : peerId
                    ? "Delete all calls with this contact?"
                    : "Delete all call history?"}
                </h3>
                <p className="text-xs text-foreground/60">
                  This will remove the call log from your history. This action
                  cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={closeConfirm}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-foreground/80 hover:bg-secondary/20 transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-red-500 hover:bg-red-600 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
