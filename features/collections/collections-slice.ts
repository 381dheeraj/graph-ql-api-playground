import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface SavedQuery {
  id: string
  name: string
  query: string
  variables: string
  headers: string
  description?: string
  endpoint?: string // Add endpoint to saved queries
  createdAt: number
  updatedAt: number
}

export interface Collection {
  id: string
  name: string
  description?: string
  queries: SavedQuery[]
  color: string
  endpoint?: string // Add endpoint to collections
  createdAt?: number
}

interface CollectionsState {
  collections: Collection[]
  activeCollectionId: string | null
  activeQueryId: string | null
  loadedForUserId: string | null
}

const getDefaultCollectionsForEndpoint = (endpoint: string): Collection[] => {
  const endpointLower = endpoint.toLowerCase()

  // Countries API
  if (endpointLower.includes("countries.trevorblades.com")) {
    return [
      {
        id: "getting-started-countries",
        name: "Getting Started",
        description: "Example queries for Countries API",
        color: "#3b82f6",
        endpoint: endpoint,
        createdAt: Date.now(),
        queries: [
          {
            id: "list-countries",
            name: "List All Countries",
            query: `query ListCountries {
  countries {
    code
    name
    capital
    currency
    emoji
  }
}`,
            variables: "{}",
            headers: "{}",
            description: "Fetch all countries with basic info",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "country-details",
            name: "Country Details",
            query: `query GetCountry($code: ID!) {
  country(code: $code) {
    name
    native
    capital
    currency
    languages {
      name
      native
    }
    continent {
      name
    }
  }
}`,
            variables: '{"code": "US"}',
            headers: "{}",
            description: "Get detailed info for a specific country",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "continents",
            name: "List Continents",
            query: `query ListContinents {
  continents {
    code
    name
    countries {
      name
      emoji
    }
  }
}`,
            variables: "{}",
            headers: "{}",
            description: "Fetch all continents with their countries",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ],
      },
    ]
  }

  // Rick and Morty API
  if (endpointLower.includes("rickandmorty")) {
    return [
      {
        id: "getting-started-rickmorty",
        name: "Getting Started",
        description: "Example queries for Rick and Morty API",
        color: "#97ce4c",
        endpoint: endpoint,
        createdAt: Date.now(),
        queries: [
          {
            id: "list-characters",
            name: "List Characters",
            query: `query GetCharacters($page: Int) {
  characters(page: $page) {
    info {
      count
      pages
    }
    results {
      id
      name
      status
      species
      image
    }
  }
}`,
            variables: '{"page": 1}',
            headers: "{}",
            description: "Get all characters with pagination",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "get-character",
            name: "Get Character",
            query: `query GetCharacter($id: ID!) {
  character(id: $id) {
    id
    name
    status
    species
    type
    gender
    origin {
      name
    }
    location {
      name
    }
    image
    episode {
      name
      episode
    }
  }
}`,
            variables: '{"id": "1"}',
            headers: "{}",
            description: "Get a specific character by ID",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "list-episodes",
            name: "List Episodes",
            query: `query GetEpisodes($page: Int) {
  episodes(page: $page) {
    info {
      count
      pages
    }
    results {
      id
      name
      air_date
      episode
    }
  }
}`,
            variables: '{"page": 1}',
            headers: "{}",
            description: "Get all episodes",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ],
      },
    ]
  }

  // SpaceX API
  if (endpointLower.includes("spacex")) {
    return [
      {
        id: "getting-started-spacex",
        name: "Getting Started",
        description: "Example queries for SpaceX API",
        color: "#005288",
        endpoint: endpoint,
        createdAt: Date.now(),
        queries: [
          {
            id: "company-info",
            name: "Company Info",
            query: `query GetCompanyInfo {
  company {
    name
    founder
    founded
    employees
    vehicles
    launch_sites
    ceo
    cto
    valuation
  }
}`,
            variables: "{}",
            headers: "{}",
            description: "Get SpaceX company information",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "list-launches",
            name: "Recent Launches",
            query: `query GetLaunches($limit: Int) {
  launchesPast(limit: $limit) {
    id
    mission_name
    launch_date_local
    launch_site {
      site_name_long
    }
    rocket {
      rocket_name
    }
    launch_success
  }
}`,
            variables: '{"limit": 10}',
            headers: "{}",
            description: "Get recent SpaceX launches",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          {
            id: "list-rockets",
            name: "All Rockets",
            query: `query GetRockets {
  rockets {
    id
    name
    type
    active
    stages
    cost_per_launch
    success_rate_pct
    description
  }
}`,
            variables: "{}",
            headers: "{}",
            description: "Get all SpaceX rockets",
            endpoint: endpoint,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        ],
      },
    ]
  }

  // Generic fallback - no default collection for unknown endpoints
  return []
}

const initialState: CollectionsState = {
  collections: [],
  activeCollectionId: null,
  activeQueryId: null,
  loadedForUserId: null,
}

const collectionsSlice = createSlice({
  name: "collections",
  initialState,
  reducers: {
    setDefaultCollectionsForEndpoint: (state, action: PayloadAction<string>) => {
      const endpoint = action.payload
      // Only add default if no collections exist for this endpoint
      const hasCollectionsForEndpoint = state.collections.some(
        (c) =>
          c.endpoint?.toLowerCase() === endpoint.toLowerCase() ||
          c.queries.some((q) => q.endpoint?.toLowerCase() === endpoint.toLowerCase()),
      )

      if (!hasCollectionsForEndpoint) {
        const defaults = getDefaultCollectionsForEndpoint(endpoint)
        state.collections = [
          ...state.collections.filter((c) => c.id.startsWith("getting-started-") === false),
          ...defaults,
        ]
      }
    },
    setCollections: (state, action: PayloadAction<{ collections: Collection[]; userId?: string }>) => {
      // Replace all collections with database collections
      if (action.payload.collections.length > 0) {
        state.collections = action.payload.collections
      } else {
        state.collections = []
      }
      state.loadedForUserId = action.payload.userId || null
    },
    resetCollections: (state) => {
      state.collections = []
      state.activeCollectionId = null
      state.activeQueryId = null
      state.loadedForUserId = null
    },
    addCollection: (
      state,
      action: PayloadAction<{ id?: string; name: string; description?: string; color: string; endpoint?: string }>,
    ) => {
      const id = action.payload.id || `col-${Date.now()}`
      state.collections.push({
        id,
        name: action.payload.name,
        description: action.payload.description,
        color: action.payload.color,
        endpoint: action.payload.endpoint,
        queries: [],
        createdAt: Date.now(),
      })
    },
    updateCollection: (
      state,
      action: PayloadAction<{ id: string; name?: string; description?: string; color?: string }>,
    ) => {
      const collection = state.collections.find((c) => c.id === action.payload.id)
      if (collection) {
        if (action.payload.name) collection.name = action.payload.name
        if (action.payload.description !== undefined) collection.description = action.payload.description
        if (action.payload.color) collection.color = action.payload.color
      }
    },
    deleteCollection: (state, action: PayloadAction<string>) => {
      state.collections = state.collections.filter((c) => c.id !== action.payload)
    },
    addQueryToCollection: (
      state,
      action: PayloadAction<{ collectionId: string; query: Omit<SavedQuery, "id"> & { id?: string } }>,
    ) => {
      const collection = state.collections.find((c) => c.id === action.payload.collectionId)
      if (collection) {
        const id = action.payload.query.id || `query-${Date.now()}`
        collection.queries.push({ ...action.payload.query, id })
      }
    },
    updateQueryInCollection: (state, action: PayloadAction<{ collectionId: string; query: SavedQuery }>) => {
      const collection = state.collections.find((c) => c.id === action.payload.collectionId)
      if (collection) {
        const queryIndex = collection.queries.findIndex((q) => q.id === action.payload.query.id)
        if (queryIndex !== -1) {
          collection.queries[queryIndex] = { ...action.payload.query, updatedAt: Date.now() }
        }
      }
    },
    deleteQueryFromCollection: (state, action: PayloadAction<{ collectionId: string; queryId: string }>) => {
      const collection = state.collections.find((c) => c.id === action.payload.collectionId)
      if (collection) {
        collection.queries = collection.queries.filter((q) => q.id !== action.payload.queryId)
      }
    },
    setActiveCollection: (state, action: PayloadAction<string | null>) => {
      state.activeCollectionId = action.payload
    },
    setActiveQuery: (state, action: PayloadAction<string | null>) => {
      state.activeQueryId = action.payload
    },
  },
})

export const {
  setDefaultCollectionsForEndpoint,
  setCollections,
  resetCollections,
  addCollection,
  updateCollection,
  deleteCollection,
  addQueryToCollection,
  updateQueryInCollection,
  deleteQueryFromCollection,
  setActiveCollection,
  setActiveQuery,
} = collectionsSlice.actions
export default collectionsSlice.reducer
