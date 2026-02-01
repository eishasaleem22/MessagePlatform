"use client"

import { useEffect, useState } from "react"
import { isElectronApp } from "./electron-bridge"

export function useIsElectron() {
  const [isElectron, setIsElectron] = useState(false)

  useEffect(() => {
    setIsElectron(isElectronApp())
  }, [])

  return isElectron
}

export function useAppInfo() {
  const [appInfo, setAppInfo] = useState({
    isElectron: false,
    version: "Web Version",
  })

  useEffect(() => {
    const getInfo = async () => {
      const isElectron = isElectronApp()
      let version = "Web Version"

      if (isElectron && typeof window !== "undefined" && (window as any).electron) {
        try {
          version = await (window as any).electron.getVersion()
        } catch (error) {
          console.error("Failed to get app version:", error)
        }
      }

      setAppInfo({ isElectron, version })
    }

    getInfo()
  }, [])

  return appInfo
}
