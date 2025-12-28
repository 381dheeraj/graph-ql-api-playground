import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface MockResolver {
  id: string
  typeName: string
  fieldName: string
  response: string
  delay: number
  errorRate: number
  enabled: boolean
}

interface MockState {
  enabled: boolean
  resolvers: MockResolver[]
  globalDelay: number
  globalErrorRate: number
}

const defaultMocks: MockResolver[] = [
  {
    id: "1",
    typeName: "Query",
    fieldName: "users",
    response: JSON.stringify(
      [
        { id: "1", name: "John Doe", email: "john@example.com" },
        { id: "2", name: "Jane Smith", email: "jane@example.com" },
      ],
      null,
      2,
    ),
    delay: 0,
    errorRate: 0,
    enabled: true,
  },
  {
    id: "2",
    typeName: "Query",
    fieldName: "user",
    response: JSON.stringify({ id: "1", name: "John Doe", email: "john@example.com" }, null, 2),
    delay: 0,
    errorRate: 0,
    enabled: true,
  },
]

const initialState: MockState = {
  enabled: false,
  resolvers: defaultMocks,
  globalDelay: 0,
  globalErrorRate: 0,
}

const mockSlice = createSlice({
  name: "mock",
  initialState,
  reducers: {
    toggleMockMode: (state) => {
      state.enabled = !state.enabled
    },
    setMockEnabled: (state, action: PayloadAction<boolean>) => {
      state.enabled = action.payload
    },
    addResolver: (state, action: PayloadAction<Omit<MockResolver, "id">>) => {
      state.resolvers.push({
        ...action.payload,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      })
    },
    updateResolver: (state, action: PayloadAction<MockResolver>) => {
      const index = state.resolvers.findIndex((r) => r.id === action.payload.id)
      if (index !== -1) {
        state.resolvers[index] = action.payload
      }
    },
    removeResolver: (state, action: PayloadAction<string>) => {
      state.resolvers = state.resolvers.filter((r) => r.id !== action.payload)
    },
    toggleResolverEnabled: (state, action: PayloadAction<string>) => {
      const resolver = state.resolvers.find((r) => r.id === action.payload)
      if (resolver) {
        resolver.enabled = !resolver.enabled
      }
    },
    setGlobalDelay: (state, action: PayloadAction<number>) => {
      state.globalDelay = action.payload
    },
    setGlobalErrorRate: (state, action: PayloadAction<number>) => {
      state.globalErrorRate = action.payload
    },
  },
})

export const {
  toggleMockMode,
  setMockEnabled,
  addResolver,
  updateResolver,
  removeResolver,
  toggleResolverEnabled,
  setGlobalDelay,
  setGlobalErrorRate,
} = mockSlice.actions
export default mockSlice.reducer
