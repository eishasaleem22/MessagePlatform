"use client"

import { isElectronApp } from "@/lib/electron-bridge"

export function TrayIndicator() {
  if (!isElectronApp()) {
    return null
  }

  return <div className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">Desktop App</div>
}
