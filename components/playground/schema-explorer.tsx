"use client"

import { useState, useCallback } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setQuery } from "@/features/editor/editor-slice"
import {
  selectQueries,
  selectMutations,
  selectSchemaTypes,
  selectSchemaLoading,
  selectSchemaError,
} from "@/features/selectors"
import type { SchemaField, SchemaType } from "@/features/schema/schema-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChevronRight, ChevronDown, Search, Loader2, AlertCircle, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

interface FieldNodeProps {
  field: SchemaField
  depth: number
  onGenerateQuery: (field: SchemaField, type: "query" | "mutation") => void
  operationType: "query" | "mutation"
}

function FieldNode({ field, depth, onGenerateQuery, operationType }: FieldNodeProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="select-none">
      <div
        className={cn("flex items-center gap-1 py-1 px-2 hover:bg-muted/50 rounded cursor-pointer group")}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => setExpanded(!expanded)}
      >
        {field.args && field.args.length > 0 ? (
          expanded ? (
            <ChevronDown className="w-3 h-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-3 h-3 text-muted-foreground" />
          )
        ) : (
          <span className="w-3" />
        )}
        <span className="text-sm font-medium text-foreground">{field.name}</span>
        <span className="text-xs text-primary ml-1">{field.type}</span>

        <Button
          variant="ghost"
          size="icon"
          className="w-5 h-5 ml-auto opacity-0 group-hover:opacity-100"
          onClick={(e) => {
            e.stopPropagation()
            onGenerateQuery(field, operationType)
          }}
          title="Generate Query"
        >
          <Copy className="w-3 h-3" />
        </Button>
      </div>

      {expanded && field.args && field.args.length > 0 && (
        <div className="text-xs text-muted-foreground" style={{ paddingLeft: `${depth * 12 + 24}px` }}>
          {field.args.map((arg) => (
            <div key={arg.name} className="py-0.5">
              <span className="text-chart-5">${arg.name}</span>
              <span className="text-muted-foreground">: </span>
              <span className="text-primary">{arg.type}</span>
            </div>
          ))}
        </div>
      )}

      {field.description && expanded && (
        <div className="text-xs text-muted-foreground italic py-1" style={{ paddingLeft: `${depth * 12 + 24}px` }}>
          {field.description}
        </div>
      )}
    </div>
  )
}

interface TypeNodeProps {
  type: SchemaType
  depth: number
}

function TypeNode({ type, depth }: TypeNodeProps) {
  const [expanded, setExpanded] = useState(false)

  const fields = type.fields || type.inputFields || []
  const hasChildren = fields.length > 0 || (type.enumValues && type.enumValues.length > 0)

  return (
    <div className="select-none">
      <div
        className="flex items-center gap-1 py-1 px-2 hover:bg-muted/50 rounded cursor-pointer"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => setExpanded(!expanded)}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="w-3 h-3 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-3 h-3 text-muted-foreground" />
          )
        ) : (
          <span className="w-3" />
        )}
        <span
          className={cn(
            "text-sm font-medium",
            type.kind === "OBJECT" && "text-primary",
            type.kind === "INPUT_OBJECT" && "text-chart-5",
            type.kind === "ENUM" && "text-accent",
            type.kind === "SCALAR" && "text-muted-foreground",
            type.kind === "INTERFACE" && "text-chart-4",
          )}
        >
          {type.name}
        </span>
        <span className="text-xs text-muted-foreground ml-1">({type.kind.toLowerCase()})</span>
      </div>

      {expanded && (
        <>
          {fields.map((field) => (
            <div key={field.name} className="text-xs py-0.5 px-2" style={{ paddingLeft: `${depth * 12 + 24}px` }}>
              <span className="text-foreground">{field.name}</span>
              <span className="text-muted-foreground">: </span>
              <span className="text-primary">{field.type}</span>
            </div>
          ))}
          {type.enumValues?.map((val) => (
            <div
              key={val.name}
              className="text-xs py-0.5 px-2 text-chart-3"
              style={{ paddingLeft: `${depth * 12 + 24}px` }}
            >
              {val.name}
            </div>
          ))}
        </>
      )}
    </div>
  )
}

export function SchemaExplorer() {
  const dispatch = useAppDispatch()
  const queries = useAppSelector(selectQueries)
  const mutations = useAppSelector(selectMutations)
  const types = useAppSelector(selectSchemaTypes)
  const loading = useAppSelector(selectSchemaLoading)
  const error = useAppSelector(selectSchemaError)

  const [searchTerm, setSearchTerm] = useState("")
  const [activeSection, setActiveSection] = useState<"queries" | "mutations" | "types">("queries")

  const generateQuery = useCallback(
    (field: SchemaField, type: "query" | "mutation") => {
      const args = field.args?.map((a) => `$${a.name}: ${a.type}`).join(", ") || ""
      const fieldArgs = field.args?.map((a) => `${a.name}: $${a.name}`).join(", ") || ""

      const query = `${type} ${field.name.charAt(0).toUpperCase() + field.name.slice(1)}${args ? `(${args})` : ""} {
  ${field.name}${fieldArgs ? `(${fieldArgs})` : ""} {
    # Add fields here
  }
}`
      dispatch(setQuery(query))
    },
    [dispatch],
  )

  const filteredQueries = queries.filter((q) => q.name.toLowerCase().includes(searchTerm.toLowerCase()))
  const filteredMutations = mutations.filter((m) => m.name.toLowerCase().includes(searchTerm.toLowerCase()))
  const filteredTypes = types.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !["Query", "Mutation", "Subscription"].includes(t.name),
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 p-4 text-center">
        <AlertCircle className="w-8 h-8 text-destructive" />
        <p className="text-sm text-destructive">{error}</p>
      </div>
    )
  }

  if (queries.length === 0 && mutations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-2 p-4 text-center">
        <p className="text-sm text-muted-foreground">No schema loaded</p>
        <p className="text-xs text-muted-foreground">Enter an endpoint and click refresh</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Search */}
      <div className="p-3 border-b border-border flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search schema..."
            className="pl-8 h-8 text-sm bg-muted border-border"
          />
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex border-b border-border flex-shrink-0">
        <button
          className={cn(
            "flex-1 px-2 py-2 text-xs font-medium",
            activeSection === "queries" ? "text-primary border-b-2 border-primary" : "text-muted-foreground",
          )}
          onClick={() => setActiveSection("queries")}
        >
          Queries ({filteredQueries.length})
        </button>
        <button
          className={cn(
            "flex-1 px-2 py-2 text-xs font-medium",
            activeSection === "mutations" ? "text-primary border-b-2 border-primary" : "text-muted-foreground",
          )}
          onClick={() => setActiveSection("mutations")}
        >
          Mutations ({filteredMutations.length})
        </button>
        <button
          className={cn(
            "flex-1 px-2 py-2 text-xs font-medium",
            activeSection === "types" ? "text-primary border-b-2 border-primary" : "text-muted-foreground",
          )}
          onClick={() => setActiveSection("types")}
        >
          Types ({filteredTypes.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="py-2">
          {activeSection === "queries" &&
            filteredQueries.map((field) => (
              <FieldNode
                key={field.name}
                field={field}
                depth={0}
                onGenerateQuery={generateQuery}
                operationType="query"
              />
            ))}

          {activeSection === "mutations" &&
            filteredMutations.map((field) => (
              <FieldNode
                key={field.name}
                field={field}
                depth={0}
                onGenerateQuery={generateQuery}
                operationType="mutation"
              />
            ))}

          {activeSection === "types" && filteredTypes.map((type) => <TypeNode key={type.name} type={type} depth={0} />)}
        </div>
      </div>
    </div>
  )
}
