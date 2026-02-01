"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import ContactItem from "./contact-item"
import { getSocket } from "@/lib/socket"

interface Contact {
  _id: string
  name: string
  phoneNumber: string
  profilePicture?: string
  isOnline: boolean
  isBlocked?: boolean
}

interface ContactListProps {
  searchQuery?: string
  onSelectContact?: () => void
}

export default function ContactList({ searchQuery = "", onSelectContact }: ContactListProps) {
  const router = useRouter()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchContacts()
  }, [])

  useEffect(() => {
    const socket = getSocket()

    const handleUserStatus = (data: { userId: string; status: "online" | "offline" }) => {
      console.log(`[v0] User ${data.userId} is now ${data.status}`)
      setContacts((prevContacts) =>
        prevContacts.map((contact) =>
          contact._id === data.userId ? { ...contact, isOnline: data.status === "online" } : contact,
        ),
      )
    }

    socket.on("user-status", handleUserStatus)

    return () => {
      socket.off("user-status", handleUserStatus)
    }
  }, [])

  useEffect(() => {
    const filtered = contacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) || contact.phoneNumber.includes(searchQuery),
    )
    setFilteredContacts(filtered)
  }, [searchQuery, contacts])

  const fetchContacts = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/contacts`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch contacts")
      const data = await response.json()
      setContacts(data)
    } catch (error) {
      console.error("Error fetching contacts:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelectContact = (userId: string) => {
    localStorage.setItem("lastChat", userId)
    router.push(`/chat/${userId}`)
    onSelectContact?.()
  }

  // 🧹 DELETE CONTACT
  const handleDeleteContact = async (contactId: string) => {
    if (!confirm("Are you sure you want to delete this contact?")) return
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/delete-contact/${contactId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to delete contact")
      setContacts((prev) => prev.filter((c) => c._id !== contactId))
    } catch (error) {
      console.error("Error deleting contact:", error)
    }
  }

  // 🚫 BLOCK CONTACT
  const handleBlockContact = async (contactId: string) => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/block-contact/${contactId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to block contact")
      setContacts((prev) => prev.map((c) => (c._id === contactId ? { ...c, isBlocked: true } : c)))
    } catch (error) {
      console.error("Error blocking contact:", error)
    }
  }

  // 🔓 UNBLOCK CONTACT
  const handleUnblockContact = async (contactId: string) => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/block-contact/${contactId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to unblock contact")
      setContacts((prev) => prev.map((c) => (c._id === contactId ? { ...c, isBlocked: false } : c)))
    } catch (error) {
      console.error("Error unblocking contact:", error)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-secondary">Loading contacts...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {filteredContacts.length === 0 ? (
        <div className="p-4 text-center text-text-secondary">
          <p>{contacts.length === 0 ? "No contacts yet. Add one to get started!" : "No contacts match your search."}</p>
        </div>
      ) : (
        filteredContacts.map((contact) => (
          <ContactItem
            key={contact._id}
            contact={contact}
            onClick={() => handleSelectContact(contact._id)}
            onDelete={handleDeleteContact}
            onBlock={handleBlockContact}
            onUnblock={handleUnblockContact}
          />
        ))
      )}
    </div>
  )
}
