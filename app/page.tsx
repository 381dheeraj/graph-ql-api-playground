import type React from "react"
import { Playground } from "@/components/playground/playground"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import {
  Database,
  Sparkles,
  GitCompare,
  BarChart3,
  FolderOpen,
  Globe,
  Zap,
  Code2,
  ArrowRight,
  CheckCircle,
} from "lucide-react"

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // If user is logged in, show the playground directly
  if (user) {
    return <Playground />
  }

  // Otherwise show landing page
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-6 h-6 text-primary" />
            <span className="font-bold text-xl">GraphQL Playground Pro</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/auth/sign-up">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm mb-6">
          <Sparkles className="w-4 h-4" />
          AI-Powered GraphQL Development
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-6 text-balance">
          The Most Powerful
          <br />
          <span className="text-primary">GraphQL Playground</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8 text-pretty">
          Explore, test, debug, and mock GraphQL APIs with AI query generation, query chaining, diff tools, and
          performance analytics. Save your work to the cloud.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/auth/sign-up">
            <Button size="lg" className="gap-2">
              Start Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/guest">
            <Button variant="outline" size="lg">
              Try as Guest
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center mb-12">Unique Features You Won't Find Elsewhere</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard
            icon={<Sparkles className="w-5 h-5" />}
            title="AI Query Generator"
            description="Generate GraphQL queries from natural language. Just describe what you want."
          />
          <FeatureCard
            icon={<Zap className="w-5 h-5" />}
            title="Query Chaining"
            description="Execute multiple queries in sequence, passing data between steps."
          />
          <FeatureCard
            icon={<GitCompare className="w-5 h-5" />}
            title="Query Diff Tool"
            description="Compare results of two queries side-by-side with visual diff."
          />
          <FeatureCard
            icon={<BarChart3 className="w-5 h-5" />}
            title="Performance Analytics"
            description="Track query times, payload sizes, and success rates over time."
          />
          <FeatureCard
            icon={<FolderOpen className="w-5 h-5" />}
            title="Collections"
            description="Organize queries into collections. Sync across devices."
          />
          <FeatureCard
            icon={<Globe className="w-5 h-5" />}
            title="Environment Manager"
            description="Switch between dev, staging, and production endpoints."
          />
          <FeatureCard
            icon={<Code2 className="w-5 h-5" />}
            title="Code Export"
            description="Export queries to cURL, JavaScript, Python, Go, and Ruby."
          />
          <FeatureCard
            icon={<CheckCircle className="w-5 h-5" />}
            title="Response Assertions"
            description="Add test assertions to validate response structure and values."
          />
          <FeatureCard
            icon={<Database className="w-5 h-5" />}
            title="Schema Explorer"
            description="Introspect and browse API schema with auto-query generation."
          />
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="bg-card border border-border rounded-2xl p-8 md:p-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Ready to supercharge your GraphQL workflow?</h2>
          <p className="text-muted-foreground mb-6">Sign up for free and sync your queries across devices.</p>
          <Link href="/auth/sign-up">
            <Button size="lg" className="gap-2">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>GraphQL Playground Pro - Built with Next.js, Supabase, and AI</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card hover:border-primary/50 transition-colors">
      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
