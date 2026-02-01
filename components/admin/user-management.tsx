"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Trash2, Lock, Unlock } from "lucide-react"
import { initSocket } from "@/lib/socket"

interface User {
  _id: string
  name: string
  email: string
  phoneNumber: string
  isOnline: boolean
  isActive: boolean
  createdAt: string
  isAdmin: boolean
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchUsers = async (searchTerm = "", pageNum = 1) => {
    try {
      const token = localStorage.getItem("token")
      const params = new URLSearchParams({
        search: searchTerm,
        page: pageNum.toString(),
        limit: "10",
      })

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch users")

      const data = await response.json()
      setUsers(data.users)
      setTotalPages(data.pagination.pages)
    } catch (error) {
      console.error("[v0] Error fetching users:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers(search, page)
  }, [page])

  useEffect(() => {
    const socket = initSocket()

    const handleUserStatus = (data: { userId: string; status: "online" | "offline" }) => {
      console.log(`[v0] User ${data.userId} is now ${data.status}`)
      setUsers((prevUsers) =>
        prevUsers.map((user) => (user._id === data.userId ? { ...user, isOnline: data.status === "online" } : user)),
      )
    }

    socket.on("user-status", handleUserStatus)

    return () => {
      socket.off("user-status", handleUserStatus)
    }
  }, [])

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
    fetchUsers(e.target.value, 1)
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users/${userId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to delete user")

      setUsers(users.filter((u) => u._id !== userId))
    } catch (error) {
      console.error("[v0] Error deleting user:", error)
      alert("Failed to delete user")
    }
  }

  const handleToggleUserStatus = async (userId: string, isActive: boolean) => {
    const action = isActive ? "deactivate" : "activate"
    const confirmMessage = isActive
      ? "Are you sure you want to deactivate this user? They will not be able to login or use the app."
      : "Are you sure you want to activate this user? They will be able to login and use the app."

    if (!confirm(confirmMessage)) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/users/${userId}/${action}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error(`Failed to ${action} user`)

      fetchUsers(search, page)
      alert(`User ${action}d successfully`)
    } catch (error) {
      console.error(`[v0] Error ${action}ing user:`, error)
      alert(`Failed to ${action} user`)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">User Management</h2>
        <p className="text-foreground/60">Manage and monitor all users in the system</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Search Users</CardTitle>
          <CardDescription>Find users by name, email, or phone number</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-foreground/40" />
            <Input placeholder="Search users..." value={search} onChange={handleSearch} className="pl-10" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Total users: {users.length}</CardDescription>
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
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Email</th>
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Phone</th>
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Account</th>
                    <th className="text-left py-3 px-4 font-medium text-foreground/70">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id} className="border-b border-border hover:bg-muted/50">
                      <td className="py-3 px-4">{user.name}</td>
                      <td className="py-3 px-4 text-foreground/70">{user.email || "N/A"}</td>
                      <td className="py-3 px-4 text-foreground/70">{user.phoneNumber}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.isOnline ? "bg-green-500/20 text-green-700" : "bg-gray-500/20 text-gray-700"
                          }`}
                        >
                          {user.isOnline ? "Online" : "Offline"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.isActive !== false ? "bg-blue-500/20 text-blue-700" : "bg-red-500/20 text-red-700"
                          }`}
                        >
                          {user.isActive !== false ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleUserStatus(user._id, user.isActive !== false)}
                            className="h-8"
                            title={user.isActive !== false ? "Deactivate Account" : "Activate Account"}
                          >
                            {user.isActive !== false ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteUser(user._id)}
                            className="h-8"
                            title="Delete User"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button variant="outline" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>
                Previous
              </Button>
              <span className="flex items-center px-4 text-sm text-foreground/60">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
