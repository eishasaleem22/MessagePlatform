"use client"

interface EmailInputProps {
  value: string
  onChange: (value: string) => void
}

export default function EmailInput({ value, onChange }: EmailInputProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-2">Email Address</label>
      <input
        type="email"
        placeholder="example@gmail.com"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
      />
      <p className="text-xs text-foreground/60 mt-2">We'll send a verification code to this email</p>
    </div>
  )
}
