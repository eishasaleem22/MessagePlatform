"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface ActivityData {
  dailyActivity: Array<{ _id: string; count: number }>
  topUsers: Array<{
    _id: string
    messageCount: number
    user: Array<{ name: string; email: string }>
  }>
}

export default function ActivityMonitor() {
  const [activity, setActivity] = useState<ActivityData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/activity?days=7`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (!response.ok) throw new Error("Failed to fetch activity")

        const data = await response.json()
        setActivity(data)
      } catch (error) {
        console.error("[v0] Error fetching activity:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchActivity()
  }, [])

  if (loading) {
    return (
      <div className="text-center py-8">
        <p className="text-foreground/60">Loading activity data...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Activity Monitor</h2>
        <p className="text-foreground/60">System activity and user engagement metrics</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Message Activity (Last 7 Days)</CardTitle>
          <CardDescription>Messages sent per day</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activity?.dailyActivity.map((day) => (
              <div key={day._id} className="flex items-center justify-between">
                <span className="text-sm text-foreground/70">{day._id}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          (day.count / Math.max(...(activity?.dailyActivity.map((d) => d.count) || [1]))) * 100,
                        )}%`,
                      }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-foreground w-12 text-right">{day.count}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top Active Users</CardTitle>
          <CardDescription>Users with most messages in last 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activity?.topUsers.map((user, index) => (
              <div key={user._id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{user.user[0]?.name || "Unknown"}</p>
                    <p className="text-xs text-foreground/60">{user.user[0]?.email || "N/A"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-foreground">{user.messageCount}</p>
                  <p className="text-xs text-foreground/60">messages</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
