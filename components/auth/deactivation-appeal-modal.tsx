"use client"

import { useState } from "react"
import { AlertCircle, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface DeactivationAppealModalProps {
  isOpen: boolean
  phoneNumber: string
  onClose: () => void
  onSubmit: (reason: string, description: string) => Promise<void>
}

export default function DeactivationAppealModal({
  isOpen,
  phoneNumber,
  onClose,
  onSubmit,
}: DeactivationAppealModalProps) {
  const [reason, setReason] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSubmit = async () => {
    setError("")

    if (!reason.trim()) {
      setError("Please select a reason for your appeal")
      return
    }

    if (!description.trim()) {
      setError("Please provide details about your appeal")
      return
    }

    if (description.length < 20) {
      setError("Please provide at least 20 characters in your appeal details")
      return
    }

    setLoading(true)

    try {
      await onSubmit(reason, description)
      setSuccess(true)
      setTimeout(() => {
        setReason("")
        setDescription("")
        setSuccess(false)
        onClose()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit appeal")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <DialogTitle>Account Deactivation Appeal</DialogTitle>
          </div>
          <DialogDescription>
            Your account has been deactivated. You can appeal this decision to our support team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Account Info */}
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold">Phone:</span> +92 {phoneNumber}
            </p>
          </div>

          {/* Warning */}
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <p className="text-sm text-destructive">
              Your account was deactivated due to policy violations. Please explain why your account should be
              reactivated.
            </p>
          </div>

          {/* Appeal Form */}
          {!success ? (
            <>
              {/* Reason Dropdown */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Reason for Appeal <span className="text-destructive">*</span>
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a reason...</option>
                  <option value="mistaken_violation">I believe this was a mistaken violation</option>
                  <option value="account_hacked">My account was hacked</option>
                  <option value="misunderstanding">I misunderstood the community guidelines</option>
                  <option value="changed_behavior">I have changed my behavior</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Appeal Details <span className="text-destructive">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Please explain your situation in detail. Why should your account be reactivated? (minimum 20 characters)"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary resize-none h-32"
                />
                <p className="text-xs text-muted-foreground mt-1">{description.length} characters</p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm border border-destructive/20">
                  {error}
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose} disabled={loading} className="flex-1 bg-transparent">
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={loading || !reason || !description} className="flex-1 gap-2">
                  {loading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Appeal
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : (
            /* Success Message */
            <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-center">
              <p className="text-sm font-semibold text-green-700 mb-2">Appeal Submitted Successfully! ✓</p>
              <p className="text-xs text-green-600">
                Our support team will review your appeal within 24-48 hours. You'll receive a notification once we've
                made a decision.
              </p>
            </div>
          )}

          {/* Info Box */}
          <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
            <p className="text-xs text-blue-700">
              <span className="font-semibold">Note:</span> Please provide honest and detailed information. Appeals are
              reviewed by our support team.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
