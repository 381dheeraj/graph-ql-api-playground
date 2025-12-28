import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface Assertion {
  id: string
  name: string
  path: string // JSONPath to the value
  operator: "equals" | "notEquals" | "contains" | "notContains" | "exists" | "notExists" | "greaterThan" | "lessThan"
  expectedValue?: string
  enabled: boolean
}

export interface AssertionResult {
  assertionId: string
  passed: boolean
  actualValue: any
  message: string
}

interface AssertionsState {
  assertions: Assertion[]
  results: AssertionResult[]
  showAssertions: boolean
}

const initialState: AssertionsState = {
  assertions: [],
  results: [],
  showAssertions: false,
}

const assertionsSlice = createSlice({
  name: "assertions",
  initialState,
  reducers: {
    addAssertion: (state, action: PayloadAction<Omit<Assertion, "id">>) => {
      const id = `assert-${Date.now()}`
      state.assertions.push({ ...action.payload, id })
    },
    updateAssertion: (state, action: PayloadAction<Assertion>) => {
      const index = state.assertions.findIndex((a) => a.id === action.payload.id)
      if (index !== -1) {
        state.assertions[index] = action.payload
      }
    },
    deleteAssertion: (state, action: PayloadAction<string>) => {
      state.assertions = state.assertions.filter((a) => a.id !== action.payload)
    },
    toggleAssertion: (state, action: PayloadAction<string>) => {
      const assertion = state.assertions.find((a) => a.id === action.payload)
      if (assertion) {
        assertion.enabled = !assertion.enabled
      }
    },
    setAssertionResults: (state, action: PayloadAction<AssertionResult[]>) => {
      state.results = action.payload
    },
    clearAssertionResults: (state) => {
      state.results = []
    },
    toggleShowAssertions: (state) => {
      state.showAssertions = !state.showAssertions
    },
  },
})

export const {
  addAssertion,
  updateAssertion,
  deleteAssertion,
  toggleAssertion,
  setAssertionResults,
  clearAssertionResults,
  toggleShowAssertions,
} = assertionsSlice.actions
export default assertionsSlice.reducer
