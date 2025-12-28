"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  addResolver,
  updateResolver,
  removeResolver,
  toggleResolverEnabled,
  setGlobalDelay,
  setGlobalErrorRate,
} from "@/features/mock/mock-slice"
import { selectMockResolvers, selectMockEnabled } from "@/features/selectors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Plus, Trash2, Edit2, Check, X, Zap, AlertTriangle, HelpCircle, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible"

export function MockPanel() {
  const dispatch = useAppDispatch()
  const resolvers = useAppSelector(selectMockResolvers)
  const mockEnabled = useAppSelector(selectMockEnabled)
  const globalDelay = useAppSelector((state) => state.mock.globalDelay)
  const globalErrorRate = useAppSelector((state) => state.mock.globalErrorRate)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    typeName: "",
    fieldName: "",
    response: "",
    delay: 0,
    errorRate: 0,
  })
  const [isAdding, setIsAdding] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  const startEditing = (resolver: (typeof resolvers)[0]) => {
    setEditingId(resolver.id)
    setEditForm({
      typeName: resolver.typeName,
      fieldName: resolver.fieldName,
      response: resolver.response,
      delay: resolver.delay,
      errorRate: resolver.errorRate,
    })
  }

  const saveEdit = () => {
    if (editingId) {
      dispatch(
        updateResolver({
          id: editingId,
          ...editForm,
          enabled: resolvers.find((r) => r.id === editingId)?.enabled ?? true,
        }),
      )
    }
    setEditingId(null)
  }

  const handleAdd = () => {
    dispatch(
      addResolver({
        typeName: editForm.typeName || "Query",
        fieldName: editForm.fieldName,
        response: editForm.response || "{}",
        delay: editForm.delay,
        errorRate: editForm.errorRate,
        enabled: true,
      }),
    )
    setIsAdding(false)
    setEditForm({ typeName: "", fieldName: "", response: "", delay: 0, errorRate: 0 })
  }

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-3 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap className={cn("w-4 h-4", mockEnabled ? "text-accent" : "text-muted-foreground")} />
              <span className="text-sm font-medium text-foreground">Mock Engine</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setShowHelp(!showHelp)}>
                    <HelpCircle className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p>Mock Engine lets you test your UI without a real GraphQL API. Click for details.</p>
                </TooltipContent>
              </Tooltip>
            </div>
            <div
              className={cn(
                "text-xs px-2 py-0.5 rounded-full",
                mockEnabled ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground",
              )}
            >
              {mockEnabled ? "Active" : "Inactive"}
            </div>
          </div>

          <Collapsible open={showHelp} onOpenChange={setShowHelp}>
            <CollapsibleContent>
              <div className="mb-3 p-3 bg-muted/50 rounded-lg border border-border text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div className="space-y-2">
                    <p className="font-medium text-foreground">How to use Mock Engine:</p>
                    <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                      <li>
                        <strong className="text-foreground">Enable Mock Mode</strong> - Toggle the "Mock" switch in the
                        toolbar
                      </li>
                      <li>
                        <strong className="text-foreground">Add Resolvers</strong> - Define mock responses for specific
                        queries
                      </li>
                      <li>
                        <strong className="text-foreground">Run Queries</strong> - Execute queries to get mock data
                        instead of real API calls
                      </li>
                    </ol>
                    <div className="pt-2 border-t border-border">
                      <p className="text-muted-foreground">
                        <strong className="text-foreground">Use cases:</strong> Test UI without backend, simulate slow
                        responses, test error handling
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Global Settings */}
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Label className="text-xs text-muted-foreground cursor-help">Global Delay</Label>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Add artificial delay to all mock responses (simulates slow network)</p>
                  </TooltipContent>
                </Tooltip>
                <span className="text-xs text-foreground">{globalDelay}ms</span>
              </div>
              <Slider
                value={[globalDelay]}
                onValueChange={([value]) => dispatch(setGlobalDelay(value))}
                max={3000}
                step={100}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Label className="text-xs text-muted-foreground flex items-center gap-1 cursor-help">
                      <AlertTriangle className="w-3 h-3" />
                      Error Rate
                    </Label>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Percentage of requests that will randomly fail (test error handling)</p>
                  </TooltipContent>
                </Tooltip>
                <span className="text-xs text-foreground">{globalErrorRate}%</span>
              </div>
              <Slider
                value={[globalErrorRate]}
                onValueChange={([value]) => dispatch(setGlobalErrorRate(value))}
                max={100}
                step={5}
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Add Button */}
        <div className="p-3 border-b border-border">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 bg-transparent"
                onClick={() => {
                  setIsAdding(true)
                  setEditForm({ typeName: "Query", fieldName: "", response: "{}", delay: 0, errorRate: 0 })
                }}
              >
                <Plus className="w-4 h-4" />
                Add Resolver
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Create a custom mock response for a specific query field</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Resolvers List */}
        <div className="flex-1 overflow-auto min-h-0">
          <div className="p-3 space-y-2">
            {!isAdding && resolvers.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No resolvers yet</p>
                <p className="text-xs mt-1">Add a resolver to define mock responses</p>
              </div>
            )}

            {/* Add Form */}
            {isAdding && (
              <div className="p-3 border border-primary rounded-lg bg-muted/50 space-y-2">
                <div className="text-xs text-muted-foreground mb-2">Define a mock response for a query field</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Type</Label>
                    <Input
                      placeholder="Query"
                      value={editForm.typeName}
                      onChange={(e) => setEditForm((f) => ({ ...f, typeName: e.target.value }))}
                      className="h-8 text-sm mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Field Name</Label>
                    <Input
                      placeholder="e.g., users, posts"
                      value={editForm.fieldName}
                      onChange={(e) => setEditForm((f) => ({ ...f, fieldName: e.target.value }))}
                      className="h-8 text-sm mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Mock Response (JSON)</Label>
                  <textarea
                    placeholder='{"data": {"users": [{"id": "1", "name": "John"}]}}'
                    value={editForm.response}
                    onChange={(e) => setEditForm((f) => ({ ...f, response: e.target.value }))}
                    className="w-full h-24 p-2 text-sm font-mono bg-background border border-border rounded resize-none mt-1"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleAdd} disabled={!editForm.fieldName}>
                    <Check className="w-4 h-4 mr-1" />
                    Save
                  </Button>
                </div>
              </div>
            )}

            {/* Existing Resolvers */}
            {resolvers.map((resolver) => (
              <div
                key={resolver.id}
                className={cn(
                  "p-3 border rounded-lg",
                  resolver.enabled ? "border-border bg-card" : "border-border/50 bg-muted/30 opacity-60",
                )}
              >
                {editingId === resolver.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={editForm.typeName}
                        onChange={(e) => setEditForm((f) => ({ ...f, typeName: e.target.value }))}
                        className="h-8 text-sm"
                      />
                      <Input
                        value={editForm.fieldName}
                        onChange={(e) => setEditForm((f) => ({ ...f, fieldName: e.target.value }))}
                        className="h-8 text-sm"
                      />
                    </div>
                    <textarea
                      value={editForm.response}
                      onChange={(e) => setEditForm((f) => ({ ...f, response: e.target.value }))}
                      className="w-full h-20 p-2 text-sm font-mono bg-background border border-border rounded resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                      <Button size="sm" onClick={saveEdit}>
                        <Check className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">{resolver.typeName}.</span>
                        <span className="text-sm font-medium text-foreground">{resolver.fieldName}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div>
                              <Switch
                                checked={resolver.enabled}
                                onCheckedChange={() => dispatch(toggleResolverEnabled(resolver.id))}
                                className="scale-75"
                              />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{resolver.enabled ? "Disable" : "Enable"} this mock resolver</p>
                          </TooltipContent>
                        </Tooltip>
                        <Button variant="ghost" size="icon" className="w-6 h-6" onClick={() => startEditing(resolver)}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-6 h-6 hover:text-destructive"
                          onClick={() => dispatch(removeResolver(resolver.id))}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    <pre className="text-xs text-muted-foreground font-mono truncate bg-muted/50 p-2 rounded">
                      {resolver.response.slice(0, 60)}...
                    </pre>
                    {(resolver.delay > 0 || resolver.errorRate > 0) && (
                      <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                        {resolver.delay > 0 && <span>Delay: {resolver.delay}ms</span>}
                        {resolver.errorRate > 0 && <span>Error: {resolver.errorRate}%</span>}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}

            {resolvers.length > 0 && !mockEnabled && (
              <div className="mt-4 p-2 bg-accent/10 rounded-lg border border-accent/20">
                <p className="text-xs text-accent flex items-center gap-2">
                  <Zap className="w-3 h-3" />
                  Enable "Mock" toggle in toolbar to use these resolvers
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
