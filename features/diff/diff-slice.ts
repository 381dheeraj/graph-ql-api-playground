import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

interface DiffState {
  leftQuery: string
  leftVariables: string
  leftResponse: string | null
  leftLoading: boolean
  rightQuery: string
  rightVariables: string
  rightResponse: string | null
  rightLoading: boolean
  showDiff: boolean
}

const initialState: DiffState = {
  leftQuery: "",
  leftVariables: "{}",
  leftResponse: null,
  leftLoading: false,
  rightQuery: "",
  rightVariables: "{}",
  rightResponse: null,
  rightLoading: false,
  showDiff: false,
}

const diffSlice = createSlice({
  name: "diff",
  initialState,
  reducers: {
    setLeftQuery: (state, action: PayloadAction<string>) => {
      state.leftQuery = action.payload
    },
    setLeftVariables: (state, action: PayloadAction<string>) => {
      state.leftVariables = action.payload
    },
    setLeftResponse: (state, action: PayloadAction<string | null>) => {
      state.leftResponse = action.payload
    },
    setLeftLoading: (state, action: PayloadAction<boolean>) => {
      state.leftLoading = action.payload
    },
    setRightQuery: (state, action: PayloadAction<string>) => {
      state.rightQuery = action.payload
    },
    setRightVariables: (state, action: PayloadAction<string>) => {
      state.rightVariables = action.payload
    },
    setRightResponse: (state, action: PayloadAction<string | null>) => {
      state.rightResponse = action.payload
    },
    setRightLoading: (state, action: PayloadAction<boolean>) => {
      state.rightLoading = action.payload
    },
    toggleShowDiff: (state) => {
      state.showDiff = !state.showDiff
    },
    clearDiff: (state) => {
      state.leftQuery = ""
      state.leftVariables = "{}"
      state.leftResponse = null
      state.rightQuery = ""
      state.rightVariables = "{}"
      state.rightResponse = null
    },
  },
})

export const {
  setLeftQuery,
  setLeftVariables,
  setLeftResponse,
  setLeftLoading,
  setRightQuery,
  setRightVariables,
  setRightResponse,
  setRightLoading,
  toggleShowDiff,
  clearDiff,
} = diffSlice.actions
export default diffSlice.reducer
