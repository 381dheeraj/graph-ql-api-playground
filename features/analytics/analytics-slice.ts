import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface QueryMetric {
  id: string
  query: string
  endpoint: string
  duration: number
  payloadSize: number
  responseSize: number
  timestamp: number
  status: "success" | "error"
}

interface AnalyticsState {
  metrics: QueryMetric[]
  showAnalytics: boolean
}

const initialState: AnalyticsState = {
  metrics: [],
  showAnalytics: false,
}

const analyticsSlice = createSlice({
  name: "analytics",
  initialState,
  reducers: {
    addMetric: (state, action: PayloadAction<Omit<QueryMetric, "id">>) => {
      const id = `metric-${Date.now()}`
      state.metrics.unshift({ ...action.payload, id })
      // Keep last 100 metrics
      if (state.metrics.length > 100) {
        state.metrics = state.metrics.slice(0, 100)
      }
    },
    clearMetrics: (state) => {
      state.metrics = []
    },
    toggleAnalytics: (state) => {
      state.showAnalytics = !state.showAnalytics
    },
  },
})

export const { addMetric, clearMetrics, toggleAnalytics } = analyticsSlice.actions
export default analyticsSlice.reducer
