"use client"

import type React from "react"

import { useCallback, useRef, useEffect, useState, useMemo } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setQuery, setVariables } from "@/features/editor/editor-slice"
import { selectQuery } from "@/features/selectors"
import { Sparkles, Loader2, X, Send, Gauge, ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const ENDPOINT_SUGGESTIONS: Record<string, string[]> = {
  "countries.trevorblades.com": [
    "List all countries with capitals",
    "Get countries in Europe",
    "Find country by code US",
    "List all continents",
    "Get languages",
  ],
  "rickandmortyapi.com": [
    "Get all characters with status",
    "Find character by ID 1",
    "List all episodes",
    "Get locations",
    "Search characters named Rick",
  ],
  "spacex-production.up.railway.app": [
    "Get past launches",
    "List all rockets",
    "Find launch by ID",
    "Get company info",
    "List capsules",
  ],
  default: ["List all items", "Get item by ID", "Search by name", "Get first 10 results", "Find with filters"],
}

function generateSuggestionsFromSchema(
  queries: Array<{ name: string; description?: string; args?: Array<{ name: string }> }>,
): string[] {
  if (!queries || queries.length === 0) return []

  return queries.slice(0, 5).map((q) => {
    const hasArgs = q.args && q.args.length > 0
    if (hasArgs) {
      const argNames = q
        .args!.slice(0, 2)
        .map((a) => a.name)
        .join(", ")
      return `Get ${q.name} with ${argNames}`
    }
    return `Get all ${q.name}`
  })
}

function highlightGraphQL(code: string): string {
  const escaped = code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

  const tokens: { placeholder: string; html: string }[] = []
  let tokenIndex = 0
  let result = escaped

  function addToken(regex: RegExp, className: string) {
    result = result.replace(regex, (match) => {
      const placeholder = `__TOKEN_${tokenIndex++}__`
      tokens.push({
        placeholder,
        html: `<span class="${className}">${match}</span>`,
      })
      return placeholder
    })
  }

  addToken(/(#.*$)/gm, "text-muted-foreground")
  addToken(/(&quot;(?:[^&]|&(?!quot;))*&quot;|"(?:[^"\\]|\\.)*")/g, "text-emerald-400")
  addToken(
    /\b(query|mutation|subscription|fragment|on|type|input|enum|scalar|interface|union|extend|implements)\b/g,
    "text-pink-400",
  )
  addToken(/(@\w+)/g, "text-yellow-400")
  addToken(/(\$\w+)/g, "text-orange-400")
  addToken(/\b(true|false|null)\b/g, "text-blue-400")
  addToken(/\b(\d+(?:\.\d+)?)\b/g, "text-purple-400")

  for (const token of tokens) {
    result = result.replace(token.placeholder, token.html)
  }

  return result
}

function calculateMiniCost(query: string): { score: number; level: "low" | "medium" | "high" | "critical" } {
  let depth = 0
  let maxDepth = 0
  for (const char of query) {
    if (char === "{") {
      depth++
      maxDepth = Math.max(maxDepth, depth)
    } else if (char === "}") {
      depth--
    }
  }

  const fieldCount = (query.match(/\b\w+(?=\s*[{:]|\s*$|\s+\w)/g) || []).length
  const hasConnections = /connection|edges|nodes/i.test(query)

  let score = 10 + (maxDepth > 3 ? (maxDepth - 3) * 5 : 0) + (fieldCount > 20 ? (fieldCount - 20) * 0.5 : 0)
  if (hasConnections) score += 15

  let level: "low" | "medium" | "high" | "critical" = "low"
  if (score > 75) level = "critical"
  else if (score > 50) level = "high"
  else if (score > 25) level = "medium"

  return { score: Math.min(100, Math.round(score)), level }
}

const COMPLEXITY_COLORS = {
  low: "text-green-500",
  medium: "text-yellow-500",
  high: "text-orange-500",
  critical: "text-destructive",
}

export function QueryEditor() {
  const dispatch = useAppDispatch()
  const query = useAppSelector(selectQuery)
  const schemaQueries = useAppSelector((state) => state.schema.queries)
  const schemaTypes = useAppSelector((state) => state.schema.types)
  const endpoint = useAppSelector((state) => state.editor.endpoint)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const highlightRef = useRef<HTMLDivElement>(null)

  const [showAiInput, setShowAiInput] = useState(false)
  const [aiPrompt, setAiPrompt] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [showCostPreview, setShowCostPreview] = useState(false)
  const aiInputRef = useRef<HTMLInputElement>(null)

  const miniCost = useMemo(() => calculateMiniCost(query), [query])

  const aiSuggestions = useMemo(() => {
    if (schemaQueries && schemaQueries.length > 0) {
      return generateSuggestionsFromSchema(schemaQueries)
    }
    const endpointKey = Object.keys(ENDPOINT_SUGGESTIONS).find((key) =>
      endpoint.toLowerCase().includes(key.toLowerCase()),
    )
    return endpointKey ? ENDPOINT_SUGGESTIONS[endpointKey] : ENDPOINT_SUGGESTIONS.default
  }, [schemaQueries, endpoint])

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      dispatch(setQuery(e.target.value))
    },
    [dispatch],
  )

  const handleScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft
    }
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Tab") {
        e.preventDefault()
        const textarea = e.currentTarget
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const newValue = query.substring(0, start) + "  " + query.substring(end)
        dispatch(setQuery(newValue))
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2
        }, 0)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault()
        setShowAiInput(true)
        setTimeout(() => aiInputRef.current?.focus(), 100)
      }
    },
    [query, dispatch],
  )

  const generateQuery = useCallback(
    async (prompt: string) => {
      if (!prompt.trim()) return

      setIsGenerating(true)
      setAiError(null)

      try {
        const response = await fetch("/api/generate-query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            schema: {
              queries: schemaQueries,
              types: schemaTypes,
            },
          }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to generate query")
        }

        dispatch(setQuery(data.query))
        if (data.variables && data.variables !== "{}") {
          dispatch(setVariables(data.variables))
        }

        setShowAiInput(false)
        setAiPrompt("")
      } catch (err) {
        setAiError(err instanceof Error ? err.message : "Failed to generate query")
      } finally {
        setIsGenerating(false)
      }
    },
    [dispatch, schemaQueries, schemaTypes],
  )

  const handleAiKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        generateQuery(aiPrompt)
      }
      if (e.key === "Escape") {
        setShowAiInput(false)
        setAiPrompt("")
        setAiError(null)
      }
    },
    [aiPrompt, generateQuery],
  )

  useEffect(() => {
    handleScroll()
  }, [handleScroll])

  useEffect(() => {
    if (showAiInput && aiInputRef.current) {
      aiInputRef.current.focus()
    }
  }, [showAiInput])

  const lines = query.split("\n")
  const lineNumbers = lines.map((_, i) => i + 1)

  return (
    <div className="flex flex-col h-full">
      <div className="relative">
        {!showAiInput ? (
          <div className="flex items-center bg-muted/50 border-b border-border">
            <button
              onClick={() => setShowAiInput(true)}
              className="flex-1 flex items-center gap-2 px-2 md:px-3 py-1.5 md:py-2 text-xs md:text-sm text-muted-foreground hover:bg-muted transition-colors"
            >
              <Sparkles className="w-3 h-3 md:w-4 md:h-4 text-primary" />
              <span className="truncate">Ask AI to generate a query...</span>
              <kbd className="ml-auto text-[10px] md:text-xs bg-background px-1 md:px-1.5 py-0.5 rounded border border-border hidden sm:inline">
                Ctrl+K
              </kbd>
            </button>

            <button
              onClick={() => setShowCostPreview(!showCostPreview)}
              className={cn(
                "flex items-center gap-1.5 px-2 md:px-3 py-1.5 md:py-2 border-l border-border hover:bg-muted transition-colors",
                COMPLEXITY_COLORS[miniCost.level],
              )}
              title="Query Cost Analysis"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">{miniCost.score}</span>
              {showCostPreview ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
        ) : (
          <div className="bg-card border-b border-border p-2 md:p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 md:w-4 md:h-4 text-primary flex-shrink-0" />
              <input
                ref={aiInputRef}
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={handleAiKeyDown}
                placeholder="Describe what you want to query..."
                className="flex-1 bg-transparent text-xs md:text-sm focus:outline-none min-w-0"
                disabled={isGenerating}
              />
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 md:h-7 px-1.5 md:px-2"
                    onClick={() => generateQuery(aiPrompt)}
                    disabled={!aiPrompt.trim()}
                  >
                    <Send className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 md:h-7 px-1.5 md:px-2"
                    onClick={() => {
                      setShowAiInput(false)
                      setAiPrompt("")
                      setAiError(null)
                    }}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-2 px-2 md:flex-wrap md:overflow-visible md:mx-0 md:px-0">
              {aiSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setAiPrompt(suggestion)
                    generateQuery(suggestion)
                  }}
                  disabled={isGenerating}
                  className="text-[10px] md:text-xs px-2 py-1 rounded-full bg-muted hover:bg-primary/20 hover:text-primary transition-colors disabled:opacity-50 whitespace-nowrap flex-shrink-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {aiError && <div className="text-xs text-destructive bg-destructive/10 px-2 py-1 rounded">{aiError}</div>}
          </div>
        )}

        {showCostPreview && !showAiInput && (
          <div className="bg-card border-b border-border p-3 space-y-2 animate-in slide-in-from-top duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium flex items-center gap-1.5">
                <Gauge className={cn("w-4 h-4", COMPLEXITY_COLORS[miniCost.level])} />
                Query Complexity
              </span>
              <span className={cn("text-sm font-bold", COMPLEXITY_COLORS[miniCost.level])}>
                {miniCost.score}/100 ({miniCost.level})
              </span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  miniCost.level === "low" && "bg-green-500",
                  miniCost.level === "medium" && "bg-yellow-500",
                  miniCost.level === "high" && "bg-orange-500",
                  miniCost.level === "critical" && "bg-destructive",
                )}
                style={{ width: `${miniCost.score}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              {miniCost.level === "low" && "Query looks efficient. Good to go!"}
              {miniCost.level === "medium" && "Moderate complexity. Consider optimizing if response is slow."}
              {miniCost.level === "high" && "High complexity. May cause slow responses or timeouts."}
              {miniCost.level === "critical" && "Critical complexity! Strongly recommend simplifying this query."}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-1 bg-card rounded-b-lg border border-t-0 border-border overflow-hidden min-h-0">
        <div className="hidden xs:block flex-shrink-0 bg-muted/30 border-r border-border px-2 md:px-3 py-2 md:py-3 font-mono text-xs md:text-sm text-muted-foreground select-none overflow-y-auto">
          {lineNumbers.map((num) => (
            <div key={num} className="leading-5 md:leading-6 text-right">
              {num}
            </div>
          ))}
        </div>

        <div className="flex-1 relative min-w-0">
          <div
            ref={highlightRef}
            className="absolute inset-0 p-2 md:p-3 font-mono text-xs md:text-sm leading-5 md:leading-6 whitespace-pre overflow-auto pointer-events-none"
            dangerouslySetInnerHTML={{ __html: highlightGraphQL(query) + "\n" }}
          />

          <textarea
            ref={textareaRef}
            value={query}
            onChange={handleChange}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            className="absolute inset-0 w-full h-full p-2 md:p-3 font-mono text-xs md:text-sm leading-5 md:leading-6 bg-transparent text-transparent caret-foreground resize-none focus:outline-none"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </div>
      </div>
    </div>
  )
}
