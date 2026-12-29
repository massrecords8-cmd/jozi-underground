create table public.mixes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  dj_name text not null check (char_length(btrim(dj_name)) between 1 and 80),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create index mixes_created_at_idx on public.mixes (created_at desc);

alter table public.mixes enable row level security;

grant select on public.mixes to anon, authenticated;
grant insert, update, delete on public.mixes to authenticated;

create policy "Anyone can listen to mixes"
  on public.mixes for select
  using (true);

create policy "DJs can add their own mixes"
  on public.mixes for insert to authenticated
  with check (
    auth.uid() = owner_id
    and split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) <> ''
    and split_part(storage_path, '/', 3) = ''
  );

create policy "DJs can update their own mixes"
  on public.mixes for update to authenticated
  using (auth.uid() = owner_id)
  with check (
    auth.uid() = owner_id
    and split_part(storage_path, '/', 1) = auth.uid()::text
    and split_part(storage_path, '/', 2) <> ''
    and split_part(storage_path, '/', 3) = ''
  );

create policy "DJs can delete their own mixes"
  on public.mixes for delete to authenticated
  using (auth.uid() = owner_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dj-mixes',
  'dj-mixes',
  true,
  262144000,
  array['audio/aac', 'audio/flac', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can play uploaded mixes"
  on storage.objects for select
  using (bucket_id = 'dj-mixes');

create policy "DJs can upload to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dj-mixes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "DJs can delete files in their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'dj-mixes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
