"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Sidebar from "@/components/chat/sidebar"
import { getSocket, onAccountDeactivated, closeSocket } from "@/lib/socket"
import { useToast } from "@/hooks/use-toast"

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { toast } = useToast()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/auth/login")
    } else {
      setIsAuthenticated(true)

      const user = JSON.parse(localStorage.getItem("user") || "{}")
      if (user._id) {
        const socket = getSocket()
        console.log("[v0] User registered as online:", user._id)

        onAccountDeactivated((data) => {
          console.log("[v0] Account deactivation detected, logging out user")
          toast({
            title: "Account Deactivated",
            description: "Your account has been deactivated by an administrator. You are being logged out.",
            variant: "destructive",
          })
          handleLogout()
        })

        const statusCheckInterval = setInterval(async () => {
          try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-token`, {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            })

            if (!response.ok) {
              console.log("[v0] Token verification failed, logging out")
              toast({
                title: "Session Ended",
                description: "Your session has ended. Please log in again.",
                variant: "destructive",
              })
              handleLogout()
            } else {
              const data = await response.json()
              if (data.user && data.user.isActive === false) {
                console.log("[v0] User account is inactive, logging out")
                toast({
                  title: "Account Deactivated",
                  description: "Your account has been deactivated. You are being logged out.",
                  variant: "destructive",
                })
                handleLogout()
              }
            }
          } catch (error) {
            console.error("[v0] Error verifying token:", error)
          }
        }, 30000) // Check every 30 seconds

        return () => {
          clearInterval(statusCheckInterval)
        }
      }
    }
  }, [router, toast])

  const handleLogout = async () => {
    const user = JSON.parse(localStorage.getItem("user") || "{}")

    closeSocket()

    // Clear authentication data
    localStorage.removeItem("token")
    localStorage.removeItem("user")

    // Redirect to login
    router.push("/auth/login")
  }

  if (!isAuthenticated) return null

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile sidebar toggle button */}
      <div className="md:hidden fixed top-4 left-4 z-40">
        <button
          onClick={() => setShowSidebar(!showSidebar)}
          className="p-2 bg-primary hover:bg-primary-dark text-white rounded-lg transition shadow-lg"
          aria-label="Toggle sidebar"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`fixed md:relative w-full md:w-80 h-screen bg-background border-r border-border transition-all duration-300 z-30 ${
          showSidebar ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <Sidebar onSelectChat={() => setShowSidebar(false)} onSelectCall={() => {}} />
      </div>

      {/* Main content */}
      <main className="flex-1 flex flex-col w-full md:w-auto overflow-hidden">{children}</main>
    </div>
  )
}
