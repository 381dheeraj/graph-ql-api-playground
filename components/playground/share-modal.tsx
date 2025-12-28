"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { toggleShareModal } from "@/features/ui/ui-slice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { X, Copy, Check, Link } from "lucide-react"

export function ShareModal() {
  const dispatch = useAppDispatch()
  const showShareModal = useAppSelector((state) => state.ui.showShareModal)
  const query = useAppSelector((state) => state.editor.query)
  const variables = useAppSelector((state) => state.editor.variables)
  const headers = useAppSelector((state) => state.editor.headers)
  const endpoint = useAppSelector((state) => state.editor.endpoint)

  const [copied, setCopied] = useState(false)
  const [includeEndpoint, setIncludeEndpoint] = useState(true)
  const [includeVariables, setIncludeVariables] = useState(true)
  const [includeHeaders, setIncludeHeaders] = useState(false)

  const generateShareUrl = () => {
    const params = new URLSearchParams()

    // Compress and encode the query
    params.set("q", btoa(encodeURIComponent(query)))

    if (includeEndpoint) {
      params.set("e", btoa(endpoint))
    }

    if (includeVariables && variables !== "{}") {
      params.set("v", btoa(encodeURIComponent(variables)))
    }

    if (includeHeaders && headers !== "{}") {
      params.set("h", btoa(encodeURIComponent(headers)))
    }

    const baseUrl = typeof window !== "undefined" ? window.location.origin + window.location.pathname : ""
    return `${baseUrl}?${params.toString()}`
  }

  const shareUrl = generateShareUrl()

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!showShareModal) return null

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Link className="w-5 h-5" />
            Share Query
          </h2>
          <Button variant="ghost" size="icon" onClick={() => dispatch(toggleShareModal())}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Shareable URL</label>
            <div className="flex gap-2">
              <Input value={shareUrl} readOnly className="font-mono text-xs" />
              <Button onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">URL length: {shareUrl.length} characters</p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium">Include in URL:</h4>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm">Endpoint</div>
                <div className="text-xs text-muted-foreground">{endpoint}</div>
              </div>
              <Switch checked={includeEndpoint} onCheckedChange={setIncludeEndpoint} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm">Variables</div>
                <div className="text-xs text-muted-foreground font-mono truncate max-w-[200px]">{variables}</div>
              </div>
              <Switch checked={includeVariables} onCheckedChange={setIncludeVariables} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm">Headers</div>
                <div className="text-xs text-muted-foreground">Contains auth or custom headers</div>
              </div>
              <Switch checked={includeHeaders} onCheckedChange={setIncludeHeaders} />
            </div>
          </div>

          <div className="p-3 bg-muted rounded-lg">
            <h4 className="text-sm font-medium mb-2">Query Preview</h4>
            <pre className="text-xs font-mono text-muted-foreground line-clamp-4">{query}</pre>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <Button variant="outline" onClick={() => dispatch(toggleShareModal())}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
