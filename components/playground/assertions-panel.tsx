"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { addAssertion, deleteAssertion, toggleAssertion, type Assertion } from "@/features/assertions/assertions-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { Plus, Trash2, CheckCircle2, XCircle, FlaskConical, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export function AssertionsPanel() {
  const dispatch = useAppDispatch()
  const assertions = useAppSelector((state) => state.assertions.assertions)
  const results = useAppSelector((state) => state.assertions.results)
  const [isAdding, setIsAdding] = useState(false)
  const [newAssertion, setNewAssertion] = useState({
    name: "",
    path: "",
    operator: "exists" as Assertion["operator"],
    expectedValue: "",
  })

  const operators: { value: Assertion["operator"]; label: string }[] = [
    { value: "exists", label: "Exists" },
    { value: "notExists", label: "Not Exists" },
    { value: "equals", label: "Equals" },
    { value: "notEquals", label: "Not Equals" },
    { value: "contains", label: "Contains" },
    { value: "notContains", label: "Not Contains" },
    { value: "greaterThan", label: "Greater Than" },
    { value: "lessThan", label: "Less Than" },
  ]

  const handleAddAssertion = () => {
    if (newAssertion.name && newAssertion.path) {
      dispatch(
        addAssertion({
          name: newAssertion.name,
          path: newAssertion.path,
          operator: newAssertion.operator,
          expectedValue: newAssertion.expectedValue,
          enabled: true,
        }),
      )
      setNewAssertion({ name: "", path: "", operator: "exists", expectedValue: "" })
      setIsAdding(false)
    }
  }

  const getResultForAssertion = (assertionId: string) => results.find((r) => r.assertionId === assertionId)

  const passedCount = results.filter((r) => r.passed).length
  const failedCount = results.filter((r) => !r.passed).length

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <FlaskConical className="w-4 h-4" />
          Assertions
        </h3>
        <Button size="sm" variant="ghost" onClick={() => setIsAdding(true)}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Results Summary */}
      {results.length > 0 && (
        <div className="flex gap-3 p-3 border-b border-border">
          <div className="flex items-center gap-1 text-sm">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span className="text-green-500">{passedCount} passed</span>
          </div>
          <div className="flex items-center gap-1 text-sm">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-red-500">{failedCount} failed</span>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
          {isAdding && (
            <div className="p-3 bg-muted rounded-lg space-y-2">
              <Input
                placeholder="Assertion name"
                value={newAssertion.name}
                onChange={(e) => setNewAssertion((prev) => ({ ...prev, name: e.target.value }))}
                className="h-8 text-sm"
              />
              <Input
                placeholder="JSON Path (e.g., data.countries[0].name)"
                value={newAssertion.path}
                onChange={(e) => setNewAssertion((prev) => ({ ...prev, path: e.target.value }))}
                className="h-8 text-sm font-mono"
              />
              <select
                value={newAssertion.operator}
                onChange={(e) =>
                  setNewAssertion((prev) => ({ ...prev, operator: e.target.value as Assertion["operator"] }))
                }
                className="w-full h-8 text-sm rounded border border-border bg-background px-2"
              >
                {operators.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
              {!["exists", "notExists"].includes(newAssertion.operator) && (
                <Input
                  placeholder="Expected value"
                  value={newAssertion.expectedValue}
                  onChange={(e) => setNewAssertion((prev) => ({ ...prev, expectedValue: e.target.value }))}
                  className="h-8 text-sm"
                />
              )}
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setIsAdding(false)}>
                  <X className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={handleAddAssertion}>
                  <Check className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {assertions.map((assertion) => {
            const result = getResultForAssertion(assertion.id)
            return (
              <div
                key={assertion.id}
                className={cn(
                  "p-3 rounded-lg border transition-colors",
                  result
                    ? result.passed
                      ? "border-green-500/30 bg-green-500/5"
                      : "border-red-500/30 bg-red-500/5"
                    : "border-border bg-muted/50",
                )}
              >
                <div className="flex items-center gap-2">
                  <Switch checked={assertion.enabled} onCheckedChange={() => dispatch(toggleAssertion(assertion.id))} />
                  <span className={cn("font-medium text-sm flex-1", !assertion.enabled && "text-muted-foreground")}>
                    {assertion.name}
                  </span>
                  {result &&
                    (result.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={() => dispatch(deleteAssertion(assertion.id))}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
                <div className="mt-2 text-xs text-muted-foreground font-mono">{assertion.path}</div>
                <div className="mt-1 text-xs">
                  {assertion.operator} {assertion.expectedValue && `"${assertion.expectedValue}"`}
                </div>
                {result && !result.passed && <div className="mt-2 text-xs text-red-400">{result.message}</div>}
              </div>
            )
          })}

          {assertions.length === 0 && !isAdding && (
            <p className="text-sm text-muted-foreground text-center py-4">Add assertions to validate response data</p>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
