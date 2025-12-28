export async function POST(request: Request) {
  try {
    const { prompt, schema } = await request.json()

    if (!prompt) {
      return Response.json({ error: "Prompt is required" }, { status: 400 })
    }

    // Build schema context for better generation
    let schemaContext = ""
    if (schema?.queries?.length > 0) {
      schemaContext = `
Available GraphQL queries:
${schema.queries.map((q: any) => `- ${q.name}(${q.args?.map((a: any) => `${a.name}: ${a.type}`).join(", ") || ""}): ${q.type}`).join("\n")}

Available types:
${schema.types
  ?.slice(0, 15)
  .map(
    (t: any) =>
      `- ${t.name}: { ${
        t.fields
          ?.slice(0, 10)
          .map((f: any) => `${f.name}: ${f.type}`)
          .join(", ") || "..."
      } }`,
  )
  .join("\n")}
`
    } else {
      // Default Countries API schema
      schemaContext = `
Available GraphQL queries (Countries API):
- countries: [Country!]! - List all countries
- country(code: ID!): Country - Get a country by code
- continents: [Continent!]! - List all continents
- continent(code: ID!): Continent - Get a continent by code
- languages: [Language!]! - List all languages
- language(code: ID!): Language - Get a language by code

Types:
- Country: { code, name, native, capital, emoji, currency, languages, continent, states }
- Continent: { code, name, countries }
- Language: { code, name, native, rtl }
- State: { code, name, country }

Country codes: US, GB, FR, DE, JP, CN, IN, BR, CA, AU, etc.
Continent codes: AF (Africa), AN (Antarctica), AS (Asia), EU (Europe), NA (North America), OC (Oceania), SA (South America)
`
    }

    const systemPrompt = `You are a GraphQL query generator. Generate valid GraphQL queries based on user requests.
${schemaContext}

Rules:
1. Output ONLY the GraphQL query, no explanations
2. Use proper GraphQL syntax
3. Include relevant fields based on the user's request
4. If variables are needed, use the format with $variableName
5. Add a query name like "GetCountry" or "ListCountries"
6. If the user asks for specific data, include those fields
7. Keep queries concise but complete`

    const xaiResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.XAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "grok-3-latest",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Generate a GraphQL query for: ${prompt}` },
        ],
        stream: false,
        temperature: 0,
        max_tokens: 500,
      }),
    })

    if (!xaiResponse.ok) {
      const errorText = await xaiResponse.text()
      console.error("xAI API error:", errorText)
      return Response.json({ error: "Failed to generate query. Check API key." }, { status: 500 })
    }

    const xaiData = await xaiResponse.json()
    let query = xaiData.choices?.[0]?.message?.content?.trim() || ""

    // Remove markdown code blocks if present
    query = query
      .replace(/```graphql\n?/g, "")
      .replace(/```\n?/g, "")
      .trim()

    // Extract variables if present in the query
    const variableMatches = query.match(/\$(\w+):\s*(\w+!?)/g)
    let variables = "{}"

    if (variableMatches) {
      const varObj: Record<string, any> = {}
      variableMatches.forEach((match) => {
        const [, name] = match.match(/\$(\w+)/) || []
        if (name) {
          // Set sensible defaults based on variable name
          if (name.toLowerCase().includes("code")) {
            varObj[name] = "US"
          } else if (name.toLowerCase().includes("id")) {
            varObj[name] = "1"
          } else if (name.toLowerCase().includes("limit")) {
            varObj[name] = 10
          } else {
            varObj[name] = ""
          }
        }
      })
      if (Object.keys(varObj).length > 0) {
        variables = JSON.stringify(varObj, null, 2)
      }
    }

    return Response.json({ query, variables })
  } catch (error) {
    console.error("Query generation error:", error)
    return Response.json({ error: "Failed to generate query. Please try again." }, { status: 500 })
  }
}
