"use client"

import { LogOut } from "lucide-react"
import { signOut } from "next-auth/react"

export default function LogoutButton() {
  return (
    <button 
      onClick={() => signOut({ callbackUrl: '/' })}
      className="flex items-center gap-2 text-sm font-medium text-white/60 hover:text-white"
    >
      <LogOut className="w-4 h-4" />
      Sign out
    </button>
  )
}
