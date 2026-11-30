-- Mise à jour 2 : score, avatars, classement avec podium, documents partagés.
-- À coller dans Supabase > SQL Editor > New query, puis Run. On peut le relancer sans risque.

-- 1. Score dans la progression
alter table public.progression add column if not exists score integer not null default 0;

-- 2. Avatars (une photo ronde par adresse autorisée)
create table if not exists public.avatars (
  email text primary key references public.autorises(email) on delete cascade,
  image text not null check (char_length(image) < 300000),
  maj_le timestamptz not null default now()
);
alter table public.avatars enable row level security;
drop policy if exists "avatar lecture" on public.avatars;
drop policy if exists "avatar ajout" on public.avatars;
drop policy if exists "avatar modif" on public.avatars;
drop policy if exists "avatar retrait" on public.avatars;
create policy "avatar lecture" on public.avatars for select to authenticated using (public.est_autorise());
create policy "avatar ajout"   on public.avatars for insert to authenticated
  with check (public.est_admin() or (public.est_autorise() and email = lower(auth.jwt() ->> 'email')));
create policy "avatar modif"   on public.avatars for update to authenticated
  using (public.est_admin() or email = lower(auth.jwt() ->> 'email'))
  with check (public.est_admin() or email = lower(auth.jwt() ->> 'email'));
create policy "avatar retrait" on public.avatars for delete to authenticated
  using (public.est_admin() or email = lower(auth.jwt() ->> 'email'));

-- 3. Documents partagés (fichiers dans le stockage Supabase, privé)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 120),
  chemin text not null unique,
  type text,
  taille bigint,
  auteur uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table public.documents enable row level security;
drop policy if exists "doc lecture" on public.documents;
drop policy if exists "doc ajout" on public.documents;
drop policy if exists "doc retrait" on public.documents;
create policy "doc lecture" on public.documents for select to authenticated using (public.est_autorise());
create policy "doc ajout"   on public.documents for insert to authenticated with check (public.est_autorise() and auteur = auth.uid());
create policy "doc retrait" on public.documents for delete to authenticated using (auteur = auth.uid() or public.est_admin());

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "documents lecture" on storage.objects;
drop policy if exists "documents ajout" on storage.objects;
drop policy if exists "documents retrait" on storage.objects;
create policy "documents lecture" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.est_autorise());
create policy "documents ajout" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.est_autorise() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documents retrait" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_admin()));

-- 4. Classement : score + temps + avatar, seulement pour les autorisés
drop function if exists public.classement();
create or replace function public.classement()
returns table (pseudo text, minutes integer, score integer, avatar text, moi boolean)
language sql stable security definer set search_path = public as $$
  select p.pseudo,
         (sum(g.secondes) / 60)::int,
         sum(g.score)::int,
         av.image,
         p.id = auth.uid()
  from public.profils p
  join public.progression g on g.user_id = p.id
  join auth.users u on u.id = p.id
  join public.autorises a on a.email = lower(u.email)
  left join public.avatars av on av.email = a.email
  where public.est_autorise()
  group by p.id, p.pseudo, av.image
  having sum(g.secondes) >= 60 or sum(g.score) > 0
  order by sum(g.score) desc
  limit 50
$$;

-- 5. Liste des documents avec le pseudo de l'auteur
create or replace function public.liste_documents()
returns table (id uuid, titre text, chemin text, type text, taille bigint, ajoute_le timestamptz, auteur_pseudo text, a_moi boolean)
language sql stable security definer set search_path = public as $$
  select d.id, d.titre, d.chemin, d.type, d.taille, d.ajoute_le, p.pseudo, d.auteur = auth.uid()
  from public.documents d left join public.profils p on p.id = d.auteur
  where public.est_autorise()
  order by d.ajoute_le desc
$$;

revoke all on function public.classement() from public, anon;
revoke all on function public.liste_documents() from public, anon;
grant execute on function public.classement() to authenticated;
grant execute on function public.liste_documents() to authenticated;
grant select, insert, update, delete on public.avatars to authenticated;
grant select, insert, delete on public.documents to authenticated;
