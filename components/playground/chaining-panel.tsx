"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  addStep,
  deleteStep,
  startChain,
  clearChain,
  setStepRunning,
  setStepComplete,
  setStepError,
  stopChain,
} from "@/features/chaining/chaining-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, Trash2, Play, Square, CheckCircle2, XCircle, Loader2, Link2, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export function ChainingPanel() {
  const dispatch = useAppDispatch()
  const steps = useAppSelector((state) => state.chaining.steps)
  const isRunning = useAppSelector((state) => state.chaining.isRunning)
  const currentStepIndex = useAppSelector((state) => state.chaining.currentStepIndex)
  const extractedVariables = useAppSelector((state) => state.chaining.extractedVariables)
  const endpoint = useAppSelector((state) => state.editor.endpoint)

  const [isAdding, setIsAdding] = useState(false)
  const [newStep, setNewStep] = useState({
    name: "",
    query: "",
    variables: "{}",
    extractPath: "",
    extractAs: "",
  })

  const handleAddStep = () => {
    if (newStep.name && newStep.query) {
      dispatch(addStep(newStep))
      setNewStep({ name: "", query: "", variables: "{}", extractPath: "", extractAs: "" })
      setIsAdding(false)
    }
  }

  const executeChain = async () => {
    dispatch(startChain())

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]
      dispatch(setStepRunning(i))

      try {
        // Merge extracted variables with step variables
        let stepVariables = {}
        try {
          stepVariables = JSON.parse(step.variables)
        } catch {}

        const mergedVariables = { ...extractedVariables, ...stepVariables }

        const startTime = Date.now()
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: step.query,
            variables: mergedVariables,
          }),
        })

        const data = await response.json()
        const duration = Date.now() - startTime

        // Extract value if path is specified
        let extracted: Record<string, any> | undefined
        if (step.extractPath && step.extractAs) {
          const value = getValueByPath(data, step.extractPath)
          if (value !== undefined) {
            extracted = { [step.extractAs]: value }
          }
        }

        dispatch(
          setStepComplete({
            index: i,
            response: JSON.stringify(data, null, 2),
            duration,
            extracted,
          }),
        )
      } catch (error) {
        dispatch(
          setStepError({
            index: i,
            response: JSON.stringify({ error: (error as Error).message }, null, 2),
          }),
        )
        return
      }
    }

    dispatch(stopChain())
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Link2 className="w-4 h-4" />
          Query Chaining
        </h3>
        <div className="flex gap-1">
          {steps.length > 0 && (
            <>
              {isRunning ? (
                <Button size="sm" variant="destructive" onClick={() => dispatch(stopChain())}>
                  <Square className="w-4 h-4 mr-1" />
                  Stop
                </Button>
              ) : (
                <Button size="sm" onClick={executeChain}>
                  <Play className="w-4 h-4 mr-1" />
                  Run Chain
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => dispatch(clearChain())}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => setIsAdding(true)}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Extracted Variables */}
      {Object.keys(extractedVariables).length > 0 && (
        <div className="p-3 border-b border-border bg-muted/50">
          <h4 className="text-xs font-medium mb-2">Extracted Variables</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(extractedVariables).map(([key, value]) => (
              <span key={key} className="text-xs bg-primary/20 text-primary px-2 py-1 rounded font-mono">
                ${key}: {typeof value === "string" ? value : JSON.stringify(value)}
              </span>
            ))}
          </div>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {isAdding && (
            <div className="p-3 bg-muted rounded-lg space-y-2">
              <Input
                placeholder="Step name"
                value={newStep.name}
                onChange={(e) => setNewStep((prev) => ({ ...prev, name: e.target.value }))}
                className="h-8 text-sm"
              />
              <Textarea
                placeholder="GraphQL query"
                value={newStep.query}
                onChange={(e) => setNewStep((prev) => ({ ...prev, query: e.target.value }))}
                className="min-h-[80px] text-sm font-mono resize-none"
              />
              <Input
                placeholder="Variables JSON (optional)"
                value={newStep.variables}
                onChange={(e) => setNewStep((prev) => ({ ...prev, variables: e.target.value }))}
                className="h-8 text-sm font-mono"
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Extract path (e.g., data.user.id)"
                  value={newStep.extractPath}
                  onChange={(e) => setNewStep((prev) => ({ ...prev, extractPath: e.target.value }))}
                  className="h-8 text-sm font-mono"
                />
                <Input
                  placeholder="As variable"
                  value={newStep.extractAs}
                  onChange={(e) => setNewStep((prev) => ({ ...prev, extractAs: e.target.value }))}
                  className="h-8 text-sm w-32"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setIsAdding(false)}>
                  <X className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={handleAddStep}>
                  <Check className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {steps.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                "p-3 rounded-lg border transition-colors",
                step.status === "running" && "border-primary bg-primary/5",
                step.status === "success" && "border-green-500/30 bg-green-500/5",
                step.status === "error" && "border-red-500/30 bg-red-500/5",
                step.status === "pending" && "border-border bg-muted/50",
              )}
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                  {index + 1}
                </span>
                <span className="font-medium text-sm flex-1">{step.name}</span>
                {step.status === "running" && <Loader2 className="w-4 h-4 animate-spin" />}
                {step.status === "success" && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                {step.status === "error" && <XCircle className="w-4 h-4 text-red-500" />}
                {step.duration && <span className="text-xs text-muted-foreground">{step.duration}ms</span>}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0"
                  onClick={() => dispatch(deleteStep(step.id))}
                  disabled={isRunning}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>

              <pre className="mt-2 text-xs font-mono text-muted-foreground line-clamp-2">{step.query}</pre>

              {step.extractPath && step.extractAs && (
                <div className="mt-2 text-xs">
                  <span className="text-muted-foreground">Extract: </span>
                  <code className="text-primary">{step.extractPath}</code>
                  <span className="text-muted-foreground"> as </span>
                  <code className="text-primary">${step.extractAs}</code>
                </div>
              )}

              {step.response && (
                <details className="mt-2">
                  <summary className="text-xs cursor-pointer text-muted-foreground hover:text-foreground">
                    View Response
                  </summary>
                  <pre className="mt-1 text-xs font-mono bg-background p-2 rounded max-h-32 overflow-auto">
                    {step.response}
                  </pre>
                </details>
              )}
            </div>
          ))}

          {steps.length === 0 && !isAdding && (
            <div className="text-center py-8 text-muted-foreground">
              <Link2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No chain steps yet</p>
              <p className="text-xs mt-1">Add steps to execute queries in sequence</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

function getValueByPath(obj: any, path: string): any {
  const parts = path.split(".")
  let current = obj
  for (const part of parts) {
    if (current === null || current === undefined) return undefined
    const match = part.match(/^(\w+)\[(\d+)\]$/)
    if (match) {
      current = current[match[1]]?.[Number.parseInt(match[2])]
    } else {
      current = current[part]
    }
  }
  return current
}
