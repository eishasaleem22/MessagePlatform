"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import OTPInput from "@/components/auth/otp-input"
import { AlertCircle } from "lucide-react"

interface SensitiveOperation2FAModalProps {
  isOpen: boolean
  operationType: "add_admin" | "remove_admin" | "change_role"
  operationDetails: string
  onConfirm: () => Promise<void>
  onCancel: () => void
}

export default function SensitiveOperation2FAModal({
  isOpen,
  operationType,
  operationDetails,
  onConfirm,
  onCancel,
}: SensitiveOperation2FAModalProps) {
  const [step, setStep] = useState<"verify-2fa" | "send-otp" | "verify-otp">("verify-2fa")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [userEmail, setUserEmail] = useState("")

  const operationLabels: Record<string, { title: string; description: string }> = {
    add_admin: {
      title: "Confirm Admin Addition",
      description: "Adding a new administrator requires 2FA verification for security.",
    },
    remove_admin: {
      title: "Confirm Admin Removal",
      description: "Removing an administrator requires 2FA verification for security.",
    },
    change_role: {
      title: "Confirm Role Change",
      description: "Changing a user's role requires 2FA verification for security.",
    },
  }

  const handleSend2FAOTP = async () => {
    setLoading(true)
    setError("")

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-sensitive-operation-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to send OTP")
      }

      const data = await response.json()
      setUserEmail(data.email)
      setStep("send-otp")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending OTP")
      console.error("[v0] Error sending 2FA OTP:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleVerify2FAOTP = async () => {
    setLoading(true)
    setError("")

    if (otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP")
      setLoading(false)
      return
    }

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-sensitive-operation-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ otp }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Invalid OTP")
      }

      // OTP verified successfully, now execute the operation
      await onConfirm()
      setStep("verify-2fa")
      setOtp("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying OTP")
      console.error("[v0] Error verifying 2FA OTP:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setStep("verify-2fa")
    setOtp("")
    setError("")
    onCancel()
  }

  if (!isOpen) return null

  const operationInfo = operationLabels[operationType]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <CardTitle>{operationInfo.title}</CardTitle>
              <CardDescription>{operationInfo.description}</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Operation Details */}
          <div className="p-3 bg-muted rounded-lg border border-border">
            <p className="text-sm text-foreground/70">
              <span className="font-medium">Operation:</span> {operationDetails}
            </p>
          </div>

          {/* Verify 2FA Step */}
          {step === "verify-2fa" && (
            <div className="space-y-4">
              <p className="text-sm text-foreground/70">
                This is a sensitive operation. We'll send you a verification code to confirm your identity.
              </p>
              <Button onClick={handleSend2FAOTP} disabled={loading} className="w-full">
                {loading ? "Sending..." : "Send Verification Code"}
              </Button>
            </div>
          )}

          {/* Send OTP Step */}
          {step === "send-otp" && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-sm text-blue-700">
                  A 6-digit verification code has been sent to <span className="font-semibold">{userEmail}</span>
                </p>
              </div>
              <Button onClick={() => setStep("verify-otp")} variant="outline" className="w-full">
                I Have the Code
              </Button>
            </div>
          )}

          {/* Verify OTP Step */}
          {step === "verify-otp" && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <OTPInput value={otp} onChange={setOtp} />
                <p className="text-xs text-foreground/60 mt-2">Code expires in 5 minutes</p>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={handleVerify2FAOTP} disabled={otp.length !== 6 || loading} className="flex-1">
                  {loading ? "Verifying..." : "Verify"}
                </Button>
                <Button onClick={handleCancel} variant="outline" className="flex-1 bg-transparent" disabled={loading}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
