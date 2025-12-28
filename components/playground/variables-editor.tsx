"use client"

import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { setVariables, setHeaders, setActiveTab } from "@/features/editor/editor-slice"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function VariablesEditor() {
  const dispatch = useAppDispatch()
  const variables = useAppSelector((state) => state.editor.variables)
  const headers = useAppSelector((state) => state.editor.headers)
  const activeTab = useAppSelector((state) => state.editor.activeTab)

  return (
    <div className="flex flex-col h-full bg-card rounded-lg border border-border overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "rounded-none border-b-2 border-transparent px-2 md:px-4 py-1.5 md:py-2 font-medium text-xs md:text-sm",
            activeTab === "variables" && "border-primary text-primary bg-background",
          )}
          onClick={() => dispatch(setActiveTab("variables"))}
        >
          Variables
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "rounded-none border-b-2 border-transparent px-2 md:px-4 py-1.5 md:py-2 font-medium text-xs md:text-sm",
            activeTab === "headers" && "border-primary text-primary bg-background",
          )}
          onClick={() => dispatch(setActiveTab("headers"))}
        >
          Headers
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 p-2 md:p-3 min-h-0">
        {activeTab === "variables" ? (
          <textarea
            value={variables}
            onChange={(e) => dispatch(setVariables(e.target.value))}
            placeholder='{"key": "value"}'
            className="w-full h-full font-mono text-xs md:text-sm bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground"
            spellCheck={false}
          />
        ) : (
          <textarea
            value={headers}
            onChange={(e) => dispatch(setHeaders(e.target.value))}
            placeholder='{"Authorization": "Bearer token"}'
            className="w-full h-full font-mono text-xs md:text-sm bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground"
            spellCheck={false}
          />
        )}
      </div>
    </div>
  )
}
