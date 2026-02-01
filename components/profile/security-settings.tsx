"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import PasswordStrength from "@/components/auth/password-strength"
import OTPInput from "@/components/auth/otp-input"

interface SecuritySettingsProps {
  user: any
  setUser: (user: any) => void
}

export default function SecuritySettings({ user, setUser }: SecuritySettingsProps) {
  const [activeTab, setActiveTab] = useState("2fa")
  const [twoFAEnabled, setTwoFAEnabled] = useState(user?.twoFAEnabled || false)
  const [twoFAStep, setTwoFAStep] = useState<"setup" | "send-otp" | "verify-otp" | "password" | "confirm">("setup")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [otp, setOtp] = useState("")
  const [userEmail, setUserEmail] = useState("")
  const [changePasswordStep, setChangePasswordStep] = useState<
    "current" | "send-otp" | "verify-otp" | "new" | "confirm"
  >("current")
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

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

  const handleSendPasswordChangeOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")

    if (!passwordData.currentPassword) {
      setMessage("Please enter your current password")
      setLoading(false)
      return
    }

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-password-change-otp`, {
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
      setChangePasswordStep("send-otp")
      setMessage("OTP sent to your email. Please check your inbox.")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error sending OTP")
      console.error("Error:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyPasswordChangeOTP = async () => {
    setLoading(true)
    setMessage("")

    try {
      if (otp.length !== 6) {
        setMessage("Please enter a valid 6-digit OTP")
        setLoading(false)
        return
      }

      if (!passwordData.newPassword || !passwordData.confirmPassword) {
        setMessage("Please enter and confirm your new password")
        setLoading(false)
        return
      }

      if (!validatePassword(passwordData.newPassword)) {
        setMessage("New password does not meet all requirements")
        setLoading(false)
        return
      }

      if (passwordData.newPassword !== passwordData.confirmPassword) {
        setMessage("New passwords do not match")
        setLoading(false)
        return
      }

      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-password-change-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          otp,
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to change password")
      }

      setMessage("Password changed successfully with email OTP verification!")
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setOtp("")
      setChangePasswordStep("current")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error changing password")
      console.error("[v0] Error:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggle2FA = async () => {
    if (!twoFAEnabled) {
      // Enabling 2FA - send OTP first
      setLoading(true)
      setMessage("")

      try {
        const token = localStorage.getItem("token")
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-2fa-enable-otp`, {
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
        setTwoFAStep("send-otp")
        setMessage("OTP sent to your email. Please check your inbox.")
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Error sending OTP")
        console.error("Error:", error)
      } finally {
        setLoading(false)
      }
    } else {
      // Disabling 2FA - send OTP first
      setLoading(true)
      setMessage("")

      try {
        const token = localStorage.getItem("token")
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-2fa-disable-otp`, {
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
        setTwoFAStep("verify-otp")
        setMessage("OTP sent to your email. Please verify to disable 2FA.")
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Error sending OTP")
        console.error("Error:", error)
      } finally {
        setLoading(false)
      }
    }
  }

  const handleVerifyOTPForEnable = async () => {
    setLoading(true)
    setMessage("")

    try {
      if (otp.length !== 6) {
        setMessage("Please enter a valid 6-digit OTP")
        setLoading(false)
        return
      }

      if (!password || !confirmPassword) {
        setMessage("Please enter and confirm your password")
        setLoading(false)
        return
      }

      if (!validatePassword(password)) {
        setMessage("Password does not meet all requirements")
        setLoading(false)
        return
      }

      if (password !== confirmPassword) {
        setMessage("Passwords do not match")
        setLoading(false)
        return
      }

      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-2fa-enable-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ otp, password }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to enable 2FA")
      }

      const data = await response.json()

      console.log("[v0] 2FA enabled with OTP verification:", data)

      const updatedUser = { ...user, twoFAEnabled: true }
      setTwoFAEnabled(true)
      setUser(updatedUser)
      localStorage.setItem("user", JSON.stringify(updatedUser))

      setMessage("2FA enabled successfully with email OTP verification!")
      setPassword("")
      setConfirmPassword("")
      setOtp("")
      setTwoFAStep("setup")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error enabling 2FA")
      console.error("[v0] Error:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTPForDisable = async () => {
    setLoading(true)
    setMessage("")

    try {
      if (otp.length !== 6) {
        setMessage("Please enter a valid 6-digit OTP")
        setLoading(false)
        return
      }

      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-2fa-disable-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ otp }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to disable 2FA")
      }

      const updatedUser = { ...user, twoFAEnabled: false }
      setTwoFAEnabled(false)
      setUser(updatedUser)
      localStorage.setItem("user", JSON.stringify(updatedUser))

      setMessage("2FA disabled successfully!")
      setOtp("")
      setTwoFAStep("setup")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error disabling 2FA")
      console.error("Error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-foreground mb-6">Security Settings</h2>

      {message && (
        <div
          className={`mb-4 p-4 rounded-lg ${
            message.includes("successfully")
              ? "bg-green-500/10 text-green-700 border border-green-500/20"
              : "bg-red-500/10 text-red-700 border border-red-500/20"
          }`}
        >
          {message}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6 border-b border-border">
        <button
          onClick={() => setActiveTab("2fa")}
          className={`px-4 py-3 font-medium transition border-b-2 ${
            activeTab === "2fa"
              ? "border-primary text-primary"
              : "border-transparent text-foreground/60 hover:text-foreground"
          }`}
        >
          Two-Factor Authentication
        </button>
        <button
          onClick={() => setActiveTab("password")}
          className={`px-4 py-3 font-medium transition border-b-2 ${
            activeTab === "password"
              ? "border-primary text-primary"
              : "border-transparent text-foreground/60 hover:text-foreground"
          }`}
        >
          Change Password
        </button>
      </div>

      {/* 2FA Section */}
      {activeTab === "2fa" && (
        <div className="space-y-6">
          {twoFAStep === "setup" && (
            <div className="p-6 border border-border rounded-lg bg-muted/30">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Two-Factor Authentication</h3>
                  <p className="text-sm text-foreground/60">
                    Add an extra layer of security to your account. You'll need to verify via email OTP and enter a
                    password when signing in.
                  </p>
                </div>
                <button
                  onClick={handleToggle2FA}
                  disabled={loading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    twoFAEnabled ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      twoFAEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {twoFAEnabled && (
                <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded text-sm text-green-700">
                  Two-Factor Authentication is currently enabled on your account.
                </div>
              )}
            </div>
          )}

          {twoFAStep === "send-otp" && (
            <div className="p-6 border border-border rounded-lg bg-muted/30 space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                <h3 className="font-semibold text-foreground mb-2">Email Verification Required</h3>
                <p className="text-sm text-foreground/70">
                  We've sent a verification code to <span className="font-semibold">{userEmail}</span>. Please enter it
                  below to proceed.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <OTPInput value={otp} onChange={setOtp} />
                <p className="text-xs text-foreground/60 mt-2">Code expires in 5 minutes</p>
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

              <div className="flex gap-3">
                <button
                  onClick={handleVerifyOTPForEnable}
                  disabled={
                    otp.length !== 6 ||
                    !password ||
                    !validatePassword(password) ||
                    password !== confirmPassword ||
                    loading
                  }
                  className="flex-1 bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Verifying..." : "Enable 2FA"}
                </button>
                <button
                  onClick={() => {
                    setTwoFAStep("setup")
                    setPassword("")
                    setConfirmPassword("")
                    setOtp("")
                  }}
                  className="flex-1 text-primary font-semibold py-3 hover:bg-primary/5 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {twoFAStep === "verify-otp" && (
            <div className="p-6 border border-border rounded-lg bg-muted/30 space-y-4">
              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 mb-4">
                <h3 className="font-semibold text-foreground mb-2">Verify to Disable 2FA</h3>
                <p className="text-sm text-foreground/70">
                  We've sent a verification code to <span className="font-semibold">{userEmail}</span>. Please enter it
                  to disable 2FA.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <OTPInput value={otp} onChange={setOtp} />
                <p className="text-xs text-foreground/60 mt-2">Code expires in 5 minutes</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleVerifyOTPForDisable}
                  disabled={otp.length !== 6 || loading}
                  className="flex-1 bg-destructive hover:bg-destructive/90 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Verifying..." : "Disable 2FA"}
                </button>
                <button
                  onClick={() => {
                    setTwoFAStep("setup")
                    setOtp("")
                  }}
                  className="flex-1 text-primary font-semibold py-3 hover:bg-primary/5 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>How it works:</strong> When 2FA is enabled, you'll need to verify via email OTP and enter your
              password during login for added security.
            </p>
          </div>
        </div>
      )}

      {/* Change Password Section */}
      {activeTab === "password" && (
        <div className="space-y-6">
          {!twoFAEnabled && (
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <p className="text-sm text-yellow-700">
                <strong>Note:</strong> You need to enable 2FA first to set a password. Go to the Two-Factor
                Authentication tab to enable it.
              </p>
            </div>
          )}

          {twoFAEnabled && (
            <>
              {changePasswordStep === "current" && (
                <form onSubmit={handleSendPasswordChangeOTP} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Current Password</label>
                    <input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                      placeholder="Enter your current password"
                      required
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? "Sending OTP..." : "Send Verification Code"}
                  </Button>
                </form>
              )}

              {changePasswordStep === "send-otp" && (
                <div className="p-6 border border-border rounded-lg bg-muted/30 space-y-4">
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                    <h3 className="font-semibold text-foreground mb-2">Email Verification Required</h3>
                    <p className="text-sm text-foreground/70">
                      We've sent a verification code to <span className="font-semibold">{userEmail}</span>. Please enter
                      it below to proceed with changing your password.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                    <OTPInput value={otp} onChange={setOtp} />
                    <p className="text-xs text-foreground/60 mt-2">Code expires in 5 minutes</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">New Password</label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                      placeholder="Enter your new password"
                      required
                    />
                    <div className="mt-4">
                      <PasswordStrength password={passwordData.newPassword} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Confirm New Password</label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                      placeholder="Confirm your new password"
                      required
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={handleVerifyPasswordChangeOTP}
                      disabled={
                        otp.length !== 6 ||
                        !passwordData.newPassword ||
                        !validatePassword(passwordData.newPassword) ||
                        passwordData.newPassword !== passwordData.confirmPassword ||
                        loading
                      }
                      className="flex-1 bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? "Verifying..." : "Change Password"}
                    </button>
                    <button
                      onClick={() => {
                        setChangePasswordStep("current")
                        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
                        setOtp("")
                      }}
                      className="flex-1 text-primary font-semibold py-3 hover:bg-primary/5 rounded-lg transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
