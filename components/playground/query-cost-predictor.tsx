"use client"

import { useMemo, useState } from "react"
import { useAppSelector } from "@/lib/hooks"
import {
  Gauge,
  Clock,
  Database,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronRight,
  Zap,
  TrendingUp,
  HardDrive,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface CostAnalysis {
  complexity: {
    score: number
    level: "low" | "medium" | "high" | "critical"
    breakdown: CostBreakdown[]
  }
  depth: number
  breadth: number
  estimatedTime: {
    min: number
    max: number
    average: number
  }
  estimatedSize: {
    min: number
    max: number
    average: number
  }
  warnings: Warning[]
  optimizations: string[]
}

interface CostBreakdown {
  field: string
  cost: number
  reason: string
}

interface Warning {
  type: "depth" | "breadth" | "n+1" | "unbounded" | "complexity"
  message: string
  severity: "info" | "warning" | "error"
}

const COMPLEXITY_COLORS = {
  low: "text-green-500",
  medium: "text-yellow-500",
  high: "text-orange-500",
  critical: "text-destructive",
}

const COMPLEXITY_BG = {
  low: "bg-green-500/20",
  medium: "bg-yellow-500/20",
  high: "bg-orange-500/20",
  critical: "bg-destructive/20",
}

export function QueryCostPredictor() {
  const query = useAppSelector((state) => state.editor.query)
  const schema = useAppSelector((state) => state.schema.schema)
  const [showDetails, setShowDetails] = useState(false)

  const analysis = useMemo(() => analyzeQueryCost(query, schema), [query, schema])

  if (!query || query.trim().startsWith("#")) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <Gauge className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Write a query to see cost analysis</p>
      </div>
    )
  }

  return (
    <div className="p-3 space-y-3">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-2">
        {/* Complexity Score */}
        <div className={cn("p-3 rounded-lg border border-border", COMPLEXITY_BG[analysis.complexity.level])}>
          <div className="flex items-center gap-2 mb-1">
            <Gauge className={cn("w-4 h-4", COMPLEXITY_COLORS[analysis.complexity.level])} />
            <span className="text-xs text-muted-foreground">Complexity</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={cn("text-2xl font-bold", COMPLEXITY_COLORS[analysis.complexity.level])}>
              {analysis.complexity.score}
            </span>
            <span className={cn("text-xs capitalize", COMPLEXITY_COLORS[analysis.complexity.level])}>
              {analysis.complexity.level}
            </span>
          </div>
        </div>

        {/* Estimated Time */}
        <div className="p-3 rounded-lg border border-border bg-muted/30">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-muted-foreground">Est. Time</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold">{analysis.estimatedTime.average}</span>
            <span className="text-xs text-muted-foreground">ms</span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            ({analysis.estimatedTime.min}-{analysis.estimatedTime.max}ms)
          </span>
        </div>

        {/* Query Depth */}
        <div className="p-3 rounded-lg border border-border bg-muted/30">
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-purple-500" />
            <span className="text-xs text-muted-foreground">Depth</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold">{analysis.depth}</span>
            <span className="text-xs text-muted-foreground">levels</span>
          </div>
        </div>

        {/* Estimated Size */}
        <div className="p-3 rounded-lg border border-border bg-muted/30">
          <div className="flex items-center gap-2 mb-1">
            <HardDrive className="w-4 h-4 text-green-500" />
            <span className="text-xs text-muted-foreground">Est. Size</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold">{formatBytes(analysis.estimatedSize.average)}</span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            ({formatBytes(analysis.estimatedSize.min)}-{formatBytes(analysis.estimatedSize.max)})
          </span>
        </div>
      </div>

      {/* Complexity Gauge Visual */}
      <div className="p-3 rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium">Complexity Meter</span>
          <span className={cn("text-xs", COMPLEXITY_COLORS[analysis.complexity.level])}>
            {analysis.complexity.score}/100
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-500",
              analysis.complexity.level === "low" && "bg-green-500",
              analysis.complexity.level === "medium" && "bg-yellow-500",
              analysis.complexity.level === "high" && "bg-orange-500",
              analysis.complexity.level === "critical" && "bg-destructive",
            )}
            style={{ width: `${Math.min(100, analysis.complexity.score)}%` }}
          />
        </div>
        <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
          <span>Low</span>
          <span>Medium</span>
          <span>High</span>
          <span>Critical</span>
        </div>
      </div>

      {/* Warnings */}
      {analysis.warnings.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
            Warnings ({analysis.warnings.length})
          </h4>
          <div className="space-y-1">
            {analysis.warnings.map((warning, i) => (
              <div
                key={i}
                className={cn(
                  "p-2 rounded text-xs flex items-start gap-2",
                  warning.severity === "error" && "bg-destructive/10 text-destructive",
                  warning.severity === "warning" && "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
                  warning.severity === "info" && "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                )}
              >
                {warning.severity === "error" ? (
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                ) : warning.severity === "warning" ? (
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                )}
                <span>{warning.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optimizations */}
      {analysis.optimizations.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-medium flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-primary" />
            Optimization Tips
          </h4>
          <div className="space-y-1">
            {analysis.optimizations.map((tip, i) => (
              <div key={i} className="p-2 rounded bg-primary/10 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-primary" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Breakdown */}
      <div className="border border-border rounded-lg overflow-hidden">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full p-2 flex items-center justify-between text-xs font-medium hover:bg-muted/50 transition-colors"
        >
          <span className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            Cost Breakdown
          </span>
          {showDetails ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {showDetails && (
          <div className="border-t border-border divide-y divide-border">
            {analysis.complexity.breakdown.map((item, i) => (
              <div key={i} className="p-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Database className="w-3 h-3 text-muted-foreground" />
                  <span className="font-mono">{item.field}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">{item.reason}</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-medium",
                      item.cost > 10 ? "bg-destructive/20 text-destructive" : "bg-muted text-muted-foreground",
                    )}
                  >
                    +{item.cost}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Analysis Functions
function analyzeQueryCost(query: string, schema: any): CostAnalysis {
  const breakdown: CostBreakdown[] = []
  const warnings: Warning[] = []
  const optimizations: string[] = []

  // Parse query structure
  const depth = calculateDepth(query)
  const breadth = calculateBreadth(query)
  const fieldCount = countFields(query)
  const hasVariables = query.includes("$")
  const hasFragments = query.includes("fragment") || query.includes("...")
  const hasConnections = /connection|edges|nodes|pageInfo/i.test(query)
  const hasFirstOrLast = /first:|last:/i.test(query)

  // Base complexity
  let complexity = 10
  breakdown.push({ field: "Base query", cost: 10, reason: "Base cost" })

  // Depth penalty
  if (depth > 3) {
    const depthCost = (depth - 3) * 5
    complexity += depthCost
    breakdown.push({ field: "Nesting depth", cost: depthCost, reason: `${depth} levels deep` })
  }

  // Breadth penalty
  if (breadth > 10) {
    const breadthCost = Math.floor((breadth - 10) * 2)
    complexity += breadthCost
    breakdown.push({ field: "Field breadth", cost: breadthCost, reason: `${breadth} fields at root` })
  }

  // Field count
  if (fieldCount > 20) {
    const fieldCost = Math.floor((fieldCount - 20) * 0.5)
    complexity += fieldCost
    breakdown.push({ field: "Total fields", cost: fieldCost, reason: `${fieldCount} fields` })
  }

  // Connection/pagination detection
  if (hasConnections) {
    complexity += 15
    breakdown.push({ field: "Connections", cost: 15, reason: "Relay-style pagination" })

    if (!hasFirstOrLast) {
      warnings.push({
        type: "unbounded",
        message: "Connection query without first/last limit - may fetch too much data",
        severity: "warning",
      })
      optimizations.push("Add 'first' or 'last' argument to limit connection results")
    }
  }

  // Depth warnings
  if (depth > 5) {
    warnings.push({
      type: "depth",
      message: `Query depth of ${depth} may cause performance issues`,
      severity: depth > 7 ? "error" : "warning",
    })
    optimizations.push("Consider flattening nested queries using fragments or separate queries")
  }

  // N+1 detection (simplified)
  const listFields = query.match(/\w+\s*\{[^}]*\w+\s*\{/g) || []
  if (listFields.length > 2) {
    warnings.push({
      type: "n+1",
      message: "Potential N+1 query pattern detected - nested lists may cause multiple database calls",
      severity: "warning",
    })
    complexity += 10
    breakdown.push({ field: "N+1 risk", cost: 10, reason: "Nested list queries" })
  }

  // Fragment optimization
  if (!hasFragments && fieldCount > 15) {
    optimizations.push("Consider using fragments to organize and reuse field selections")
  }

  // Variable optimization
  if (!hasVariables && query.includes('"')) {
    optimizations.push("Use variables instead of inline values for better caching and security")
  }

  // Calculate complexity level
  let level: "low" | "medium" | "high" | "critical" = "low"
  if (complexity > 75) level = "critical"
  else if (complexity > 50) level = "high"
  else if (complexity > 25) level = "medium"

  // Estimate time based on complexity
  const baseTime = 50
  const estimatedTime = {
    min: Math.round(baseTime + complexity * 2),
    max: Math.round(baseTime + complexity * 10),
    average: Math.round(baseTime + complexity * 5),
  }

  // Estimate size based on field count and depth
  const baseSize = 200
  const estimatedSize = {
    min: Math.round(baseSize + fieldCount * 50),
    max: Math.round(baseSize + fieldCount * 500 * depth),
    average: Math.round(baseSize + fieldCount * 200 * Math.sqrt(depth)),
  }

  return {
    complexity: { score: Math.min(100, complexity), level, breakdown },
    depth,
    breadth,
    estimatedTime,
    estimatedSize,
    warnings,
    optimizations,
  }
}

function calculateDepth(query: string): number {
  let maxDepth = 0
  let currentDepth = 0

  for (const char of query) {
    if (char === "{") {
      currentDepth++
      maxDepth = Math.max(maxDepth, currentDepth)
    } else if (char === "}") {
      currentDepth--
    }
  }

  return maxDepth
}

function calculateBreadth(query: string): number {
  // Count root-level fields (simplified)
  const match = query.match(/\{\s*([^{}]+)\s*\{/)
  if (!match) return 0

  const rootContent = match[1]
  const fields = rootContent.split(/\s+/).filter((f) => f && !f.startsWith("#") && !f.includes(":"))
  return fields.length
}

function countFields(query: string): number {
  // Remove comments and count word-like patterns before { or at end of selections
  const cleaned = query.replace(/#.*/g, "")
  const fields = cleaned.match(/\b\w+(?=\s*[{:]|\s*$|\s+\w)/g) || []
  return fields.length
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}
