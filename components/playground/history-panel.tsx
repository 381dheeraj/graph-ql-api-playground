"use client"

import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  toggleFavorite,
  removeFromHistory,
  clearHistory,
  setSearchTerm,
  setShowFavoritesOnly,
  setHistory,
  resetHistory,
  type HistoryItem,
} from "@/features/history/history-slice"
import { loadQuery } from "@/features/editor/editor-slice"
import { setResponse } from "@/features/execution/execution-slice"
import { selectFilteredHistory, selectHistorySearchTerm, selectShowFavoritesOnly } from "@/features/selectors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Star, Trash2, Search, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useEffect, useState, useRef } from "react"
import { useUser } from "@/hooks/use-user"
import {
  getQueryHistory,
  toggleFavorite as dbToggleFavorite,
  clearHistory as dbClearHistory,
  deleteHistoryItem as dbDeleteHistoryItem,
} from "@/lib/db/history"

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  if (diff < 60000) return "Just now"
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return date.toLocaleDateString()
}

function getQueryName(query: string): string {
  const match = query.match(/(?:query|mutation|subscription)\s+(\w+)|{\s*(\w+)/)
  return match?.[1] || match?.[2] || "Anonymous Query"
}

export function HistoryPanel() {
  const dispatch = useAppDispatch()
  const history = useAppSelector(selectFilteredHistory)
  const loadedForUserId = useAppSelector((state) => state.history.loadedForUserId)
  const searchTerm = useAppSelector(selectHistorySearchTerm)
  const showFavoritesOnly = useAppSelector(selectShowFavoritesOnly)
  const { user } = useUser()
  const [loading, setLoading] = useState(false)
  const prevUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    const currentUserId = user?.id || null

    if (prevUserIdRef.current !== null && prevUserIdRef.current !== currentUserId) {
      dispatch(resetHistory())
    }
    prevUserIdRef.current = currentUserId

    async function loadHistory() {
      if (!user || loadedForUserId === user.id) return

      setLoading(true)
      try {
        const dbHistory = await getQueryHistory(100)
        const historyItems: HistoryItem[] = dbHistory.map((item) => ({
          id: item.id,
          query: item.query,
          variables: item.variables || "{}",
          response: "",
          timestamp: new Date(item.created_at).getTime(),
          duration: item.response_time || 0,
          endpoint: item.endpoint,
          status: (item.status as "success" | "error") || "success",
          favorite: item.is_favorite,
        }))
        dispatch(setHistory({ items: historyItems, userId: user.id }))
      } catch (error) {
        console.error("Failed to load history from database:", error)
      } finally {
        setLoading(false)
      }
    }

    loadHistory()
  }, [user, loadedForUserId, dispatch])

  const handleLoadQuery = (item: (typeof history)[0]) => {
    dispatch(loadQuery({ query: item.query, variables: item.variables }))
    if (item.response) {
      dispatch(setResponse(item.response))
    }
  }

  const handleToggleFavorite = async (id: string, currentFavorite: boolean) => {
    dispatch(toggleFavorite(id))
    if (user) {
      try {
        await dbToggleFavorite(id, !currentFavorite)
      } catch (error) {
        console.error("Failed to sync favorite to database:", error)
      }
    }
  }

  const handleClearHistory = async () => {
    dispatch(clearHistory())
    if (user) {
      try {
        await dbClearHistory()
      } catch (error) {
        console.error("Failed to clear history in database:", error)
      }
    }
  }

  const handleDelete = async (id: string) => {
    dispatch(removeFromHistory(id))
    if (user) {
      try {
        await dbDeleteHistoryItem(id)
      } catch (error) {
        console.error("Failed to delete history item from database:", error)
      }
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Search & Filters */}
      <div className="p-3 border-b border-border space-y-2 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => dispatch(setSearchTerm(e.target.value))}
            placeholder="Search history..."
            className="pl-8 h-8 text-sm bg-muted border-border"
          />
        </div>

        <div className="flex items-center justify-between">
          <Button
            variant={showFavoritesOnly ? "secondary" : "ghost"}
            size="sm"
            onClick={() => dispatch(setShowFavoritesOnly(!showFavoritesOnly))}
            className="h-7 text-xs gap-1"
          >
            <Star className={cn("w-3 h-3", showFavoritesOnly && "fill-current")} />
            Favorites
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearHistory}
            className="h-7 text-xs text-muted-foreground hover:text-destructive"
          >
            Clear
          </Button>
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 min-h-0 overflow-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-32 text-center p-4">
            <Loader2 className="w-8 h-8 text-muted-foreground mb-2 animate-spin" />
            <p className="text-sm text-muted-foreground">Loading history...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center p-4">
            <Clock className="w-8 h-8 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No history yet</p>
            {!user && <p className="text-xs text-muted-foreground mt-1">Sign in to save history</p>}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-3 hover:bg-muted/50 cursor-pointer group"
                onClick={() => handleLoadQuery(item)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {item.status === "success" ? (
                        <CheckCircle className="w-3 h-3 text-primary flex-shrink-0" />
                      ) : (
                        <XCircle className="w-3 h-3 text-destructive flex-shrink-0" />
                      )}
                      <span className="text-sm font-medium text-foreground truncate">{getQueryName(item.query)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{formatTime(item.timestamp)}</span>
                      <span className="text-xs text-muted-foreground">{item.duration.toFixed(0)}ms</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleToggleFavorite(item.id, item.favorite)
                      }}
                    >
                      <Star className={cn("w-3 h-3", item.favorite && "fill-current text-chart-4")} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6 hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(item.id)
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
