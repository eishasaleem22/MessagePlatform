"use client"

import { useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

let disconnectTimeout: NodeJS.Timeout | null = null
let isDisconnected = false

export function useAdminDisconnect() {
  const router = useRouter()
  const { toast } = useToast()

  const handleLogout = useCallback(async () => {
    console.log("[v0] Admin auto-logout triggered due to disconnection")

    // Clear auth data
    localStorage.removeItem("token")
    localStorage.removeItem("user")

    toast({
      title: "Disconnected",
      description: "Your internet connection was lost. You have been automatically logged out.",
      variant: "destructive",
    })

    // Redirect to login
    router.push("/auth/login")
  }, [router, toast])

  useEffect(() => {
    const handleOnline = () => {
      console.log("[v0] Admin connection restored")
      if (disconnectTimeout) {
        clearTimeout(disconnectTimeout)
        disconnectTimeout = null
      }
      isDisconnected = false
    }

    const handleOffline = () => {
      console.log("[v0] Admin connection lost")
      isDisconnected = true

      // Grace period of 10 seconds before logout
      // This allows for brief network hiccups without logging out
      disconnectTimeout = setTimeout(() => {
        if (isDisconnected) {
          handleLogout()
        }
      }, 10000)
    }

    // Monitor window online/offline events
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    // Initial check with API health ping
    const healthCheckInterval = setInterval(async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) return

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-token`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          console.log("[v0] Admin token verification failed")
          handleLogout()
        }
      } catch (error) {
        console.log("[v0] Admin health check failed:", error)
        if (!isDisconnected) {
          isDisconnected = true
          if (disconnectTimeout) {
            clearTimeout(disconnectTimeout)
          }
          disconnectTimeout = setTimeout(() => {
            if (isDisconnected) {
              handleLogout()
            }
          }, 10000)
        }
      }
    }, 30000) // Check every 30 seconds

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      clearInterval(healthCheckInterval)
      if (disconnectTimeout) {
        clearTimeout(disconnectTimeout)
      }
    }
  }, [handleLogout])
}
