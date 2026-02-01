"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    const redirectUser = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) {
          router.push("/auth/login")
          return
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rbac/verify-role`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (!response.ok) {
          // Token invalid or expired
          localStorage.removeItem("token")
          localStorage.removeItem("user")
          router.push("/auth/login")
          return
        }

        const roleData = await response.json()
        const userRole = roleData.user?.role

        console.log("[v0] User role detected:", userRole)

        switch (userRole) {
          case "admin":
          case "super_admin":
            router.push("/admin")
            break
          case "moderator":
            router.push("/moderator")
            break
          case "support_staff":
            router.push("/support")
            break
          case "user":
          default:
            router.push("/chat")
            break
        }
      } catch (error) {
        console.error("[v0] Error during role-based redirect:", error)
        // Fall back to chat on error
        router.push("/chat")
      }
    }

    redirectUser()
  }, [router])

  return null
}
