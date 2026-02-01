// components/sidebar.tsx
"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import ContactList from "./contact-list"
import AddContactModal from "./add-contact-modal"
import CallHistoryList, { CallHistoryItem } from "./call-history-list"

interface SidebarProps {
  onSelectChat?: () => void
  onSelectCall: (call: CallHistoryItem) => void
}

export default function Sidebar({ onSelectChat, onSelectCall }: SidebarProps) {
  const router = useRouter()
  const [showAddContact, setShowAddContact] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<"chats" | "calls">("chats")

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/auth/login")
  }

  return (
    <div className="w-full h-full bg-background flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-lg overflow-hidden flex-shrink-0">
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture || "/placeholder.svg"}
                  alt={user?.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{user?.name?.[0]?.toUpperCase() || "U"}</span>
              )}
            </div>
            <span className="font-semibold text-lg text-foreground">
              {user?.name || "User"}
            </span>
          </div>
          <div className="flex gap-2">
            <Link
              href="/profile"
              className="p-2 text-primary hover:bg-secondary/20 rounded-full transition"
              title="Profile"
              aria-label="View Profile"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </Link>

            <button
              onClick={() => setShowAddContact(true)}
              className="p-2 text-primary hover:bg-secondary/20 rounded-full transition"
              title="Add Contact"
              aria-label="Add New Contact"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </button>

            <button
              onClick={handleLogout}
              className="p-2 text-primary hover:bg-secondary/20 rounded-full transition"
              title="Logout"
              aria-label="Logout"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex justify-around bg-secondary/10 p-1 rounded-lg mb-4">
          <button
            onClick={() => setActiveTab("chats")}
            className={`flex-1 py-1 text-sm font-medium rounded-md transition ${
              activeTab === "chats"
                ? "bg-background shadow text-primary"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            Chats
          </button>
          <button
            onClick={() => setActiveTab("calls")}
            className={`flex-1 py-1 text-sm font-medium rounded-md transition ${
              activeTab === "calls"
                ? "bg-background shadow text-primary"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            Calls
          </button>
        </div>

        {activeTab === "chats" && (
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-foreground/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full p-2 pl-10 bg-secondary/10 rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "chats" ? (
          <ContactList searchQuery={searchQuery} onSelectContact={onSelectChat} />
        ) : (
          <CallHistoryList
            title="All Call History"
            onSelectCall={onSelectCall}
            // ❌ No peerId here = global history
          />
        )}
      </div>

      {showAddContact && <AddContactModal onClose={() => setShowAddContact(false)} />}
    </div>
  )
}
