import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface ChainStep {
  id: string
  name: string
  query: string
  variables: string
  extractPath?: string // JSONPath to extract for next step
  extractAs?: string // Variable name to pass to next step
  status: "pending" | "running" | "success" | "error"
  response?: string
  duration?: number
}

interface ChainingState {
  steps: ChainStep[]
  isRunning: boolean
  currentStepIndex: number
  extractedVariables: Record<string, any>
}

const initialState: ChainingState = {
  steps: [],
  isRunning: false,
  currentStepIndex: -1,
  extractedVariables: {},
}

const chainingSlice = createSlice({
  name: "chaining",
  initialState,
  reducers: {
    addStep: (state, action: PayloadAction<Omit<ChainStep, "id" | "status">>) => {
      const id = `step-${Date.now()}`
      state.steps.push({ ...action.payload, id, status: "pending" })
    },
    updateStep: (state, action: PayloadAction<{ id: string; updates: Partial<ChainStep> }>) => {
      const step = state.steps.find((s) => s.id === action.payload.id)
      if (step) {
        Object.assign(step, action.payload.updates)
      }
    },
    deleteStep: (state, action: PayloadAction<string>) => {
      state.steps = state.steps.filter((s) => s.id !== action.payload)
    },
    reorderSteps: (state, action: PayloadAction<{ fromIndex: number; toIndex: number }>) => {
      const [removed] = state.steps.splice(action.payload.fromIndex, 1)
      state.steps.splice(action.payload.toIndex, 0, removed)
    },
    startChain: (state) => {
      state.isRunning = true
      state.currentStepIndex = 0
      state.extractedVariables = {}
      state.steps.forEach((step) => {
        step.status = "pending"
        step.response = undefined
        step.duration = undefined
      })
    },
    setStepRunning: (state, action: PayloadAction<number>) => {
      state.currentStepIndex = action.payload
      if (state.steps[action.payload]) {
        state.steps[action.payload].status = "running"
      }
    },
    setStepComplete: (
      state,
      action: PayloadAction<{ index: number; response: string; duration: number; extracted?: Record<string, any> }>,
    ) => {
      const step = state.steps[action.payload.index]
      if (step) {
        step.status = "success"
        step.response = action.payload.response
        step.duration = action.payload.duration
      }
      if (action.payload.extracted) {
        state.extractedVariables = { ...state.extractedVariables, ...action.payload.extracted }
      }
    },
    setStepError: (state, action: PayloadAction<{ index: number; response: string }>) => {
      const step = state.steps[action.payload.index]
      if (step) {
        step.status = "error"
        step.response = action.payload.response
      }
      state.isRunning = false
    },
    stopChain: (state) => {
      state.isRunning = false
      state.currentStepIndex = -1
    },
    clearChain: (state) => {
      state.steps = []
      state.isRunning = false
      state.currentStepIndex = -1
      state.extractedVariables = {}
    },
  },
})

export const {
  addStep,
  updateStep,
  deleteStep,
  reorderSteps,
  startChain,
  setStepRunning,
  setStepComplete,
  setStepError,
  stopChain,
  clearChain,
} = chainingSlice.actions
export default chainingSlice.reducer
