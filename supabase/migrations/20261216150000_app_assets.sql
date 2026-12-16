-- App files, not user files: placeholders and other images the app ships with.
-- Public, so the app can show them before anyone signs in; only the service role can write
-- (no insert/update policies), so uploads go through `supabase storage cp`.
-- Files live in supabase/assets/app-assets/ and are copied up as they are. Names carry a version
-- (site-v1.svg) because the app caches them for a year and `storage cp` won't overwrite.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('app-assets', 'app-assets', true, 1024 * 1024, array['image/svg+xml', 'image/png', 'image/webp']);
