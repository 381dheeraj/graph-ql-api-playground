import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit"
import type { RootState } from "@/lib/store"

interface ExecutionState {
  response: string
  request: string
  loading: boolean
  error: string | null
  duration: number | null
}

const initialState: ExecutionState = {
  response: "",
  request: "",
  loading: false,
  error: null,
  duration: null,
}

// Mock execution function
function executeMockQuery(
  query: string,
  resolvers: any[],
  globalDelay: number,
  globalErrorRate: number,
): Promise<{ data: any; delay: number }> {
  return new Promise((resolve, reject) => {
    // Parse query to find the operation
    const operationMatch = query.match(/(?:query|mutation)\s+(\w+)|{\s*(\w+)/)
    const operationName = operationMatch?.[1] || operationMatch?.[2] || ""

    // Find matching resolver
    const resolver = resolvers.find(
      (r) => r.enabled && (r.fieldName.toLowerCase() === operationName.toLowerCase() || query.includes(r.fieldName)),
    )

    const delay = resolver?.delay || globalDelay
    const errorRate = resolver?.errorRate || globalErrorRate

    setTimeout(() => {
      // Simulate random errors based on error rate
      if (Math.random() * 100 < errorRate) {
        reject(new Error("Simulated mock error"))
        return
      }

      if (resolver) {
        try {
          const response = JSON.parse(resolver.response)
          resolve({ data: { [resolver.fieldName]: response }, delay })
        } catch {
          resolve({ data: { [resolver.fieldName]: resolver.response }, delay })
        }
      } else {
        resolve({ data: { message: "No mock resolver found for this query" }, delay })
      }
    }, delay)
  })
}

export const executeQuery = createAsyncThunk("execution/executeQuery", async (_, { getState, rejectWithValue }) => {
  const state = getState() as RootState
  const { query, variables, headers, endpoint } = state.editor
  const { enabled: mockEnabled, resolvers, globalDelay, globalErrorRate } = state.mock

  const startTime = performance.now()

  try {
    let parsedVariables = {}
    let parsedHeaders: Record<string, string> = {}

    try {
      parsedVariables = JSON.parse(variables || "{}")
    } catch {
      throw new Error("Invalid JSON in variables")
    }

    try {
      parsedHeaders = JSON.parse(headers || "{}")
    } catch {
      throw new Error("Invalid JSON in headers")
    }

    const requestBody = {
      query,
      variables: parsedVariables,
    }

    const requestDetails = {
      url: endpoint,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...parsedHeaders,
      },
      body: requestBody,
    }

    let result

    if (mockEnabled) {
      result = await executeMockQuery(query, resolvers, globalDelay, globalErrorRate)
    } else {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...parsedHeaders,
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      result = await response.json()
    }

    const duration = performance.now() - startTime

    return {
      response: JSON.stringify(result, null, 2),
      request: JSON.stringify(requestDetails, null, 2),
      duration,
      status: result.errors ? ("error" as const) : ("success" as const),
    }
  } catch (error) {
    const duration = performance.now() - startTime
    return rejectWithValue({
      error: error instanceof Error ? error.message : "Unknown error",
      duration,
    })
  }
})

const executionSlice = createSlice({
  name: "execution",
  initialState,
  reducers: {
    clearResponse: (state) => {
      state.response = ""
      state.request = ""
      state.error = null
      state.duration = null
    },
    setResponse: (state, action: PayloadAction<string>) => {
      state.response = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(executeQuery.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(executeQuery.fulfilled, (state, action) => {
        state.loading = false
        state.response = action.payload.response
        state.request = action.payload.request
        state.duration = action.payload.duration
        state.error = null
      })
      .addCase(executeQuery.rejected, (state, action) => {
        state.loading = false
        state.error = (action.payload as any)?.error || "Execution failed"
        state.duration = (action.payload as any)?.duration || null
        state.response = JSON.stringify({ error: state.error }, null, 2)
      })
  },
})

export const { clearResponse, setResponse } = executionSlice.actions
export default executionSlice.reducer
