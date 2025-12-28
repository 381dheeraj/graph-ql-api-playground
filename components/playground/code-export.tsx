"use client"

import { useState } from "react"
import { useAppDispatch, useAppSelector } from "@/lib/hooks"
import { toggleCodeExport } from "@/features/ui/ui-slice"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { X, Copy, Check } from "lucide-react"
import { cn } from "@/lib/utils"

type ExportFormat = "curl" | "fetch" | "axios" | "python" | "go" | "ruby"

export function CodeExport() {
  const dispatch = useAppDispatch()
  const showCodeExport = useAppSelector((state) => state.ui.showCodeExport)
  const query = useAppSelector((state) => state.editor.query)
  const variables = useAppSelector((state) => state.editor.variables)
  const headers = useAppSelector((state) => state.editor.headers)
  const endpoint = useAppSelector((state) => state.editor.endpoint)

  const [format, setFormat] = useState<ExportFormat>("curl")
  const [copied, setCopied] = useState(false)

  if (!showCodeExport) return null

  const generateCode = (): string => {
    const parsedHeaders = parseJson(headers)
    const parsedVariables = parseJson(variables)

    const body = JSON.stringify({
      query,
      variables: parsedVariables,
    })

    switch (format) {
      case "curl":
        return generateCurl(endpoint, body, parsedHeaders)
      case "fetch":
        return generateFetch(endpoint, body, parsedHeaders)
      case "axios":
        return generateAxios(endpoint, query, parsedVariables, parsedHeaders)
      case "python":
        return generatePython(endpoint, query, parsedVariables, parsedHeaders)
      case "go":
        return generateGo(endpoint, body, parsedHeaders)
      case "ruby":
        return generateRuby(endpoint, query, parsedVariables, parsedHeaders)
      default:
        return ""
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generateCode())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const formats: { id: ExportFormat; label: string }[] = [
    { id: "curl", label: "cURL" },
    { id: "fetch", label: "JavaScript (fetch)" },
    { id: "axios", label: "JavaScript (axios)" },
    { id: "python", label: "Python" },
    { id: "go", label: "Go" },
    { id: "ruby", label: "Ruby" },
  ]

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Export Code</h2>
          <Button variant="ghost" size="icon" onClick={() => dispatch(toggleCodeExport())}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex border-b border-border">
          {formats.map((f) => (
            <button
              key={f.id}
              onClick={() => setFormat(f.id)}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors",
                format === f.id
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1 p-4">
          <pre className="text-sm font-mono bg-muted p-4 rounded-lg overflow-x-auto whitespace-pre-wrap">
            {generateCode()}
          </pre>
        </ScrollArea>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <Button variant="outline" onClick={() => dispatch(toggleCodeExport())}>
            Close
          </Button>
          <Button onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copy to Clipboard
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function parseJson(str: string): Record<string, any> {
  try {
    return JSON.parse(str)
  } catch {
    return {}
  }
}

function generateCurl(endpoint: string, body: string, headers: Record<string, string>): string {
  const headerLines = Object.entries(headers)
    .map(([key, value]) => `  -H '${key}: ${value}' \\`)
    .join("\n")

  return `curl '${endpoint}' \\
  -H 'Content-Type: application/json' \\
${headerLines}
  --data-raw '${body}'`
}

function generateFetch(endpoint: string, body: string, headers: Record<string, string>): string {
  const allHeaders = { "Content-Type": "application/json", ...headers }

  return `const response = await fetch('${endpoint}', {
  method: 'POST',
  headers: ${JSON.stringify(allHeaders, null, 4)},
  body: JSON.stringify(${body})
});

const data = await response.json();
console.log(data);`
}

function generateAxios(
  endpoint: string,
  query: string,
  variables: Record<string, any>,
  headers: Record<string, string>,
): string {
  return `import axios from 'axios';

const response = await axios.post('${endpoint}', {
  query: \`${query}\`,
  variables: ${JSON.stringify(variables, null, 4)}
}, {
  headers: ${JSON.stringify({ "Content-Type": "application/json", ...headers }, null, 4)}
});

console.log(response.data);`
}

function generatePython(
  endpoint: string,
  query: string,
  variables: Record<string, any>,
  headers: Record<string, string>,
): string {
  return `import requests

url = '${endpoint}'
headers = ${JSON.stringify({ "Content-Type": "application/json", ...headers }, null, 4)}

query = """
${query}
"""

variables = ${JSON.stringify(variables, null, 4)}

response = requests.post(
    url,
    json={'query': query, 'variables': variables},
    headers=headers
)

print(response.json())`
}

function generateGo(endpoint: string, body: string, headers: Record<string, string>): string {
  const headerLines = Object.entries(headers)
    .map(([key, value]) => `\treq.Header.Set("${key}", "${value}")`)
    .join("\n")

  return `package main

import (
\t"bytes"
\t"encoding/json"
\t"fmt"
\t"io"
\t"net/http"
)

func main() {
\tbody := []byte(\`${body}\`)

\treq, err := http.NewRequest("POST", "${endpoint}", bytes.NewBuffer(body))
\tif err != nil {
\t\tpanic(err)
\t}

\treq.Header.Set("Content-Type", "application/json")
${headerLines}

\tclient := &http.Client{}
\tresp, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer resp.Body.Close()

\tdata, _ := io.ReadAll(resp.Body)
\tfmt.Println(string(data))
}`
}

function generateRuby(
  endpoint: string,
  query: string,
  variables: Record<string, any>,
  headers: Record<string, string>,
): string {
  const headerLines = Object.entries(headers)
    .map(([key, value]) => `  '${key}' => '${value}'`)
    .join(",\n")

  return `require 'net/http'
require 'json'
require 'uri'

uri = URI('${endpoint}')

http = Net::HTTP.new(uri.host, uri.port)
http.use_ssl = uri.scheme == 'https'

request = Net::HTTP::Post.new(uri)
request['Content-Type'] = 'application/json'
${headerLines ? `request.add_field(${headerLines})` : ""}

request.body = {
  query: <<~GRAPHQL
    ${query}
  GRAPHQL
  variables: ${JSON.stringify(variables)}
}.to_json

response = http.request(request)
puts JSON.parse(response.body)`
}
