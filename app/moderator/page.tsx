"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AlertCircle, Flag, Shield, MessageSquare, History } from "lucide-react"

interface Reporter {
  name: string
  email: string
}

interface FlaggedItem {
  _id: string
  messageId: string
  reason: string
  description: string
  status: string
  reporterId: Reporter
  createdAt: string
  contentType: string
  messageContent: string
  reportedUserId?: {
    name: string
    email: string
    phoneNumber?: string
  }
  action?: string
  actionNotes?: string
  resolvedAt?: string
  moderatorId?: {
    name: string
  }
}

interface Stats {
  flaggedContent: number
  activeReports: number
  warnings: number
}

export default function ModeratorDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [stats, setStats] = useState<Stats>({ flaggedContent: 0, activeReports: 0, warnings: 0 })
  const [flaggedItems, setFlaggedItems] = useState<FlaggedItem[]>([])
  const [actionHistory, setActionHistory] = useState<FlaggedItem[]>([])
  const [activeTab, setActiveTab] = useState("pending")
  const [historyPage, setHistoryPage] = useState(1)
  const [actionMap, setActionMap] = useState<{ [key: string]: string }>({})
  const [notesMap, setNotesMap] = useState<{ [key: string]: string }>({})
  const [loadingActions, setLoadingActions] = useState<{ [key: string]: boolean }>({})

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useEffect(() => {
    if (activeTab === "history") {
      fetchActionHistory()
    }
  }, [activeTab, historyPage])

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/auth/login")
        return
      }

      const roleResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      const roleData = await roleResponse.json()
      if (!["moderator", "admin", "super_admin"].includes(roleData.user?.role)) {
        setError("Access denied. Moderator access required.")
        setTimeout(() => router.push("/chat"), 3000)
        return
      }

      const statsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        console.log("[v0] Dashboard stats received:", statsData.stats)
        setStats(statsData.stats || { flaggedContent: 0, activeReports: 0, warnings: 0 })
      }

      const flaggedResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/moderator/flagged-content?status=pending&limit=50`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      if (flaggedResponse.ok) {
        const flaggedData = await flaggedResponse.json()
        setFlaggedItems(flaggedData.flagged || [])
      } else {
        throw new Error("Failed to fetch flagged content")
      }
    } catch (err) {
      console.error("[v0] Moderator dashboard error:", err)
      setError(err instanceof Error ? err.message : "Error loading moderator dashboard")
    } finally {
      setLoading(false)
    }
  }

  const fetchActionHistory = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) return

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/moderator/action-history?page=${historyPage}&limit=20`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      if (response.ok) {
        const data = await response.json()
        setActionHistory(data.history || [])
      }
    } catch (err) {
      console.error("[v0] Error fetching action history:", err)
    }
  }

  const handleReviewContent = async (itemId: string) => {
    const action = actionMap[itemId]
    const notes = notesMap[itemId]

    if (!action) {
      alert("Please select an action")
      return
    }

    setLoadingActions((prev) => ({ ...prev, [itemId]: true }))
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/review/${itemId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          actionNotes: notes || "",
        }),
      })

      if (response.ok) {
        setFlaggedItems((prev) => prev.filter((item) => item._id !== itemId))
        setActionMap((prev) => {
          const newMap = { ...prev }
          delete newMap[itemId]
          return newMap
        })
        setNotesMap((prev) => {
          const newMap = { ...prev }
          delete newMap[itemId]
          return newMap
        })

        const token = localStorage.getItem("token")
        const statsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (statsResponse.ok) {
          const statsData = await statsResponse.json()
          setStats(statsData.stats)
        }

        if (activeTab === "history") {
          fetchActionHistory()
        }
      } else {
        alert("Failed to submit review")
      }
    } catch (err) {
      console.error("[v0] Error reviewing content:", err)
      alert("Error submitting review")
    } finally {
      setLoadingActions((prev) => ({ ...prev, [itemId]: false }))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-foreground/60">Loading moderator dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-foreground/70">{error}</p>
            <Button onClick={() => router.push("/chat")} className="w-full">
              Return to Chat
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <Shield className="w-8 h-8" />
                Moderator Dashboard
              </h1>
              <Badge className="bg-purple-500/20 text-purple-700 border-purple-200 mt-2">Moderator</Badge>
            </div>
            <Button
              onClick={() => {
                localStorage.removeItem("token")
                localStorage.removeItem("user")
                router.push("/auth/login")
              }}
              variant="outline"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Pending Reviews</p>
                  <p className="text-3xl font-bold text-foreground">{stats.flaggedContent}</p>
                </div>
                <Flag className="w-8 h-8 text-destructive opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Resolved Actions</p>
                  <p className="text-3xl font-bold text-foreground">{stats.activeReports}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-orange-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Active Warnings</p>
                  <p className="text-3xl font-bold text-foreground">{stats.warnings}</p>
                </div>
                <Shield className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Pending Review
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" />
              Action History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Pending Content Review ({flaggedItems.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {flaggedItems.length === 0 ? (
                  <div className="text-center py-12">
                    <Flag className="w-12 h-12 mx-auto mb-4 text-foreground/30" />
                    <p className="text-foreground/60">No flagged content pending review</p>
                    <p className="text-sm text-foreground/40 mt-2">All content is safe and reviewed</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {flaggedItems.map((item) => (
                      <div
                        key={item._id}
                        className="p-4 bg-secondary/10 rounded-lg border border-border hover:bg-secondary/20 transition"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <Badge className="mb-2 bg-destructive/20 text-destructive border-destructive/30">
                              {item.reason}
                            </Badge>
                            <div className="bg-background/50 border border-border rounded p-3 mb-2">
                              <p className="text-xs text-foreground/50 mb-1 font-medium">Flagged Message Content:</p>
                              <p className="text-sm text-foreground break-words">
                                {item.messageContent || "No message content available"}
                              </p>
                            </div>
                            <p className="text-sm text-foreground/70 mb-2">
                              <span className="font-medium">Reporter notes:</span>{" "}
                              {item.description || "No notes provided"}
                            </p>
                            <p className="text-xs text-foreground/50">
                              Reported by: <span className="font-medium">{item.reporterId?.name || "Unknown"}</span> (
                              {item.reporterId?.email || "N/A"})
                            </p>
                            {item.reportedUserId && (
                              <p className="text-xs text-foreground/50 mt-1">
                                Against:{" "}
                                <span className="font-medium text-destructive">{item.reportedUserId.name}</span> (
                                {item.reportedUserId.email || item.reportedUserId.phoneNumber || "N/A"})
                              </p>
                            )}
                            <p className="text-xs text-foreground/40 mt-1">
                              {new Date(item.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            {item.status}
                          </Badge>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-border">
                          <label className="block text-sm font-medium text-foreground">
                            Action to take (Policy: 3 warnings = auto-deactivate)
                          </label>
                          <select
                            value={actionMap[item._id] || ""}
                            onChange={(e) => setActionMap((prev) => ({ ...prev, [item._id]: e.target.value }))}
                            className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="">Select action</option>
                            <option value="warning">Issue Warning (3 = Account Deactivation)</option>
                            <option value="suspended">Suspend User (7 days)</option>
                            <option value="deleted">Delete Content Only</option>
                            <option value="none">No Action Needed</option>
                          </select>

                          <label className="block text-sm font-medium text-foreground">Moderator notes</label>
                          <textarea
                            value={notesMap[item._id] || ""}
                            onChange={(e) => setNotesMap((prev) => ({ ...prev, [item._id]: e.target.value }))}
                            placeholder="Document your moderation decision and reasoning..."
                            className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground text-sm placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                            rows={2}
                          />

                          <Button
                            onClick={() => handleReviewContent(item._id)}
                            disabled={!actionMap[item._id] || loadingActions[item._id]}
                            className="w-full"
                          >
                            {loadingActions[item._id] ? "Submitting..." : "Submit Review"}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Moderation Action History
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {actionHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="w-12 h-12 mx-auto mb-4 text-foreground/30" />
                    <p className="text-foreground/60">No action history available</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {actionHistory.map((item) => (
                      <div key={item._id} className="p-4 bg-secondary/5 rounded-lg border border-border">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className="bg-blue-500/20 text-blue-700 border-blue-200">{item.reason}</Badge>
                              <Badge className="bg-green-500/20 text-green-700 border-green-200">{item.action}</Badge>
                            </div>
                            <p className="text-sm text-foreground/70 mb-1">
                              <span className="font-medium">Against:</span> {item.reportedUserId?.name || "Unknown"} (
                              {item.reportedUserId?.email || "N/A"})
                            </p>
                            <p className="text-sm text-foreground/70 mb-1">
                              <span className="font-medium">Reporter:</span> {item.reporterId?.name || "Unknown"}
                            </p>
                            <p className="text-sm text-foreground/70 mb-2">
                              <span className="font-medium">Moderator:</span> {item.moderatorId?.name || "Unknown"}
                            </p>
                            {item.actionNotes && (
                              <div className="bg-background/50 border border-border rounded p-2 mb-2">
                                <p className="text-xs text-foreground/50 font-medium mb-1">Moderator Notes:</p>
                                <p className="text-sm text-foreground">{item.actionNotes}</p>
                              </div>
                            )}
                            <p className="text-xs text-foreground/40">
  Resolved: {item.resolvedAt && new Date(item.resolvedAt).toLocaleString()}
</p>

                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="flex gap-2 justify-center mt-4">
                      <Button
                        variant="outline"
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        disabled={historyPage === 1}
                      >
                        Previous
                      </Button>
                      <Button variant="outline" onClick={() => setHistoryPage((p) => p + 1)}>
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
