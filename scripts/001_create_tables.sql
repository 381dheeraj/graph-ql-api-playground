-- Create profiles table for user data
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE USING (auth.uid() = id);

-- Create environments table for API endpoint configurations
CREATE TABLE IF NOT EXISTS environments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  color TEXT DEFAULT '#3b82f6',
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE environments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "environments_select_own" ON environments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "environments_insert_own" ON environments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "environments_update_own" ON environments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "environments_delete_own" ON environments FOR DELETE USING (auth.uid() = user_id);

-- Create collections table for organizing saved queries
CREATE TABLE IF NOT EXISTS collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "collections_select_own" ON collections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "collections_insert_own" ON collections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "collections_update_own" ON collections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "collections_delete_own" ON collections FOR DELETE USING (auth.uid() = user_id);

-- Create saved_queries table for individual queries
CREATE TABLE IF NOT EXISTS saved_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID REFERENCES collections(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query TEXT NOT NULL,
  variables TEXT DEFAULT '{}',
  headers TEXT DEFAULT '{}',
  endpoint TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE saved_queries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_queries_select_own" ON saved_queries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "saved_queries_insert_own" ON saved_queries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "saved_queries_update_own" ON saved_queries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "saved_queries_delete_own" ON saved_queries FOR DELETE USING (auth.uid() = user_id);

-- Create query_history table for execution history
CREATE TABLE IF NOT EXISTS query_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  variables TEXT DEFAULT '{}',
  endpoint TEXT NOT NULL,
  response_time INTEGER,
  status TEXT,
  response_size INTEGER,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE query_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "query_history_select_own" ON query_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "query_history_insert_own" ON query_history FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "query_history_update_own" ON query_history FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "query_history_delete_own" ON query_history FOR DELETE USING (auth.uid() = user_id);

-- Create performance_metrics table for analytics
CREATE TABLE IF NOT EXISTS performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query_hash TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  avg_time FLOAT DEFAULT 0,
  min_time FLOAT,
  max_time FLOAT,
  total_calls INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  total_payload_size BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, query_hash, endpoint)
);

ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "performance_metrics_select_own" ON performance_metrics FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "performance_metrics_insert_own" ON performance_metrics FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "performance_metrics_update_own" ON performance_metrics FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "performance_metrics_delete_own" ON performance_metrics FOR DELETE USING (auth.uid() = user_id);

-- Create assertions table for test rules
CREATE TABLE IF NOT EXISTS assertions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  operator TEXT NOT NULL,
  expected_value TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE assertions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assertions_select_own" ON assertions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "assertions_insert_own" ON assertions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "assertions_update_own" ON assertions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "assertions_delete_own" ON assertions FOR DELETE USING (auth.uid() = user_id);
