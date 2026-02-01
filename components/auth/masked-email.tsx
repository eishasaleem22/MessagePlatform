"use client"

interface MaskedEmailProps {
  email: string
}

export default function MaskedEmail({ email }: MaskedEmailProps) {
  const maskEmail = (email: string) => {
    const [localPart, domain] = email.split("@")
    if (localPart.length <= 2) {
      return `${localPart}***@${domain}`
    }
    const visible = localPart.substring(0, 2)
    const masked = "*".repeat(Math.max(1, localPart.length - 2))
    return `${visible}${masked}@${domain}`
  }

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 mb-4">
      <p className="text-sm text-foreground/70">
        <span className="font-semibold">Verification code sent to:</span>
        <br />
        <span className="font-mono text-primary">{maskEmail(email)}</span>
      </p>
    </div>
  )
}
