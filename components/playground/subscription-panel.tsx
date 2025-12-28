"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { useAppSelector } from "@/lib/hooks"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Radio,
  Play,
  Square,
  Trash2,
  Download,
  Wifi,
  WifiOff,
  Clock,
  Zap,
  ChevronDown,
  ChevronRight,
  Pause,
  RefreshCw,
  Settings,
  Filter,
  FlaskConical,
  HelpCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface SubscriptionEvent {
  id: string
  timestamp: number
  data: any
  type: "data" | "error" | "complete" | "connection"
}

type ConnectionState = "disconnected" | "connecting" | "connected" | "error" | "reconnecting"

const CONNECTION_STATE_COLORS: Record<ConnectionState, string> = {
  disconnected: "text-muted-foreground",
  connecting: "text-yellow-500",
  connected: "text-green-500",
  error: "text-destructive",
  reconnecting: "text-yellow-500",
}

const CONNECTION_STATE_LABELS: Record<ConnectionState, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting...",
  connected: "Connected",
  error: "Error",
  reconnecting: "Reconnecting...",
}

const DEMO_USERS = [
  { id: "1", name: "Alice Johnson", email: "alice@example.com", status: "online" },
  { id: "2", name: "Bob Smith", email: "bob@example.com", status: "away" },
  { id: "3", name: "Carol Williams", email: "carol@example.com", status: "online" },
  { id: "4", name: "David Brown", email: "david@example.com", status: "offline" },
  { id: "5", name: "Eve Davis", email: "eve@example.com", status: "online" },
]

const DEMO_MESSAGES = [
  "Hello everyone!",
  "How's the project going?",
  "Just pushed a new commit",
  "Anyone up for a code review?",
  "Found a bug in the API",
  "Fixed the login issue",
  "Great work on the new feature!",
  "Meeting in 5 minutes",
  "Deployed to production",
  "Tests are passing now",
]

const DEMO_EVENTS = [
  "user_joined",
  "user_left",
  "message_sent",
  "file_uploaded",
  "status_changed",
  "typing_started",
  "typing_stopped",
]

function generateDemoEvent(): any {
  const eventType = DEMO_EVENTS[Math.floor(Math.random() * DEMO_EVENTS.length)]
  const user = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)]

  switch (eventType) {
    case "user_joined":
    case "user_left":
      return {
        data: {
          event: eventType,
          user: { id: user.id, name: user.name },
          timestamp: new Date().toISOString(),
        },
      }
    case "message_sent":
      return {
        data: {
          message: {
            id: crypto.randomUUID(),
            text: DEMO_MESSAGES[Math.floor(Math.random() * DEMO_MESSAGES.length)],
            sender: user,
            createdAt: new Date().toISOString(),
          },
        },
      }
    case "status_changed":
      return {
        data: {
          user: { id: user.id, name: user.name },
          oldStatus: user.status,
          newStatus: ["online", "away", "offline"][Math.floor(Math.random() * 3)],
        },
      }
    case "file_uploaded":
      return {
        data: {
          file: {
            id: crypto.randomUUID(),
            name: `document-${Date.now()}.pdf`,
            size: Math.floor(Math.random() * 10000000),
            uploadedBy: user,
          },
        },
      }
    default:
      return {
        data: {
          event: eventType,
          user: { id: user.id, name: user.name },
        },
      }
  }
}

export function SubscriptionPanel() {
  const endpoint = useAppSelector((state) => state.editor.endpoint)
  const query = useAppSelector((state) => state.editor.query)
  const variables = useAppSelector((state) => state.editor.variables)

  const [wsEndpoint, setWsEndpoint] = useState("")
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected")
  const [events, setEvents] = useState<SubscriptionEvent[]>([])
  const [isPaused, setIsPaused] = useState(false)
  const [autoReconnect, setAutoReconnect] = useState(true)
  const [filterText, setFilterText] = useState("")
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set())
  const [showSettings, setShowSettings] = useState(false)
  const [maxEvents, setMaxEvents] = useState(100)
  const [connectionProtocol, setConnectionProtocol] = useState<"ws" | "sse">("ws")
  const [demoMode, setDemoMode] = useState(false)
  const [demoInterval, setDemoInterval] = useState(2000)
  const [showHelp, setShowHelp] = useState(false)

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const demoIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const eventsContainerRef = useRef<HTMLDivElement>(null)

  // Convert HTTP endpoint to WebSocket endpoint
  useEffect(() => {
    if (endpoint) {
      const wsUrl = endpoint.replace(/^http/, "ws").replace(/^https/, "wss")
      setWsEndpoint(wsUrl)
    }
  }, [endpoint])

  const addEvent = useCallback(
    (event: Omit<SubscriptionEvent, "id" | "timestamp">) => {
      if (isPaused) return

      const newEvent: SubscriptionEvent = {
        ...event,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
      }

      setEvents((prev) => {
        const updated = [newEvent, ...prev]
        return updated.slice(0, maxEvents)
      })

      // Auto-scroll to top (newest events)
      if (eventsContainerRef.current) {
        eventsContainerRef.current.scrollTop = 0
      }
    },
    [isPaused, maxEvents],
  )

  const startDemoMode = useCallback(() => {
    setDemoMode(true)
    setConnectionState("connecting")
    addEvent({ type: "connection", data: { message: "Starting demo mode..." } })

    setTimeout(() => {
      setConnectionState("connected")
      addEvent({ type: "connection", data: { message: "Demo mode active - simulating real-time events" } })

      // Start generating demo events
      demoIntervalRef.current = setInterval(() => {
        if (!isPaused) {
          const demoEvent = generateDemoEvent()
          addEvent({ type: "data", data: demoEvent })
        }
      }, demoInterval)
    }, 500)
  }, [addEvent, demoInterval, isPaused])

  const stopDemoMode = useCallback(() => {
    if (demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current)
      demoIntervalRef.current = null
    }
    setDemoMode(false)
    setConnectionState("disconnected")
    addEvent({ type: "connection", data: { message: "Demo mode stopped" } })
  }, [addEvent])

  // Update demo interval when it changes
  useEffect(() => {
    if (demoMode && demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current)
      demoIntervalRef.current = setInterval(() => {
        if (!isPaused) {
          const demoEvent = generateDemoEvent()
          addEvent({ type: "data", data: demoEvent })
        }
      }, demoInterval)
    }
  }, [demoInterval, demoMode, isPaused, addEvent])

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return
    }

    setConnectionState("connecting")
    addEvent({ type: "connection", data: { message: "Initiating connection..." } })

    try {
      const ws = new WebSocket(wsEndpoint, "graphql-ws")
      wsRef.current = ws

      ws.onopen = () => {
        setConnectionState("connected")
        addEvent({ type: "connection", data: { message: "Connected to WebSocket" } })

        // Send connection init
        ws.send(
          JSON.stringify({
            type: "connection_init",
            payload: {},
          }),
        )

        // Subscribe to the query
        let vars = {}
        try {
          vars = JSON.parse(variables || "{}")
        } catch {}

        ws.send(
          JSON.stringify({
            id: "1",
            type: "subscribe",
            payload: {
              query,
              variables: vars,
            },
          }),
        )
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)

          switch (message.type) {
            case "connection_ack":
              addEvent({ type: "connection", data: { message: "Connection acknowledged" } })
              break
            case "next":
            case "data":
              addEvent({ type: "data", data: message.payload })
              break
            case "error":
              addEvent({ type: "error", data: message.payload })
              break
            case "complete":
              addEvent({ type: "complete", data: { message: "Subscription completed" } })
              break
            default:
              addEvent({ type: "data", data: message })
          }
        } catch {
          addEvent({ type: "data", data: event.data })
        }
      }

      ws.onerror = () => {
        setConnectionState("error")
        addEvent({ type: "error", data: { message: "WebSocket error occurred" } })
      }

      ws.onclose = (event) => {
        setConnectionState("disconnected")
        addEvent({
          type: "connection",
          data: { message: `Connection closed (code: ${event.code})` },
        })

        if (autoReconnect && event.code !== 1000) {
          setConnectionState("reconnecting")
          reconnectTimeoutRef.current = setTimeout(() => {
            connect()
          }, 3000)
        }
      }
    } catch (error: any) {
      setConnectionState("error")
      addEvent({ type: "error", data: { message: error.message || "Failed to connect" } })
    }
  }, [wsEndpoint, query, variables, autoReconnect, addEvent])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }

    if (wsRef.current) {
      // Send stop message
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ id: "1", type: "complete" }))
      }
      wsRef.current.close(1000, "User disconnected")
      wsRef.current = null
    }

    setConnectionState("disconnected")
    addEvent({ type: "connection", data: { message: "Disconnected by user" } })
  }, [addEvent])

  const clearEvents = () => {
    setEvents([])
  }

  const exportEvents = () => {
    const exportData = events.map((e) => ({
      timestamp: new Date(e.timestamp).toISOString(),
      type: e.type,
      data: e.data,
    }))
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `subscription-events-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleEventExpanded = (id: string) => {
    setExpandedEvents((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const filteredEvents = filterText
    ? events.filter((e) => JSON.stringify(e.data).toLowerCase().includes(filterText.toLowerCase()))
    : events

  const isSubscriptionQuery = query.trim().toLowerCase().startsWith("subscription")

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (demoIntervalRef.current) {
        clearInterval(demoIntervalRef.current)
      }
    }
  }, [])

  return (
    <TooltipProvider>
      <div className="h-full flex flex-col overflow-hidden">
        <div className="flex-shrink-0 p-3 border-b border-border space-y-3">
          {/* Row 1: Title and Settings */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-primary flex-shrink-0" />
              <h3 className="font-semibold text-sm">Subscriptions</h3>
            </div>
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowHelp(!showHelp)}>
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>How to use</TooltipContent>
              </Tooltip>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSettings(!showSettings)}>
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Row 2: Status badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded">Real-time</span>
            {demoMode && (
              <span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-1.5 py-0.5 rounded flex items-center gap-1">
                <FlaskConical className="w-3 h-3" />
                Demo
              </span>
            )}
            <div
              className={cn("flex items-center gap-1 text-[10px] ml-auto", CONNECTION_STATE_COLORS[connectionState])}
            >
              {connectionState === "connected" ? (
                <Wifi className="w-3 h-3" />
              ) : connectionState === "connecting" || connectionState === "reconnecting" ? (
                <RefreshCw className="w-3 h-3 animate-spin" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              {CONNECTION_STATE_LABELS[connectionState]}
            </div>
          </div>

          {showHelp && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg space-y-2 text-sm">
              <h4 className="font-semibold text-blue-400 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                How to Use Subscriptions
              </h4>
              <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground text-xs">
                <li>
                  <strong>Demo Mode:</strong> Click "Demo" to test with simulated events
                </li>
                <li>
                  <strong>Real Server:</strong> Enter WebSocket endpoint and subscription query
                </li>
                <li>
                  <strong>Subscribe:</strong> Click "Connect" to start receiving events
                </li>
                <li>
                  <strong>Control:</strong> Pause, Filter, Export events
                </li>
              </ol>
              <div className="pt-2 border-t border-blue-500/20">
                <p className="text-xs text-muted-foreground">
                  <strong>Example query:</strong>
                </p>
                <pre className="mt-1 text-[10px] font-mono bg-muted/50 p-2 rounded overflow-x-auto">
                  {`subscription {
  messages { id text }
}`}
                </pre>
              </div>
            </div>
          )}

          {/* Settings Panel */}
          {showSettings && (
            <div className="p-3 bg-muted/50 rounded-lg space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Auto Reconnect</span>
                <Switch checked={autoReconnect} onCheckedChange={setAutoReconnect} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Max Events</span>
                <Input
                  type="number"
                  value={maxEvents}
                  onChange={(e) => setMaxEvents(Number(e.target.value) || 100)}
                  className="w-16 h-6 text-xs"
                  min={10}
                  max={1000}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Demo Interval (ms)</span>
                <Input
                  type="number"
                  value={demoInterval}
                  onChange={(e) => setDemoInterval(Number(e.target.value) || 2000)}
                  className="w-16 h-6 text-xs"
                  min={500}
                  max={10000}
                  step={500}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Protocol</span>
                <div className="flex items-center gap-0.5 bg-background rounded p-0.5">
                  <button
                    onClick={() => setConnectionProtocol("ws")}
                    className={cn(
                      "px-2 py-0.5 text-[10px] rounded",
                      connectionProtocol === "ws" ? "bg-primary text-primary-foreground" : "",
                    )}
                  >
                    WS
                  </button>
                  <button
                    onClick={() => setConnectionProtocol("sse")}
                    className={cn(
                      "px-2 py-0.5 text-[10px] rounded",
                      connectionProtocol === "sse" ? "bg-primary text-primary-foreground" : "",
                    )}
                  >
                    SSE
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Endpoint Input */}
          {!demoMode && (
            <Input
              value={wsEndpoint}
              onChange={(e) => setWsEndpoint(e.target.value)}
              placeholder="wss://your-endpoint/graphql"
              className="font-mono text-xs h-8"
            />
          )}

          {/* Warning if not a subscription query */}
          {!isSubscriptionQuery && !demoMode && (
            <div className="text-[10px] text-yellow-500 bg-yellow-500/10 px-2 py-1.5 rounded flex items-center gap-1.5">
              <Zap className="w-3 h-3 flex-shrink-0" />
              <span>Query should start with "subscription"</span>
            </div>
          )}

          <div className="space-y-2">
            {/* Action buttons row */}
            <div className="grid grid-cols-3 gap-1.5">
              {!demoMode ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={startDemoMode}
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs bg-transparent"
                      >
                        <FlaskConical className="w-3 h-3 mr-1" />
                        Demo
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Test with simulated events</TooltipContent>
                  </Tooltip>

                  {connectionState === "disconnected" || connectionState === "error" ? (
                    <Button onClick={connect} size="sm" className="h-8 text-xs">
                      <Play className="w-3 h-3 mr-1" />
                      Connect
                    </Button>
                  ) : (
                    <Button onClick={disconnect} size="sm" variant="destructive" className="h-8 text-xs">
                      <Square className="w-3 h-3 mr-1" />
                      Stop
                    </Button>
                  )}

                  <Button
                    onClick={() => setIsPaused(!isPaused)}
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs bg-transparent"
                    disabled={connectionState !== "connected"}
                  >
                    {isPaused ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                    {isPaused ? "Resume" : "Pause"}
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={stopDemoMode} size="sm" variant="destructive" className="h-8 text-xs">
                    <Square className="w-3 h-3 mr-1" />
                    Stop
                  </Button>
                  <Button
                    onClick={() => setIsPaused(!isPaused)}
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs bg-transparent"
                  >
                    {isPaused ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                    {isPaused ? "Resume" : "Pause"}
                  </Button>
                  <div /> {/* Empty cell for grid alignment */}
                </>
              )}
            </div>

            {/* Filter and utility row */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Filter className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <Input
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter events..."
                  className="pl-7 h-7 text-xs"
                />
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={exportEvents}
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 flex-shrink-0"
                    disabled={events.length === 0}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export events as JSON</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={clearEvents}
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 flex-shrink-0"
                    disabled={events.length === 0}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Clear all events</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Events Stream */}
        <div ref={eventsContainerRef} className="flex-1 overflow-y-auto min-h-0">
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-4">
              <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                <Radio className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium">No events yet</p>
              <p className="text-xs text-center mt-1">
                Click &apos;Demo&apos; to test or &apos;Connect&apos; for a real server
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredEvents.map((event) => (
                <div
                  key={event.id}
                  className={cn(
                    "p-2 hover:bg-muted/30 cursor-pointer transition-colors",
                    event.type === "error" && "bg-destructive/5",
                    event.type === "connection" && "bg-blue-500/5",
                  )}
                  onClick={() => toggleEventExpanded(event.id)}
                >
                  <div className="flex items-start gap-2">
                    <button className="mt-0.5 flex-shrink-0">
                      {expandedEvents.has(event.id) ? (
                        <ChevronDown className="w-3 h-3 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-3 h-3 text-muted-foreground" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded font-medium",
                            event.type === "data" && "bg-green-500/20 text-green-500",
                            event.type === "error" && "bg-destructive/20 text-destructive",
                            event.type === "connection" && "bg-blue-500/20 text-blue-500",
                            event.type === "complete" && "bg-muted text-muted-foreground",
                          )}
                        >
                          {event.type}
                        </span>
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      {expandedEvents.has(event.id) ? (
                        <pre className="mt-2 text-[10px] font-mono bg-muted/50 p-2 rounded overflow-x-auto whitespace-pre-wrap break-all">
                          {JSON.stringify(event.data, null, 2)}
                        </pre>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-1 truncate font-mono">
                          {JSON.stringify(event.data).slice(0, 60)}
                          {JSON.stringify(event.data).length > 60 ? "..." : ""}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-2 border-t border-border bg-muted/30">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>{filteredEvents.length} events</span>
            {isPaused && (
              <span className="text-yellow-500 flex items-center gap-1">
                <Pause className="w-3 h-3" />
                Paused
              </span>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
