ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS company_context jsonb,
  ADD COLUMN IF NOT EXISTS website_url text;