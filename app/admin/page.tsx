"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { AlertCircle } from "lucide-react"
import AdminOverview from "@/components/admin/admin-overview"
import UserManagement from "@/components/admin/user-management"
import AdminManagement from "@/components/admin/admin-management"
import AuditLogs from "@/components/admin/audit-logs"
import ActivityMonitor from "@/components/admin/activity-monitor"
import RoleManagement from "@/components/admin/role-management"
import AdminAppeals from "@/components/admin/admin-appeals"
import { useToast } from "@/hooks/use-toast"

interface AdminData {
  message: string
  admin: {
    id: string
    name: string
    email: string
    role: string
  }
  stats: {
    totalUsers: number
    adminUsers: number
    onlineUsers: number
    totalMessages: number
    totalCalls: number
    newUsersThisWeek: number
    newUsersToday: number
    recentMessages: number
  }
}

interface RoleInfo {
  user: {
    id: string
    email: string
    name: string
    role: string
    isAdmin: boolean
    isActive: boolean
  }
  accessLevel: {
    canAccessAdmin: boolean
    canManageAdmins: boolean
    canManageUsers: boolean
    canViewLogs: boolean
    canDeleteLogs: boolean
    canManageSettings: boolean
    canManageContent: boolean
  }
  canAccessAdmin: boolean
}

export default function AdminDashboard() {
  const router = useRouter()
  const { toast } = useToast()
  const [adminData, setAdminData] = useState<AdminData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState("overview")
  const [roleInfo, setRoleInfo] = useState<RoleInfo | null>(null)
  const [showDebug, setShowDebug] = useState(false)
  const [disconnectWarning, setDisconnectWarning] = useState(false)

  useEffect(() => {
    console.log("[v0] Admin dashboard mounted")
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          console.log("[v0] No token found, redirecting to login")
          router.push("/auth/login")
          return
        }

        console.log("[v0] Verifying user role...")
        const roleResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (roleResponse.ok) {
          const roleData = await roleResponse.json()
          console.log("[v0] Role verification result:", roleData)
          setRoleInfo(roleData)

          if (!roleData.canAccessAdmin) {
            console.log("[v0] User role does not have admin access:", roleData.user.role)

            // Redirect to role-specific dashboard
            if (roleData.user.role === "support_staff") {
              router.push("/support")
              return
            } else if (roleData.user.role === "moderator") {
              router.push("/moderator")
              return
            }

            setError(
              `Access denied. Your role is "${roleData.user.role}" but admin access requires "admin" or "super_admin" role.`,
            )
            setTimeout(() => router.push("/chat"), 3000)
            return
          }
        }

        console.log("[v0] Fetching admin dashboard data...")
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          if (response.status === 403) {
            console.log("[v0] Access denied - not an admin")
            setError("Access denied. You do not have admin privileges.")
            setTimeout(() => router.push("/chat"), 2000)
            return
          }
          throw new Error("Failed to fetch admin data")
        }

        const data = await response.json()
        console.log("[v0] Admin data loaded:", data)
        setAdminData(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading admin dashboard")
        console.error("[v0] Admin dashboard error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchAdminData()

    const handleOnline = () => {
      console.log("[v0] Admin network online")
      setDisconnectWarning(false)
    }

    const handleOffline = () => {
      console.log("[v0] Admin network offline - showing warning")
      setDisconnectWarning(true)
      toast({
        title: "Connection Lost",
        description: "Network connection lost. You will be logged out for security.",
        variant: "destructive",
      })
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [router, toast])

  const handleSecureLogout = () => {
    console.log("[v0] Admin initiating manual logout")
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    sessionStorage.clear()
    router.push("/auth/login")
  }

  const getRoleBadge = (role: string) => {
    const roleStyles: Record<string, { bg: string; text: string }> = {
      super_admin: { bg: "bg-red-500/10", text: "text-red-700" },
      admin: { bg: "bg-blue-500/10", text: "text-blue-700" },
      moderator: { bg: "bg-purple-500/10", text: "text-purple-700" },
      support_staff: { bg: "bg-green-500/10", text: "text-green-700" },
      user: { bg: "bg-gray-500/10", text: "text-gray-700" },
    }
    const style = roleStyles[role] || roleStyles.user
    return <Badge className={`${style.bg} ${style.text} border-0`}>{role.replace(/_/g, " ").toUpperCase()}</Badge>
  }

  return (
    <div className="min-h-screen bg-background">
      {disconnectWarning && (
        <div className="bg-destructive/10 border-b border-destructive/50 p-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-destructive">Network connection lost</p>
              <p className="text-xs text-destructive/70">You will be automatically logged out for security</p>
            </div>
          </div>
        </div>
      )}

      <div className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-sm text-foreground/60 mt-1">
                Welcome, {adminData?.admin.name} ({getRoleBadge(adminData?.admin.role || "user")})
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowDebug(!showDebug)} variant="outline" size="sm" className="text-xs">
                {showDebug ? "Hide Debug" : "Show Debug"}
              </Button>
              <Button onClick={handleSecureLogout} variant="outline">
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {showDebug && roleInfo && (
        <div className="bg-muted/50 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
              <div>
                <p className="text-foreground/60">Email</p>
                <p className="font-mono text-foreground text-xs">{roleInfo.user.email}</p>
              </div>
              <div>
                <p className="text-foreground/60">Role</p>
                <p className="font-mono text-foreground capitalize">{roleInfo.user.role}</p>
              </div>
              <div>
                <p className="text-foreground/60">Can Manage Admins</p>
                <p className="font-mono text-foreground">{roleInfo.accessLevel.canManageAdmins ? "Yes" : "No"}</p>
              </div>
              <div>
                <p className="text-foreground/60">Can Manage Users</p>
                <p className="font-mono text-foreground">{roleInfo.accessLevel.canManageUsers ? "Yes" : "No"}</p>
              </div>
              <div>
                <p className="text-foreground/60">Account Active</p>
                <p className="font-mono text-foreground">{roleInfo.user.isActive ? "Yes" : "No"}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6 mb-8">
  <TabsTrigger value="overview">Overview</TabsTrigger>
  <TabsTrigger value="users">Users</TabsTrigger>
  {roleInfo?.accessLevel.canManageAdmins && <TabsTrigger value="admins">Admins</TabsTrigger>}
  <TabsTrigger value="roles">Roles</TabsTrigger>
  <TabsTrigger value="activity">Activity</TabsTrigger>
  <TabsTrigger value="logs">Audit Logs</TabsTrigger>
  
  {/* Show Appeals only for "admin" role */}
  {roleInfo?.user.role === "admin" && <TabsTrigger value="appeals">Appeals</TabsTrigger>}
</TabsList>

          <TabsContent value="overview" className="space-y-6">
            <AdminOverview stats={adminData?.stats} />
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <UserManagement />
          </TabsContent>

          {roleInfo?.accessLevel.canManageAdmins && (
            <TabsContent value="admins" className="space-y-6">
              <AdminManagement />
            </TabsContent>
          )}

          <TabsContent value="roles" className="space-y-6">
            <RoleManagement />
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <ActivityMonitor />
          </TabsContent>

          <TabsContent value="logs" className="space-y-6">
            <AuditLogs />
          </TabsContent>

          <TabsContent value="appeals" className="space-y-6">
            {" "}
            <AdminAppeals />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
