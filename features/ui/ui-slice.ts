import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

type PanelType =
  | "schema"
  | "history"
  | "mock"
  | "environment"
  | "collections"
  | "chaining"
  | "diff"
  | "analytics"
  | "subscriptions"
  | "cost"
  | null

type ViewType = "editor" | "diff" | "chaining"

interface UiState {
  leftPanel: PanelType
  rightPanelVisible: boolean
  theme: "dark" | "light"
  editorFontSize: number
  activeView: ViewType
  showAiGenerator: boolean
  showCodeExport: boolean
  showShareModal: boolean
}

const initialState: UiState = {
  leftPanel: "schema",
  rightPanelVisible: true,
  theme: "dark",
  editorFontSize: 14,
  activeView: "editor",
  showAiGenerator: false,
  showCodeExport: false,
  showShareModal: false,
}

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setLeftPanel: (state, action: PayloadAction<PanelType>) => {
      state.leftPanel = state.leftPanel === action.payload ? null : action.payload
    },
    toggleRightPanel: (state) => {
      state.rightPanelVisible = !state.rightPanelVisible
    },
    setTheme: (state, action: PayloadAction<"dark" | "light">) => {
      state.theme = action.payload
    },
    toggleTheme: (state) => {
      state.theme = state.theme === "dark" ? "light" : "dark"
    },
    setEditorFontSize: (state, action: PayloadAction<number>) => {
      state.editorFontSize = action.payload
    },
    setActiveView: (state, action: PayloadAction<ViewType>) => {
      state.activeView = action.payload
    },
    toggleAiGenerator: (state) => {
      state.showAiGenerator = !state.showAiGenerator
    },
    toggleCodeExport: (state) => {
      state.showCodeExport = !state.showCodeExport
    },
    toggleShareModal: (state) => {
      state.showShareModal = !state.showShareModal
    },
  },
})

export const {
  setLeftPanel,
  toggleRightPanel,
  setTheme,
  toggleTheme,
  setEditorFontSize,
  setActiveView,
  toggleAiGenerator,
  toggleCodeExport,
  toggleShareModal,
} = uiSlice.actions
export default uiSlice.reducer
