import { createSelector } from "@reduxjs/toolkit"
import type { RootState } from "@/lib/store"

// Editor selectors
export const selectQuery = (state: RootState) => state.editor.query
export const selectVariables = (state: RootState) => state.editor.variables
export const selectHeaders = (state: RootState) => state.editor.headers
export const selectEndpoint = (state: RootState) => state.editor.endpoint

// Schema selectors
export const selectSchemaTypes = (state: RootState) => state.schema.types
export const selectQueries = (state: RootState) => state.schema.queries
export const selectMutations = (state: RootState) => state.schema.mutations
export const selectSchemaLoading = (state: RootState) => state.schema.loading
export const selectSchemaError = (state: RootState) => state.schema.error

// History selectors
export const selectHistoryItems = (state: RootState) => state.history.items
export const selectHistorySearchTerm = (state: RootState) => state.history.searchTerm
export const selectShowFavoritesOnly = (state: RootState) => state.history.showFavoritesOnly

export const selectFilteredHistory = createSelector(
  [selectHistoryItems, selectHistorySearchTerm, selectShowFavoritesOnly],
  (items, searchTerm, showFavoritesOnly) => {
    let filtered = items

    if (showFavoritesOnly) {
      filtered = filtered.filter((item) => item.favorite)
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (item) => item.query.toLowerCase().includes(term) || item.response.toLowerCase().includes(term),
      )
    }

    return filtered
  },
)

// Mock selectors
export const selectMockEnabled = (state: RootState) => state.mock.enabled
export const selectMockResolvers = (state: RootState) => state.mock.resolvers

// Execution selectors
export const selectResponse = (state: RootState) => state.execution.response
export const selectRequest = (state: RootState) => state.execution.request
export const selectExecutionLoading = (state: RootState) => state.execution.loading
export const selectExecutionDuration = (state: RootState) => state.execution.duration

// UI selectors
export const selectLeftPanel = (state: RootState) => state.ui.leftPanel
export const selectRightPanelVisible = (state: RootState) => state.ui.rightPanelVisible
export const selectTheme = (state: RootState) => state.ui.theme

// Derived selectors
export const selectLastExecutedQuery = createSelector([selectHistoryItems], (items) => items[0] || null)

export const selectSchemaTypeByName = createSelector([selectSchemaTypes, (_, name: string) => name], (types, name) =>
  types.find((t) => t.name === name),
)
