'use client'

import { Toaster as Sonner } from 'sonner'

/** Sonner provides the queue, timing and live region; the look comes from `.toast` in app/admin/admin.css. */
export function Toaster() {
  return (
    <Sonner
      position='bottom-center'
      toastOptions={{ unstyled: true, classNames: { toast: 'cut toast', actionButton: 'cut ghost' } }}
      icons={{ success: null, error: null }}
    />
  )
}
