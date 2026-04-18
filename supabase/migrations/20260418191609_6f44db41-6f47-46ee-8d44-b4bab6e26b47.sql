-- Allow anonymous public access to trends (they're public TikTok content)
CREATE POLICY "Anyone can view trends"
ON public.trends
FOR SELECT
TO anon, authenticated
USING (true);

-- Drop the older authenticated-only read policy since the new one supersedes it
DROP POLICY IF EXISTS "Authenticated users can read trends" ON public.trends;