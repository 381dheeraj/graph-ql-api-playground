"use client"

import { useAppSelector, useAppDispatch } from "@/lib/hooks"
import { selectLeftPanel, selectRightPanelVisible, selectTheme } from "@/features/selectors"
import { setLeftPanel } from "@/features/ui/ui-slice"
import { Toolbar } from "./toolbar"
import { QueryEditor } from "./query-editor"
import { VariablesEditor } from "./variables-editor"
import { ResponseViewer } from "./response-viewer"
import { SchemaExplorer } from "./schema-explorer"
import { HistoryPanel } from "./history-panel"
import { MockPanel } from "./mock-panel"
import { EnvironmentPanel } from "./environment-panel"
import { CollectionsPanel } from "./collections-panel"
import { AnalyticsPanel } from "./analytics-panel"
import { ChainingPanel } from "./chaining-panel"
import { DiffPanel } from "./diff-panel"
import { AiGenerator } from "./ai-generator"
import { CodeExport } from "./code-export"
import { ShareModal } from "./share-modal"
import { SubscriptionPanel } from "./subscription-panel"
import { QueryCostPredictor } from "./query-cost-predictor"
import { useEffect, useState } from "react"
import { useUser } from "@/hooks/use-user"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Playground() {
  const dispatch = useAppDispatch()
  const leftPanel = useAppSelector(selectLeftPanel)
  const rightPanelVisible = useAppSelector(selectRightPanelVisible)
  const theme = useAppSelector(selectTheme)
  const activeView = useAppSelector((state) => state.ui.activeView)
  const [mounted, setMounted] = useState(false)
  const { user, loading: userLoading } = useUser()
  const [isMobile, setIsMobile] = useState(false)
  const [mobileTab, setMobileTab] = useState<"query" | "response">("query")

  useEffect(() => {
    setMounted(true)
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  useEffect(() => {
    if (mounted) {
      if (theme === "dark") {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }
    }
  }, [theme, mounted])

  if (!mounted) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0a0a0f] text-[#e9ecef]">
        <div>Loading GraphQL Playground...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      {/* Toolbar */}
      <Toolbar />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Panel - Mobile: full screen overlay, Desktop: side panel */}
        {leftPanel && (
          <>
            {/* Mobile overlay backdrop */}
            {isMobile && (
              <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => dispatch(setLeftPanel(null))} />
            )}
            <div
              className={`
              ${
                isMobile
                  ? "fixed inset-y-0 left-0 w-[85%] max-w-sm z-50 animate-in slide-in-from-left duration-200"
                  : "w-72 flex-shrink-0"
              }
              border-r border-border bg-card flex flex-col h-full overflow-hidden
            `}
            >
              {/* Mobile close button */}
              {isMobile && (
                <div className="flex items-center justify-between p-2 border-b border-border">
                  <span className="text-sm font-medium capitalize">{leftPanel}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => dispatch(setLeftPanel(null))}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
              {leftPanel === "schema" && <SchemaExplorer />}
              {leftPanel === "history" && <HistoryPanel />}
              {leftPanel === "mock" && <MockPanel />}
              {leftPanel === "environment" && <EnvironmentPanel />}
              {leftPanel === "collections" && <CollectionsPanel />}
              {leftPanel === "analytics" && <AnalyticsPanel />}
              {leftPanel === "subscriptions" && <SubscriptionPanel />}
              {leftPanel === "cost" && <QueryCostPredictor />}
            </div>
          </>
        )}

        {/* Main View */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {activeView === "editor" && (
            <>
              {isMobile && (
                <div className="flex border-b border-border bg-card">
                  <button
                    onClick={() => setMobileTab("query")}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      mobileTab === "query" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"
                    }`}
                  >
                    Query
                  </button>
                  <button
                    onClick={() => setMobileTab("response")}
                    className={`flex-1 py-2 text-sm font-medium transition-colors ${
                      mobileTab === "response" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"
                    }`}
                  >
                    Response
                  </button>
                </div>
              )}

              <div className="flex-1 flex flex-col md:flex-row gap-0 overflow-hidden">
                {/* Query Editor - hidden on mobile when response tab active */}
                <div
                  className={`
                  ${isMobile && mobileTab !== "query" ? "hidden" : "flex"}
                  flex-1 flex-col p-2 md:p-3 min-w-0
                `}
                >
                  <div className="flex-1 min-h-0">
                    <QueryEditor />
                  </div>
                  <div className="h-24 md:h-32 mt-2 md:mt-3">
                    <VariablesEditor />
                  </div>
                </div>

                {/* Response Viewer - hidden on mobile when query tab active */}
                {rightPanelVisible && (
                  <div
                    className={`
                    ${isMobile && mobileTab !== "response" ? "hidden" : "flex"}
                    flex-1 p-2 md:p-3 min-w-0
                  `}
                  >
                    <ResponseViewer />
                  </div>
                )}
              </div>
            </>
          )}

          {activeView === "chaining" && <ChainingPanel />}
          {activeView === "diff" && <DiffPanel />}
        </div>
      </div>

      {/* Footer - Simplified for mobile */}
      <div className="h-7 flex items-center justify-between px-2 md:px-4 border-t border-border bg-card text-xs text-muted-foreground">
        <div className="flex items-center gap-2 md:gap-4">
          <span className="font-semibold hidden sm:inline">GraphQL Playground Pro</span>
          <span className="font-semibold sm:hidden">GraphQL</span>
          <span className="text-muted-foreground/50 hidden md:inline">|</span>
          <span className="hidden md:inline">
            <kbd className="px-1 py-0.5 bg-muted rounded text-foreground">Ctrl/Cmd + Enter</kbd> to run
          </span>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          {user ? (
            <span className="text-primary">Syncing</span>
          ) : (
            <span className="hidden sm:inline">Sign in to save</span>
          )}
          <span className="text-muted-foreground/50 hidden lg:inline">|</span>
          <span className="hidden lg:inline">AI-Powered • Query Chaining • Subscriptions • Cost Analysis</span>
        </div>
      </div>

      {/* Modals */}
      <AiGenerator />
      <CodeExport />
      <ShareModal />
    </div>
  )
}
