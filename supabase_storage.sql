-- 1. Create a public storage bucket for crop scans
insert into storage.buckets (id, name, public)
values ('scans', 'scans', true);

-- 2. Enable RLS (Row Level Security) - usually enabled by default but good to ensure
-- (Storage policies are on storage.objects)

-- 3. Policy: Allow Public Read Access (so we can display images in History)
create policy "Public Access"
  on storage.objects for select
  using ( bucket_id = 'scans' );

-- 4. Policy: Allow Authenticated Users to Upload Images
create policy "Authenticated Upload"
  on storage.objects for insert
  with check ( bucket_id = 'scans' and auth.role() = 'authenticated' );
