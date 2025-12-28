"use client"

import { useState } from "react"
import { useAppSelector } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertTriangle, Bug, CheckCircle2, Copy, Info, Lightbulb, Loader2, Sparkles, Zap } from "lucide-react"
import { cn } from "@/lib/utils"

interface DebugAnalysis {
  rootCause: string
  severity: "error" | "warning" | "info"
  fixedQuery?: string
  fixedVariables?: string
  explanation: string
  suggestions: string[]
  relatedFields?: string[]
}

interface AIDebuggerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApplyFix?: (query: string, variables?: string) => void
}

export function AIDebugger({ open, onOpenChange, onApplyFix }: AIDebuggerProps) {
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<DebugAnalysis | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<"query" | "variables" | null>(null)

  const query = useAppSelector((state) => state.editor.query)
  const variables = useAppSelector((state) => state.editor.variables)
  const endpoint = useAppSelector((state) => state.editor.endpoint)
  const response = useAppSelector((state) => state.execution.response)
  const schema = useAppSelector((state) => state.schema.rawSchema)

  const hasError = response?.includes('"error"') || response?.includes('"errors"')

  const analyzeQuery = async () => {
    if (!hasError && !response) {
      setError("No error to debug. Run a query first to see if there are issues.")
      return
    }

    setLoading(true)
    setError(null)
    setAnalysis(null)

    try {
      const res = await fetch("/api/ai/debug", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          variables,
          endpoint,
          error: response,
          schema: schema ? JSON.stringify(schema).slice(0, 5000) : null,
        }),
      })

      if (!res.ok) {
        throw new Error("Failed to analyze query")
      }

      const data = await res.json()
      setAnalysis(data)
    } catch (err: any) {
      setError(err.message || "Failed to debug query")
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async (type: "query" | "variables") => {
    const text = type === "query" ? analysis?.fixedQuery : analysis?.fixedVariables
    if (text) {
      await navigator.clipboard.writeText(text)
      setCopied(type)
      setTimeout(() => setCopied(null), 2000)
    }
  }

  const handleApplyFix = () => {
    if (analysis?.fixedQuery && onApplyFix) {
      onApplyFix(analysis.fixedQuery, analysis.fixedVariables)
      onOpenChange(false)
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "error":
        return <AlertTriangle className="w-5 h-5 text-destructive" />
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      default:
        return <Info className="w-5 h-5 text-blue-500" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "error":
        return "border-destructive/50 bg-destructive/10"
      case "warning":
        return "border-yellow-500/50 bg-yellow-500/10"
      default:
        return "border-blue-500/50 bg-blue-500/10"
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bug className="w-5 h-5 text-primary" />
            AI Query Debugger
            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-normal">
              Powered by AI
            </span>
          </DialogTitle>
          <DialogDescription>Analyze your failed query and get AI-powered fix suggestions</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4 py-4">
          {/* Status indicator */}
          {!analysis && !loading && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-4">
                  {hasError
                    ? "Your query returned an error. Click below to analyze it."
                    : "Run a query first, then come back here if it fails."}
                </p>
                <Button onClick={analyzeQuery} disabled={!hasError} className="gap-2">
                  <Zap className="w-4 h-4" />
                  Analyze Error
                </Button>
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="text-center py-8 space-y-4">
              <Loader2 className="w-10 h-10 mx-auto animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Analyzing your query with AI...</p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="p-4 rounded-lg border border-destructive/50 bg-destructive/10">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Analysis results */}
          {analysis && (
            <div className="space-y-4">
              {/* Root cause */}
              <div className={cn("p-4 rounded-lg border", getSeverityColor(analysis.severity))}>
                <div className="flex items-start gap-3">
                  {getSeverityIcon(analysis.severity)}
                  <div>
                    <h4 className="font-medium text-sm mb-1">Root Cause</h4>
                    <p className="text-sm text-muted-foreground">{analysis.rootCause}</p>
                  </div>
                </div>
              </div>

              {/* Explanation */}
              <div className="p-4 rounded-lg border border-border bg-muted/30">
                <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow-500" />
                  Explanation
                </h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{analysis.explanation}</p>
              </div>

              {/* Fixed Query */}
              {analysis.fixedQuery && (
                <div className="rounded-lg border border-border overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border">
                    <h4 className="font-medium text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      Suggested Fix
                    </h4>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={() => handleCopy("query")}>
                        <Copy className="w-3 h-3" />
                        {copied === "query" ? "Copied!" : "Copy"}
                      </Button>
                    </div>
                  </div>
                  <pre className="p-3 text-xs font-mono overflow-x-auto bg-card">
                    <code className="text-green-400">{analysis.fixedQuery}</code>
                  </pre>
                </div>
              )}

              {/* Fixed Variables */}
              {analysis.fixedVariables && analysis.fixedVariables !== "{}" && (
                <div className="rounded-lg border border-border overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border">
                    <h4 className="font-medium text-sm">Fixed Variables</h4>
                    <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={() => handleCopy("variables")}>
                      <Copy className="w-3 h-3" />
                      {copied === "variables" ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                  <pre className="p-3 text-xs font-mono overflow-x-auto bg-card">
                    <code className="text-blue-400">{analysis.fixedVariables}</code>
                  </pre>
                </div>
              )}

              {/* Related fields */}
              {analysis.relatedFields && analysis.relatedFields.length > 0 && (
                <div className="p-4 rounded-lg border border-border bg-muted/30">
                  <h4 className="font-medium text-sm mb-2">Did you mean?</h4>
                  <div className="flex flex-wrap gap-2">
                    {analysis.relatedFields.map((field) => (
                      <code key={field} className="px-2 py-1 text-xs bg-primary/20 text-primary rounded">
                        {field}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {analysis.suggestions && analysis.suggestions.length > 0 && (
                <div className="p-4 rounded-lg border border-border bg-muted/30">
                  <h4 className="font-medium text-sm mb-2">Prevention Tips</h4>
                  <ul className="space-y-1">
                    {analysis.suggestions.map((tip, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-primary">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {analysis?.fixedQuery && (
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={handleApplyFix} className="gap-2">
              <Zap className="w-4 h-4" />
              Apply Fix
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
