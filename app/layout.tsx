import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { WindowControls } from "@/components/electron/window-controls"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Lock Talk",
  description: "A modern messaging and calling application",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <WindowControls />
        {children}
      </body>
    </html>
  )
}
