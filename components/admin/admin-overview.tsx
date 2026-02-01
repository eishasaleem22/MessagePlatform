"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Shield, MessageSquare, Phone, TrendingUp, Clock } from "lucide-react"

interface Stats {
  totalUsers: number
  adminUsers: number
  onlineUsers: number
  totalMessages: number
  totalCalls: number
  newUsersThisWeek: number
  newUsersToday: number
  recentMessages: number
}

export default function AdminOverview({ stats }: { stats?: Stats }) {
  if (!stats) return null

  const statCards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Admin Users",
      value: stats.adminUsers,
      icon: Shield,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
    {
      title: "Online Users",
      value: stats.onlineUsers,
      icon: Clock,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    {
      title: "Total Messages",
      value: stats.totalMessages,
      icon: MessageSquare,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
    {
      title: "Total Calls",
      value: stats.totalCalls,
      icon: Phone,
      color: "text-pink-500",
      bgColor: "bg-pink-500/10",
    },
    {
      title: "New Users (Week)",
      value: stats.newUsersThisWeek,
      icon: TrendingUp,
      color: "text-cyan-500",
      bgColor: "bg-cyan-500/10",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Dashboard Overview</h2>
        <p className="text-foreground/60">Real-time system statistics and metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-foreground/70">{stat.title}</CardTitle>
                  <div className={`${stat.bgColor} p-2 rounded-lg`}>
                    <Icon className={`w-4 h-4 ${stat.color}`} />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{stat.value}</div>
                <p className="text-xs text-foreground/50 mt-1">
                  {stat.title === "New Users (Week)" ? "Last 7 days" : "Total"}
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Health</CardTitle>
          <CardDescription>Current system status and performance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <div>
                <p className="text-sm font-medium text-foreground">Database Status</p>
                <p className="text-xs text-foreground/60">Connected</p>
              </div>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>

            <div className="flex items-center justify-between p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <div>
                <p className="text-sm font-medium text-foreground">API Status</p>
                <p className="text-xs text-foreground/60">Operational</p>
              </div>
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>

            <div className="flex items-center justify-between p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <div>
                <p className="text-sm font-medium text-foreground">Active Sessions</p>
                <p className="text-xs text-foreground/60">{stats.onlineUsers} users online</p>
              </div>
              <div className="text-lg font-bold text-blue-500">{stats.onlineUsers}</div>
            </div>

            <div className="flex items-center justify-between p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
              <div>
                <p className="text-sm font-medium text-foreground">Admin Count</p>
                <p className="text-xs text-foreground/60">Authorized admins</p>
              </div>
              <div className="text-lg font-bold text-purple-500">{stats.adminUsers}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security Information</CardTitle>
          <CardDescription>Important security guidelines</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-3">
            <div className="w-1 bg-blue-500 rounded-full"></div>
            <div>
              <p className="text-sm font-medium text-foreground">JWT Token Protection</p>
              <p className="text-xs text-foreground/60">All admin actions are protected by JWT authentication</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-1 bg-green-500 rounded-full"></div>
            <div>
              <p className="text-sm font-medium text-foreground">Audit Logging</p>
              <p className="text-xs text-foreground/60">All admin actions are logged with IP and user agent</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-1 bg-purple-500 rounded-full"></div>
            <div>
              <p className="text-sm font-medium text-foreground">Role-Based Access</p>
              <p className="text-xs text-foreground/60">Only verified admins can access this dashboard</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
