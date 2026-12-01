-- Mise à jour 3 : tableau façon Padlet dans les onglets Cours et Jeux
-- (documents rangés dans une rubrique, titres personnalisés, ordre glissé à la main).
-- À coller dans Supabase > SQL Editor > New query, puis Run. On peut le relancer sans risque.

create table if not exists public.tableau (
  id text primary key default ('d:' || gen_random_uuid()),
  onglet text not null check (onglet in ('cours', 'jeux')),
  genre text not null check (genre in ('titre', 'doc', 'jeu')),
  titre text check (titre is null or char_length(titre) between 1 and 120),
  chemin text unique,
  type text,
  taille bigint,
  rang double precision not null default 0,
  auteur uuid default auth.uid() references auth.users(id) on delete set null,
  ajoute_le timestamptz not null default now()
);
alter table public.tableau enable row level security;
drop policy if exists "tableau lecture" on public.tableau;
drop policy if exists "tableau ajout doc" on public.tableau;
drop policy if exists "tableau modif" on public.tableau;
drop policy if exists "tableau retrait" on public.tableau;
create policy "tableau lecture" on public.tableau for select to authenticated using (public.est_autorise());
-- On ajoute directement seulement ses propres documents (titres et ordre passent par ranger())
create policy "tableau ajout doc" on public.tableau for insert to authenticated
  with check (public.est_autorise() and genre = 'doc' and auteur = auth.uid() and chemin like auth.uid()::text || '/%');
-- Renommer : un titre, tout le monde ; un document, son auteur ou l'admin
create policy "tableau modif" on public.tableau for update to authenticated
  using (public.est_autorise() and (genre = 'titre' or (genre = 'doc' and (auteur = auth.uid() or public.est_admin()))))
  with check (public.est_autorise() and genre in ('titre', 'doc'));
create policy "tableau retrait" on public.tableau for delete to authenticated
  using (public.est_autorise() and (genre = 'titre' or (genre = 'doc' and (auteur = auth.uid() or public.est_admin()))));

-- Les documents déjà envoyés passent dans l'onglet Cours
do $$ begin
  if to_regclass('public.documents') is not null then
    insert into public.tableau (id, onglet, genre, titre, chemin, type, taille, rang, auteur, ajoute_le)
    select 'd:' || d.id, 'cours', 'doc', d.titre, d.chemin, d.type, d.taille, 100000 + extract(epoch from d.ajoute_le), d.auteur, d.ajoute_le
    from public.documents d
    on conflict do nothing;
    drop table public.documents;
  end if;
end $$;
drop function if exists public.liste_documents();

-- Tableau d'un onglet, avec le pseudo de l'auteur
create or replace function public.lire_tableau()
returns table (id text, onglet text, genre text, titre text, chemin text, type text, taille bigint,
               rang double precision, ajoute_le timestamptz, auteur_pseudo text, a_moi boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.onglet, t.genre, t.titre, t.chemin, t.type, t.taille, t.rang, t.ajoute_le, p.pseudo, t.auteur = auth.uid()
  from public.tableau t left join public.profils p on p.id = t.auteur
  where public.est_autorise()
  order by t.onglet, t.rang, t.ajoute_le
$$;

-- Enregistre l'ordre d'un onglet : [{"id":"t:…","genre":"titre","titre":"…"}, {"id":"jeu:rcf","genre":"jeu"}, {"id":"d:…","genre":"doc"}]
create or replace function public.ranger(p_onglet text, p_ordre jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare e jsonb; i integer := 0;
begin
  if not public.est_autorise() then raise exception 'acces_refuse'; end if;
  if p_onglet not in ('cours', 'jeux') then raise exception 'onglet inconnu'; end if;
  if jsonb_array_length(p_ordre) > 500 then raise exception 'trop d elements'; end if;
  for e in select * from jsonb_array_elements(p_ordre) loop
    i := i + 1;
    if e->>'genre' = 'titre' and e->>'id' like 't:%' then
      insert into public.tableau (id, onglet, genre, titre, rang)
      values (e->>'id', p_onglet, 'titre', left(coalesce(nullif(trim(e->>'titre'), ''), 'Sans titre'), 120), i)
      on conflict (id) do update set rang = excluded.rang, onglet = excluded.onglet
      where public.tableau.genre = 'titre';
    elsif e->>'genre' = 'jeu' and e->>'id' ~ '^jeu:[a-z0-9-]{1,60}$' then
      insert into public.tableau (id, onglet, genre, rang, auteur)
      values (e->>'id', p_onglet, 'jeu', i, null)
      on conflict (id) do update set rang = excluded.rang
      where public.tableau.genre = 'jeu';
    elsif e->>'genre' = 'doc' then
      update public.tableau set rang = i, onglet = p_onglet where id = e->>'id' and genre = 'doc';
    end if;
  end loop;
end $$;

revoke all on function public.lire_tableau() from public, anon;
revoke all on function public.ranger(text, jsonb) from public, anon;
grant execute on function public.lire_tableau() to authenticated;
grant execute on function public.ranger(text, jsonb) to authenticated;
grant select, insert, update, delete on public.tableau to authenticated;
