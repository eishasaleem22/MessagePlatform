"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import OTPInput from "@/components/auth/otp-input"
import PhoneInput from "@/components/auth/phone-input"
import EmailInput from "@/components/auth/email-input"
import MaskedEmail from "@/components/auth/masked-email"

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<"phone" | "email" | "email-otp" | "details" | "about">("phone")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [email, setEmail] = useState("")
  const [emailOtp, setEmailOtp] = useState("")
  const [name, setName] = useState("")
  const [dob, setDob] = useState("")
  const [about, setAbout] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleVerifyPhone = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.errorCode === "USER_ALREADY_EXISTS") {
          setError("This phone number is already registered. Redirecting to login...")
          setTimeout(() => {
            router.push("/auth/login")
          }, 2000)
          return
        }
        throw new Error(data.error || "Failed to verify phone")
      }

      setStep("email")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying phone")
    } finally {
      setLoading(false)
    }
  }

  const handleSendEmailOTP = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/send-email-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, email }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to send email OTP")
      }

      setStep("email-otp")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending email OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyEmailOTP = async () => {
    setLoading(true)
    setError("")
    try {
      if (emailOtp.length !== 6) throw new Error("Please enter a valid 6-digit OTP")
      setStep("details")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error verifying OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async () => {
    setLoading(true)
    setError("")
    try {
      if (!name) {
        setError("Please enter your name")
        setLoading(false)
        return
      }

      if (!dob) {
        setError("Please enter your date of birth")
        setLoading(false)
        return
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber,
          email,
          emailOtp,
          name,
          dob,
          about,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.errorCode === "USER_ALREADY_EXISTS") {
          setError("This phone number is already registered. Redirecting to login...")
          setTimeout(() => {
            router.push("/auth/login")
          }, 2000)
          return
        }
        throw new Error(data.error || "Signup failed")
      }

      localStorage.setItem("token", data.token)
      localStorage.setItem("user", JSON.stringify(data.user))
      router.push("/chat")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error during signup")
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
              <span className="text-2xl font-bold text-white">L</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-2">Lock Talk</h1>
            <p className="text-foreground/60">Create your account</p>
          </div>

          {error && (
            <div
              className={`mb-4 p-4 rounded-lg text-sm border ${
                error.includes("Redirecting")
                  ? "bg-primary/10 text-primary border-primary/20"
                  : "bg-destructive/10 text-destructive border-destructive/20"
              }`}
            >
              {error}
            </div>
          )}

          {step === "phone" && (
            <div className="space-y-4">
              <PhoneInput value={phoneNumber} onChange={setPhoneNumber} />
              <button
                onClick={handleVerifyPhone}
                disabled={!phoneNumber || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Continue"}
              </button>
            </div>
          )}

          {step === "email" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 mb-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Phone:</span> +92 {phoneNumber}
                </p>
              </div>
              <EmailInput value={email} onChange={setEmail} />
              {/* <p className="text-xs text-foreground/60 mt-2">We'll send a verification code to this email</p> */}
              <button
                onClick={handleSendEmailOTP}
                disabled={!email || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Sending Code..." : "Send Verification Code"}
              </button>
              <button
                onClick={() => {
                  setStep("phone")
                  setEmail("")
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Change Phone Number
              </button>
            </div>
          )}

          {step === "email-otp" && (
            <div className="space-y-4">
              <MaskedEmail email={email} />
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Enter 6-Digit Code</label>
                <p className="text-sm text-foreground/60 mb-4">
                  Check your email for the verification code. Code expires in 5 minutes.
                </p>
                <OTPInput value={emailOtp} onChange={setEmailOtp} />
              </div>
              <button
                onClick={handleVerifyEmailOTP}
                disabled={emailOtp.length !== 6 || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Verifying..." : "Verify Code"}
              </button>
              <button
                onClick={() => {
                  setStep("email")
                  setEmailOtp("")
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Change Email
              </button>
            </div>
          )}

          {step === "details" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Email:</span> {email}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Full Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="off"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Date of Birth</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                />
              </div>
              <button
                onClick={() => setStep("about")}
                disabled={!name || !dob || loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
              <button
                onClick={() => {
                  setStep("email-otp")
                  setName("")
                  setDob("")
                }}
                className="w-full text-primary font-semibold py-2 hover:bg-primary/5 rounded-lg transition"
              >
                Back to Email Verification
              </button>
            </div>
          )}

          {step === "about" && (
            <div className="space-y-4">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                <p className="text-sm text-foreground/70">
                  <span className="font-semibold">Name:</span> {name}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">About You (Optional)</label>
                <textarea
                  placeholder="Tell us about yourself..."
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  maxLength={150}
                  rows={4}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background resize-none"
                />
                <p className="text-xs text-foreground/50 mt-1">{about.length}/150 characters</p>
              </div>
              <button
                onClick={handleSignup}
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
              <button
                onClick={() => setStep("details")}
                className="w-full text-foreground/60 font-semibold py-2 hover:bg-foreground/5 rounded-lg transition"
              >
                Back
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-foreground/60 text-sm">
              Already have an account?{" "}
              <Link href="/auth/login" className="text-primary font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
