-- Trends table: stores scraped TikTok / YouTube Shorts / etc. trend data
CREATE TABLE public.trends (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  external_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('TikTok', 'YouTube Shorts', 'Instagram Reels', 'Other')),
  industry public.industry_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  creator TEXT,
  views BIGINT DEFAULT 0,
  likes BIGINT DEFAULT 0,
  comments BIGINT DEFAULT 0,
  shares BIGINT DEFAULT 0,
  engagement_rate NUMERIC(5,2) DEFAULT 0,
  hashtags TEXT[] DEFAULT '{}',
  raw_payload JSONB,
  scraped_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (platform, external_id)
);

-- Indexes for fast lookup
CREATE INDEX idx_trends_industry ON public.trends(industry);
CREATE INDEX idx_trends_platform ON public.trends(platform);
CREATE INDEX idx_trends_scraped_at ON public.trends(scraped_at DESC);
CREATE INDEX idx_trends_engagement ON public.trends(engagement_rate DESC);
CREATE INDEX idx_trends_hashtags ON public.trends USING GIN(hashtags);

-- Enable RLS
ALTER TABLE public.trends ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read trends (they're a shared resource)
CREATE POLICY "Authenticated users can read trends"
ON public.trends
FOR SELECT
TO authenticated
USING (true);

-- Only admins can insert/update/delete trends (writes happen via edge function with service role)
CREATE POLICY "Admins can manage trends"
ON public.trends
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));