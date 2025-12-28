"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  addCollection,
  deleteCollection,
  addQueryToCollection,
  deleteQueryFromCollection,
  setCollections,
  resetCollections,
  setDefaultCollectionsForEndpoint,
  type SavedQuery,
} from "@/features/collections/collections-slice"
import { setQuery, setVariables, setHeaders } from "@/features/editor/editor-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Plus,
  Trash2,
  ChevronRight,
  ChevronDown,
  FolderOpen,
  FileCode,
  Save,
  X,
  Check,
  Cloud,
  Loader2,
} from "lucide-react"
import { useUser } from "@/hooks/use-user"
import {
  getCollections as getDbCollections,
  createCollection as createDbCollection,
  deleteCollection as deleteDbCollection,
  getSavedQueries,
  saveQuery as saveDbQuery,
  deleteSavedQuery,
} from "@/lib/db/collections"

export function CollectionsPanel() {
  const dispatch = useAppDispatch()
  const allCollections = useAppSelector((state) => state.collections.collections)
  const loadedForUserId = useAppSelector((state) => state.collections.loadedForUserId)
  const currentQuery = useAppSelector((state) => state.editor.query)
  const currentVariables = useAppSelector((state) => state.editor.variables)
  const currentHeaders = useAppSelector((state) => state.editor.headers)
  const currentEndpoint = useAppSelector((state) => state.editor.endpoint)
  const { user } = useUser()

  const [expandedCollections, setExpandedCollections] = useState<string[]>([])
  const [isAddingCollection, setIsAddingCollection] = useState(false)
  const [savingToCollection, setSavingToCollection] = useState<string | null>(null)
  const [newCollectionName, setNewCollectionName] = useState("")
  const [newQueryName, setNewQueryName] = useState("")
  const [syncing, setSyncing] = useState(false)

  const prevUserIdRef = useRef<string | null>(null)
  const prevEndpointRef = useRef<string | null>(null)

  const collections = useMemo(() => {
    const endpointLower = currentEndpoint.toLowerCase()

    return allCollections
      .filter((collection) => {
        // Show collection if it matches current endpoint
        if (collection.endpoint?.toLowerCase() === endpointLower) {
          return true
        }
        // Show collection if any of its queries match current endpoint
        if (collection.queries.some((q) => q.endpoint?.toLowerCase() === endpointLower)) {
          return true
        }
        // Show collection if it has no endpoint (user created without endpoint)
        if (!collection.endpoint && collection.queries.length === 0) {
          return true
        }
        // Show collections with queries that have no endpoint (legacy)
        if (!collection.endpoint && collection.queries.some((q) => !q.endpoint)) {
          return true
        }
        return false
      })
      .map((collection) => ({
        ...collection,
        // Filter queries to only show those matching current endpoint
        queries: collection.queries.filter((q) => !q.endpoint || q.endpoint.toLowerCase() === endpointLower),
      }))
  }, [allCollections, currentEndpoint])

  useEffect(() => {
    if (currentEndpoint && currentEndpoint !== prevEndpointRef.current) {
      prevEndpointRef.current = currentEndpoint
      dispatch(setDefaultCollectionsForEndpoint(currentEndpoint))

      // Auto-expand the getting started collection for current endpoint
      const defaultCollectionId = allCollections.find(
        (c) => c.id.startsWith("getting-started-") && c.endpoint?.toLowerCase() === currentEndpoint.toLowerCase(),
      )?.id

      if (defaultCollectionId && !expandedCollections.includes(defaultCollectionId)) {
        setExpandedCollections((prev) => [...prev, defaultCollectionId])
      }
    }
  }, [currentEndpoint, dispatch, allCollections])

  useEffect(() => {
    const currentUserId = user?.id || null

    if (prevUserIdRef.current !== currentUserId) {
      if (prevUserIdRef.current !== null || loadedForUserId !== null) {
        dispatch(resetCollections())
      }
      prevUserIdRef.current = currentUserId

      if (user) {
        loadFromDatabase()
      }
    }
  }, [user, loadedForUserId])

  const loadFromDatabase = async () => {
    if (!user) return
    setSyncing(true)
    try {
      const dbCollections = await getDbCollections()

      const collectionsWithQueries = await Promise.all(
        dbCollections.map(async (col) => {
          const queries = await getSavedQueries(col.id)
          return {
            id: col.id,
            name: col.name,
            color: "#3b82f6",
            endpoint: undefined, // Collections from DB don't have endpoint at collection level
            queries: queries.map((q) => ({
              id: q.id,
              name: q.name,
              query: q.query,
              variables: q.variables,
              headers: q.headers,
              endpoint: q.endpoint || undefined, // Include endpoint from DB
              createdAt: new Date(q.created_at).getTime(),
              updatedAt: new Date(q.created_at).getTime(),
            })),
          }
        }),
      )

      dispatch(setCollections({ collections: collectionsWithQueries, userId: user.id }))

      // Re-apply default collections for current endpoint after loading DB collections
      if (currentEndpoint) {
        dispatch(setDefaultCollectionsForEndpoint(currentEndpoint))
      }
    } catch (err) {
      console.error("[v0] Failed to load collections:", err)
    } finally {
      setSyncing(false)
    }
  }

  const toggleCollection = (id: string) => {
    setExpandedCollections((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]))
  }

  const handleLoadQuery = (query: SavedQuery) => {
    dispatch(setQuery(query.query))
    dispatch(setVariables(query.variables))
    dispatch(setHeaders(query.headers))
  }

  const handleAddCollection = async () => {
    if (newCollectionName.trim()) {
      if (user) {
        setSyncing(true)
        try {
          const dbCol = await createDbCollection(newCollectionName.trim())
          dispatch(
            addCollection({
              id: dbCol.id,
              name: dbCol.name,
              color: "#3b82f6",
              endpoint: currentEndpoint, // Associate with current endpoint
            }),
          )
        } catch (err) {
          console.error("[v0] Failed to create collection:", err)
        } finally {
          setSyncing(false)
        }
      } else {
        dispatch(
          addCollection({
            name: newCollectionName.trim(),
            color: "#3b82f6",
            endpoint: currentEndpoint,
          }),
        )
      }
      setNewCollectionName("")
      setIsAddingCollection(false)
    }
  }

  const handleDeleteCollection = async (collectionId: string) => {
    if (collectionId.startsWith("getting-started-")) {
      return
    }

    if (user) {
      setSyncing(true)
      try {
        await deleteDbCollection(collectionId)
      } catch (err) {
        console.error("[v0] Failed to delete collection:", err)
      } finally {
        setSyncing(false)
      }
    }
    dispatch(deleteCollection(collectionId))
  }

  const handleSaveQuery = async (collectionId: string) => {
    if (newQueryName.trim() && currentQuery.trim()) {
      if (user) {
        setSyncing(true)
        try {
          const dbQuery = await saveDbQuery({
            name: newQueryName.trim(),
            query: currentQuery,
            variables: currentVariables,
            headers: currentHeaders,
            endpoint: currentEndpoint,
            collectionId,
          })
          dispatch(
            addQueryToCollection({
              collectionId,
              query: {
                id: dbQuery.id,
                name: dbQuery.name,
                query: dbQuery.query,
                variables: dbQuery.variables,
                headers: dbQuery.headers,
                endpoint: dbQuery.endpoint || undefined,
                createdAt: new Date(dbQuery.created_at).getTime(),
                updatedAt: new Date(dbQuery.created_at).getTime(),
              },
            }),
          )
        } catch (err) {
          console.error("[v0] Failed to save query:", err)
        } finally {
          setSyncing(false)
        }
      } else {
        dispatch(
          addQueryToCollection({
            collectionId,
            query: {
              name: newQueryName.trim(),
              query: currentQuery,
              variables: currentVariables,
              headers: currentHeaders,
              endpoint: currentEndpoint, // Save with current endpoint
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          }),
        )
      }
      setNewQueryName("")
      setSavingToCollection(null)
    }
  }

  const handleDeleteQuery = async (collectionId: string, queryId: string) => {
    if (user) {
      setSyncing(true)
      try {
        await deleteSavedQuery(queryId)
      } catch (err) {
        console.error("[v0] Failed to delete query:", err)
      } finally {
        setSyncing(false)
      }
    }
    dispatch(deleteQueryFromCollection({ collectionId, queryId }))
  }

  const getEndpointName = (endpoint: string) => {
    const lower = endpoint.toLowerCase()
    if (lower.includes("countries.trevorblades.com")) return "Countries API"
    if (lower.includes("rickandmorty")) return "Rick & Morty API"
    if (lower.includes("spacex")) return "SpaceX API"
    try {
      return new URL(endpoint).hostname
    } catch {
      return endpoint
    }
  }

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="p-3 border-b border-border flex flex-col gap-1 shrink-0">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Collections
            {user && (
              <span className="text-xs text-primary flex items-center gap-1">
                {syncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Cloud className="w-3 h-3" />}
              </span>
            )}
          </h3>
          <Button size="sm" variant="ghost" onClick={() => setIsAddingCollection(true)}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground truncate">{getEndpointName(currentEndpoint)}</p>
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        <div className="p-2 space-y-1">
          {!user && (
            <div className="p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground mb-2">
              Sign in to sync collections across devices
            </div>
          )}

          {isAddingCollection && (
            <div className="p-3 bg-muted rounded-lg space-y-2">
              <Input
                placeholder="Collection name"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                className="h-8 text-sm"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setIsAddingCollection(false)}>
                  <X className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={handleAddCollection}>
                  <Check className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {collections.length === 0 && !isAddingCollection && (
            <div className="p-4 text-center text-sm text-muted-foreground">
              <p>No collections for this endpoint</p>
              <p className="text-xs mt-1">Create a collection to save queries</p>
            </div>
          )}

          {collections.map((collection) => (
            <div key={collection.id} className="rounded-lg overflow-hidden">
              <div
                className="flex items-center gap-2 p-2 hover:bg-muted cursor-pointer group"
                onClick={() => toggleCollection(collection.id)}
              >
                {expandedCollections.includes(collection.id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: collection.color }} />
                <span className="text-sm font-medium flex-1">{collection.name}</span>
                <span className="text-xs text-muted-foreground">{collection.queries.length}</span>
                <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSavingToCollection(collection.id)
                    }}
                    title="Save current query"
                  >
                    <Save className="w-3 h-3" />
                  </Button>
                  {!collection.id.startsWith("getting-started-") && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteCollection(collection.id)
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>

              {savingToCollection === collection.id && (
                <div className="mx-2 mb-2 p-2 bg-muted rounded space-y-2">
                  <Input
                    placeholder="Query name"
                    value={newQueryName}
                    onChange={(e) => setNewQueryName(e.target.value)}
                    className="h-7 text-sm"
                    autoFocus
                  />
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" className="h-6" onClick={() => setSavingToCollection(null)}>
                      <X className="w-3 h-3" />
                    </Button>
                    <Button size="sm" className="h-6" onClick={() => handleSaveQuery(collection.id)}>
                      <Check className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              )}

              {expandedCollections.includes(collection.id) && (
                <div className="pl-6 pr-2 pb-1 space-y-1">
                  {collection.queries.map((query) => (
                    <div
                      key={query.id}
                      className="group flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer"
                      onClick={() => handleLoadQuery(query)}
                    >
                      <FileCode className="w-3 h-3 text-muted-foreground" />
                      <span className="text-sm flex-1 truncate">{query.name}</span>
                      {!collection.id.startsWith("getting-started-") && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteQuery(collection.id, query.id)
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                  {collection.queries.length === 0 && (
                    <p className="text-xs text-muted-foreground py-2">No saved queries</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
