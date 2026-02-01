"use client"

import type React from "react"

interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
}

export default function PhoneInput({ value, onChange }: PhoneInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let input = e.target.value.replace(/\D/g, "")

    // Remove leading 0 if user types it
    if (input.startsWith("0")) {
      input = input.substring(1)
    }

    // Limit to 10 digits (Pakistan mobile numbers without country code)
    if (input.length > 10) {
      input = input.substring(0, 10)
    }

    onChange(input)
  }

  // Format display with +92 prefix
  const displayValue = value ? `+92 ${value}` : "+92 "

  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-2">Phone Number</label>
      <div className="flex items-center gap-2">
        <div className="px-3 py-2 border border-border rounded-lg bg-surface text-foreground font-medium whitespace-nowrap">
          +92
        </div>
        <input
          type="tel"
          placeholder="3001234567"
          value={value}
          onChange={handleChange}
          maxLength={10}
          autoComplete="off"
          className="flex-1 px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-foreground bg-background"
        />
      </div>
      <p className="text-xs text-foreground/60 mt-2">10-digit Pakistan mobile number</p>
    </div>
  )
}
