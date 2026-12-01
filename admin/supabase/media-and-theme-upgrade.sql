-- ═══════════════════════════════════════════════════════════════
-- SUPABASE MIGRATION: Media Management & Design Studio Upgrade
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/pmnqgrrevcmzqebowjtq/sql
-- ═══════════════════════════════════════════════════════════════

-- 1. Extend `projects` table with rich media columns
ALTER TABLE projects ADD COLUMN IF NOT EXISTS short_description TEXT DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_url TEXT DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_poster TEXT DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS additional_images TEXT[] DEFAULT '{}';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT true;

-- 2. Create Media Library table for metadata indexing
CREATE TABLE IF NOT EXISTS media_items (
  id TEXT PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT DEFAULT '',
  type TEXT DEFAULT 'image',
  mime_type TEXT DEFAULT '',
  size BIGINT DEFAULT 0,
  dimensions TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for media_items
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'media_items' AND policyname = 'Public read media') THEN
    CREATE POLICY "Public read media" ON media_items FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'media_items' AND policyname = 'Admin full media access') THEN
    CREATE POLICY "Admin full media access" ON media_items FOR ALL USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- 3. Create Supabase Storage Bucket for portfolio media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'portfolio-media',
  'portfolio-media',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 4. Storage Security Policies for 'portfolio-media' bucket
DO $$ BEGIN
  -- Public Read
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Public Media Read') THEN
    CREATE POLICY "Public Media Read" ON storage.objects
      FOR SELECT USING (bucket_id = 'portfolio-media');
  END IF;

  -- Authenticated Admin Insert
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Admin Media Insert') THEN
    CREATE POLICY "Admin Media Insert" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');
  END IF;

  -- Authenticated Admin Update
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Admin Media Update') THEN
    CREATE POLICY "Admin Media Update" ON storage.objects
      FOR UPDATE USING (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');
  END IF;

  -- Authenticated Admin Delete
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Admin Media Delete') THEN
    CREATE POLICY "Admin Media Delete" ON storage.objects
      FOR DELETE USING (bucket_id = 'portfolio-media' AND auth.role() = 'authenticated');
  END IF;
END $$;
