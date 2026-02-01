"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Shield, Trash2, Plus, AlertCircle } from "lucide-react"
import SensitiveOperation2FAModal from "./sensitive-operation-2fa-modal"

interface Admin {
  _id: string
  name: string
  email: string
  phoneNumber: string
  role: string
  createdAt: string
}

export default function AdminManagement() {
  const [admins, setAdmins] = useState<Admin[]>([])
  const [allUsers, setAllUsers] = useState<Admin[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddAdmin, setShowAddAdmin] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState("")
  const [userRole, setUserRole] = useState<string | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [show2FAModal, setShow2FAModal] = useState(false)
  const [pendingOperation, setPendingOperation] = useState<{
    type: "add" | "remove"
    userId: string
    userName: string
  } | null>(null)

  const fetchAdmins = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/admins`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch admins")

      const data = await response.json()
      setAdmins(data.admins)
    } catch (error) {
      console.error("[v0] Error fetching admins:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAllUsers = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users?limit=1000`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch users")

      const data = await response.json()
      setAllUsers(data.users)
    } catch (error) {
      console.error("[v0] Error fetching users:", error)
    }
  }

  const checkUserRole = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setUserRole(data.user.role)
        setIsSuperAdmin(data.user.role === "super_admin")
      }
    } catch (error) {
      console.error("[v0] Error checking user role:", error)
    }
  }

  useEffect(() => {
    checkUserRole()
    fetchAdmins()
    fetchAllUsers()
  }, [])

  const handleAddAdmin = async () => {
    if (!selectedUserId) {
      alert("Please select a user")
      return
    }

    const selectedUser = allUsers.find((u) => u._id === selectedUserId)
    setPendingOperation({
      type: "add",
      userId: selectedUserId,
      userName: selectedUser?.name || "Unknown",
    })
    setShow2FAModal(true)
  }

  const handleRemoveAdmin = async (userId: string) => {
    if (!confirm("Are you sure you want to remove admin privileges?")) return

    const admin = admins.find((a) => a._id === userId)
    setPendingOperation({
      type: "remove",
      userId: userId,
      userName: admin?.name || "Unknown",
    })
    setShow2FAModal(true)
  }

  const executePendingOperation = async () => {
    if (!pendingOperation) return

    try {
      const token = localStorage.getItem("token")

      if (pendingOperation.type === "add") {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/admin/admins/add/${pendingOperation.userId}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          },
        )

        if (!response.ok) throw new Error("Failed to add admin")
      } else if (pendingOperation.type === "remove") {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/admin/admins/remove/${pendingOperation.userId}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          },
        )

        if (!response.ok) throw new Error("Failed to remove admin")
      }

      setShow2FAModal(false)
      setPendingOperation(null)
      setShowAddAdmin(false)
      setSelectedUserId("")
      fetchAdmins()
    } catch (error) {
      console.error("[v0] Error executing operation:", error)
      alert("Failed to execute operation")
    }
  }

  const nonAdminUsers = allUsers.filter((user) => !user._id || !admins.some((admin) => admin._id === user._id))

  if (!isSuperAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Admin Management</h2>
          <p className="text-foreground/60">Manage administrator accounts and privileges</p>
        </div>

        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardContent className="pt-6 flex gap-3 items-start">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-900">Restricted Access</p>
              <p className="text-sm text-amber-800 mt-1">
                Only Super Administrators can manage admin roles. Your current role is{" "}
                <span className="font-semibold">{userRole}</span>.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Admin Management</h2>
        <p className="text-foreground/60">Manage administrator accounts and privileges (Super Admin Only)</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Current Admins</CardTitle>
            <CardDescription>Total admins: {admins.length}</CardDescription>
          </div>
          <Button onClick={() => setShowAddAdmin(!showAddAdmin)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Admin
          </Button>
        </CardHeader>
        <CardContent>
          {showAddAdmin && (
            <div className="mb-6 p-4 bg-muted rounded-lg border border-border">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Select User</label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                  >
                    <option value="">Choose a user...</option>
                    {nonAdminUsers.map((user) => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleAddAdmin} className="flex-1">
                    Confirm
                  </Button>
                  <Button onClick={() => setShowAddAdmin(false)} variant="outline" className="flex-1">
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">Loading admins...</p>
            </div>
          ) : admins.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-foreground/60">No admins found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {admins.map((admin) => (
                <div
                  key={admin._id}
                  className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-purple-500" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{admin.name}</p>
                      <p className="text-sm text-foreground/60">{admin.email}</p>
                    </div>
                    <Badge className="capitalize">{admin.role}</Badge>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => handleRemoveAdmin(admin._id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <SensitiveOperation2FAModal
        isOpen={show2FAModal}
        operationType={pendingOperation?.type === "add" ? "add_admin" : "remove_admin"}
        operationDetails={`${pendingOperation?.type === "add" ? "Add" : "Remove"} admin: ${pendingOperation?.userName}`}
        onConfirm={executePendingOperation}
        onCancel={() => {
          setShow2FAModal(false)
          setPendingOperation(null)
        }}
      />
    </div>
  )
}
