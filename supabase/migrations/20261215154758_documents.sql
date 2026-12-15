-- Migration 6: documents, versions, view log, private documents bucket.
-- See docs/DATA_MODEL.md (DM10, DM19, DM24) and PRODUCT D15, D17, D35.
-- Buildar stores documents; it does not verify them (D35 — the app shows that notice).

create table public.document (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  -- Suggested types: land_title, survey_plan, building_approval, contractor_agreement, approved_drawings.
  -- Any other text is a custom type (D15).
  type text not null check (length(trim(type)) > 0),
  version int not null default 1,  -- set by the server: re-uploading a type adds a version (DM19)
  file_path text not null,         -- 'documents' bucket: <project_id>/<document_id>/<file>
  uploaded_by uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now(),
  unique (project_id, type, version),
  check (file_path like project_id::text || '/' || id::text || '/%')
);

create table public.document_view (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.document (id),
  viewer_id uuid not null references public.profile (id),
  viewed_at timestamptz not null default now()
);
create index document_view_document_idx on public.document_view (document_id);

create function public.set_document_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(max(version), 0) + 1 into new.version
  from public.document where project_id = new.project_id and type = new.type;
  return new;  -- two uploads racing on one type hit the unique constraint; the client retries
end $$;
create trigger document_set_version before insert on public.document
  for each row execute function public.set_document_version();

-- shortcut: the app must call this before opening a file; storage downloads are not logged by the
-- database. Upgrade to an Edge Function that logs and returns a signed URL if the log must be airtight.
create function public.log_document_view(p_document uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_see_documents((select project_id from public.document where id = p_document)) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;
  insert into public.document_view (document_id, viewer_id) values (p_document, auth.uid());
end $$;
revoke execute on function public.log_document_view(uuid) from public, anon;
grant execute on function public.log_document_view(uuid) to authenticated;

-- ---------- row-level security ----------

alter table public.document enable row level security;
alter table public.document_view enable row level security;

revoke all on public.document, public.document_view from anon, authenticated;
grant select on public.document, public.document_view to authenticated;
grant insert (id, project_id, type, file_path, uploaded_by) on public.document to authenticated;

-- Owner and contractor see and upload; surveyor/viewer see only when granted (D17, DM10).
create policy document_select on public.document for select to authenticated
  using (public.can_see_documents(project_id));
create policy document_insert on public.document for insert to authenticated
  with check (public.role_in(project_id) in ('owner', 'contractor') and uploaded_by = auth.uid());

-- The view log is the owner's audit trail.
create policy document_view_select on public.document_view for select to authenticated
  using (public.role_in((select project_id from public.document d where d.id = document_id)) = 'owner');

-- ---------- documents bucket ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 50 * 1024 * 1024,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp']);

create policy documents_files_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.can_see_documents(public.path_project(name)));
create policy documents_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.role_in(public.path_project(name)) in ('owner', 'contractor'));
