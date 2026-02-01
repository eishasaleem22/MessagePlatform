"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useAppInfo } from "@/lib/use-electron"

export function AppInfoDialog() {
  const { isElectron, version } = useAppInfo()

  if (!isElectron) {
    return null
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          About
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>About LockTalk</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">Application</p>
            <p className="font-medium">LockTalk Desktop</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Version</p>
            <p className="font-medium">{version}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Type</p>
            <p className="font-medium">Native Desktop Application</p>
          </div>
          <div className="text-xs text-muted-foreground pt-4">Powered by Electron & React</div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
