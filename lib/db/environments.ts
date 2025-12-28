import { createClient } from "@/lib/supabase/client"

export interface Environment {
  id: string
  user_id: string
  name: string
  endpoint: string
  color: string
  is_active: boolean
  created_at: string
}

export async function getEnvironments(): Promise<Environment[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("environments").select("*").order("created_at", { ascending: true })

  if (error) throw error
  return data || []
}

export async function createEnvironment(params: {
  name: string
  endpoint: string
  color?: string
}): Promise<Environment> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data, error } = await supabase
    .from("environments")
    .insert({
      name: params.name,
      endpoint: params.endpoint,
      color: params.color || "#3b82f6",
      user_id: user.id,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateEnvironment(
  id: string,
  params: Partial<{ name: string; endpoint: string; color: string; is_active: boolean }>,
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("environments").update(params).eq("id", id)

  if (error) throw error
}

export async function setActiveEnvironment(id: string): Promise<void> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  // Deactivate all environments
  await supabase.from("environments").update({ is_active: false }).eq("user_id", user.id)

  // Activate selected environment
  const { error } = await supabase.from("environments").update({ is_active: true }).eq("id", id)

  if (error) throw error
}

export async function deleteEnvironment(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("environments").delete().eq("id", id)
  if (error) throw error
}
