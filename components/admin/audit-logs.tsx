"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface AuditLog {
  _id: string
  adminId: { name: string; email: string }
  action: string
  targetUserId?: { name: string; email: string }
  details: string
  ipAddress: string
  createdAt: string
}

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [loadedAll, setLoadedAll] = useState(false)

  const fetchAllLogs = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem("token")
      
      // Get total count first
      const countResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/audit-logs?page=1&limit=1`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      
      if (!countResponse.ok) throw new Error("Failed to fetch log count")
      
      const countData = await countResponse.json()
      const totalLogs = countData.pagination.total
      setTotal(totalLogs)
      
      // Fetch all logs with a large limit
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/audit-logs?page=1&limit=${Math.max(totalLogs, 1000)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch logs")

      const data = await response.json()
      setLogs(data.logs || [])
      setLoadedAll(true)
    } catch (error) {
      console.error("[v0] Error fetching logs:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllLogs()
  }, [])

  const getActionBadgeColor = (action: string) => {
    const colors: Record<string, string> = {
      user_deactivated: "bg-yellow-500/20 text-yellow-700 border-yellow-500/30",
      user_activated: "bg-green-500/20 text-green-700 border-green-500/30",
      user_deleted: "bg-red-500/20 text-red-700 border-red-500/30",
      admin_added: "bg-purple-500/20 text-purple-700 border-purple-500/30",
      admin_removed: "bg-orange-500/20 text-orange-700 border-orange-500/30",
      dashboard_accessed: "bg-blue-500/20 text-blue-700 border-blue-500/30",
      role_assigned: "bg-indigo-500/20 text-indigo-700 border-indigo-500/30",
    }
    return colors[action] || "bg-gray-500/20 text-gray-700 border-gray-500/30"
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Audit Logs</h2>
        <p className="text-foreground/60">Track all admin actions and system changes</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Admin Activity Log</CardTitle>
          <CardDescription>All administrative actions are logged for security - Showing {logs.length} of {total} logs</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">Loading all logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">No logs found</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto">
              {logs.map((log) => (
                <div key={log._id} className="p-4 bg-muted rounded-lg border border-border">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-foreground">{log.adminId.name}</p>
                      <p className="text-sm text-foreground/60">{log.adminId.email}</p>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-md text-xs font-medium border ${getActionBadgeColor(log.action)}`}
                    >
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </div>
                  {log.details && (
                    <p className="text-sm text-foreground/70 mb-2">
                      {log.details}
                      {log.action === "role_assigned" && log.targetUserId && (
                        <span className="block text-xs text-foreground/60 mt-1">
                          Target User: {log.targetUserId.name} ({log.targetUserId.email})
                        </span>
                      )}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs text-foreground/50">
                    <span>IP: {log.ipAddress}</span>
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}