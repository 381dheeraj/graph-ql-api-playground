import { createSlice, createAsyncThunk } from "@reduxjs/toolkit"

export interface SchemaField {
  name: string
  type: string
  description?: string
  args?: SchemaArg[]
  fields?: SchemaField[]
}

export interface SchemaArg {
  name: string
  type: string
  description?: string
  defaultValue?: string
}

export interface SchemaType {
  name: string
  kind: string
  description?: string
  fields?: SchemaField[]
  inputFields?: SchemaField[]
  enumValues?: { name: string; description?: string }[]
}

export interface SchemaState {
  types: SchemaType[]
  queries: SchemaField[]
  mutations: SchemaField[]
  subscriptions: SchemaField[]
  loading: boolean
  error: string | null
  lastFetchedEndpoint: string | null
}

const initialState: SchemaState = {
  types: [],
  queries: [],
  mutations: [],
  subscriptions: [],
  loading: false,
  error: null,
  lastFetchedEndpoint: null,
}

const introspectionQuery = `
  query IntrospectionQuery {
    __schema {
      types {
        name
        kind
        description
        fields(includeDeprecated: true) {
          name
          description
          type {
            name
            kind
            ofType {
              name
              kind
              ofType {
                name
                kind
                ofType {
                  name
                  kind
                }
              }
            }
          }
          args {
            name
            description
            type {
              name
              kind
              ofType {
                name
                kind
              }
            }
            defaultValue
          }
        }
        inputFields {
          name
          description
          type {
            name
            kind
            ofType {
              name
              kind
            }
          }
          defaultValue
        }
        enumValues(includeDeprecated: true) {
          name
          description
        }
      }
      queryType {
        name
      }
      mutationType {
        name
      }
      subscriptionType {
        name
      }
    }
  }
`

function getTypeName(type: any): string {
  if (!type) return "Unknown"
  if (type.name) return type.name
  if (type.ofType) {
    const innerType = getTypeName(type.ofType)
    if (type.kind === "NON_NULL") return `${innerType}!`
    if (type.kind === "LIST") return `[${innerType}]`
  }
  return "Unknown"
}

function transformField(field: any): SchemaField {
  return {
    name: field.name,
    type: getTypeName(field.type),
    description: field.description,
    args: field.args?.map((arg: any) => ({
      name: arg.name,
      type: getTypeName(arg.type),
      description: arg.description,
      defaultValue: arg.defaultValue,
    })),
  }
}

export const fetchSchema = createAsyncThunk("schema/fetchSchema", async (endpoint: string, { rejectWithValue }) => {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: introspectionQuery }),
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const result = await response.json()

    if (result.errors) {
      throw new Error(result.errors[0]?.message || "Introspection failed")
    }

    const schema = result.data.__schema
    const types = schema.types
      .filter((t: any) => !t.name.startsWith("__"))
      .map((t: any) => ({
        name: t.name,
        kind: t.kind,
        description: t.description,
        fields: t.fields?.map(transformField),
        inputFields: t.inputFields?.map(transformField),
        enumValues: t.enumValues,
      }))

    const queryType = types.find((t: any) => t.name === schema.queryType?.name)
    const mutationType = types.find((t: any) => t.name === schema.mutationType?.name)
    const subscriptionType = types.find((t: any) => t.name === schema.subscriptionType?.name)

    return {
      types,
      queries: queryType?.fields || [],
      mutations: mutationType?.fields || [],
      subscriptions: subscriptionType?.fields || [],
      endpoint,
    }
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch schema")
  }
})

const schemaSlice = createSlice({
  name: "schema",
  initialState,
  reducers: {
    clearSchema: (state) => {
      state.types = []
      state.queries = []
      state.mutations = []
      state.subscriptions = []
      state.error = null
      state.lastFetchedEndpoint = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSchema.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchSchema.fulfilled, (state, action) => {
        state.loading = false
        state.types = action.payload.types
        state.queries = action.payload.queries
        state.mutations = action.payload.mutations
        state.subscriptions = action.payload.subscriptions
        state.lastFetchedEndpoint = action.payload.endpoint
      })
      .addCase(fetchSchema.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string
      })
  },
})

export const { clearSchema } = schemaSlice.actions
export default schemaSlice.reducer
