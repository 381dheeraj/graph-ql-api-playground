"use client"

import { createClient } from "@/lib/supabase/client"
import { useUser } from "@/hooks/use-user"
import { useAppDispatch } from "@/lib/hooks"
import { resetHistory } from "@/features/history/history-slice"
import { resetCollections } from "@/features/collections/collections-slice"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { User, LogOut, LogIn } from "lucide-react"
import { useRouter } from "next/navigation"

export function UserMenu() {
  const { user, loading } = useUser()
  const router = useRouter()
  const dispatch = useAppDispatch()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    dispatch(resetHistory())
    dispatch(resetCollections())
    router.refresh()
  }

  if (loading) {
    return (
      <Button variant="ghost" size="icon" disabled>
        <User className="h-4 w-4" />
      </Button>
    )
  }

  if (!user) {
    return (
      <Button variant="ghost" size="sm" onClick={() => router.push("/auth/login")}>
        <LogIn className="h-4 w-4 mr-2" />
        Sign In
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <User className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="text-sm font-medium">{user.email}</p>
          <p className="text-xs text-muted-foreground">{user.user_metadata?.display_name || "User"}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}>
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
