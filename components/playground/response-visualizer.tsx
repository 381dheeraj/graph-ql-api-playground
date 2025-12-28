"use client"

import type React from "react"

import { useMemo, useState } from "react"
import { useAppSelector } from "@/lib/hooks"
import {
  BarChart3,
  Table2,
  List,
  ChevronRight,
  ChevronDown,
  MapPin,
  Network,
  PieChart,
  TrendingUp,
  Sparkles,
  Calendar,
  Hash,
  Type,
  Globe,
  Copy,
  Check,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPie,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from "recharts"

type ViewMode = "auto" | "tree" | "table" | "bar" | "pie" | "line" | "area" | "cards" | "map"

interface DataAnalysis {
  type: "array" | "object" | "primitive"
  itemCount: number
  fields: FieldInfo[]
  hasNumericData: boolean
  hasTimeData: boolean
  hasGeoData: boolean
  suggestedView: ViewMode
  path: string
}

interface FieldInfo {
  name: string
  type: "string" | "number" | "boolean" | "date" | "geo" | "object" | "array" | "null"
  sample: any
  uniqueValues?: number
}

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "#10b981",
  "#f59e0b",
  "#ef4444",
]

export function ResponseVisualizer() {
  const response = useAppSelector((state) => state.execution.response)
  const [viewMode, setViewMode] = useState<ViewMode>("auto")
  const [selectedPath, setSelectedPath] = useState<string | null>(null)

  const { parsedData, analysis } = useMemo(() => {
    if (!response) return { parsedData: null, analysis: null }
    try {
      const parsed = JSON.parse(response)
      const analyzed = analyzeData(parsed)
      return { parsedData: parsed, analysis: analyzed }
    } catch {
      return { parsedData: null, analysis: null }
    }
  }, [response])

  const currentAnalysis = useMemo(() => {
    if (!analysis) return null
    if (selectedPath) {
      return analysis.find((a) => a.path === selectedPath) || analysis[0]
    }
    return analysis[0]
  }, [analysis, selectedPath])

  const effectiveView = viewMode === "auto" ? currentAnalysis?.suggestedView || "tree" : viewMode

  if (!parsedData) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4 p-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <Sparkles className="w-8 h-8" />
        </div>
        <div className="text-center">
          <p className="font-medium">Smart Response Visualizer</p>
          <p className="text-sm">Run a query to auto-visualize the response</p>
        </div>
      </div>
    )
  }

  // Check for errors
  if (parsedData.errors || parsedData.error) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-destructive gap-2 p-4">
        <p className="font-medium">Query returned an error</p>
        <p className="text-sm text-muted-foreground">Fix the error to visualize data</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Smart Header with Data Insights */}
      <div className="flex-shrink-0 border-b border-border bg-muted/30">
        {/* Data Path Selector */}
        {analysis && analysis.length > 1 && (
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border overflow-x-auto">
            <span className="text-xs text-muted-foreground flex-shrink-0">Data:</span>
            {analysis.map((a) => (
              <button
                key={a.path}
                onClick={() => setSelectedPath(a.path)}
                className={cn(
                  "px-2 py-1 text-xs rounded-md flex-shrink-0 transition-colors",
                  selectedPath === a.path || (!selectedPath && a === analysis[0])
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted/80",
                )}
              >
                {a.path} ({a.itemCount})
              </button>
            ))}
          </div>
        )}

        {/* View Mode Selector */}
        <div className="flex items-center gap-1 p-2 overflow-x-auto">
          <ViewButton
            active={viewMode === "auto"}
            onClick={() => setViewMode("auto")}
            icon={<Sparkles className="w-3.5 h-3.5" />}
            label="Auto"
            hint={currentAnalysis?.suggestedView}
          />
          <div className="w-px h-5 bg-border mx-1" />
          <ViewButton
            active={viewMode === "tree"}
            onClick={() => setViewMode("tree")}
            icon={<List className="w-3.5 h-3.5" />}
            label="Tree"
          />
          <ViewButton
            active={viewMode === "table"}
            onClick={() => setViewMode("table")}
            icon={<Table2 className="w-3.5 h-3.5" />}
            label="Table"
          />
          <ViewButton
            active={viewMode === "cards"}
            onClick={() => setViewMode("cards")}
            icon={<Network className="w-3.5 h-3.5" />}
            label="Cards"
          />
          <div className="w-px h-5 bg-border mx-1" />
          <ViewButton
            active={viewMode === "bar"}
            onClick={() => setViewMode("bar")}
            icon={<BarChart3 className="w-3.5 h-3.5" />}
            label="Bar"
            disabled={!currentAnalysis?.hasNumericData}
          />
          <ViewButton
            active={viewMode === "pie"}
            onClick={() => setViewMode("pie")}
            icon={<PieChart className="w-3.5 h-3.5" />}
            label="Pie"
            disabled={!currentAnalysis?.hasNumericData}
          />
          <ViewButton
            active={viewMode === "line"}
            onClick={() => setViewMode("line")}
            icon={<TrendingUp className="w-3.5 h-3.5" />}
            label="Line"
            disabled={!currentAnalysis?.hasNumericData}
          />
          <ViewButton
            active={viewMode === "area"}
            onClick={() => setViewMode("area")}
            icon={<TrendingUp className="w-3.5 h-3.5" />}
            label="Area"
            disabled={!currentAnalysis?.hasNumericData}
          />
          {currentAnalysis?.hasGeoData && (
            <ViewButton
              active={viewMode === "map"}
              onClick={() => setViewMode("map")}
              icon={<MapPin className="w-3.5 h-3.5" />}
              label="Map"
            />
          )}
        </div>

        {/* Data Stats */}
        {currentAnalysis && (
          <div className="flex items-center gap-4 px-3 py-1.5 text-xs text-muted-foreground border-t border-border bg-background/50">
            <span className="flex items-center gap-1">
              <Hash className="w-3 h-3" />
              {currentAnalysis.itemCount} items
            </span>
            <span className="flex items-center gap-1">
              <Type className="w-3 h-3" />
              {currentAnalysis.fields.length} fields
            </span>
            {currentAnalysis.hasNumericData && (
              <span className="flex items-center gap-1 text-chart-1">
                <BarChart3 className="w-3 h-3" />
                Numeric
              </span>
            )}
            {currentAnalysis.hasTimeData && (
              <span className="flex items-center gap-1 text-chart-2">
                <Calendar className="w-3 h-3" />
                Time
              </span>
            )}
            {currentAnalysis.hasGeoData && (
              <span className="flex items-center gap-1 text-chart-3">
                <Globe className="w-3 h-3" />
                Geo
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-3 min-h-0">
        {effectiveView === "tree" && <TreeView data={parsedData} />}
        {effectiveView === "table" && <TableView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "cards" && <CardsView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "bar" && <BarChartView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "pie" && <PieChartView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "line" && <LineChartView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "area" && <AreaChartView data={parsedData} analysis={currentAnalysis} />}
        {effectiveView === "map" && <MapView data={parsedData} analysis={currentAnalysis} />}
      </div>
    </div>
  )
}

function ViewButton({
  active,
  onClick,
  icon,
  label,
  hint,
  disabled,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  hint?: string
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs transition-colors",
        active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
        disabled && "opacity-50 cursor-not-allowed",
      )}
      title={hint ? `Suggested: ${hint}` : label}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
      {hint && active && <span className="text-[10px] opacity-70">({hint})</span>}
    </button>
  )
}

// Data Analysis Functions
function analyzeData(data: any, path = "data"): DataAnalysis[] {
  const results: DataAnalysis[] = []

  const analyze = (obj: any, currentPath: string) => {
    if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === "object") {
      const fields = analyzeFields(obj)
      const hasNumericData = fields.some((f) => f.type === "number")
      const hasTimeData = fields.some((f) => f.type === "date")
      const hasGeoData = fields.some(
        (f) =>
          f.type === "geo" || ["lat", "lng", "latitude", "longitude", "coordinates"].includes(f.name.toLowerCase()),
      )

      let suggestedView: ViewMode = "table"
      if (obj.length <= 6) suggestedView = "cards"
      else if (hasNumericData && obj.length > 2) suggestedView = "bar"
      else if (hasTimeData && hasNumericData) suggestedView = "line"

      results.push({
        type: "array",
        itemCount: obj.length,
        fields,
        hasNumericData,
        hasTimeData,
        hasGeoData,
        suggestedView,
        path: currentPath,
      })
    }

    if (typeof obj === "object" && obj !== null && !Array.isArray(obj)) {
      for (const [key, value] of Object.entries(obj)) {
        analyze(value, currentPath === "data" ? key : `${currentPath}.${key}`)
      }
    }
  }

  analyze(data, path)
  return results.sort((a, b) => b.itemCount - a.itemCount)
}

function analyzeFields(arr: any[]): FieldInfo[] {
  if (!arr.length || typeof arr[0] !== "object") return []

  const sample = arr[0]
  return Object.entries(sample).map(([name, value]) => {
    let type: FieldInfo["type"] = "string"

    if (value === null) type = "null"
    else if (typeof value === "number") type = "number"
    else if (typeof value === "boolean") type = "boolean"
    else if (Array.isArray(value)) type = "array"
    else if (typeof value === "object") type = "object"
    else if (typeof value === "string") {
      if (/^\d{4}-\d{2}-\d{2}/.test(value)) type = "date"
      else if (["lat", "lng", "latitude", "longitude"].includes(name.toLowerCase())) type = "geo"
    }

    return { name, type, sample: value }
  })
}

function extractArrayData(data: any, path?: string): any[] {
  if (path) {
    const parts = path.split(".")
    let current = data
    for (const part of parts) {
      if (current && typeof current === "object") {
        current = current[part]
      }
    }
    return Array.isArray(current) ? current : []
  }

  const findFirstArray = (obj: any): any[] | null => {
    if (Array.isArray(obj) && obj.length > 0 && typeof obj[0] === "object") return obj
    if (typeof obj === "object" && obj !== null) {
      for (const value of Object.values(obj)) {
        const result = findFirstArray(value)
        if (result) return result
      }
    }
    return null
  }

  return findFirstArray(data) || []
}

// Tree View Component
function TreeView({ data, depth = 0 }: { data: any; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2)
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    await navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (data === null) return <span className="text-muted-foreground italic">null</span>
  if (typeof data === "boolean") return <span className="text-blue-400">{data.toString()}</span>
  if (typeof data === "number") return <span className="text-amber-400">{data}</span>
  if (typeof data === "string") return <span className="text-green-400">"{data}"</span>

  if (Array.isArray(data)) {
    return (
      <div className="group">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 hover:bg-muted rounded px-1 -ml-1"
        >
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span className="text-purple-400">Array</span>
          <span className="text-muted-foreground text-xs">[{data.length}]</span>
          <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 ml-2 p-0.5 hover:bg-muted rounded">
            {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
          </button>
        </button>
        {expanded && (
          <div className="ml-4 border-l-2 border-border/50 pl-3 mt-1 space-y-1">
            {data.map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-muted-foreground text-xs min-w-[20px]">{i}</span>
                <TreeView data={item} depth={depth + 1} />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (typeof data === "object") {
    const keys = Object.keys(data)
    return (
      <div className="group">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 hover:bg-muted rounded px-1 -ml-1"
        >
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span className="text-cyan-400">Object</span>
          <span className="text-muted-foreground text-xs">{`{${keys.length}}`}</span>
          <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 ml-2 p-0.5 hover:bg-muted rounded">
            {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
          </button>
        </button>
        {expanded && (
          <div className="ml-4 border-l-2 border-border/50 pl-3 mt-1 space-y-1">
            {keys.map((key) => (
              <div key={key} className="flex items-start gap-2">
                <span className="text-primary font-medium">{key}:</span>
                <TreeView data={data[key]} depth={depth + 1} />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return <span>{String(data)}</span>
}

// Table View Component
function TableView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const tableData = extractArrayData(data, analysis?.path)

  if (!tableData.length) {
    return <EmptyState message="No tabular data found" />
  }

  const columns =
    analysis?.fields.filter((f) => f.type !== "object" && f.type !== "array").map((f) => f.name) ||
    Object.keys(tableData[0]).filter((k) => typeof tableData[0][k] !== "object")

  return (
    <div className="overflow-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 sticky top-0">
          <tr>
            {columns.map((col) => (
              <th key={col} className="text-left p-3 font-medium border-b border-border whitespace-nowrap">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tableData.slice(0, 100).map((row, i) => (
            <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
              {columns.map((col) => (
                <td key={col} className="p-3 max-w-[300px] truncate">
                  {formatCellValue(row[col])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {tableData.length > 100 && (
        <div className="p-2 text-center text-xs text-muted-foreground bg-muted/30">
          Showing 100 of {tableData.length} rows
        </div>
      )}
    </div>
  )
}

// Cards View Component
function CardsView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)

  if (!items.length) {
    return <EmptyState message="No data to display as cards" />
  }

  const labelField = analysis?.fields.find((f) => f.type === "string")?.name || Object.keys(items[0])[0]
  const descFields =
    analysis?.fields.filter((f) => f.name !== labelField && f.type !== "object" && f.type !== "array").slice(0, 4) || []

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.slice(0, 30).map((item, i) => (
        <div key={i} className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors">
          <h4 className="font-medium text-sm mb-2 truncate">{item[labelField] || `Item ${i + 1}`}</h4>
          <div className="space-y-1">
            {descFields.map((field) => (
              <div key={field.name} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{field.name}</span>
                <span className="font-medium truncate ml-2 max-w-[150px]">{formatCellValue(item[field.name])}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Bar Chart View
function BarChartView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)
  const numericField = analysis?.fields.find((f) => f.type === "number")
  const labelField = analysis?.fields.find((f) => f.type === "string")

  if (!items.length || !numericField) {
    return <EmptyState message="No numeric data for bar chart" />
  }

  const chartData = items.slice(0, 20).map((item) => ({
    name: truncateLabel(item[labelField?.name || ""] || "Unknown"),
    value: item[numericField.name] || 0,
  }))

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            dataKey="name"
            angle={-45}
            textAnchor="end"
            tick={{ fontSize: 11 }}
            className="fill-muted-foreground"
          />
          <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
            }}
            labelStyle={{ color: "hsl(var(--foreground))" }}
          />
          <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// Pie Chart View
function PieChartView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)
  const numericField = analysis?.fields.find((f) => f.type === "number")
  const labelField = analysis?.fields.find((f) => f.type === "string")

  if (!items.length || !numericField) {
    return <EmptyState message="No numeric data for pie chart" />
  }

  const chartData = items.slice(0, 10).map((item) => ({
    name: truncateLabel(item[labelField?.name || ""] || "Unknown"),
    value: Math.abs(item[numericField.name] || 0),
  }))

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPie>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
            outerRadius={120}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((_, index) => (
              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend />
        </RechartsPie>
      </ResponsiveContainer>
    </div>
  )
}

// Line Chart View
function LineChartView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)
  const numericFields = analysis?.fields.filter((f) => f.type === "number") || []
  const labelField = analysis?.fields.find((f) => f.type === "string" || f.type === "date")

  if (!items.length || !numericFields.length) {
    return <EmptyState message="No numeric data for line chart" />
  }

  const chartData = items.slice(0, 50).map((item, i) => ({
    name: item[labelField?.name || ""] || i,
    ...Object.fromEntries(numericFields.map((f) => [f.name, item[f.name]])),
  }))

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend />
          {numericFields.slice(0, 4).map((field, i) => (
            <Line
              key={field.name}
              type="monotone"
              dataKey={field.name}
              stroke={CHART_COLORS[i]}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// Area Chart View
function AreaChartView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)
  const numericFields = analysis?.fields.filter((f) => f.type === "number") || []
  const labelField = analysis?.fields.find((f) => f.type === "string" || f.type === "date")

  if (!items.length || !numericFields.length) {
    return <EmptyState message="No numeric data for area chart" />
  }

  const chartData = items.slice(0, 50).map((item, i) => ({
    name: item[labelField?.name || ""] || i,
    ...Object.fromEntries(numericFields.map((f) => [f.name, item[f.name]])),
  }))

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
            }}
          />
          <Legend />
          {numericFields.slice(0, 3).map((field, i) => (
            <Area
              key={field.name}
              type="monotone"
              dataKey={field.name}
              stroke={CHART_COLORS[i]}
              fill={CHART_COLORS[i]}
              fillOpacity={0.3}
              stackId="1"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

// Map View (simplified - shows coordinates as markers)
function MapView({ data, analysis }: { data: any; analysis: DataAnalysis | null }) {
  const items = extractArrayData(data, analysis?.path)

  const geoItems = items.filter((item) => {
    const lat = item.lat || item.latitude || item.location?.lat
    const lng = item.lng || item.longitude || item.location?.lng
    return lat && lng
  })

  if (!geoItems.length) {
    return <EmptyState message="No geographic coordinates found (lat/lng)" />
  }

  const labelField = analysis?.fields.find((f) => f.type === "string")?.name

  return (
    <div className="space-y-4">
      <div className="p-4 bg-muted/50 rounded-lg text-center">
        <MapPin className="w-8 h-8 mx-auto mb-2 text-primary" />
        <p className="text-sm font-medium">Geographic Data Detected</p>
        <p className="text-xs text-muted-foreground">Found {geoItems.length} locations with coordinates</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {geoItems.slice(0, 12).map((item, i) => {
          const lat = item.lat || item.latitude || item.location?.lat
          const lng = item.lng || item.longitude || item.location?.lng
          return (
            <a
              key={i}
              href={`https://maps.google.com/?q=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-lg border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary mt-0.5" />
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{item[labelField || ""] || `Location ${i + 1}`}</p>
                  <p className="text-xs text-muted-foreground">
                    {lat.toFixed(4)}, {lng.toFixed(4)}
                  </p>
                </div>
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}

// Helper Components
function EmptyState({ message }: { message: string }) {
  return (
    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
      <p>{message}</p>
    </div>
  )
}

function formatCellValue(value: any): string {
  if (value === null || value === undefined) return "-"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function truncateLabel(label: string, maxLength = 15): string {
  return label.length > maxLength ? `${label.slice(0, maxLength)}...` : label
}
