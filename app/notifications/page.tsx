"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Bell, Shield } from "lucide-react"

interface Notification {
  _id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  relatedWarningId?: {
    _id: string
    reason: string
    severity: string
  }
}

export default function NotificationsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [error, setError] = useState("")

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/auth/login")
        return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications || [])
      } else {
        throw new Error("Failed to fetch notifications")
      }
    } catch (err) {
      console.error("[v0] Fetch notifications error:", err)
      setError(err instanceof Error ? err.message : "Error loading notifications")
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      const token = localStorage.getItem("token")
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/notifications/${notificationId}/read`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })

      setNotifications((prev) =>
        prev.map((notif) => (notif._id === notificationId ? { ...notif, isRead: true } : notif)),
      )
    } catch (err) {
      console.error("[v0] Mark as read error:", err)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertCircle className="w-5 h-5 text-yellow-500" />
      case "suspended":
        return <Shield className="w-5 h-5 text-red-500" />
      case "account_deactivated":
        return <AlertCircle className="w-5 h-5 text-destructive" />
      default:
        return <Bell className="w-5 h-5 text-blue-500" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-foreground/60">Loading notifications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
              <Bell className="w-8 h-8" />
              Notifications
            </h1>
            <Button variant="outline" onClick={() => router.push("/chat")}>
              Back to Chat
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {notifications.length === 0 ? (
          <Card>
            <CardContent className="pt-12 text-center pb-12">
              <Bell className="w-12 h-12 mx-auto mb-4 text-foreground/30" />
              <p className="text-foreground/60">No notifications yet</p>
              <p className="text-sm text-foreground/40 mt-2">All clear - keep following the community guidelines!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {notifications.map((notif) => (
              <Card
                key={notif._id}
                className={`cursor-pointer transition ${!notif.isRead ? "border-primary/50 bg-primary/5" : ""}`}
                onClick={() => !notif.isRead && markAsRead(notif._id)}
              >
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 mt-0.5">{getNotificationIcon(notif.type)}</div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-foreground">{notif.title}</h3>
                        {!notif.isRead && <Badge className="bg-primary">New</Badge>}
                      </div>
                      <p className="text-sm text-foreground/70 mb-3">{notif.message}</p>

                      {notif.relatedWarningId && (
                        <div className="bg-secondary/10 border border-border rounded p-2 mb-3 text-xs">
                          <p className="text-foreground/60">
                            <span className="font-medium">Reason:</span> {notif.relatedWarningId.reason}
                          </p>
                          <p className="text-foreground/60">
                            <span className="font-medium">Severity:</span>
                            <Badge className="ml-2 text-xs" variant="outline">
                              {notif.relatedWarningId.severity}
                            </Badge>
                          </p>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <p className="text-xs text-foreground/40">{new Date(notif.createdAt).toLocaleString()}</p>

                        {notif.type === "account_deactivated" && (
                          <Button size="sm" variant="outline" className="text-xs bg-transparent">
                            Submit Appeal
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
