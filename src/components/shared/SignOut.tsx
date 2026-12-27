'use client'

import { signOut } from '@/app/actions/user'

export default function SignOut() {
  const handleSignOut = async () => {
    await signOut()
    window.location.reload()
  }

  return (
    <button type='button' className='cut ghost' onClick={handleSignOut}>
      Odhlásit
      <svg
        width='16'
        height='16'
        viewBox='0 0 16 16'
        fill='none'
        stroke='currentColor'
        strokeWidth='1.5'
        aria-hidden='true'
      >
        <path d='M6 14H2V2h4M10 4l4 4-4 4M14 8H6' />
      </svg>
    </button>
  )
}
