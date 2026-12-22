-- Avis des joueurs, internes au site.
-- Chaque joueur connecté peut ENVOYER un avis (lié à son compte).
-- Personne ne peut LIRE la table directement (aucune règle de lecture) :
-- seul le compte ADMIN (son identifiant, pas son pseudo) lit, marque et supprime,
-- par les fonctions ci-dessous.

create table if not exists public.avis (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note smallint check (note between 1 and 5),
  avancee text check (char_length(avancee) <= 60),
  aime text[] check (coalesce(array_length(aime, 1), 0) <= 10),
  ameliorer text check (char_length(ameliorer) <= 3000),
  bugs text check (char_length(bugs) <= 3000),
  appareil text check (char_length(appareil) <= 60),
  cree_le timestamptz not null default now(),
  lu boolean not null default false
);

alter table public.avis enable row level security;
revoke all on public.avis from anon, authenticated;
grant insert (note, avancee, aime, ameliorer, bugs, appareil) on public.avis to authenticated;

drop policy if exists "un joueur envoie ses avis" on public.avis;
create policy "un joueur envoie ses avis" on public.avis
  for insert to authenticated
  with check (user_id = auth.uid());

-- Anti-abus : 10 avis par joueur et par jour au plus
create or replace function public.avis_limite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.avis where user_id = new.user_id and cree_le > now() - interval '1 day') >= 10 then
    raise exception 'Trop d''avis aujourd''hui, réessaie demain.';
  end if;
  new.user_id := auth.uid();
  new.lu := false;
  new.cree_le := now();
  return new;
end $$;
drop trigger if exists avis_limite on public.avis;
create trigger avis_limite before insert on public.avis for each row execute function public.avis_limite();

-- Lecture réservée à l'admin (identifiant fixe du compte ADMIN)
create or replace function public.liste_avis()
returns table (id bigint, pseudo text, email text, note smallint, avancee text, aime text[],
               ameliorer text, bugs text, appareil text, cree_le timestamptz, lu boolean)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from 'ad8e5fc6-bd07-460c-886b-e0452d27adc4'::uuid then
    raise exception 'Réservé à l''administrateur.';
  end if;
  return query
    select a.id, coalesce(p.pseudo, ''), u.email::text, a.note, a.avancee, a.aime,
           a.ameliorer, a.bugs, a.appareil, a.cree_le, a.lu
    from public.avis a
    left join public.profils p on p.id = a.user_id
    left join auth.users u on u.id = a.user_id
    order by a.cree_le desc;
end $$;

create or replace function public.marquer_avis(avis_id bigint, est_lu boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from 'ad8e5fc6-bd07-460c-886b-e0452d27adc4'::uuid then
    raise exception 'Réservé à l''administrateur.';
  end if;
  update public.avis set lu = est_lu where id = avis_id;
end $$;

create or replace function public.supprimer_avis(avis_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from 'ad8e5fc6-bd07-460c-886b-e0452d27adc4'::uuid then
    raise exception 'Réservé à l''administrateur.';
  end if;
  delete from public.avis where id = avis_id;
end $$;

revoke all on function public.liste_avis(), public.marquer_avis(bigint, boolean), public.supprimer_avis(bigint), public.avis_limite() from public, anon;
grant execute on function public.liste_avis(), public.marquer_avis(bigint, boolean), public.supprimer_avis(bigint) to authenticated;
