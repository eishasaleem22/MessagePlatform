"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"

interface PrivacySettingsProps {
  user: any
  setUser: (user: any) => void
}

export default function PrivacySettings({ user, setUser }: PrivacySettingsProps) {
  const [settings, setSettings] = useState({
    lastSeenVisible: true,
    activeStatusVisible: true,
    profilePictureVisible: true,
    allowUnknownContacts: true,
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  useEffect(() => {
    const loadPrivacySettings = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/privacy-settings`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (response.ok) {
          const data = await response.json()
          setSettings(data)
        }
      } catch (error) {
        console.error("[v0] Error loading privacy settings:", error)
      }
    }
    loadPrivacySettings()
  }, [])

  type SettingKey = keyof typeof settings

  const handleToggle = (key: SettingKey) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSave = async () => {
    setLoading(true)
    setMessage("")

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/privacy-settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      })

      if (!response.ok) throw new Error("Failed to save privacy settings")

      const data = await response.json()
      setMessage("Privacy settings updated successfully!")
      setSettings(data.privacySettings)
    } catch (error) {
      setMessage("Error updating privacy settings. Please try again.")
      console.error("[v0] Error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-foreground mb-6">Privacy Settings</h2>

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
        {/* Last Seen */}
        <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition">
          <div>
            <h3 className="font-medium text-foreground">Last Seen</h3>
            <p className="text-sm text-foreground/60">Control who can see when you were last active</p>
          </div>
          <button
            onClick={() => handleToggle("lastSeenVisible")}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              settings.lastSeenVisible ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                settings.lastSeenVisible ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Active Status */}
        <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition">
          <div>
            <h3 className="font-medium text-foreground">Active Status</h3>
            <p className="text-sm text-foreground/60">Allow others to see if you're online or offline</p>
          </div>
          <button
            onClick={() => handleToggle("activeStatusVisible")}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              settings.activeStatusVisible ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                settings.activeStatusVisible ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Profile Picture */}
        <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition">
          <div>
            <h3 className="font-medium text-foreground">Profile Picture</h3>
            <p className="text-sm text-foreground/60">Control who can see your profile picture</p>
          </div>
          <button
            onClick={() => handleToggle("profilePictureVisible")}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              settings.profilePictureVisible ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                settings.profilePictureVisible ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Unknown Contacts - kept for existing implementation */}
        <div className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition">
          <div>
            <h3 className="font-medium text-foreground">Unknown Contacts</h3>
            <p className="text-sm text-foreground/60">Allow messages from people not in your contacts</p>
          </div>
          <button
            onClick={() => handleToggle("allowUnknownContacts")}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
              settings.allowUnknownContacts ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                settings.allowUnknownContacts ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      <Button onClick={handleSave} disabled={loading} className="w-full mt-6">
        {loading ? "Saving..." : "Save Privacy Settings"}
      </Button>
    </div>
  )
}
