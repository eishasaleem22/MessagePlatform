"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { CheckCircle, XCircle, Shield } from "lucide-react"

interface Appeal {
  _id: string
  userId: {
    _id: string
    name: string
    email: string
    phoneNumber: string
    warningCount: number
  }
  reason: string
  description: string
  status: "approved_by_support" | "rejected" | "approved_by_admin"
  createdAt: string
  reviewedAt?: string
  reviewNotes?: string
  reviewedBy?: {
    name: string
    email: string
  }
}

export default function AdminAppealsDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [stats, setStats] = useState({
    awaitingApproval: 0,
    approved: 0,
    rejected: 0,
  })
  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null)
  const [adminNotes, setAdminNotes] = useState("")
  const [reviewing, setReviewing] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<"approved_by_support" | "approved_by_admin" | "rejected">(
    "approved_by_support",
  )

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          router.push("/auth/login")
          return
        }

        // Verify admin role
        const roleResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/verify`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (!roleResponse.ok) {
          setError("Access denied. Admin only.")
          setTimeout(() => router.push("/chat"), 3000)
          return
        }

        // Fetch appeals awaiting admin approval
        const appealsResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/admin/account-appeals?status=approved_by_support&limit=20`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        )

        if (appealsResponse.ok) {
          const data = await appealsResponse.json()
          setAppeals(data.appeals || [])
          setStats((prev) => ({
            ...prev,
            awaitingApproval: data.appeals?.length || 0,
          }))
        }
      } catch (err) {
        console.error("[v0] Admin appeals dashboard error:", err)
        setError(err instanceof Error ? err.message : "Error loading dashboard")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  const fetchAppealsByStatus = async (status: string) => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/account-appeals?status=${status}&limit=20`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      if (response.ok) {
        const data = await response.json()
        setAppeals(data.appeals || [])
      }
    } catch (err) {
      console.error("Error fetching appeals:", err)
    }
  }

  const handleApproveAppeal = async (appealId: string) => {
    setReviewing(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/approve-appeal/${appealId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminNotes: adminNotes || "",
        }),
      })

      if (response.ok) {
        setAdminNotes("")
        setSelectedAppeal(null)
        fetchAppealsByStatus("approved_by_support")
      } else {
        const error = await response.json()
        alert("Error: " + error.error)
      }
    } catch (err) {
      console.error("Error approving appeal:", err)
      alert("Error approving appeal")
    } finally {
      setReviewing(false)
    }
  }

  const handleRejectAppeal = async (appealId: string) => {
    setReviewing(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/reject-appeal/${appealId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminNotes: adminNotes || "",
        }),
      })

      if (response.ok) {
        setAdminNotes("")
        setSelectedAppeal(null)
        fetchAppealsByStatus("approved_by_support")
      } else {
        const error = await response.json()
        alert("Error: " + error.error)
      }
    } catch (err) {
      console.error("Error rejecting appeal:", err)
      alert("Error rejecting appeal")
    } finally {
      setReviewing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-foreground/60">Loading admin appeals dashboard...</p>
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
                <Shield className="w-8 h-8" />
                Admin Appeals Review
              </h1>
              <Badge className="bg-purple-500/20 text-purple-700 border-purple-200 mt-2">
                Final Approval Authority
              </Badge>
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
        {/* Info Banner */}
        <div className="p-4 bg-purple-500/10 rounded-lg border border-purple-200 mb-8">
          <p className="text-sm text-purple-700">
            <span className="font-semibold">Admin Role:</span> You are reviewing appeals that have been approved by
            support staff. Your approval will activate user accounts.
          </p>
        </div>

        {/* Tabs */}
        <Card>
          <CardHeader>
            <CardTitle>Appeals Requiring Admin Review</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs
              value={currentStatus}
              onValueChange={(val) => {
                setCurrentStatus(val as any)
                fetchAppealsByStatus(val)
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="approved_by_support">
                  Awaiting Approval{" "}
                  <span className="ml-1 text-xs bg-orange-500 px-2 py-0.5 rounded-full text-white">
                    {stats.awaitingApproval}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="approved_by_admin">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
              </TabsList>

              <TabsContent value={currentStatus} className="space-y-3 mt-4">
                {appeals.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-foreground/60">No appeals in this category</p>
                  </div>
                ) : (
                  appeals.map((appeal) => (
                    <div
                      key={appeal._id}
                      className="p-4 bg-muted rounded-lg border border-border cursor-pointer hover:bg-muted/80 transition"
                      onClick={() => setSelectedAppeal(appeal)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{appeal.userId.name}</p>
                          <p className="text-sm text-foreground/60">{appeal.userId.email}</p>
                        </div>
                        <Badge variant="outline">
                          {appeal.status === "approved_by_support" && "Awaiting Admin"}
                          {appeal.status === "approved_by_admin" && "Approved"}
                          {appeal.status === "rejected" && "Rejected"}
                        </Badge>
                      </div>

                      {appeal.reviewedBy && (
                        <p className="text-xs text-foreground/50 mb-2">
                          Reviewed by: <span className="font-semibold">{appeal.reviewedBy.name}</span>
                        </p>
                      )}

                      <p className="text-sm text-foreground mb-2 line-clamp-2">{appeal.description}</p>

                      {appeal.reviewNotes && (
                        <div className="bg-blue-500/10 p-2 rounded mb-2 border border-blue-200">
                          <p className="text-xs text-blue-700 font-semibold">Support Notes:</p>
                          <p className="text-xs text-blue-600 line-clamp-2">{appeal.reviewNotes}</p>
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
            </Tabs>
          </CardContent>
        </Card>

        {selectedAppeal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
              <CardHeader className="sticky top-0 bg-card border-b">
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Final Review - {selectedAppeal.userId.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {/* User Info */}
                <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Name</p>
                    <p className="text-sm text-foreground font-semibold">{selectedAppeal.userId.name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Email</p>
                    <p className="text-sm text-foreground">{selectedAppeal.userId.email}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Phone</p>
                    <p className="text-sm text-foreground">{selectedAppeal.userId.phoneNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Warning Count</p>
                    <p className="text-sm text-foreground font-semibold">{selectedAppeal.userId.warningCount}</p>
                  </div>
                </div>

                {/* Appeal Details */}
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Appeal Reason</p>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-sm text-foreground font-semibold">{selectedAppeal.reason}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">User's Detailed Appeal</p>
                  <div className="bg-muted p-3 rounded-lg max-h-24 overflow-y-auto">
                    <p className="text-sm text-foreground">{selectedAppeal.description}</p>
                  </div>
                </div>

                {/* Support Staff Review */}
                {selectedAppeal.reviewNotes && (
                  <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-2">Support Staff Review:</p>
                    <p className="text-sm text-blue-600 dark:text-blue-400 mb-2">{selectedAppeal.reviewNotes}</p>
                    <p className="text-xs text-blue-500 dark:text-blue-400">
                      By: {selectedAppeal.reviewedBy?.name} on{" "}
                      {new Date(selectedAppeal.reviewedAt || "").toLocaleDateString()}
                    </p>
                  </div>
                )}

                {/* Admin Notes Input (Only for pending status) */}
                {selectedAppeal.status === "approved_by_support" && (
                  <>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Your Admin Notes (Optional)</p>
                      <Textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Add approval conditions, warnings, or other notes..."
                        className="min-h-20"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => setSelectedAppeal(null)} disabled={reviewing}>
                        Close
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => handleRejectAppeal(selectedAppeal._id)}
                        disabled={reviewing}
                        className="flex-1"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                      <Button
                        onClick={() => handleApproveAppeal(selectedAppeal._id)}
                        disabled={reviewing}
                        className="flex-1"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approve & Activate
                      </Button>
                    </div>
                  </>
                )}

                {selectedAppeal.status !== "approved_by_support" && (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setSelectedAppeal(null)} className="w-full">
                      Close
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
