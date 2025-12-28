"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { BarChart3, TrendingUp, Clock, Loader2, RefreshCw } from "lucide-react"
import { useUser } from "@/hooks/use-user"
import { getPerformanceMetrics } from "@/lib/db/history"

interface PerformanceData {
  totalQueries: number
  avgDuration: number
  successRate: number
  totalPayload: number
  recentMetrics: Array<{
    id: string
    query_hash: string
    endpoint: string
    avg_time: number
    total_calls: number
    success_count: number
    error_count: number
    total_payload_size: number
    updated_at: string
  }>
}

export function AnalyticsPanel() {
  const { user } = useUser()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<PerformanceData>({
    totalQueries: 0,
    avgDuration: 0,
    successRate: 0,
    totalPayload: 0,
    recentMetrics: [],
  })

  const loadMetrics = async () => {
    if (!user) return
    setLoading(true)
    try {
      const metrics = await getPerformanceMetrics()
      setData(metrics)
    } catch (error) {
      console.error("Failed to load performance metrics:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMetrics()
  }, [user])

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          Performance Analytics
        </h3>
        <Button size="sm" variant="ghost" onClick={loadMetrics} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
        </Button>
      </div>

      {!user ? (
        <div className="flex flex-col items-center justify-center h-32 text-center p-4">
          <BarChart3 className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">Sign in to track analytics</p>
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center justify-center h-32 text-center p-4">
          <Loader2 className="w-8 h-8 text-muted-foreground mb-2 animate-spin" />
          <p className="text-sm text-muted-foreground">Loading analytics...</p>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
          <div className="grid grid-cols-2 gap-2 p-3 border-b border-border">
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{data.totalQueries}</div>
              <div className="text-xs text-muted-foreground">Total Queries</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{data.avgDuration}ms</div>
              <div className="text-xs text-muted-foreground">Avg Duration</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{data.successRate}%</div>
              <div className="text-xs text-muted-foreground">Success Rate</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold">{formatBytes(data.totalPayload)}</div>
              <div className="text-xs text-muted-foreground">Total Data</div>
            </div>
          </div>

          {/* Query Performance History */}
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Recent Query Groups</h4>
              {data.recentMetrics.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No queries executed yet</p>
              ) : (
                data.recentMetrics.map((metric) => (
                  <div
                    key={metric.id}
                    className="p-3 bg-muted/50 rounded-lg space-y-2 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-muted-foreground truncate max-w-[120px]">
                        #{metric.query_hash}
                      </span>
                      <span className="text-xs text-muted-foreground">{metric.total_calls} calls</span>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {metric.avg_time}ms avg
                      </div>
                      <div className="flex items-center gap-1 text-green-500">
                        <TrendingUp className="w-3 h-3" />
                        {metric.success_count} ok
                      </div>
                      {metric.error_count > 0 && (
                        <div className="flex items-center gap-1 text-red-500">{metric.error_count} errors</div>
                      )}
                    </div>

                    {/* Success Rate Bar */}
                    <div className="h-1.5 bg-background rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-green-500 transition-all"
                        style={{
                          width: `${metric.total_calls > 0 ? (metric.success_count / metric.total_calls) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </>
      )}
    </div>
  )
}
