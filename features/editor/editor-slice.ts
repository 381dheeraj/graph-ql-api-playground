import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface EditorState {
  query: string
  variables: string
  headers: string
  endpoint: string
  activeTab: "variables" | "headers"
}

const initialState: EditorState = {
  query: `# Welcome to GraphQL Playground
# Try writing a query below

query GetUsers {
  users {
    id
    name
    email
  }
}`,
  variables: "{}",
  headers: "{}",
  endpoint: "https://countries.trevorblades.com/graphql",
  activeTab: "variables",
}

const editorSlice = createSlice({
  name: "editor",
  initialState,
  reducers: {
    setQuery: (state, action: PayloadAction<string>) => {
      state.query = action.payload
    },
    setVariables: (state, action: PayloadAction<string>) => {
      state.variables = action.payload
    },
    setHeaders: (state, action: PayloadAction<string>) => {
      state.headers = action.payload
    },
    setEndpoint: (state, action: PayloadAction<string>) => {
      state.endpoint = action.payload
    },
    setActiveTab: (state, action: PayloadAction<"variables" | "headers">) => {
      state.activeTab = action.payload
    },
    loadQuery: (state, action: PayloadAction<{ query: string; variables: string }>) => {
      state.query = action.payload.query
      state.variables = action.payload.variables
    },
  },
})

export const { setQuery, setVariables, setHeaders, setEndpoint, setActiveTab, loadQuery } = editorSlice.actions
export default editorSlice.reducer
