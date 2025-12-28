"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  addEnvironment,
  deleteEnvironment,
  setActiveEnvironment,
  type Environment,
} from "@/features/environment/environment-slice"
import { setEndpoint, setHeaders } from "@/features/editor/editor-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, Trash2, Check, X, Globe } from "lucide-react"
import { cn } from "@/lib/utils"

export function EnvironmentPanel() {
  const dispatch = useAppDispatch()
  const environments = useAppSelector((state) => state.environment.environments)
  const activeEnvironmentId = useAppSelector((state) => state.environment.activeEnvironmentId)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [newEnv, setNewEnv] = useState({ name: "", endpoint: "", color: "#3b82f6" })

  const handleSelectEnvironment = (env: Environment) => {
    dispatch(setActiveEnvironment(env.id))
    dispatch(setEndpoint(env.endpoint))
    if (Object.keys(env.headers).length > 0) {
      dispatch(setHeaders(JSON.stringify(env.headers, null, 2)))
    }
  }

  const handleAddEnvironment = () => {
    if (newEnv.name && newEnv.endpoint) {
      dispatch(addEnvironment({ ...newEnv, headers: {}, variables: {} }))
      setNewEnv({ name: "", endpoint: "", color: "#3b82f6" })
      setIsAdding(false)
    }
  }

  const handleDeleteEnvironment = (id: string) => {
    dispatch(deleteEnvironment(id))
  }

  const colors = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#ec4899"]

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Globe className="w-4 h-4" />
          Environments
        </h3>
        <Button size="sm" variant="ghost" onClick={() => setIsAdding(true)}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {isAdding && (
            <div className="p-3 bg-muted rounded-lg space-y-2">
              <Input
                placeholder="Environment name"
                value={newEnv.name}
                onChange={(e) => setNewEnv((prev) => ({ ...prev, name: e.target.value }))}
                className="h-8 text-sm"
              />
              <Input
                placeholder="GraphQL endpoint URL"
                value={newEnv.endpoint}
                onChange={(e) => setNewEnv((prev) => ({ ...prev, endpoint: e.target.value }))}
                className="h-8 text-sm font-mono"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Color:</span>
                {colors.map((color) => (
                  <button
                    key={color}
                    className={cn(
                      "w-5 h-5 rounded-full border-2",
                      newEnv.color === color ? "border-foreground" : "border-transparent",
                    )}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewEnv((prev) => ({ ...prev, color }))}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setIsAdding(false)}>
                  <X className="w-4 h-4" />
                </Button>
                <Button size="sm" onClick={handleAddEnvironment}>
                  <Check className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {environments.map((env) => (
            <div
              key={env.id}
              className={cn(
                "group p-3 rounded-lg cursor-pointer transition-colors",
                activeEnvironmentId === env.id ? "bg-primary/10 border border-primary/30" : "hover:bg-muted",
              )}
              onClick={() => handleSelectEnvironment(env)}
            >
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: env.color }} />
                <span className="font-medium text-sm flex-1 truncate">{env.name}</span>
                <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteEnvironment(env.id)
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate font-mono">{env.endpoint}</p>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
