"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getSocket, onAdminDisconnect, closeSocket } from "@/lib/socket"
import { useToast } from "@/hooks/use-toast"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [connectionLost, setConnectionLost] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/auth/login")
      return
    }

    const user = JSON.parse(localStorage.getItem("user") || "{}")
    const userRole = user?.role || "user"

    if (user._id || user.id) {
      const socket = getSocket()
      console.log("[v0] Admin layout initialized socket connection monitoring")

      if (["admin", "super_admin"].includes(userRole)) {
        onAdminDisconnect((data) => {
          console.log("[v0] Admin disconnect detected, initiating secure logout")
          handleAdminLogout("Connection lost - Admin auto-logout for security")
        })
      }

      const connectionCheckInterval = setInterval(async () => {
        try {
          const socketConnected = socket?.connected
          console.log(`[v0] Connection check: socket=${socketConnected}, role=${userRole}`)

          if (!socketConnected && !connectionLost && ["admin", "super_admin"].includes(userRole)) {
            console.log("[v0] Admin connection lost, preparing logout")
            setConnectionLost(true)
          }

          // Verify token is still valid
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-token`, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })

          if (!response.ok) {
            console.log(`[v0] Token verification failed for ${userRole}, logging out`)
            await handleAdminLogout("Session expired - Auto-logout for security")
          }
        } catch (error) {
          console.error("[v0] Error in connection check:", error)
        }
      }, 15000)

      setIsAuthenticated(true)

      return () => {
        clearInterval(connectionCheckInterval)
      }
    }
  }, [router, toast])

  const handleAdminLogout = async (reason = "Logout") => {
    console.log(`[v0] Executing secure logout: ${reason}`)

    try {
      // Close socket immediately
      closeSocket()

      // Clear all sensitive data
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      sessionStorage.clear()

      // Show notification
      toast({
        title: "Session Ended",
        description: reason,
        variant: "destructive",
      })

      // Redirect to login
      setTimeout(() => {
        router.push("/auth/login")
      }, 500)
    } catch (error) {
      console.error("[v0] Error during logout:", error)
      // Force logout anyway
      router.push("/auth/login")
    }
  }

  if (!isAuthenticated) return null

  return <>{children}</>
}
