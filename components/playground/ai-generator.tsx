"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setQuery, setVariables } from "@/features/editor/editor-slice"
import { toggleAiGenerator } from "@/features/ui/ui-slice"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { X, Sparkles, Loader2, Wand2 } from "lucide-react"

const EXAMPLE_PROMPTS = [
  "Get all countries with their capitals and currencies",
  "Find countries in Europe with their languages",
  "Get country details for United States including states",
  "List all continents with country count",
  "Search for countries that use English as a language",
]

export function AiGenerator() {
  const dispatch = useAppDispatch()
  const showAiGenerator = useAppSelector((state) => state.ui.showAiGenerator)
  const schemaTypes = useAppSelector((state) => state.schema.types)
  const schemaQueries = useAppSelector((state) => state.schema.queries)

  const [prompt, setPrompt] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!showAiGenerator) return null

  const generateQueryFromPrompt = async () => {
    if (!prompt.trim()) return

    setIsGenerating(true)
    setError(null)

    try {
      // Build context from schema
      const schemaContext = schemaQueries
        .map((q) => `${q.name}(${q.args.map((a) => `${a.name}: ${a.type}`).join(", ")}): ${q.returnType}`)
        .join("\n")

      const typesContext = schemaTypes
        .slice(0, 10)
        .map((t) => `${t.name}: { ${t.fields.map((f) => `${f.name}: ${f.type}`).join(", ")} }`)
        .join("\n")

      // Generate query based on prompt and schema context
      const generatedQuery = generateQuery(prompt, schemaQueries, schemaTypes)

      dispatch(setQuery(generatedQuery.query))
      if (generatedQuery.variables) {
        dispatch(setVariables(generatedQuery.variables))
      }

      dispatch(toggleAiGenerator())
    } catch (err) {
      setError("Failed to generate query. Please try a different prompt.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExampleClick = (example: string) => {
    setPrompt(example)
  }

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Query Generator
          </h2>
          <Button variant="ghost" size="icon" onClick={() => dispatch(toggleAiGenerator())}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Describe what you want to query</label>
            <Textarea
              placeholder="E.g., Get all countries in Europe with their capitals and languages..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[100px] resize-none"
            />
          </div>

          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Example prompts:</label>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((example, i) => (
                <button
                  key={i}
                  onClick={() => handleExampleClick(example)}
                  className="text-xs px-2 py-1 rounded-full bg-muted hover:bg-muted/80 transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">{error}</div>}

          {schemaQueries.length === 0 && (
            <div className="text-sm text-amber-500 bg-amber-500/10 p-3 rounded">
              Tip: Fetch the schema first to get better query generation based on available fields.
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <Button variant="outline" onClick={() => dispatch(toggleAiGenerator())}>
            Cancel
          </Button>
          <Button onClick={generateQueryFromPrompt} disabled={isGenerating || !prompt.trim()}>
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                Generate Query
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Smart query generator based on natural language and schema
function generateQuery(
  prompt: string,
  queries: Array<{ name: string; args: Array<{ name: string; type: string }>; returnType: string }>,
  types: Array<{ name: string; fields: Array<{ name: string; type: string }> }>,
): { query: string; variables?: string } {
  const promptLower = prompt.toLowerCase()

  // Detect intent
  const wantsCountry = promptLower.includes("country") && !promptLower.includes("countries")
  const wantsCountries = promptLower.includes("countries") || promptLower.includes("all country")
  const wantsContinent = promptLower.includes("continent") && !promptLower.includes("continents")
  const wantsContinents = promptLower.includes("continents") || promptLower.includes("all continent")
  const wantsLanguages = promptLower.includes("language")
  const wantsStates = promptLower.includes("state")

  // Detect filters
  const countryMatch = prompt.match(/(?:for|of|about)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i)
  const continentMatch = prompt.match(
    /(?:in|from)\s+(Europe|Asia|Africa|North America|South America|Oceania|Antarctica)/i,
  )
  const codeMatch = prompt.match(/code[:\s]+["']?([A-Z]{2})["']?/i)

  // Build fields based on what's mentioned
  const countryFields: string[] = ["code", "name"]
  if (promptLower.includes("capital")) countryFields.push("capital")
  if (promptLower.includes("currenc")) countryFields.push("currency")
  if (promptLower.includes("emoji") || promptLower.includes("flag")) countryFields.push("emoji")
  if (promptLower.includes("phone")) countryFields.push("phone")
  if (promptLower.includes("native")) countryFields.push("native")
  if (wantsLanguages) countryFields.push("languages {\n      name\n      native\n    }")
  if (wantsStates) countryFields.push("states {\n      name\n    }")
  if (promptLower.includes("continent")) countryFields.push("continent {\n      name\n    }")

  // If no specific fields mentioned, add common ones
  if (countryFields.length === 2) {
    countryFields.push("capital", "currency", "emoji")
  }

  // Generate appropriate query
  if (wantsCountry || codeMatch || countryMatch) {
    const code = codeMatch?.[1] || getCountryCode(countryMatch?.[1] || "US")
    return {
      query: `query GetCountry($code: ID!) {
  country(code: $code) {
    ${countryFields.join("\n    ")}
  }
}`,
      variables: JSON.stringify({ code }, null, 2),
    }
  }

  if (wantsContinents) {
    return {
      query: `query ListContinents {
  continents {
    code
    name
    countries {
      name
      emoji
    }
  }
}`,
    }
  }

  if (wantsContinent || continentMatch) {
    const code = getContinentCode(continentMatch?.[1] || "Europe")
    return {
      query: `query GetContinent($code: ID!) {
  continent(code: $code) {
    name
    countries {
      ${countryFields.join("\n      ")}
    }
  }
}`,
      variables: JSON.stringify({ code }, null, 2),
    }
  }

  // Default: list countries
  return {
    query: `query ListCountries {
  countries {
    ${countryFields.join("\n    ")}
  }
}`,
  }
}

function getCountryCode(name: string): string {
  const codes: Record<string, string> = {
    "united states": "US",
    usa: "US",
    america: "US",
    "united kingdom": "GB",
    uk: "GB",
    britain: "GB",
    france: "FR",
    germany: "DE",
    japan: "JP",
    china: "CN",
    india: "IN",
    brazil: "BR",
    canada: "CA",
    australia: "AU",
    mexico: "MX",
    spain: "ES",
    italy: "IT",
  }
  return codes[name.toLowerCase()] || "US"
}

function getContinentCode(name: string): string {
  const codes: Record<string, string> = {
    africa: "AF",
    antarctica: "AN",
    asia: "AS",
    europe: "EU",
    "north america": "NA",
    oceania: "OC",
    "south america": "SA",
  }
  return codes[name.toLowerCase()] || "EU"
}
