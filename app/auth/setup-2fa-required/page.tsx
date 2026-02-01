"use client"

import { useState, useEffect } from "react"
import { useRouter } from 'next/navigation'
import OTPInput from "@/components/auth/otp-input"
import PasswordStrength from "@/components/auth/password-strength"

export default function Setup2FARequiredPage() {
  const router = useRouter()
  const [step, setStep] = useState<"send-otp" | "verify-otp" | "set-password" | "complete">("send-otp")
  const [otp, setOtp] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [userEmail, setUserEmail] = useState("")
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Check if user data exists in localStorage
    const storedUser = localStorage.getItem("user")
    if (!storedUser) {
      router.push("/auth/login")
      return
    }

    const userData = JSON.parse(storedUser)
    setUser(userData)
    setUserEmail(userData.email)

    // Auto-send OTP on page load
    handleSendOTP()
  }, [])

  const handleSendOTP = async () => {
    setLoading(true)
    setError("")

    try {
      const userData = JSON.parse(localStorage.getItem("user") || "{}")
      
      let tempToken = localStorage.getItem("tempToken")
      
      if (!tempToken) {
        const tempTokenResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/create-temp-token`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: userData._id,
              email: userData.email,
              phoneNumber: localStorage.getItem("phoneNumber"),
            }),
          }
        )

        if (!tempTokenResponse.ok) {
          const tempError = await tempTokenResponse.json()
          throw new Error(tempError.error || "Failed to create temporary token")
        }

        const { tempToken: newTempToken } = await tempTokenResponse.json()
        tempToken = newTempToken
        localStorage.setItem("tempToken", tempToken!)
        console.log("[v0] Temporary token created for 2FA setup")
      }

      // Now send OTP with the temporary token
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-2fa-enable-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tempToken!}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP")
      }

      console.log("[v0] OTP sent successfully for 2FA setup")
      setStep("verify-otp")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending OTP")
      console.error("[v0] Error:", err)
    } finally {
      setLoading(false)
    }
  }

  const validatePassword = (pwd: string) => {
    const requirements = {
      minLength: pwd.length >= 8,
      hasUppercase: /[A-Z]/.test(pwd),
      hasLowercase: /[a-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasSymbol: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd),
    }
    return Object.values(requirements).every((req) => req)
  }

  const handleVerifyOTP = async () => {
    setLoading(true)
    setError("")

    try {
      if (otp.length !== 6) {
        setError("Please enter a valid 6-digit OTP")
        setLoading(false)
        return
      }

      setStep("set-password")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleSetPassword = async () => {
    setLoading(true)
    setError("")

    try {
      if (!password || !confirmPassword) {
        setError("Please enter and confirm your password")
        setLoading(false)
        return
      }

      if (!validatePassword(password)) {
        setError("Password must be at least 8 characters with uppercase, lowercase, number, and symbol")
        setLoading(false)
        return
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match")
        setLoading(false)
        return
      }

      const tempToken = localStorage.getItem("tempToken")
      if (!tempToken) {
        throw new Error("Session expired. Please login again.")
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-2fa-enable-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tempToken}`,
          },
          body: JSON.stringify({ otp, password }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to enable 2FA")
      }

      // Mark 2FA setup as complete
      const completeResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/mark-2fa-setup-complete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tempToken}`,
          },
        }
      )

      if (!completeResponse.ok) {
        throw new Error("Failed to complete 2FA setup")
      }

      setStep("complete")

      // Clear temporary data and redirect
      setTimeout(() => {
        localStorage.removeItem("user")
        localStorage.removeItem("phoneNumber")
        localStorage.removeItem("tempToken")
        router.push("/auth/login")
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error setting password")
      console.error("[v0] Error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
      <div className="w-full max-w-md">
        <div className="bg-background rounded-2xl shadow-xl p-6 sm:p-8 border border-border/50">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary mb-4">
              <span className="text-2xl font-bold text-white">🔒</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-2">2FA Required</h1>
            <p className="text-foreground/60">Your role has been upgraded. Please set up 2FA to continue.</p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-lg text-sm border border-destructive/20">
              {error}
            </div>
          )}

          {step === "send-otp" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                <p className="text-sm text-foreground/70">
                  We're sending a verification code to <span className="font-semibold">{userEmail}</span>
                </p>
              </div>
              {loading && (
                <div className="text-center py-4">
                  <p className="text-foreground/60">Sending OTP...</p>
                </div>
              )}
            </div>
          )}

          {step === "verify-otp" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
                <p className="text-sm text-foreground/70">
                  We've sent a verification code to <span className="font-semibold">{userEmail}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <OTPInput value={otp} onChange={setOtp} />
              </div>

              <button
                onClick={handleVerifyOTP}
                disabled={otp.length !== 6 || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify Code"}
              </button>
            </div>
          )}

          {step === "set-password" && (
            <div className="space-y-4">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                <p className="text-sm text-yellow-700">
                  <strong>Next Step:</strong> Create a strong password for your 2FA verification
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Create Password</label>
                <input
                  type="password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
                <div className="mt-4">
                  <PasswordStrength password={password} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Confirm Password</label>
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>

              <button
                onClick={handleSetPassword}
                disabled={!password || !validatePassword(password) || password !== confirmPassword || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Setting up..." : "Complete 2FA Setup"}
              </button>
            </div>
          )}

          {step === "complete" && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
                <span className="text-2xl">✓</span>
              </div>
              <h2 className="text-xl font-semibold text-foreground">2FA Setup Complete!</h2>
              <p className="text-foreground/60">Your account is now secured. Redirecting to login...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
