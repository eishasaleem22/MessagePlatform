"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Sidebar from "@/components/chat/sidebar"
import ProfileHeader from "@/components/profile/profile-header"
import ProfileTabs from "@/components/profile/profile-tabs"

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const token = localStorage.getItem("token")
    const userData = localStorage.getItem("user")

    if (!token || !userData) {
      router.push("/auth/login")
      return
    }

    const fetchUserData = async () => {
      try {
        const parsedUser = JSON.parse(userData)
        console.log("[v0] Fetching user data for ID:", parsedUser._id || parsedUser.id)

        const userId = parsedUser._id || parsedUser.id
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          console.error("[v0] Fetch failed with status:", response.status)
          throw new Error("Failed to fetch user data")
        }

        const freshUser = await response.json()
        console.log("[v0] Fresh user data received:", { twoFAEnabled: freshUser.twoFAEnabled })

        setUser(freshUser)
        // Update localStorage with fresh data
        localStorage.setItem("user", JSON.stringify(freshUser))
      } catch (err) {
        console.error("[v0] Error fetching user data:", err)
        const fallbackUser = JSON.parse(userData)
        setUser(fallbackUser)
      } finally {
        setLoading(false)
      }
    }

    fetchUserData()
  }, [router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4"></div>
          <p className="text-foreground/60">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar with placeholder handler */}
      <div className="w-64 border-r border-border hidden md:block">
        <Sidebar onSelectCall={() => { }} />
      </div>

      {/* Profile main content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto">
          <ProfileHeader user={user} setUser={setUser} />
          <ProfileTabs user={user} setUser={setUser} />
        </div>
      </div>
    </div>
  )
}
