"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

interface AccountSettingsProps {
  user: any
  setUser: (user: any) => void
}

export default function AccountSettings({ user, setUser }: AccountSettingsProps) {
  const router = useRouter()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletePassword, setDeletePassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/auth/login")
  }

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setMessage("Please enter your password to confirm deletion")
      return
    }

    setLoading(true)
    setMessage("")

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/delete-account`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          password: deletePassword,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to delete account")
      }

      localStorage.removeItem("token")
      localStorage.removeItem("user")
      router.push("/auth/login")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error deleting account")
      console.error("Error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-foreground mb-6">Account Settings</h2>

      {message && (
        <div
          className={`mb-4 p-4 rounded-lg ${
            message.includes("successfully")
              ? "bg-green-500/10 text-green-700 border border-green-500/20"
              : "bg-red-500/10 text-red-700 border border-red-500/20"
          }`}
        >
          {message}
        </div>
      )}

      <div className="space-y-4">
        {/* Account Info */}
        <div className="p-4 border border-border rounded-lg">
          <h3 className="font-semibold text-foreground mb-3">Account Information</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-foreground/60">Phone Number:</span>
              <span className="text-foreground font-medium">{user?.phoneNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-foreground/60">Account Created:</span>
              <span className="text-foreground font-medium">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-foreground/60">Status:</span>
              <span className="text-foreground font-medium">{user?.isOnline ? "Online" : "Offline"}</span>
            </div>
          </div>
        </div>

        {/* Logout */}
        <div className="p-4 border border-border rounded-lg">
          <h3 className="font-semibold text-foreground mb-3">Session</h3>
          <p className="text-sm text-foreground/60 mb-4">Sign out from your account on this device</p>
          <Button onClick={handleLogout} variant="outline" className="w-full bg-transparent">
            Logout
          </Button>
        </div>

        {/* Delete Account */}
        <div className="p-4 border border-destructive/20 rounded-lg bg-destructive/5">
          <h3 className="font-semibold text-destructive mb-3">Danger Zone</h3>
          <p className="text-sm text-foreground/60 mb-4">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>

          {!showDeleteConfirm ? (
            <Button onClick={() => setShowDeleteConfirm(true)} variant="destructive" className="w-full">
              Delete Account
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded text-sm text-destructive">
                This action is permanent and cannot be undone. All your data will be deleted.
              </div>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password to confirm"
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-destructive bg-background"
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleDeleteAccount}
                  disabled={loading || !deletePassword}
                  variant="destructive"
                  className="flex-1"
                >
                  {loading ? "Deleting..." : "Confirm Delete"}
                </Button>
                <Button
                  onClick={() => {
                    setShowDeleteConfirm(false)
                    setDeletePassword("")
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
