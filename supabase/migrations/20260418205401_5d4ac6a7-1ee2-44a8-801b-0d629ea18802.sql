
CREATE TABLE public.trends_cache (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  industry text NOT NULL,
  platform text NOT NULL,
  payload jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (industry, platform)
);

CREATE INDEX idx_trends_cache_lookup ON public.trends_cache (industry, platform, expires_at);

ALTER TABLE public.trends_cache ENABLE ROW LEVEL SECURITY;

-- Cache is server-managed via service role only. No public policies needed.
-- Anyone authenticated can read cache (read-only) so the client could optionally check freshness.
CREATE POLICY "Anyone can read cache"
  ON public.trends_cache
  FOR SELECT
  TO anon, authenticated
  USING (true);
