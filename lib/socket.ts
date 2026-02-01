import io, { type Socket } from "socket.io-client"

let socket: Socket | null = null
let heartbeatInterval: NodeJS.Timeout | null = null
let pollingInterval: NodeJS.Timeout | null = null

let deactivationCallback: ((data: any) => void) | null = null
let adminDisconnectCallback: ((data: any) => void) | null = null

export const initSocket = () => {
  if (socket) return socket

  socket = io(process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000", {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  })

  socket.on("connect", () => {
    console.log("[v0] Socket connected")

    const user = localStorage.getItem("user")
    if (user) {
      try {
        const userData = JSON.parse(user)
        const userId = userData._id || userData.id
        if (userId) {
          socket?.emit("user-online", userId)

          if (heartbeatInterval) {
            clearInterval(heartbeatInterval)
          }
          heartbeatInterval = setInterval(() => {
            console.log("[v0] Sending heartbeat for user:", userId)
            socket?.emit("heartbeat", userId)
          }, 10000)

          if (pollingInterval) {
            clearInterval(pollingInterval)
            pollingInterval = null
            console.log("[v0] Stopped polling, socket reconnected")
          }
        }
      } catch (error) {
        console.error("[v0] Error parsing user data from localStorage:", error)
      }
    }
  })

  socket.on("disconnect", () => {
    console.log("[v0] Socket disconnected")
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval)
      heartbeatInterval = null
    }

    const user = localStorage.getItem("user")
    if (user) {
      try {
        const userData = JSON.parse(user)
        if (userData.isAdmin || userData.role === "admin" || userData.role === "super_admin") {
          console.log("[v0] Admin user disconnected from socket, triggering logout")
          if (adminDisconnectCallback) {
            adminDisconnectCallback({
              reason: "socket_disconnect",
              userId: userData._id || userData.id,
              timestamp: new Date(),
            })
          }
        }
      } catch (error) {
        console.error("[v0] Error processing admin disconnect:", error)
      }
    }

    if (!pollingInterval && typeof window !== "undefined") {
      pollingInterval = setInterval(() => {
        const user = localStorage.getItem("user")
        if (user) {
          try {
            const userData = JSON.parse(user)
            const userId = userData._id || userData.id
            if (userId && !socket?.connected) {
              // Try to ping the API to verify connection
              fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`, {
                method: "GET",
                keepalive: true,
              }).catch((error) => {
                console.log("[v0] Health check failed:", error.message)
              })
            }
          } catch (error) {
            console.error("[v0] Error in polling interval:", error)
          }
        }
      }, 60000) // Poll every 60 seconds
      console.log("[v0] Started polling fallback")
    }
  })

  socket.on("user-account-deactivated", (data) => {
    console.log("[v0] Received account deactivation notification:", data)
    const user = localStorage.getItem("user")
    if (user) {
      try {
        const userData = JSON.parse(user)
        if (userData._id === data.userId || userData.id === data.userId) {
          console.log("[v0] Current user has been deactivated, triggering logout")
          if (deactivationCallback) {
            deactivationCallback(data)
          }
        }
      } catch (error) {
        console.error("[v0] Error processing deactivation event:", error)
      }
    }
  })

  if (typeof window !== "undefined") {
    window.addEventListener("beforeunload", () => {
      const user = localStorage.getItem("user")
      if (user && socket?.connected) {
        try {
          const userData = JSON.parse(user)
          const userId = userData._id || userData.id
          if (userId) {
            // Emit socket event immediately
            socket?.emit("user-offline", userId)

            // Use sendBeacon as fallback (best effort, may be throttled)
            navigator.sendBeacon(`${process.env.NEXT_PUBLIC_API_URL}/users/set-offline`, JSON.stringify({ userId }))

            console.log("[v0] Sent offline notification via socket and sendBeacon for user:", userId)
          }
        } catch (error) {
          console.error("[v0] Error in beforeunload handler:", error)
        }
      }
    })

    window.addEventListener("focus", () => {
      const user = localStorage.getItem("user")
      if (user) {
        try {
          const userData = JSON.parse(user)
          const userId = userData._id || userData.id
          if (userId && socket?.connected) {
            console.log("[v0] Tab regained focus, refreshing user status")
            socket?.emit("heartbeat", userId)
          }
        } catch (error) {
          console.error("[v0] Error in focus handler:", error)
        }
      }
    })
  }

  return socket
}

export const onAccountDeactivated = (callback: (data: any) => void) => {
  deactivationCallback = callback
}

export const onAdminDisconnect = (callback: (data: any) => void) => {
  adminDisconnectCallback = callback
}

export const disconnectSocket = async (userId: string) => {
  const s = getSocket()
  if (!s) return

  console.log("[v0] Disconnecting socket for user:", userId)

  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }

  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }

  if (s.connected) {
    s.emit("user-offline", userId)
    // Wait to ensure the event is transmitted to backend
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  try {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/users/set-offline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
      keepalive: true,
    })
    console.log("[v0] Direct API call set offline successful for user:", userId)
  } catch (error) {
    console.error("[v0] Error in direct API call to set offline:", error)
  }

  s.disconnect()
  socket = null
}

export const getSocket = () => {
  if (!socket) {
    return initSocket()
  }
  return socket
}

export const closeSocket = () => {
  const user = localStorage.getItem("user")
  if (user && socket?.connected) {
    try {
      const userData = JSON.parse(user)
      const userId = userData._id || userData.id
      if (userId && socket) {
        socket.emit("user-offline", userId)
      }
    } catch (error) {
      console.error("[v0] Error emitting offline status:", error)
    }
  }

  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }

  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }

  if (socket) {
    socket.disconnect()
    socket = null
  }
}
