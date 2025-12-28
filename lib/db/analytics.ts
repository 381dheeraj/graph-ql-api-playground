import { createClient } from "@/lib/supabase/client"

export interface PerformanceMetric {
  id: string
  user_id: string
  query_hash: string
  endpoint: string
  avg_time: number
  min_time: number | null
  max_time: number | null
  total_calls: number
  success_count: number
  error_count: number
  total_payload_size: number
  created_at: string
  updated_at: string
}

// Simple hash function for queries
function hashQuery(query: string): string {
  let hash = 0
  for (let i = 0; i < query.length; i++) {
    const char = query.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(16)
}

export async function getPerformanceMetrics(): Promise<PerformanceMetric[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("performance_metrics")
    .select("*")
    .order("total_calls", { ascending: false })

  if (error) throw error
  return data || []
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
  if (!user) return // Don't track for unauthenticated users

  const queryHash = hashQuery(params.query)

  // Try to get existing metric
  const { data: existing } = await supabase
    .from("performance_metrics")
    .select("*")
    .eq("query_hash", queryHash)
    .eq("endpoint", params.endpoint)
    .eq("user_id", user.id)
    .single()

  if (existing) {
    // Update existing metric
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
        total_payload_size: existing.total_payload_size + params.payloadSize,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
  } else {
    // Create new metric
    await supabase.from("performance_metrics").insert({
      query_hash: queryHash,
      endpoint: params.endpoint,
      avg_time: params.responseTime,
      min_time: params.responseTime,
      max_time: params.responseTime,
      total_calls: 1,
      success_count: params.success ? 1 : 0,
      error_count: params.success ? 0 : 1,
      total_payload_size: params.payloadSize,
      user_id: user.id,
    })
  }
}
