"use client"

import Link from "next/link"
import { Home, RefreshCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-[#e0e0e0] flex flex-col items-center justify-center p-4 font-sans selection:bg-[#4f46e5]/30">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 blur-[120px] pointer-events-none rounded-full" />

      <div className="max-w-2xl w-full z-10 space-y-8 text-center">
        {/* Technical Error Code */}
        <div className="space-y-2">
          <h1 className="text-8xl md:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-indigo-400 to-indigo-600/50">
            404
          </h1>
          <p className="text-indigo-400 font-mono text-sm tracking-widest uppercase">[ ERROR_ROUTE_NOT_RESOLVED ]</p>
        </div>

        {/* Technical Terminal Window */}
        <div className="bg-[#15151e]/80 border border-white/5 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md text-left">
          <div className="bg-white/5 border-b border-white/5 px-4 py-2 flex items-center justify-between">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/30 font-mono">debug_console.log</div>
          </div>
          <div className="p-5 font-mono text-sm space-y-3">
            <div className="flex gap-3">
              <span className="text-indigo-500 select-none">{">"}</span>
              <span className="text-white/80">POST /api/graphql HTTP/1.1</span>
            </div>
            <div className="flex gap-3">
              <span className="text-indigo-500 select-none">{">"}</span>
              <span className="text-emerald-400">Operation: {'{ QueryPath: "*" }'}</span>
            </div>
            <div className="flex gap-3 text-red-400/90 leading-relaxed italic bg-red-500/5 px-2 py-1 rounded">
              <span className="text-red-400 select-none">!</span>
              <span>
                "message": "Cannot query field 'page' on type 'Query'. Did you mean to go home?", "path":
                ["unresolved_route"], "extensions": {'{ code: "NODE_NOT_FOUND" }'}
              </span>
            </div>
            <div className="flex gap-3 animate-pulse">
              <span className="text-indigo-500 select-none">{">"}</span>
              <div className="w-2 h-5 bg-indigo-500/50" />
            </div>
          </div>
        </div>

        {/* Message and Actions */}
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white tracking-tight italic">Route not found in schema</h2>
            <p className="text-white/50 max-w-md mx-auto leading-relaxed">
              The requested node could not be resolved by the current gateway. The resource might have been moved or
              deprecated.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Button
              asChild
              size="lg"
              className="bg-indigo-600 hover:bg-indigo-500 text-white border-none shadow-lg shadow-indigo-600/20 gap-2 min-w-[160px]"
            >
              <Link href="/">
                <Home className="w-4 h-4" />
                Return Home
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="bg-transparent border-white/10 text-white/70 hover:bg-white/5 hover:text-white gap-2 min-w-[160px]"
              onClick={() => window.location.reload()}
            >
              <RefreshCcw className="w-4 h-4" />
              Retry Resolution
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
