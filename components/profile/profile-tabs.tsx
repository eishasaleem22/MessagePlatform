"use client"

import { useState } from "react"
import ProfileSettings from "./profile-settings"
import PrivacySettings from "./privacy-settings"
import SecuritySettings from "./security-settings"
import AccountSettings from "./account-settings"

interface ProfileTabsProps {
  user: any
  setUser: (user: any) => void
}

export default function ProfileTabs({ user, setUser }: ProfileTabsProps) {
  const [activeTab, setActiveTab] = useState("profile")

  const tabs = [
    { id: "profile", label: "Profile", icon: "👤" },
    { id: "privacy", label: "Privacy", icon: "🔒" },
    { id: "security", label: "Security", icon: "🔐" },
    { id: "account", label: "Account", icon: "⚙️" },
  ]

  return (
    <div className="p-6 md:p-8">
      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6 border-b border-border overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 font-medium whitespace-nowrap transition border-b-2 ${
              activeTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-foreground/60 hover:text-foreground"
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "profile" && <ProfileSettings user={user} setUser={setUser} />}
        {activeTab === "privacy" && <PrivacySettings user={user} setUser={setUser} />}
        {activeTab === "security" && <SecuritySettings user={user} setUser={setUser} />}
        {activeTab === "account" && <AccountSettings user={user} setUser={setUser} />}
      </div>
    </div>
  )
}
