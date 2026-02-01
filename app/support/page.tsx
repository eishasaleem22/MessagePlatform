"use client"

import { useEffect, useState } from "react"
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { HelpCircle, Users, MessageSquare, XCircle, Clock, AlertCircle, CheckCircle } from 'lucide-react'

interface UserAccount {
  id: string
  name: string
  email: string
  phoneNumber: string
  isActive: boolean
  createdAt: string
}

interface Appeal {
  _id: string
  userId: {
    _id: string
    name: string
    email: string
    phoneNumber: string
    warningCount: number
  }
  approvedByAdmin?: {
    name: string
  }
  reason: string
  description: string
  status: "pending" | "approved_by_support" | "approved_by_admin" | "rejected"
  createdAt: string
  reviewedAt?: string
  reviewNotes?: string
  approvedByAdminAt?: string
}

export default function SupportDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [users, setUsers] = useState<UserAccount[]>([])
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [allAppeals, setAllAppeals] = useState<Appeal[]>([])
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    pendingRecoveries: 0,
    totalAppeals: 0,
    pendingAppeals: 0,
  })
  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null)
  const [reviewNotes, setReviewNotes] = useState("")
  const [reviewing, setReviewing] = useState(false)
  const [currentAppealStatus, setCurrentAppealStatus] = useState<
    "pending" | "approved_by_support" | "approved_by_admin" | "rejected"
  >("pending")

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          router.push("/auth/login")
          return
        }

        // Verify role
        const roleResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        const roleData = await roleResponse.json()
        if (!["support_staff", "admin", "super_admin"].includes(roleData.user.role)) {
          setError("Access denied. This dashboard is for support staff only.")
          setTimeout(() => router.push("/chat"), 3000)
          return
        }

        try {
          const usersResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/users-list`, {
            headers: { Authorization: `Bearer ${token}` },
          })

          console.log("[v0] Users response status:", usersResponse.status)

          if (usersResponse.ok) {
            const data = await usersResponse.json()
            console.log("[v0] Users data:", data)

            if (data.users && Array.isArray(data.users)) {
              setUsers(data.users)
              setStats((prev) => ({
                ...prev,
                totalUsers: data.stats?.totalUsers || 0,
                activeUsers: data.stats?.activeUsers || 0,
              }))
            }
          } else {
            console.error("[v0] Failed to fetch users:", usersResponse.statusText)
          }
        } catch (usersError) {
          console.error("[v0] Users fetch error:", usersError)
        }

        try {
          const appealsStatsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/appeal-stats`, {
            headers: { Authorization: `Bearer ${token}` },
          })

          console.log("[v0] Appeals stats response status:", appealsStatsResponse.status)

          if (appealsStatsResponse.ok) {
            const appealsData = await appealsStatsResponse.json()
            console.log("[v0] Appeals stats data:", appealsData)

            if (appealsData.stats) {
              const pending = appealsData.stats.pending || 0
              const awaiting = appealsData.stats.awaiting || 0
              const approved = appealsData.stats.approved || 0
              const rejected = appealsData.stats.rejected || 0
              const total = pending + awaiting + approved + rejected

              setStats((prev) => ({
                ...prev,
                totalAppeals: total,
                pendingAppeals: pending,
              }))
            }
          } else {
            console.error("[v0] Failed to fetch appeal stats:", appealsStatsResponse.statusText)
          }
        } catch (statsError) {
          console.error("[v0] Appeal stats fetch error:", statsError)
        }

        const appealsResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/moderator/account-appeals?limit=100`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        )

        if (appealsResponse.ok) {
          const appealsPageData = await appealsResponse.json()
          const allAppealsData = appealsPageData.appeals || []
          setAllAppeals(Array.isArray(allAppealsData) ? allAppealsData : [])
          setAppeals(
            Array.isArray(allAppealsData)
              ? allAppealsData.filter((a) => a.status === "pending")
              : []
          )
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading support dashboard")
        console.error("[v0] Support dashboard error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  const fetchAppealsByStatus = async (status: string) => {
    try {
      const filtered = allAppeals.filter((a) => a.status === status)
      setAppeals(filtered)
    } catch (err) {
      console.error("Error filtering appeals:", err)
    }
  }

  const handleReviewAppeal = async (appealId: string, action: "approved_by_support" | "rejected") => {
    setReviewing(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/review-appeal/${appealId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          reviewNotes: reviewNotes || "",
        }),
      })

      if (response.ok) {
        setReviewNotes("")
        setSelectedAppeal(null)
        const updatedAppeals = allAppeals.map((appeal) =>
          appeal._id === appealId ? { ...appeal, status: action } : appeal,
        )
        setAllAppeals(updatedAppeals)
        setAppeals(updatedAppeals.filter((a) => a.status === currentAppealStatus))
        // Refresh stats
        const statsToken = localStorage.getItem("token")
        const statsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/moderator/appeal-stats`, {
          headers: { Authorization: `Bearer ${statsToken}` },
        })
        if (statsResponse.ok) {
          const statsData = await statsResponse.json()
          setStats((prev) => ({
            ...prev,
            totalAppeals: statsData.stats.total,
            pendingAppeals: statsData.stats.pending,
          }))
        }
      }
    } catch (err) {
      console.error("Error reviewing appeal:", err)
    } finally {
      setReviewing(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />
      case "approved_by_support":
        return <AlertCircle className="h-4 w-4 text-blue-500" />
      case "approved_by_admin":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-foreground/60">Loading support dashboard...</p>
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
      {/* Header */}
      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <HelpCircle className="w-8 h-8" />
                Support Dashboard
              </h1>
              <Badge className="bg-green-500/20 text-green-700 border-green-200 mt-2">Support Staff</Badge>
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

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Total Users</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalUsers}</p>
                </div>
                <Users className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Active Users</p>
                  <p className="text-3xl font-bold text-foreground">{stats.activeUsers}</p>
                </div>
                <MessageSquare className="w-8 h-8 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Total Appeals</p>
                  <p className="text-3xl font-bold text-foreground">{stats.totalAppeals}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-yellow-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Pending Appeals</p>
                  <p className="text-3xl font-bold text-foreground">{stats.pendingAppeals}</p>
                </div>
                <Clock className="w-8 h-8 text-orange-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Permissions</p>
                  <p className="text-sm font-semibold text-foreground">View, Help, Appeals</p>
                </div>
                <HelpCircle className="w-8 h-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users List */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>User Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-foreground/60">No users found</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border"
                  >
                    <div>
                      <p className="font-medium text-foreground">{user.name}</p>
                      <p className="text-sm text-foreground/60">{user.email}</p>
                    </div>
                    <Badge variant={user.isActive ? "default" : "outline"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Deactivation Appeals</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs
              value={currentAppealStatus}
              onValueChange={(val) => {
                setCurrentAppealStatus(val as any)
                fetchAppealsByStatus(val)
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="pending">
                  Pending {allAppeals.filter((a) => a.status === "pending").length}
                </TabsTrigger>
                <TabsTrigger value="approved_by_support">
                  Awaiting Admin {allAppeals.filter((a) => a.status === "approved_by_support").length}
                </TabsTrigger>
                <TabsTrigger value="approved_by_admin">
                  Approved (Activated) {allAppeals.filter((a) => a.status === "approved_by_admin").length}
                </TabsTrigger>
                <TabsTrigger value="rejected">
                  Rejected {allAppeals.filter((a) => a.status === "rejected").length}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending" className="space-y-3 mt-4">
                {allAppeals.filter((a) => a.status === "pending").length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-foreground/60">No pending appeals</p>
                  </div>
                ) : (
                  allAppeals
                    .filter((a) => a.status === "pending")
                    .map((appeal) => (
                      <div
                        key={appeal._id}
                        className="p-4 bg-muted rounded-lg border border-border cursor-pointer hover:bg-muted/80 transition"
                        onClick={() => setSelectedAppeal(appeal)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{appeal.userId.name}</p>
                            <p className="text-sm text-foreground/60">{appeal.userId.phoneNumber}</p>
                          </div>
                          <Badge variant="outline" className="gap-1">
                            {getStatusIcon(appeal.status)}
                            Pending
                          </Badge>
                        </div>
                        <p className="text-sm text-foreground mb-2">
                          <span className="font-semibold">Reason:</span> {appeal.reason}
                        </p>
                        <p className="text-sm text-foreground/80 line-clamp-2 mb-2">{appeal.description}</p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Warnings: {appeal.userId.warningCount}</span>
                          <span>{new Date(appeal.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                )}
              </TabsContent>

              <TabsContent value="approved_by_support" className="space-y-3 mt-4">
                {allAppeals.filter((a) => a.status === "approved_by_support").length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-foreground/60">No appeals awaiting admin review</p>
                  </div>
                ) : (
                  allAppeals
                    .filter((a) => a.status === "approved_by_support")
                    .map((appeal) => (
                      <div
                        key={appeal._id}
                        className="p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 cursor-pointer hover:bg-blue-50/70 transition"
                        onClick={() => setSelectedAppeal(appeal)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{appeal.userId.name}</p>
                            <p className="text-sm text-foreground/60">{appeal.userId.phoneNumber}</p>
                          </div>
                          <Badge className="bg-blue-500/20 text-blue-700 border-blue-200 gap-1">
                            {getStatusIcon(appeal.status)}
                            Awaiting Admin
                          </Badge>
                        </div>
                        <div className="bg-blue-100/50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-2 rounded mb-2">
                          <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Your Approval Notes:</p>
                          <p className="text-xs text-blue-600 dark:text-blue-400">{appeal.reviewNotes || "No notes"}</p>
                        </div>
                        <p className="text-sm text-foreground mb-2">
                          <span className="font-semibold">Reason:</span> {appeal.reason}
                        </p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Warnings: {appeal.userId.warningCount}</span>
                          <span>{new Date(appeal.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                )}
              </TabsContent>

              <TabsContent value="approved_by_admin" className="space-y-3 mt-4">
                {allAppeals.filter((a) => a.status === "approved_by_admin").length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-foreground/60">No activated appeals yet</p>
                  </div>
                ) : (
                  allAppeals
                    .filter((a) => a.status === "approved_by_admin")
                    .map((appeal) => (
                      <div
                        key={appeal._id}
                        className="p-4 bg-green-50/50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800 cursor-pointer hover:bg-green-50/70 transition"
                        onClick={() => setSelectedAppeal(appeal)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{appeal.userId.name}</p>
                            <p className="text-sm text-foreground/60">{appeal.userId.phoneNumber}</p>
                          </div>
                          <Badge className="bg-green-500/20 text-green-700 border-green-200 gap-1">✓ Activated</Badge>
                        </div>
                        <div className="bg-blue-100/50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-2 rounded mb-2">
                          <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Your Approval:</p>
                          <p className="text-xs text-blue-600 dark:text-blue-400">{appeal.reviewNotes || "Approved"}</p>
                        </div>
                        {appeal.approvedByAdmin && (
                          <div className="bg-green-100/50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 p-2 rounded mb-2">
                            <p className="text-xs font-semibold text-green-700 dark:text-green-300">Admin Approval:</p>
                            <p className="text-xs text-green-600 dark:text-green-400">
                              ✓ Approved by {appeal.approvedByAdmin.name}
                            </p>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Warnings: {appeal.userId.warningCount}</span>
                          <span>{new Date(appeal.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                )}
              </TabsContent>

              <TabsContent value="rejected" className="space-y-3 mt-4">
                {allAppeals.filter((a) => a.status === "rejected").length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-foreground/60">No rejected appeals</p>
                  </div>
                ) : (
                  allAppeals
                    .filter((a) => a.status === "rejected")
                    .map((appeal) => (
                      <div
                        key={appeal._id}
                        className="p-4 bg-red-50/50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800 cursor-pointer hover:bg-red-50/70 transition"
                        onClick={() => setSelectedAppeal(appeal)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-medium text-foreground">{appeal.userId.name}</p>
                            <p className="text-sm text-foreground/60">{appeal.userId.phoneNumber}</p>
                          </div>
                          <Badge className="bg-red-500/20 text-red-700 border-red-200 gap-1">
                            {getStatusIcon(appeal.status)}
                            Rejected
                          </Badge>
                        </div>
                        <div className="bg-red-100/50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-2 rounded mb-2">
                          <p className="text-xs font-semibold text-red-700 dark:text-red-300">Rejection Reason:</p>
                          <p className="text-xs text-red-600 dark:text-red-400">
                            {appeal.reviewNotes || "No reason provided"}
                          </p>
                        </div>
                        <p className="text-sm text-foreground mb-2">
                          <span className="font-semibold">Original Reason:</span> {appeal.reason}
                        </p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Warnings: {appeal.userId.warningCount}</span>
                          <span>{new Date(appeal.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="mt-8 p-4 bg-blue-500/10 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-700">
            <span className="font-semibold">Support Staff Permissions:</span> You can view user accounts, help with
            account recovery, verify OTPs, and review account deactivation appeals.
          </p>
        </div>

        {selectedAppeal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-2xl max-h-96 overflow-y-auto">
              <CardHeader>
                <CardTitle>Review Appeal - {selectedAppeal.userId.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Phone</p>
                    <p className="text-sm text-foreground">{selectedAppeal.userId.phoneNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Email</p>
                    <p className="text-sm text-foreground">{selectedAppeal.userId.email}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Reason</p>
                    <p className="text-sm text-foreground">{selectedAppeal.reason}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Warnings</p>
                    <p className="text-sm text-foreground">{selectedAppeal.userId.warningCount}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Appeal Details</p>
                  <div className="bg-muted p-3 rounded-lg max-h-24 overflow-y-auto">
                    <p className="text-sm text-foreground">{selectedAppeal.description}</p>
                  </div>
                </div>

                {selectedAppeal.reviewNotes && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Previous Review Notes</p>
                    <div className="bg-muted p-3 rounded-lg">
                      <p className="text-sm text-foreground">{selectedAppeal.reviewNotes}</p>
                    </div>
                  </div>
                )}

                {!["pending"].includes(selectedAppeal.status) && (
                  <>
                    {selectedAppeal.status === "approved_by_support" && (
                      <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg mb-4">
                        <p className="text-sm font-semibold text-yellow-800">⏳ Awaiting Admin Decision</p>
                        <p className="text-xs text-yellow-700 mt-1">
                          Your approval has been sent to admin for final review
                        </p>
                      </div>
                    )}

                    {selectedAppeal.status === "approved_by_admin" && (
                      <div className="bg-green-50 border border-green-200 p-3 rounded-lg mb-4">
                        <p className="text-sm font-semibold text-green-800">✓ Approved & Activated by Admin</p>
                        <p className="text-xs text-green-700 mt-1">
                          {selectedAppeal.approvedByAdmin && `Approved by ${selectedAppeal.approvedByAdmin.name}`}
                        </p>
                        {selectedAppeal.approvedByAdminAt && (
                          <p className="text-xs text-green-600 mt-1">
                            {new Date(selectedAppeal.approvedByAdminAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {selectedAppeal.status === "rejected" && (
                      <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4">
                        <p className="text-sm font-semibold text-red-800">✗ Rejected</p>
                        <p className="text-xs text-red-700 mt-1">This appeal was rejected during review</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setSelectedAppeal(null)} className="w-full">
                        Close
                      </Button>
                    </div>
                  </>
                )}

                {["pending"].includes(selectedAppeal.status) && (
                  <>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Review Notes</p>
                      <Textarea
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Add your review notes..."
                        className="min-h-20"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setSelectedAppeal(null)} disabled={reviewing}>
                        Close
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => handleReviewAppeal(selectedAppeal._id, "rejected")}
                        disabled={reviewing}
                      >
                        Reject
                      </Button>
                      <Button
                        onClick={() => handleReviewAppeal(selectedAppeal._id, "approved_by_support")}
                        disabled={reviewing}
                      >
                        Approve (Send to Admin)
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
