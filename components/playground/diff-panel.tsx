"use client"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import {
  setLeftQuery,
  setLeftResponse,
  setLeftLoading,
  setRightQuery,
  setRightResponse,
  setRightLoading,
  clearDiff,
} from "@/features/diff/diff-slice"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Play, Loader2, Trash2, ArrowLeftRight } from "lucide-react"
import { cn } from "@/lib/utils"

export function DiffPanel() {
  const dispatch = useAppDispatch()
  const endpoint = useAppSelector((state) => state.editor.endpoint)
  const {
    leftQuery,
    leftVariables,
    leftResponse,
    leftLoading,
    rightQuery,
    rightVariables,
    rightResponse,
    rightLoading,
  } = useAppSelector((state) => state.diff)

  const executeLeft = async () => {
    dispatch(setLeftLoading(true))
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: leftQuery,
          variables: JSON.parse(leftVariables || "{}"),
        }),
      })
      const data = await response.json()
      dispatch(setLeftResponse(JSON.stringify(data, null, 2)))
    } catch (error) {
      dispatch(setLeftResponse(JSON.stringify({ error: (error as Error).message }, null, 2)))
    } finally {
      dispatch(setLeftLoading(false))
    }
  }

  const executeRight = async () => {
    dispatch(setRightLoading(true))
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: rightQuery,
          variables: JSON.parse(rightVariables || "{}"),
        }),
      })
      const data = await response.json()
      dispatch(setRightResponse(JSON.stringify(data, null, 2)))
    } catch (error) {
      dispatch(setRightResponse(JSON.stringify({ error: (error as Error).message }, null, 2)))
    } finally {
      dispatch(setRightLoading(false))
    }
  }

  const executeBoth = () => {
    executeLeft()
    executeRight()
  }

  // Simple diff highlighting
  const getDiffLines = () => {
    if (!leftResponse || !rightResponse) return { left: [], right: [] }

    const leftLines = leftResponse.split("\n")
    const rightLines = rightResponse.split("\n")

    const maxLen = Math.max(leftLines.length, rightLines.length)
    const left: { text: string; status: "same" | "diff" | "add" | "remove" }[] = []
    const right: { text: string; status: "same" | "diff" | "add" | "remove" }[] = []

    for (let i = 0; i < maxLen; i++) {
      const l = leftLines[i] ?? ""
      const r = rightLines[i] ?? ""

      if (l === r) {
        left.push({ text: l, status: "same" })
        right.push({ text: r, status: "same" })
      } else if (!l && r) {
        left.push({ text: "", status: "remove" })
        right.push({ text: r, status: "add" })
      } else if (l && !r) {
        left.push({ text: l, status: "remove" })
        right.push({ text: "", status: "add" })
      } else {
        left.push({ text: l, status: "diff" })
        right.push({ text: r, status: "diff" })
      }
    }

    return { left, right }
  }

  const diffLines = getDiffLines()

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4" />
          Query Diff Tool
        </h3>
        <div className="flex gap-2">
          <Button size="sm" onClick={executeBoth} disabled={leftLoading || rightLoading}>
            {leftLoading || rightLoading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-1" />
            ) : (
              <Play className="w-4 h-4 mr-1" />
            )}
            Run Both
          </Button>
          <Button size="sm" variant="ghost" onClick={() => dispatch(clearDiff())}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Side */}
        <div className="flex-1 flex flex-col border-r border-border">
          <div className="p-2 border-b border-border bg-muted/50 flex items-center justify-between">
            <span className="text-xs font-medium">Query A</span>
            <Button size="sm" variant="ghost" onClick={executeLeft} disabled={leftLoading}>
              {leftLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
            </Button>
          </div>
          <Textarea
            value={leftQuery}
            onChange={(e) => dispatch(setLeftQuery(e.target.value))}
            placeholder="Enter first query..."
            className="flex-1 resize-none rounded-none border-0 font-mono text-sm"
          />
          <div className="h-1/2 border-t border-border overflow-auto">
            {leftResponse ? (
              <div className="text-xs font-mono">
                {diffLines.left.map((line, i) => (
                  <div
                    key={i}
                    className={cn(
                      "px-2 py-0.5",
                      line.status === "diff" && "bg-amber-500/20",
                      line.status === "remove" && "bg-red-500/20",
                    )}
                  >
                    {line.text || "\u00A0"}
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Run query to see response
              </div>
            )}
          </div>
        </div>

        {/* Right Side */}
        <div className="flex-1 flex flex-col">
          <div className="p-2 border-b border-border bg-muted/50 flex items-center justify-between">
            <span className="text-xs font-medium">Query B</span>
            <Button size="sm" variant="ghost" onClick={executeRight} disabled={rightLoading}>
              {rightLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
            </Button>
          </div>
          <Textarea
            value={rightQuery}
            onChange={(e) => dispatch(setRightQuery(e.target.value))}
            placeholder="Enter second query..."
            className="flex-1 resize-none rounded-none border-0 font-mono text-sm"
          />
          <div className="h-1/2 border-t border-border overflow-auto">
            {rightResponse ? (
              <div className="text-xs font-mono">
                {diffLines.right.map((line, i) => (
                  <div
                    key={i}
                    className={cn(
                      "px-2 py-0.5",
                      line.status === "diff" && "bg-amber-500/20",
                      line.status === "add" && "bg-green-500/20",
                    )}
                  >
                    {line.text || "\u00A0"}
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Run query to see response
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
