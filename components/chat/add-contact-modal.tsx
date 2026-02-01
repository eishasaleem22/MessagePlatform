"use client"

import { useState } from "react"

interface AddContactModalProps {
  onClose: () => void
}

export default function AddContactModal({ onClose }: AddContactModalProps) {
  const [phoneNumber, setPhoneNumber] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleAddContact = async () => {
    setLoading(true)
    setError("")
    setSuccess(false)

    try {
      const token = localStorage.getItem("token")

      const searchResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/search/${phoneNumber}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!searchResponse.ok) throw new Error("User not found")
      const user = await searchResponse.json()

      const addResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/add-contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ contactId: user._id }),
      })

      if (!addResponse.ok) throw new Error("Failed to add contact")
      setSuccess(true)
      setTimeout(() => {
        onClose()
        window.location.reload()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error adding contact")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-border/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold">
            +
          </div>
          <h2 className="text-xl font-bold text-foreground">Add Contact</h2>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-lg text-sm border border-destructive/20">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-500/10 text-green-600 rounded-lg text-sm border border-green-500/20">
            Contact added successfully!
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Phone Number</label>
            <input
              type="tel"
              placeholder="Enter phone number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background transition"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-border rounded-lg text-foreground hover:bg-secondary/5 transition font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleAddContact}
              disabled={!phoneNumber || loading}
              className="flex-1 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
