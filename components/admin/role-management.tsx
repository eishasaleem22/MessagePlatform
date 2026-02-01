"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Shield, Users } from 'lucide-react'
import SensitiveOperation2FAModal from "./sensitive-operation-2fa-modal"

interface User {
  id: string
  name: string
  email: string
  phoneNumber: string
  role: string
  isActive: boolean
  createdAt: string
}

interface RoleStats {
  _id: string
  count: number
}

const roleColors: Record<string, string> = {
  super_admin: "bg-red-500/20 text-red-700 border-red-200",
  admin: "bg-blue-500/20 text-blue-700 border-blue-200",
  moderator: "bg-purple-500/20 text-purple-700 border-purple-200",
  support_staff: "bg-green-500/20 text-green-700 border-green-200",
  user: "bg-gray-500/20 text-gray-700 border-gray-200",
}

const roleDescriptions: Record<string, string> = {
  super_admin: "Full system access, can manage all admins and settings, view/delete logs",
  admin: "Manage users and content, view logs, cannot manage other admins",
  moderator: "Review flagged content, manage community, issue warnings",
  support_staff: "Read-only access, help with account recovery and OTP verification",
  user: "Regular user access",
}

const rolePermissions: Record<string, string[]> = {
  super_admin: ["Add/Remove Admins", "Manage Users", "View Logs", "Delete Logs", "Manage Settings", "Manage Content"],
  admin: ["Manage Users", "View Logs", "Manage Content", "Handle Reports"],
  moderator: ["View Flagged Content", "Manage Content", "Issue Warnings", "Report Issues"],
  support_staff: ["View Users", "Help Recovery", "Verify OTPs", "View Profiles"],
  user: ["View Profile", "Send Messages"],
}

// Helper function to determine which roles an admin can assign
const getAvailableRolesForUser = (userRole: string): string[] => {
  if (userRole === "super_admin") {
    // Super admin can assign all roles
    return ["user", "support_staff", "moderator", "admin", "super_admin"]
  } else if (userRole === "admin") {
    // Admin can only assign user, support_staff, and moderator roles
    return ["user", "support_staff", "moderator"]
  }
  return [] // Other roles cannot assign roles
}

// Helper to check if a role change is allowed
const isRoleChangeAllowed = (userRole: string, targetRole: string, currentTargetRole: string): boolean => {
  if (userRole === "super_admin") {
    return true // Super admin can change any role
  } else if (userRole === "admin") {
    // Admin cannot change to/from admin or super_admin
    return targetRole !== "admin" && targetRole !== "super_admin" && currentTargetRole !== "admin" && currentTargetRole !== "super_admin"
  }
  return false
}

export default function RoleManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [stats, setStats] = useState<RoleStats[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [newRole, setNewRole] = useState("")
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState("")
  const [show2FAModal, setShow2FAModal] = useState(false)
  const [pendingRoleChange, setPendingRoleChange] = useState<{ user: User; newRole: string } | null>(null)

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/users-with-roles`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch users")

      const data = await response.json()
      setUsers(data.users)
    } catch (error) {
      console.error("[v0] Error fetching users:", error)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/role-statistics`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch stats")

      const data = await response.json()
      setStats(data.statistics)
    } catch (error) {
      console.error("[v0] Error fetching stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCurrentUserRole = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch role")

      const data = await response.json()
      setCurrentUserRole(data.user.role)
    } catch (error) {
      console.error("[v0] Error fetching current user role:", error)
    }
  }

  useEffect(() => {
    fetchUsers()
    fetchStats()
    fetchCurrentUserRole()
  }, [])

  const handleAssignRole = async () => {
    if (!selectedUser || !newRole) {
      return
    }

    setPendingRoleChange({ user: selectedUser, newRole })
    setShow2FAModal(true)
  }

  const executeRoleChange = async () => {
    if (!pendingRoleChange) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/assign-role`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: pendingRoleChange.user.id,
          role: pendingRoleChange.newRole,
        }),
      })

      if (!response.ok) {
        console.error("[v0] Failed to assign role")
        return
      }

      setSuccessMessage(`Role updated to ${pendingRoleChange.newRole}`)
      setTimeout(() => setSuccessMessage(""), 3000)

      setShow2FAModal(false)
      setPendingRoleChange(null)
      setShowRoleModal(false)
      setSelectedUser(null)
      setNewRole("")
      fetchUsers()
      fetchStats()
    } catch (error) {
      console.error("[v0] Error assigning role:", error)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Role Management</h2>
        <p className="text-foreground/60">Manage user roles and permissions</p>
      </div>

      {successMessage && (
        <div className="p-4 bg-green-500/20 text-green-700 border border-green-200 rounded-lg">{successMessage}</div>
      )}

      {/* Role Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <Card key={stat._id}>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm font-medium text-foreground/60 mb-2 capitalize">
                  {stat._id ? stat._id.replace(/_/g, " ") : "Unknown"}
                </p>
                <p className="text-3xl font-bold text-foreground">{stat.count}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Users with Roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Users & Roles
          </CardTitle>
          <CardDescription>Manage user roles and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">Loading users...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">No users found</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {users.map((user) => {
                const canChangeRole = currentUserRole && getAvailableRolesForUser(currentUserRole).length > 0 && isRoleChangeAllowed(currentUserRole, user.role, user.role)

                return (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border hover:border-primary/50 transition"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <Shield className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{user.name}</p>
                          <p className="text-sm text-foreground/60">{user.email}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={`${roleColors[user.role] || roleColors.user} border`}>
                        {user.role.replace(/_/g, " ")}
                      </Badge>
                      {canChangeRole && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedUser(user)
                            setNewRole(user.role)
                            setShowRoleModal(true)
                          }}
                        >
                          Change
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role Assignment Modal */}
      {showRoleModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-lg max-h-96 overflow-y-auto">
            <CardHeader>
              <CardTitle>Assign Role</CardTitle>
              <CardDescription>Changing role for {selectedUser.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Select Role</label>
                {currentUserRole && (
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                  >
                    {getAvailableRolesForUser(currentUserRole).map((role) => (
                      <option key={role} value={role}>
                        {role === "user" && "User - Regular user"}
                        {role === "support_staff" && "Support Staff - Account recovery & OTP help"}
                        {role === "moderator" && "Moderator - Content & community management"}
                        {role === "admin" && "Admin - User & system management"}
                        {role === "super_admin" && "Super Admin - Full system access"}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              {newRole && (
                <div className="space-y-3">
                  <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                    <p className="text-sm text-foreground">
                      <span className="font-medium">Description:</span> {roleDescriptions[newRole]}
                    </p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg border border-border">
                    <p className="text-sm font-medium text-foreground mb-2">Permissions:</p>
                    <ul className="space-y-1">
                      {rolePermissions[newRole].map((perm) => (
                        <li key={perm} className="text-sm text-foreground/70 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          {perm}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={handleAssignRole} className="flex-1">
                  Assign Role
                </Button>
                <Button
                  onClick={() => {
                    setShowRoleModal(false)
                    setSelectedUser(null)
                    setNewRole("")
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Sensitive Operation 2FA Modal */}
      <SensitiveOperation2FAModal
        isOpen={show2FAModal}
        operationType="change_role"
        operationDetails={`Change ${pendingRoleChange?.user.name}'s role to ${pendingRoleChange?.newRole}`}
        onConfirm={executeRoleChange}
        onCancel={() => {
          setShow2FAModal(false)
          setPendingRoleChange(null)
        }}
      />
    </div>
  )
}
