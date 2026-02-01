"use client"

import { Minus, Square, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { minimizeWindow, maximizeWindow, closeWindow, isElectronApp } from "@/lib/electron-bridge"

export function WindowControls() {
  if (!isElectronApp()) {
    return null // Don't show on web
  }

  return (
    <div className="fixed top-0 right-0 flex gap-1 p-2 bg-background border-b border-border z-50">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 hover:bg-secondary"
        onClick={minimizeWindow}
        title="Minimize"
      >
        <Minus className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 hover:bg-secondary"
        onClick={maximizeWindow}
        title="Maximize"
      >
        <Square className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 hover:bg-destructive/90 hover:text-destructive-foreground"
        onClick={closeWindow}
        title="Close"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
