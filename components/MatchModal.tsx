'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

type MatchModalProps = {
  open: boolean
  departmentName: string | null
  departmentUrl: string
  onClose: () => void
}

export function MatchModal({ open, departmentName, departmentUrl, onClose }: MatchModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm mx-auto text-center">
        <DialogHeader>
          <div className="text-6xl mb-2 animate-bounce">🎉</div>
          <DialogTitle className="text-2xl font-bold text-rose-500">
            It&apos;s a Match!
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-slate-600">
            You and someone else are both interested in:
          </p>

          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2">
            <p className="font-semibold text-slate-800 text-lg">
              {departmentName || 'This department'}
            </p>
            <Badge variant="secondary" className="text-xs font-mono break-all">
              {departmentUrl}
            </Badge>
          </div>

          <p className="text-sm text-slate-500">
            Time to reach out and connect!
          </p>
        </div>

        <Button
          onClick={onClose}
          className="w-full bg-rose-500 hover:bg-rose-600"
        >
          Keep swiping
        </Button>
      </DialogContent>
    </Dialog>
  )
}
