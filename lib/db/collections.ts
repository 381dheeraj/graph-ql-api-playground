import { createClient } from "@/lib/supabase/client"

export interface Collection {
  id: string
  user_id: string
  name: string
  created_at: string
}

export interface SavedQuery {
  id: string
  collection_id: string | null
  user_id: string
  name: string
  query: string
  variables: string
  headers: string
  endpoint: string | null
  created_at: string
}

export async function getCollections(): Promise<Collection[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("collections").select("*").order("created_at", { ascending: false })

  if (error) throw error
  return data || []
}

export async function createCollection(name: string): Promise<Collection> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data, error } = await supabase.from("collections").insert({ name, user_id: user.id }).select().single()

  if (error) throw error
  return data
}

export async function deleteCollection(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("collections").delete().eq("id", id)
  if (error) throw error
}

export async function getSavedQueries(collectionId?: string): Promise<SavedQuery[]> {
  const supabase = createClient()
  let query = supabase.from("saved_queries").select("*")

  if (collectionId) {
    query = query.eq("collection_id", collectionId)
  }

  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw error
  return data || []
}

export async function saveQuery(params: {
  name: string
  query: string
  variables?: string
  headers?: string
  endpoint?: string
  collectionId?: string
}): Promise<SavedQuery> {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data, error } = await supabase
    .from("saved_queries")
    .insert({
      name: params.name,
      query: params.query,
      variables: params.variables || "{}",
      headers: params.headers || "{}",
      endpoint: params.endpoint,
      collection_id: params.collectionId || null,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteSavedQuery(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("saved_queries").delete().eq("id", id)
  if (error) throw error
}
