"use client"

import { useState } from "react"
import Image from "next/image"
import { MoreVertical, Trash2, Ban, Unlock } from "lucide-react"

interface Contact {
  _id: string
  name: string
  phoneNumber: string
  profilePicture?: string
  isOnline: boolean
  isBlocked?: boolean
}

interface ContactItemProps {
  contact: Contact
  onClick: () => void
  onDelete: (id: string) => void
  onBlock: (id: string) => void
  onUnblock: (id: string) => void
}

export default function ContactItem({ contact, onClick, onDelete, onBlock, onUnblock }: ContactItemProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="relative">
      {/* MAIN BUTTON */}
      <div
        onClick={onClick}
        className="w-full px-4 py-3 hover:bg-secondary/5 transition border-b border-border/50 text-left cursor-pointer active:bg-secondary/10 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold shadow-md overflow-hidden">
              {contact.profilePicture ? (
                <Image
                  src={contact.profilePicture || "/placeholder.svg"}
                  alt={contact.name}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{contact.name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            {contact.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground truncate">{contact.name}</p>
            <p className="text-sm text-foreground/60 truncate">{contact.phoneNumber}</p>
          </div>
        </div>

        {/* ACTION MENU BUTTON (NOT inside <button>) */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen(!menuOpen)
            }}
            className="text-foreground/60 hover:text-foreground transition p-1"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-2 bg-background border border-border rounded-lg shadow-lg w-40 z-10"
            >
              <button
                onClick={() => {
                  onDelete(contact._id)
                  setMenuOpen(false)
                }}
                className="flex items-center w-full px-3 py-2 text-sm hover:bg-secondary/10 text-red-500"
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </button>
              {contact.isBlocked ? (
                <button
                  onClick={() => {
                    onUnblock(contact._id)
                    setMenuOpen(false)
                  }}
                  className="flex items-center w-full px-3 py-2 text-sm hover:bg-secondary/10"
                >
                  <Unlock className="w-4 h-4 mr-2" /> Unblock
                </button>
              ) : (
                <button
                  onClick={() => {
                    onBlock(contact._id)
                    setMenuOpen(false)
                  }}
                  className="flex items-center w-full px-3 py-2 text-sm hover:bg-secondary/10 text-yellow-600"
                >
                  <Ban className="w-4 h-4 mr-2" /> Block
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
