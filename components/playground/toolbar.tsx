"use client"

import { useCallback, useEffect, useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setEndpoint } from "@/features/editor/editor-slice"
import { executeQuery } from "@/features/execution/execution-slice"
import { addToHistory } from "@/features/history/history-slice"
import { fetchSchema } from "@/features/schema/schema-slice"
import { toggleMockMode } from "@/features/mock/mock-slice"
import { setLeftPanel, toggleTheme, setActiveView, toggleCodeExport, toggleShareModal } from "@/features/ui/ui-slice"
import { addMetric } from "@/features/analytics/analytics-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Play,
  Database,
  History,
  Zap,
  Sun,
  Moon,
  RefreshCw,
  Loader2,
  Globe,
  FolderOpen,
  Code2,
  BarChart3,
  Share2,
  Menu,
  X,
  Radio,
  Gauge,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { UserMenu } from "./user-menu"
import { useUser } from "@/hooks/use-user"
import { addToHistory as addToHistoryDb, trackQueryPerformance } from "@/lib/db/history"

export function Toolbar() {
  const dispatch = useAppDispatch()
  const endpoint = useAppSelector((state) => state.editor.endpoint)
  const query = useAppSelector((state) => state.editor.query)
  const variables = useAppSelector((state) => state.editor.variables)
  const mockEnabled = useAppSelector((state) => state.mock.enabled)
  const leftPanel = useAppSelector((state) => state.ui.leftPanel)
  const theme = useAppSelector((state) => state.ui.theme)
  const activeView = useAppSelector((state) => state.ui.activeView)
  const schemaLoading = useAppSelector((state) => state.schema.loading)
  const executionLoading = useAppSelector((state) => state.execution.loading)
  const lastFetchedEndpoint = useAppSelector((state) => state.schema.lastFetchedEndpoint)
  const { user } = useUser()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleExecute = useCallback(async () => {
    const startTime = Date.now()

    try {
      const result = await dispatch(executeQuery()).unwrap()

      const duration = result.duration || Date.now() - startTime
      const responseStr = result.response
      const status = result.status === "error" ? "error" : "success"

      console.log("[v0] Query executed successfully, adding to history:", { duration, status })

      let dbId: string | undefined

      if (user) {
        try {
          const dbRecord = await addToHistoryDb({
            query,
            variables,
            endpoint,
            responseTime: Math.round(duration),
            status,
            responseSize: new Blob([responseStr]).size,
          })
          dbId = dbRecord?.id
          console.log("[v0] Saved to database with ID:", dbId)

          await trackQueryPerformance({
            query,
            endpoint,
            responseTime: Math.round(duration),
            payloadSize: new Blob([responseStr]).size,
            success: status === "success",
          })
        } catch (err) {
          console.error("[v0] Failed to sync to database:", err)
        }
      }

      dispatch(
        addToHistory({
          id: dbId,
          query,
          variables,
          response: responseStr,
          timestamp: Date.now(),
          duration,
          endpoint,
          status,
        }),
      )

      dispatch(
        addMetric({
          query,
          endpoint,
          duration,
          payloadSize: new Blob([JSON.stringify({ query, variables })]).size,
          responseSize: new Blob([responseStr]).size,
          timestamp: Date.now(),
          status,
        }),
      )
    } catch (error: any) {
      const duration = error.duration || Date.now() - startTime
      const responseStr = JSON.stringify({ error: error.error || "Unknown error" }, null, 2)

      console.log("[v0] Query failed, adding to history:", { duration, error })

      let dbId: string | undefined

      if (user) {
        try {
          const dbRecord = await addToHistoryDb({
            query,
            variables,
            endpoint,
            responseTime: Math.round(duration),
            status: "error",
            responseSize: new Blob([responseStr]).size,
          })
          dbId = dbRecord?.id
          console.log("[v0] Saved error to database with ID:", dbId)
        } catch (err) {
          console.error("[v0] Failed to sync error to database:", err)
        }
      }

      dispatch(
        addToHistory({
          id: dbId,
          query,
          variables,
          response: responseStr,
          timestamp: Date.now(),
          duration,
          endpoint,
          status: "error",
        }),
      )

      dispatch(
        addMetric({
          query,
          endpoint,
          duration,
          payloadSize: new Blob([JSON.stringify({ query, variables })]).size,
          responseSize: new Blob([responseStr]).size,
          timestamp: Date.now(),
          status: "error",
        }),
      )
    }
  }, [dispatch, query, variables, endpoint, user])

  const handleFetchSchema = useCallback(() => {
    dispatch(fetchSchema(endpoint))
  }, [dispatch, endpoint])

  useEffect(() => {
    if (endpoint && endpoint !== lastFetchedEndpoint && !mockEnabled) {
      const timer = setTimeout(() => {
        dispatch(fetchSchema(endpoint))
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [endpoint, lastFetchedEndpoint, mockEnabled, dispatch])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        handleExecute()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleExecute])

  const handlePanelToggle = (
    panel: "environment" | "collections" | "schema" | "history" | "analytics" | "mock" | "subscriptions" | "cost",
  ) => {
    dispatch(setLeftPanel(panel))
    setMobileMenuOpen(false)
  }

  return (
    <>
      {/* Main Toolbar */}
      <div className="flex items-center gap-1 md:gap-2 p-2 bg-card border-b border-border">
        {/* Execute Button */}
        <Button
          onClick={handleExecute}
          disabled={executionLoading}
          className="bg-primary hover:bg-primary/90 text-primary-foreground gap-1 md:gap-2"
          size="sm"
        >
          {executionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
          <span className="hidden xs:inline">Run</span>
        </Button>

        {/* Endpoint Input */}
        <div className="flex-1 min-w-0">
          <Input
            value={endpoint}
            onChange={(e) => dispatch(setEndpoint(e.target.value))}
            placeholder="GraphQL endpoint..."
            className="font-mono text-xs h-8 bg-muted border-border"
          />
        </div>

        {/* Refresh Schema - visible on tablet+ */}
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 bg-transparent hidden sm:flex"
          onClick={handleFetchSchema}
          disabled={schemaLoading || mockEnabled}
          title="Refresh Schema"
        >
          {schemaLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
        </Button>

        {/* View Switcher - visible on tablet+ */}
        <div className="hidden md:flex items-center gap-1 bg-muted rounded-md p-0.5">
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-7 px-2", activeView === "editor" && "bg-background shadow-sm")}
            onClick={() => dispatch(setActiveView("editor"))}
          >
            Editor
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-7 px-2", activeView === "chaining" && "bg-background shadow-sm")}
            onClick={() => dispatch(setActiveView("chaining"))}
          >
            Chain
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-7 px-2", activeView === "diff" && "bg-background shadow-sm")}
            onClick={() => dispatch(setActiveView("diff"))}
          >
            Diff
          </Button>
        </div>

        {/* Desktop Panel Toggles - hidden on mobile */}
        <div className="hidden lg:flex items-center gap-1">
          <div className="h-6 w-px bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "environment" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("environment"))}
            title="Environments"
          >
            <Globe className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "collections" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("collections"))}
            title="Collections"
          >
            <FolderOpen className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "schema" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("schema"))}
            title="Schema Explorer"
          >
            <Database className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "history" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("history"))}
            title="Query History"
          >
            <History className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "analytics" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("analytics"))}
            title="Performance Analytics"
          >
            <BarChart3 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "cost" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("cost"))}
            title="Query Cost Predictor"
          >
            <Gauge className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "subscriptions" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("subscriptions"))}
            title="Subscriptions"
          >
            <Radio className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("h-8 w-8", leftPanel === "mock" && "bg-muted text-primary")}
            onClick={() => dispatch(setLeftPanel("mock"))}
            title="Mock Engine"
          >
            <Zap className="w-4 h-4" />
          </Button>
          <div className="h-6 w-px bg-border mx-1" />
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => dispatch(toggleCodeExport())}
            title="Export Code"
          >
            <Code2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => dispatch(toggleShareModal())}
            title="Share Query"
          >
            <Share2 className="w-4 h-4" />
          </Button>
          <div className="h-6 w-px bg-border mx-1" />
        </div>

        {/* Mock Mode Toggle - hidden on mobile */}
        <div className="hidden md:flex items-center gap-2">
          <span className={cn("text-xs font-medium", mockEnabled ? "text-accent" : "text-muted-foreground")}>Mock</span>
          <Switch checked={mockEnabled} onCheckedChange={() => dispatch(toggleMockMode())} />
        </div>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => dispatch(toggleTheme())}
          title="Toggle Theme"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* User Menu */}
        <UserMenu />

        {/* Mobile Menu Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 lg:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-card border-b border-border p-2 space-y-2 animate-in slide-in-from-top duration-200">
          {/* View Switcher for mobile */}
          <div className="flex items-center gap-1 bg-muted rounded-md p-0.5 md:hidden">
            <Button
              variant="ghost"
              size="sm"
              className={cn("flex-1 h-8", activeView === "editor" && "bg-background shadow-sm")}
              onClick={() => {
                dispatch(setActiveView("editor"))
                setMobileMenuOpen(false)
              }}
            >
              Editor
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("flex-1 h-8", activeView === "chaining" && "bg-background shadow-sm")}
              onClick={() => {
                dispatch(setActiveView("chaining"))
                setMobileMenuOpen(false)
              }}
            >
              Chain
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("flex-1 h-8", activeView === "diff" && "bg-background shadow-sm")}
              onClick={() => {
                dispatch(setActiveView("diff"))
                setMobileMenuOpen(false)
              }}
            >
              Diff
            </Button>
          </div>

          {/* Panel Toggles */}
          <div className="grid grid-cols-3 sm:grid-cols-7 gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "environment" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("environment")}
            >
              <Globe className="w-4 h-4" />
              <span className="text-[10px]">Env</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "collections" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("collections")}
            >
              <FolderOpen className="w-4 h-4" />
              <span className="text-[10px]">Collections</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "schema" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("schema")}
            >
              <Database className="w-4 h-4" />
              <span className="text-[10px]">Schema</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "history" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("history")}
            >
              <History className="w-4 h-4" />
              <span className="text-[10px]">History</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "analytics" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("analytics")}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-[10px]">Analytics</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "cost" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("cost")}
            >
              <Gauge className="w-4 h-4" />
              <span className="text-[10px]">Cost</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "subscriptions" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("subscriptions")}
            >
              <Radio className="w-4 h-4" />
              <span className="text-[10px]">Subs</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-10 flex-col gap-1", leftPanel === "mock" && "bg-muted text-primary")}
              onClick={() => handlePanelToggle("mock")}
            >
              <Zap className="w-4 h-4" />
              <span className="text-[10px]">Mock</span>
            </Button>
          </div>

          {/* Actions row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 bg-transparent"
                onClick={handleFetchSchema}
                disabled={schemaLoading || mockEnabled}
              >
                {schemaLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                <span className="text-xs">Refresh</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 bg-transparent"
                onClick={() => {
                  dispatch(toggleCodeExport())
                  setMobileMenuOpen(false)
                }}
              >
                <Code2 className="w-3 h-3" />
                <span className="text-xs">Export</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1 bg-transparent"
                onClick={() => {
                  dispatch(toggleShareModal())
                  setMobileMenuOpen(false)
                }}
              >
                <Share2 className="w-3 h-3" />
                <span className="text-xs">Share</span>
              </Button>
            </div>

            {/* Mock toggle for mobile */}
            <div className="flex items-center gap-2 md:hidden">
              <span className={cn("text-xs", mockEnabled ? "text-accent" : "text-muted-foreground")}>Mock</span>
              <Switch checked={mockEnabled} onCheckedChange={() => dispatch(toggleMockMode())} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
