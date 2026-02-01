"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CheckCircle, XCircle, Clock } from "lucide-react"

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
  reviewNotes?: string
  adminApprovalNotes?: string
  status: "approved_by_support" | "approved_by_admin" | "rejected"
  createdAt: string
  reviewedAt?: string
  reviewedBy?: {
    _id: string
    name: string
    email: string
  }
  approvedByAdmin?: {
    _id: string
    name: string
    email: string
  }
  approvedByAdminAt?: string
}

export default function AdminAppeals() {
  const [loading, setLoading] = useState(true)
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null)
  const [adminNotes, setAdminNotes] = useState("")
  const [processing, setProcessing] = useState(false)
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
  })
  const [currentStatus, setCurrentStatus] = useState<"approved_by_support" | "approved_by_admin" | "rejected">(
    "approved_by_support",
  )

  useEffect(() => {
    fetchAppeals("approved_by_support")
  }, [])

  const fetchAppeals = async (status: string) => {
    try {
      setLoading(true)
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
      console.error("[v0] Error fetching appeals:", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/appeal-stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setStats({
          pending: data.stats?.pending || 0,
          approved: data.stats?.approved || 0,
          rejected: data.stats?.rejected || 0,
        })
      }
    } catch (err) {
      console.error("[v0] Error fetching stats:", err)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const handleApproveAppeal = async () => {
    if (!selectedAppeal) return

    setProcessing(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/approve-appeal/${selectedAppeal._id}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ adminNotes }),
        },
      )

      if (response.ok) {
        setAdminNotes("")
        setSelectedAppeal(null)
        fetchAppeals(currentStatus)
        fetchStats()
      }
    } catch (err) {
      console.error("[v0] Error approving appeal:", err)
    } finally {
      setProcessing(false)
    }
  }

  const handleRejectAppeal = async () => {
    if (!selectedAppeal) return

    setProcessing(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/reject-appeal/${selectedAppeal._id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ adminNotes }),
      })

      if (response.ok) {
        setAdminNotes("")
        setSelectedAppeal(null)
        fetchAppeals(currentStatus)
        fetchStats()
      }
    } catch (err) {
      console.error("[v0] Error rejecting appeal:", err)
    } finally {
      setProcessing(false)
    }
  }

  const handleTabChange = (status: string) => {
    setCurrentStatus(status as any)
    fetchAppeals(status)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved_by_support":
        return <Clock className="h-4 w-4 text-yellow-500" />
      case "approved_by_admin":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return null
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "approved_by_support":
        return "Awaiting Admin Review"
      case "approved_by_admin":
        return "Approved & Activated"
      case "rejected":
        return "Rejected"
      default:
        return status
    }
  }

  if (loading && appeals.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 mb-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-foreground/60">Loading appeals...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground/60">Awaiting Admin Review</p>
                <p className="text-3xl font-bold text-foreground">{stats.pending}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground/60">Approved & Activated</p>
                <p className="text-3xl font-bold text-foreground">{stats.approved}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-foreground/60">Rejected</p>
                <p className="text-3xl font-bold text-foreground">{stats.rejected}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Appeals List */}
      <Card>
        <CardHeader>
          <CardTitle>Account Deactivation Appeals</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={currentStatus} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="approved_by_support">
                Pending <span className="ml-2 text-xs">{stats.pending}</span>
              </TabsTrigger>
              <TabsTrigger value="approved_by_admin">
                Approved <span className="ml-2 text-xs">{stats.approved}</span>
              </TabsTrigger>
              <TabsTrigger value="rejected">
                Rejected <span className="ml-2 text-xs">{stats.rejected}</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value={currentStatus} className="space-y-3 mt-4">
              {appeals.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-foreground/60">No appeals in this category</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {appeals.map((appeal) => (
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
                        <Badge variant="outline" className="gap-1">
                          {getStatusIcon(appeal.status)}
                          {getStatusLabel(appeal.status)}
                        </Badge>
                      </div>

                      {/* Support Staff Review Notes */}
                      {appeal.reviewNotes && (
                        <div className="mb-3 p-3 bg-blue-500/10 rounded-lg border border-blue-200">
                          <p className="text-xs font-semibold text-blue-700 mb-1">
                            Support Staff Review ({appeal.reviewedBy?.name}):
                          </p>
                          <p className="text-sm text-blue-700">{appeal.reviewNotes}</p>
                        </div>
                      )}

                      {/* Admin Approval Info */}
                      {appeal.approvedByAdmin && (
                        <div className="mb-3 p-3 bg-purple-500/10 rounded-lg border border-purple-200">
                          <p className="text-xs font-semibold text-purple-700 mb-1">
                            Admin Decision by {appeal.approvedByAdmin.name}:
                          </p>
                          <p className="text-sm text-purple-700">{appeal.adminApprovalNotes}</p>
                          <p className="text-xs text-purple-600 mt-1">
                            {new Date(appeal.approvedByAdminAt).toLocaleString()}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-foreground/60">Reason</p>
                          <p className="font-medium text-foreground">{appeal.reason}</p>
                        </div>
                        <div>
                          <p className="text-foreground/60">Warnings</p>
                          <p className="font-medium text-foreground">{appeal.userId.warningCount}</p>
                        </div>
                      </div>

                      <p className="text-xs text-muted-foreground mt-2">
                        Submitted: {new Date(appeal.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Modal */}
      {selectedAppeal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-96 overflow-y-auto">
            <CardHeader>
              <CardTitle>
                {currentStatus === "approved_by_support"
                  ? "Review & Decide on Appeal"
                  : `Appeal ${getStatusLabel(selectedAppeal.status)}`}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* User Information */}
              <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">User Name</p>
                  <p className="text-sm text-foreground">{selectedAppeal.userId.name}</p>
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
                  <p className="text-sm font-medium text-muted-foreground">Warnings</p>
                  <p className="text-sm text-foreground">{selectedAppeal.userId.warningCount}</p>
                </div>
              </div>

              {/* Appeal Reason & Description */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Appeal Reason</p>
                  <p className="text-sm text-foreground font-medium">{selectedAppeal.reason}</p>
                </div>

                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">User's Appeal Details</p>
                  <div className="bg-muted p-3 rounded-lg max-h-24 overflow-y-auto">
                    <p className="text-sm text-foreground">{selectedAppeal.description}</p>
                  </div>
                </div>

                {/* Support Staff Review Notes */}
                {selectedAppeal.reviewNotes && (
                  <div className="bg-blue-500/10 p-3 rounded-lg border border-blue-200">
                    <p className="text-xs font-semibold text-blue-700 mb-2">
                      Support Staff's Review ({selectedAppeal.reviewedBy?.name}):
                    </p>
                    <p className="text-sm text-blue-700">{selectedAppeal.reviewNotes}</p>
                  </div>
                )}

                {/* Admin Decision Info */}
                {selectedAppeal.approvedByAdmin && (
                  <div className="bg-purple-500/10 p-3 rounded-lg border border-purple-200">
                    <p className="text-xs font-semibold text-purple-700 mb-2">
                      Admin Decision by {selectedAppeal.approvedByAdmin.name}:
                    </p>
                    <p className="text-sm text-purple-700">{selectedAppeal.adminApprovalNotes}</p>
                    <p className="text-xs text-purple-600 mt-1">
                      {new Date(selectedAppeal.approvedByAdminAt).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>

              {/* Admin Decision */}
              {currentStatus === "approved_by_support" && (
                <>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Your Admin Decision Notes</p>
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add your decision notes (approval reason or rejection reason)..."
                      className="min-h-20"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedAppeal(null)}
                      disabled={processing}
                      className="flex-1"
                    >
                      Close
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleRejectAppeal}
                      disabled={processing}
                      className="gap-2 flex-1"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject Appeal
                    </Button>
                    <Button onClick={handleApproveAppeal} disabled={processing} className="gap-2 flex-1">
                      <CheckCircle className="w-4 h-4" />
                      Approve & Activate
                    </Button>
                  </div>
                </>
              )}

              {/* Close Button for Other Statuses */}
              {currentStatus !== "approved_by_support" && (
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
  )
}
