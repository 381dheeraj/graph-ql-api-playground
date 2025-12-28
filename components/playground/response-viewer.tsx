"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setQuery, setVariables } from "@/features/editor/editor-slice"
import { selectResponse, selectRequest, selectExecutionLoading, selectExecutionDuration } from "@/features/selectors"
import { Loader2, Bug } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AIDebugger } from "./ai-debugger"

function highlightJSON(json: string): string {
  if (!json) return ""
  const escaped = json.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

  return escaped
    .replace(/("(?:[^"\\]|\\.)*")(?=\s*:)/g, '<span class="text-primary">$1</span>')
    .replace(/:\s*("(?:[^"\\]|\\.)*")/g, ': <span class="text-chart-3">$1</span>')
    .replace(/:\s*(\d+)/g, ': <span class="text-chart-5">$1</span>')
    .replace(/:\s*(true|false|null)/g, ': <span class="text-accent">$1</span>')
}

export function ResponseViewer() {
  const dispatch = useAppDispatch()
  const response = useAppSelector(selectResponse)
  const request = useAppSelector(selectRequest)
  const loading = useAppSelector(selectExecutionLoading)
  const duration = useAppSelector(selectExecutionDuration)
  const [activeTab, setActiveTab] = useState<"response" | "request">("response")
  const [debuggerOpen, setDebuggerOpen] = useState(false)

  const content = activeTab === "response" ? response : request
  const lines = content ? content.split("\n") : []
  const lineNumbers = lines.map((_, i) => i + 1)

  const hasError = response?.includes('"error"') || response?.includes('"errors"')

  const handleApplyFix = (fixedQuery: string, fixedVariables?: string) => {
    dispatch(setQuery(fixedQuery))
    if (fixedVariables) {
      dispatch(setVariables(fixedVariables))
    }
  }

  return (
    <div className="flex flex-col h-full w-full bg-card rounded-lg border border-border overflow-hidden">
      {/* Header with tabs */}
      <div className="flex items-center justify-between px-2 md:px-4 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2 md:gap-4">
          <button
            onClick={() => setActiveTab("response")}
            className={`text-xs md:text-sm font-medium transition-colors ${
              activeTab === "response" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Response
          </button>
          <button
            onClick={() => setActiveTab("request")}
            className={`text-xs md:text-sm font-medium transition-colors ${
              activeTab === "request" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Request
          </button>
        </div>
        <div className="flex items-center gap-2">
          {hasError && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => setDebuggerOpen(true)}
            >
              <Bug className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs">Debug with AI</span>
            </Button>
          )}
          {duration !== null && !loading && (
            <span className="text-xs text-muted-foreground">{duration.toFixed(0)}ms</span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : content ? (
          <>
            {/* Line numbers */}
            <div className="hidden xs:flex flex-col flex-shrink-0 bg-muted/30 border-r border-border px-2 md:px-3 py-2 md:py-3 font-mono text-xs md:text-sm text-muted-foreground select-none overflow-y-auto">
              {lineNumbers.map((num) => (
                <div key={num} className="leading-5 md:leading-6 text-right">
                  {num}
                </div>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-2 md:p-3">
              <pre
                className="font-mono text-xs md:text-sm leading-5 md:leading-6 text-foreground break-all md:break-normal"
                dangerouslySetInnerHTML={{ __html: highlightJSON(content) }}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs md:text-sm text-center px-4">
            {activeTab === "response"
              ? "Click the Run button to execute your query"
              : "Execute a query to see the request details"}
          </div>
        )}
      </div>

      {/* AI Debugger Dialog */}
      <AIDebugger open={debuggerOpen} onOpenChange={setDebuggerOpen} onApplyFix={handleApplyFix} />
    </div>
  )
}
