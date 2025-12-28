import { createClient } from "@/lib/supabase/client"

export interface QueryHistoryItem {
  id: string
  user_id: string
  query: string
  variables: string
  endpoint: string
  response_time: number | null
  status: string | null
  response_size: number | null
  is_favorite: boolean
  created_at: string
}

export async function getQueryHistory(limit = 100): Promise<QueryHistoryItem[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("query_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) throw error
  return data || []
}

export async function addToHistory(params: {
  query: string
  variables?: string
  endpoint: string
  responseTime?: number
  status?: string
  responseSize?: number
}): Promise<QueryHistoryItem | null> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null // Return null instead of throwing for unauthenticated users

  const { data, error } = await supabase
    .from("query_history")
    .insert({
      query: params.query,
      variables: params.variables || "{}",
      endpoint: params.endpoint,
      response_time: params.responseTime ? Math.round(params.responseTime) : null,
      status: params.status,
      response_size: params.responseSize ? Math.round(params.responseSize) : null,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function toggleFavorite(id: string, isFavorite: boolean): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("query_history").update({ is_favorite: isFavorite }).eq("id", id)

  if (error) throw error
}

export async function clearHistory(): Promise<void> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase.from("query_history").delete().eq("user_id", user.id)

  if (error) throw error
}

export async function deleteHistoryItem(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("query_history").delete().eq("id", id)

  if (error) throw error
}

export async function getPerformanceMetrics(): Promise<{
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
}> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { totalQueries: 0, avgDuration: 0, successRate: 0, totalPayload: 0, recentMetrics: [] }
  }

  try {
    const { data, error } = await supabase
      .from("performance_metrics")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(20)

    if (error) {
      console.error("[v0] Performance metrics fetch error:", error)
      return { totalQueries: 0, avgDuration: 0, successRate: 0, totalPayload: 0, recentMetrics: [] }
    }

    const metrics = data || []
    const totalQueries = metrics.reduce((sum, m) => sum + (m.total_calls || 0), 0)
    const totalSuccess = metrics.reduce((sum, m) => sum + (m.success_count || 0), 0)
    const totalPayload = metrics.reduce((sum, m) => sum + (m.total_payload_size || 0), 0)
    const avgDuration =
      metrics.length > 0 && totalQueries > 0
        ? Math.round(metrics.reduce((sum, m) => sum + (m.avg_time || 0) * (m.total_calls || 0), 0) / totalQueries)
        : 0
    const successRate = totalQueries > 0 ? Math.round((totalSuccess / totalQueries) * 100) : 0

    return {
      totalQueries,
      avgDuration,
      successRate,
      totalPayload,
      recentMetrics: metrics,
    }
  } catch (err) {
    console.error("[v0] Failed to fetch performance metrics:", err)
    return { totalQueries: 0, avgDuration: 0, successRate: 0, totalPayload: 0, recentMetrics: [] }
  }
}

export async function trackQueryPerformance(params: {
  query: string
  endpoint: string
  responseTime: number
  payloadSize: number
  success: boolean
}): Promise<void> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  // Simple hash function for queries
  const hashQuery = (q: string): string => {
    let hash = 0
    for (let i = 0; i < q.length; i++) {
      const char = q.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash
    }
    return Math.abs(hash).toString(16)
  }

  const queryHash = hashQuery(params.query)

  try {
    // Try to get existing metric
    const { data: existing } = await supabase
      .from("performance_metrics")
      .select("*")
      .eq("query_hash", queryHash)
      .eq("endpoint", params.endpoint)
      .eq("user_id", user.id)
      .single()

    if (existing) {
      const newTotalCalls = existing.total_calls + 1
      const newAvgTime = (existing.avg_time * existing.total_calls + params.responseTime) / newTotalCalls

      await supabase
        .from("performance_metrics")
        .update({
          avg_time: newAvgTime,
          min_time: Math.min(existing.min_time || params.responseTime, params.responseTime),
          max_time: Math.max(existing.max_time || params.responseTime, params.responseTime),
          total_calls: newTotalCalls,
          success_count: existing.success_count + (params.success ? 1 : 0),
          error_count: existing.error_count + (params.success ? 0 : 1),
          total_payload_size: existing.total_payload_size + Math.round(params.payloadSize),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
    } else {
      await supabase.from("performance_metrics").insert({
        query_hash: queryHash,
        endpoint: params.endpoint,
        avg_time: params.responseTime,
        min_time: params.responseTime,
        max_time: params.responseTime,
        total_calls: 1,
        success_count: params.success ? 1 : 0,
        error_count: params.success ? 0 : 1,
        total_payload_size: Math.round(params.payloadSize),
        user_id: user.id,
      })
    }
  } catch (err) {
    console.error("[v0] Failed to track query performance:", err)
  }
}
