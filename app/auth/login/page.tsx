"use client"

import { useState } from "react"
import { useRouter } from 'next/navigation'
import Link from "next/link"
import OTPInput from "@/components/auth/otp-input"
import PhoneInput from "@/components/auth/phone-input"
import MaskedEmail from "@/components/auth/masked-email"
import PasswordStrength from "@/components/auth/password-strength"
import DeactivationAppealModal from "@/components/auth/deactivation-appeal-modal"

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<"phone" | "otp" | "password" | "forgot-password-otp" | "forgot-password-new">(
    "phone",
  )
  const [phoneNumber, setPhoneNumber] = useState("")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [forgotPasswordData, setForgotPasswordData] = useState({
    newPassword: "",
    confirmPassword: "",
  })
  const [showAppealModal, setShowAppealModal] = useState(false)

  const handleSendOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login-send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP")
      }

      setEmail(data.email)
      setStep("otp")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/login-verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, otp }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 403 && data.error?.includes("deactivated")) {
          setError("")
          setShowAppealModal(true)
          return
        }
        throw new Error(data.error || "Invalid OTP or login failed")
      }

      if (data.requiresTwoFASetup && data.user.twoFARequired && !data.user.twoFAEnabled) {
        // Store user data temporarily for 2FA setup flow
        localStorage.setItem("user", JSON.stringify(data.user))
        localStorage.setItem("phoneNumber", phoneNumber)
        // Redirect to 2FA setup page
        router.push("/auth/setup-2fa-required")
        return
      }

      if (data.user.twoFAEnabled) {
        // 2FA is enabled, ask for password
        setStep("password")
      } else {
        localStorage.setItem("token", data.token)
        localStorage.setItem("user", JSON.stringify(data.user))
        router.push("/")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying OTP")
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordVerification = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Invalid password")
      }

      localStorage.setItem("lastPasswordVerification", Date.now().toString())
      localStorage.setItem("token", data.token)
      localStorage.setItem("user", JSON.stringify(data.user))

      router.push("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying password")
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

  const handleSendForgotPasswordOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-forgot-password-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send OTP")
      }

      setEmail(data.email)
      setStep("forgot-password-otp")
      setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyForgotPasswordOTP = async () => {
    setLoading(true)
    setError("")

    try {
      if (otp.length !== 6) {
        setError("Please enter a valid 6-digit OTP")
        setLoading(false)
        return
      }

      if (!forgotPasswordData.newPassword || !forgotPasswordData.confirmPassword) {
        setError("Please enter and confirm your new password")
        setLoading(false)
        return
      }

      if (!validatePassword(forgotPasswordData.newPassword)) {
        setError("New password does not meet all requirements")
        setLoading(false)
        return
      }

      if (forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword) {
        setError("New passwords do not match")
        setLoading(false)
        return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/verify-forgot-password-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber,
          otp,
          newPassword: forgotPasswordData.newPassword,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to reset password")
      }

      setError("")
      setPassword("")
      setOtp("")
      setForgotPasswordData({ newPassword: "", confirmPassword: "" })
      setStep("password")
      alert("Password reset successfully! Please sign in with your new password.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error resetting password")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitAppeal = async (reason: string, description: string) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/submit-deactivation-appeal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phoneNumber,
        reason,
        description,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || "Failed to submit appeal")
    }

    setError("Appeal submitted successfully! Our support team will review it shortly.")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-4">
      <div className="w-full max-w-md">
        <div className="bg-background rounded-2xl shadow-xl p-6 sm:p-8 border border-border/50">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary mb-4">
              <span className="text-2xl font-bold text-white">L</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-2">Lock Talk</h1>
            <p className="text-foreground/60">Sign in to your account</p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-destructive/10 text-destructive rounded-lg text-sm border border-destructive/20">
              {error}
            </div>
          )}

          {step === "phone" && (
            <div className="space-y-4">
              <div>
                <PhoneInput value={phoneNumber} onChange={setPhoneNumber} />
              </div>
              <button
                onClick={handleSendOTP}
                disabled={!phoneNumber || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Sending..." : "Send Verification Code"}
              </button>
            </div>
          )}

          {step === "otp" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 mb-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Phone:</span> +92 {phoneNumber}
                </p>
              </div>
              {email && <MaskedEmail email={email} />}
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <p className="text-sm text-foreground/60 mb-4">Check your registered email for the verification code</p>
                <OTPInput value={otp} onChange={setOtp} />
              </div>
              <button
                onClick={handleVerifyOTP}
                disabled={otp.length !== 6 || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify Code"}
              </button>
              <button
                onClick={() => {
                  setStep("phone")
                  setOtp("")
                  setEmail("")
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Change Phone Number
              </button>
            </div>
          )}

          {step === "password" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Security Verification</span>
                </p>
                <p className="text-xs text-foreground/60 mt-2">
                  For security, please enter your password to complete login. This is required every 5 minutes.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Enter Your Password</label>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>
              <button
                onClick={handlePasswordVerification}
                disabled={!password || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify & Sign In"}
              </button>
              <button
                onClick={handleSendForgotPasswordOTP}
                disabled={loading}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Forgot Password?
              </button>
              <button
                onClick={() => {
                  setStep("otp")
                  setPassword("")
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Back to OTP
              </button>
            </div>
          )}

          {step === "forgot-password-otp" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Reset Password</span>
                </p>
                <p className="text-xs text-foreground/60 mt-2">
                  We've sent a verification code to your email. Enter it below along with your new password.
                </p>
              </div>
              {email && <MaskedEmail email={email} />}
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <OTPInput value={otp} onChange={setOtp} />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">New Password</label>
                <input
                  type="password"
                  placeholder="Create a strong password"
                  value={forgotPasswordData.newPassword}
                  onChange={(e) => setForgotPasswordData({ ...forgotPasswordData, newPassword: e.target.value })}
                  autoComplete="new-password"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
                <div className="mt-3">
                  <PasswordStrength password={forgotPasswordData.newPassword} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Confirm New Password</label>
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={forgotPasswordData.confirmPassword}
                  onChange={(e) => setForgotPasswordData({ ...forgotPasswordData, confirmPassword: e.target.value })}
                  autoComplete="new-password"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>
              <button
                onClick={handleVerifyForgotPasswordOTP}
                disabled={otp.length !== 6 || !forgotPasswordData.newPassword || !validatePassword(forgotPasswordData.newPassword) || forgotPasswordData.newPassword !== forgotPasswordData.confirmPassword || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
              <button
                onClick={() => {
                  setStep("password")
                  setOtp("")
                  setForgotPasswordData({ newPassword: "", confirmPassword: "" })
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Back to Login
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-foreground/60 text-sm">
              Don't have an account?{" "}
              <Link href="/auth/signup" className="text-primary font-semibold hover:underline">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
      <DeactivationAppealModal
        isOpen={showAppealModal}
        phoneNumber={phoneNumber}
        onClose={() => {
          setShowAppealModal(false)
          setOtp("")
          setEmail("")
          setStep("phone")
        }}
        onSubmit={handleSubmitAppeal}
      />
    </div>
  )
}
