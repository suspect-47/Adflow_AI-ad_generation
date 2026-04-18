
-- Seed demo published ads for the public feed (idempotent via image_prompt marker)
DO $$
DECLARE
  demo_user UUID;
BEGIN
  SELECT id INTO demo_user FROM public.profiles ORDER BY created_at LIMIT 1;
  IF demo_user IS NULL THEN
    RAISE NOTICE 'No profile found, skipping seed';
    RETURN;
  END IF;

  -- Only insert if seed not present
  IF NOT EXISTS (SELECT 1 FROM public.generated_ads WHERE image_prompt = 'DEMO_SEED_ADFLOW') THEN
    INSERT INTO public.generated_ads (user_id, headline, body, cta, image_prompt, image_url, is_public, like_count) VALUES
      (demo_user, 'Brewed Bold. Lived Louder.',
        'Single-origin cold brew that hits like a sunrise. Zero sugar. All swagger.',
        'Shop the drop', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=1200&q=80', true, 2847),
      (demo_user, 'Run the City. Own the Light.',
        'Reflective tech meets street style. The jacket built for 6am sprints and 6pm shows.',
        'Gear up', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1483721310020-03333e577078?w=1200&q=80', true, 5102),
      (demo_user, 'Skin That Speaks for Itself.',
        'Clinical results. Clean ingredients. Glow that doesn''t need a filter.',
        'Try the ritual', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=1200&q=80', true, 8930),
      (demo_user, 'Your Weekend, Plant-Powered.',
        'Twelve-hour smoked jackfruit tacos. The future of barbecue tastes nothing like the past.',
        'Find a spot', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80', true, 12450),
      (demo_user, 'Ship Faster. Sleep Better.',
        'AI-native dev tools that handle the boring 80%. Your team focuses on the 20% that ships.',
        'Start free', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80', true, 1893),
      (demo_user, 'Sound That Disappears.',
        'Open-ear audio so light you forget you''re wearing it. Until your favorite track drops.',
        'Listen now', 'DEMO_SEED_ADFLOW',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&q=80', true, 4271);
  END IF;
END $$;
