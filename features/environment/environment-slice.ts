import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface Environment {
  id: string
  name: string
  endpoint: string
  headers: Record<string, string>
  variables: Record<string, string>
  color: string
}

interface EnvironmentState {
  environments: Environment[]
  activeEnvironmentId: string | null
}

const defaultEnvironments: Environment[] = [
  {
    id: "countries",
    name: "Countries API",
    endpoint: "https://countries.trevorblades.com/graphql",
    headers: {},
    variables: {},
    color: "#10b981",
  },
  {
    id: "rickmorty",
    name: "Rick & Morty",
    endpoint: "https://rickandmortyapi.com/graphql",
    headers: {},
    variables: {},
    color: "#8b5cf6",
  },
  {
    id: "spacex",
    name: "SpaceX",
    endpoint: "https://spacex-production.up.railway.app/",
    headers: {},
    variables: {},
    color: "#f59e0b",
  },
]

const initialState: EnvironmentState = {
  environments: defaultEnvironments,
  activeEnvironmentId: "countries",
}

const environmentSlice = createSlice({
  name: "environment",
  initialState,
  reducers: {
    addEnvironment: (state, action: PayloadAction<Omit<Environment, "id">>) => {
      const id = `env-${Date.now()}`
      state.environments.push({ ...action.payload, id })
    },
    updateEnvironment: (state, action: PayloadAction<Environment>) => {
      const index = state.environments.findIndex((e) => e.id === action.payload.id)
      if (index !== -1) {
        state.environments[index] = action.payload
      }
    },
    deleteEnvironment: (state, action: PayloadAction<string>) => {
      state.environments = state.environments.filter((e) => e.id !== action.payload)
      if (state.activeEnvironmentId === action.payload) {
        state.activeEnvironmentId = state.environments[0]?.id || null
      }
    },
    setActiveEnvironment: (state, action: PayloadAction<string>) => {
      state.activeEnvironmentId = action.payload
    },
  },
})

export const { addEnvironment, updateEnvironment, deleteEnvironment, setActiveEnvironment } = environmentSlice.actions
export default environmentSlice.reducer
