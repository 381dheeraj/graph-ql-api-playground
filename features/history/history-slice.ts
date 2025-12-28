import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface HistoryItem {
  id: string
  query: string
  variables: string
  response: string
  timestamp: number
  duration: number
  endpoint: string
  status: "success" | "error"
  favorite: boolean
}

interface HistoryState {
  items: HistoryItem[]
  searchTerm: string
  showFavoritesOnly: boolean
  isLoaded: boolean
  loadedForUserId: string | null
}

const initialState: HistoryState = {
  items: [],
  searchTerm: "",
  showFavoritesOnly: false,
  isLoaded: false,
  loadedForUserId: null,
}

const historySlice = createSlice({
  name: "history",
  initialState,
  reducers: {
    setHistory: (state, action: PayloadAction<{ items: HistoryItem[]; userId: string }>) => {
      state.items = action.payload.items
      state.isLoaded = true
      state.loadedForUserId = action.payload.userId
    },
    addToHistory: (state, action: PayloadAction<Omit<HistoryItem, "id" | "favorite"> & { id?: string }>) => {
      const newItem: HistoryItem = {
        ...action.payload,
        id: action.payload.id || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        favorite: false,
      }
      const existingIndex = state.items.findIndex((i) => i.id === newItem.id)
      if (existingIndex === -1) {
        state.items.unshift(newItem)
      }
      if (state.items.length > 100) {
        state.items = state.items.slice(0, 100)
      }
    },
    toggleFavorite: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i.id === action.payload)
      if (item) {
        item.favorite = !item.favorite
      }
    },
    removeFromHistory: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((i) => i.id !== action.payload)
    },
    clearHistory: (state) => {
      state.items = state.items.filter((i) => i.favorite)
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload
    },
    setShowFavoritesOnly: (state, action: PayloadAction<boolean>) => {
      state.showFavoritesOnly = action.payload
    },
    resetHistory: (state) => {
      state.items = []
      state.isLoaded = false
      state.loadedForUserId = null
      state.searchTerm = ""
      state.showFavoritesOnly = false
    },
  },
})

export const {
  setHistory,
  addToHistory,
  toggleFavorite,
  removeFromHistory,
  clearHistory,
  setSearchTerm,
  setShowFavoritesOnly,
  resetHistory,
} = historySlice.actions
export default historySlice.reducer
