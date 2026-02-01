"use client"

import { useState, useEffect } from "react"
import { Check, X } from "lucide-react"

interface PasswordStrengthProps {
  password: string
}

export default function PasswordStrength({ password }: PasswordStrengthProps) {
  const [requirements, setRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSymbol: false,
  })

  useEffect(() => {
    setRequirements({
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSymbol: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    })
  }, [password])

  const allMet = Object.values(requirements).every((req) => req)

  const RequirementItem = ({ met, label }: { met: boolean; label: string }) => (
    <div className="flex items-center gap-2">
      {met ? <Check className="w-4 h-4 text-green-500" /> : <X className="w-4 h-4 text-foreground/30" />}
      <span className={`text-sm ${met ? "text-foreground" : "text-foreground/50"}`}>{label}</span>
    </div>
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <RequirementItem met={requirements.minLength} label="At least 8 characters" />
        <RequirementItem met={requirements.hasUppercase} label="Uppercase (A-Z)" />
        <RequirementItem met={requirements.hasLowercase} label="Lowercase (a-z)" />
        <RequirementItem met={requirements.hasNumber} label="Number (0-9)" />
        <RequirementItem met={requirements.hasSymbol} label="Symbol (!@#$%^&*)" />
      </div>

      {password && (
        <div className="pt-2">
          <div className="h-2 bg-foreground/10 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                allMet
                  ? "w-full bg-green-500"
                  : Object.values(requirements).filter(Boolean).length >= 4
                    ? "w-3/4 bg-yellow-500"
                    : Object.values(requirements).filter(Boolean).length >= 2
                      ? "w-1/2 bg-orange-500"
                      : "w-1/4 bg-red-500"
              }`}
            />
          </div>
          <p className="text-xs text-foreground/60 mt-1">
            {allMet ? "✓ Strong password" : "Password requirements not met"}
          </p>
        </div>
      )}
    </div>
  )
}
