import { Toaster } from '@/src/components/ui/sonner'

import './admin.css'

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className='admin'>
      {children}
      <Toaster />
    </div>
  )
}
