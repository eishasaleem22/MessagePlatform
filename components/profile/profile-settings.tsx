"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"

interface ProfileSettingsProps {
  user: any
  setUser: (user: any) => void
}

export default function ProfileSettings({ user, setUser }: ProfileSettingsProps) {
  const [formData, setFormData] = useState({
    name: user?.name || "",
    about: user?.status || "",
    phoneNumber: user?.phoneNumber || "",
    email: user?.email || "",
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          status: formData.about,
        }),
      })

      if (!response.ok) throw new Error("Update failed")

      const updatedUser = await response.json()
      setUser(updatedUser)
      localStorage.setItem("user", JSON.stringify(updatedUser))
      setMessage("Profile updated successfully!")
    } catch (error) {
      setMessage("Error updating profile. Please try again.")
      console.error("Error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-foreground mb-6">Profile Information</h2>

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

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Full Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
            placeholder="Enter your full name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">About / Status</label>
          <textarea
            name="about"
            value={formData.about}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background resize-none"
            placeholder="Tell us about yourself"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Email</label>
          <input
            type="email"
            value={formData.email}
            disabled
            className="w-full px-4 py-2 border border-border rounded-lg bg-muted text-foreground/50 cursor-not-allowed"
          />
          <p className="text-xs text-foreground/50 mt-1">Email cannot be changed</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Phone Number</label>
          <input
            type="text"
            value={formData.phoneNumber}
            disabled
            className="w-full px-4 py-2 border border-border rounded-lg bg-muted text-foreground/50 cursor-not-allowed"
          />
          <p className="text-xs text-foreground/50 mt-1">Phone number cannot be changed</p>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Saving..." : "Save Changes"}
        </Button>
      </form>
    </div>
  )
}
