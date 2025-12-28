import { configureStore } from "@reduxjs/toolkit"
import editorReducer from "@/features/editor/editor-slice"
import schemaReducer from "@/features/schema/schema-slice"
import historyReducer from "@/features/history/history-slice"
import mockReducer from "@/features/mock/mock-slice"
import uiReducer from "@/features/ui/ui-slice"
import executionReducer from "@/features/execution/execution-slice"
import environmentReducer from "@/features/environment/environment-slice"
import collectionsReducer from "@/features/collections/collections-slice"
import analyticsReducer from "@/features/analytics/analytics-slice"
import assertionsReducer from "@/features/assertions/assertions-slice"
import chainingReducer from "@/features/chaining/chaining-slice"
import diffReducer from "@/features/diff/diff-slice"

export const makeStore = () => {
  return configureStore({
    reducer: {
      editor: editorReducer,
      schema: schemaReducer,
      history: historyReducer,
      mock: mockReducer,
      ui: uiReducer,
      execution: executionReducer,
      environment: environmentReducer,
      collections: collectionsReducer,
      analytics: analyticsReducer,
      assertions: assertionsReducer,
      chaining: chainingReducer,
      diff: diffReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: ["history/addToHistory"],
          ignoredPaths: ["history.items"],
        },
      }),
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore["getState"]>
export type AppDispatch = AppStore["dispatch"]
