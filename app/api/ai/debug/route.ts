import { generateText } from "ai"
import { xai } from "@ai-sdk/xai"

export async function POST(request: Request) {
  try {
    const { query, error, schema, variables, endpoint } = await request.json()

    if (!query || !error) {
      return Response.json({ error: "Query and error are required" }, { status: 400 })
    }

    // Build context for AI analysis
    const schemaContext = schema
      ? `
Available Schema Types:
${schema.slice(0, 3000)}... (truncated)
`
      : "Schema not available"

    const prompt = `You are a GraphQL expert debugger. Analyze this failed GraphQL query and provide actionable fixes.

**Endpoint:** ${endpoint || "Unknown"}

**Query:**
\`\`\`graphql
${query}
\`\`\`

**Variables:**
\`\`\`json
${variables || "{}"}
\`\`\`

**Error:**
\`\`\`
${JSON.stringify(error, null, 2)}
\`\`\`

${schemaContext}

Analyze the error and provide:
1. **Root Cause**: What exactly caused this error (be specific)
2. **Fix**: The corrected query or variables (provide complete code)
3. **Explanation**: Why this fix works
4. **Prevention Tips**: How to avoid this in the future

If it's a field name typo, suggest the correct field.
If it's a type mismatch, explain the expected type.
If it's a missing variable, show how to add it.
If it's a schema issue, explain what fields are actually available.

Format your response as JSON:
{
  "rootCause": "Brief description of the root cause",
  "severity": "error" | "warning" | "info",
  "fixedQuery": "The corrected GraphQL query if applicable",
  "fixedVariables": "The corrected variables JSON if applicable",
  "explanation": "Detailed explanation of the fix",
  "suggestions": ["Tip 1", "Tip 2"],
  "relatedFields": ["field1", "field2"] // Similar fields user might have meant
}`

    const { text } = await generateText({
      model: xai("grok-4", {
        apiKey: process.env.XAI_API_KEY,
      }),
      prompt,
      maxTokens: 1500,
    })

    // Parse the JSON response
    let analysis
    try {
      // Extract JSON from potential markdown code blocks
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0])
      } else {
        throw new Error("No JSON found")
      }
    } catch {
      // Fallback if JSON parsing fails
      analysis = {
        rootCause: "Analysis completed",
        severity: "info",
        explanation: text,
        suggestions: [],
      }
    }

    return Response.json(analysis)
  } catch (error: any) {
    console.error("AI Debug error:", error)
    return Response.json({ error: error.message || "Failed to analyze query" }, { status: 500 })
  }
}
