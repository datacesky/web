-- Databáze pro účty a žebříček ve hrách (Supabase → SQL Editor → vložit celé → Run).
-- Spustit jde i opakovaně (třeba po aktualizaci webu), nic se nesmaže.
--
-- Každý přihlášený hráč má jeden řádek: data = jeho skóre (profil, denní výzvy, rekordy slepé mapy).
-- Číst smí jen svůj řádek. Zapisovat se dá jen přes funkce níže, ty hlídají verze, přezdívku a body v žebříčku.

create table if not exists public.herni_profily (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  data     jsonb not null default '{}'::jsonb,
  -- Číslo verze roste s každým uložením. Zařízení ukládá jen tehdy, když zná poslední verzi,
  -- jinak si nejdřív stáhne změny z jiného zařízení a sloučí je. 0 = zatím nic uloženo.
  verze    integer not null default 1,
  -- Posledních 10 značek uložení: zařízení podle nich pozná, jestli jeho uložení prošlo, i když nedostalo odpověď.
  zmeny    text[] not null default '{}',
  upraveno timestamptz not null default now(),
  constraint herni_profily_velikost check (pg_column_size(data) < 262144)
);

-- Žebříček
alter table public.herni_profily
  add column if not exists prezdivka     text,                           -- jméno v žebříčku, vybírá si ho hráč
  add column if not exists v_zebricku    boolean not null default false, -- hráč chce být v žebříčku
  add column if not exists skryty        boolean not null default false, -- skryje správce (podvod, nevhodná přezdívka)
  add column if not exists body          integer not null default 0,     -- body v žebříčku (viz denní limit níže)
  add column if not exists body_zmena    timestamptz,                    -- kdy se body v žebříčku naposledy zvedly
  add column if not exists zebricek_den  date,                           -- den, ke kterému se počítá denní přírůstek
  add column if not exists pribytek_dnes integer not null default 0;     -- kolik bodů ten den v žebříčku přibylo

-- Přezdívka: 3–20 znaků, písmena (i s háčky a čárkami), číslice, tečka, pomlčka, podtržítko, mezery jen mezi slovy
alter table public.herni_profily drop constraint if exists herni_profily_prezdivka;
alter table public.herni_profily add constraint herni_profily_prezdivka check (
  prezdivka is null or (char_length(prezdivka) between 3 and 20 and prezdivka ~ '^[0-9A-Za-zÀ-ž._-]+( [0-9A-Za-zÀ-ž._-]+)*$')
);
create unique index if not exists herni_profily_prezdivka_jedinecna on public.herni_profily (lower(prezdivka));
create index if not exists herni_profily_poradi on public.herni_profily (body desc) where v_zebricku and not skryty;

-- Kdo smí co: každý přihlášený čte jen svůj řádek, nepřihlášený k tabulce nesmí vůbec.
alter table public.herni_profily enable row level security;
drop policy if exists "Svůj profil: čtení" on public.herni_profily;
drop policy if exists "Svůj profil: založení" on public.herni_profily;
drop policy if exists "Svůj profil: úprava" on public.herni_profily;
create policy "Svůj profil: čtení" on public.herni_profily
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.herni_profily from anon, authenticated, public;
grant select on public.herni_profily to authenticated;

-- Uložení skóre. p_verze = verze, ze které zařízení vychází (0 = účet ještě nic uloženého nemá).
-- Vrací novou verzi, nebo null, když mezitím uložilo jiné zařízení (pak se změny sloučí a uloží znovu).
--
-- Body v žebříčku jdou za profil.zebricek: skóre, kde režimy hratelné pořád dokola (bleskovka, slepá mapa,
-- desková hra a studovna u Vlajek světa) dávají jen denní limit (LIMITY v src/lib/hry.ts). Starší verze webu
-- zebricek neposílá, pak se bere celé skóre (profil.skore).
-- Navíc za jeden den (pražského času) může v žebříčku přibýt nejvýš v_limit bodů. Hra počítá body v prohlížeči,
-- takže tenhle strop brání tomu, aby si někdo body jednoduše „dopsal“. Ze všech her se poctivě dá za den získat
-- zhruba 300 bodů, strop má rezervu. Poctivý hráč s velkým skóre z doby před účtem dorovná postupně.
drop function if exists public.ulozit_herni_profil(jsonb, integer, text);
create function public.ulozit_herni_profil(p_data jsonb, p_verze integer, p_zmena text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit constant integer := 500;
  v_uid   uuid := auth.uid();
  v_dnes  date := (now() at time zone 'Europe/Prague')::date;
  v_skore integer; -- body do žebříčku podle zařízení (profil.zebricek, u starší verze webu profil.skore)
  v_body  integer;
  v_dnes_uz integer;
  h public.herni_profily;
begin
  if v_uid is null then raise exception 'Nepřihlášený uživatel'; end if;
  if p_zmena is null or length(p_zmena) > 64 then raise exception 'Neplatná značka'; end if;
  v_skore := case when jsonb_typeof(p_data #> '{profil,zebricek}') = 'number'
                    then least(greatest((p_data #>> '{profil,zebricek}')::numeric, 0), 100000000)::integer
                  when jsonb_typeof(p_data #> '{profil,skore}') = 'number'
                    then least(greatest((p_data #>> '{profil,skore}')::numeric, 0), 100000000)::integer
                  else 0 end;

  select * into h from public.herni_profily where user_id = v_uid for update;
  if not found then
    v_body := least(v_skore, v_limit);
    begin
      insert into public.herni_profily (user_id, data, verze, zmeny, body, body_zmena, zebricek_den, pribytek_dnes)
      values (v_uid, p_data, 1, array[p_zmena], v_body, now(), v_dnes, v_body);
    exception when unique_violation then
      return null; -- ve stejnou chvíli zakládalo jiné zařízení
    end;
    return 1;
  end if;

  if h.verze <> p_verze then return null; end if;
  v_dnes_uz := case when h.zebricek_den = v_dnes then h.pribytek_dnes else 0 end;
  v_body := least(v_skore, h.body + greatest(v_limit - v_dnes_uz, 0));
  update public.herni_profily
     set data = p_data,
         verze = h.verze + 1,
         zmeny = (array_prepend(p_zmena, h.zmeny))[1:10],
         upraveno = now(),
         body = v_body,
         body_zmena = case when v_body > h.body then now() else h.body_zmena end,
         zebricek_den = v_dnes,
         pribytek_dnes = v_dnes_uz + greatest(v_body - h.body, 0)
   where user_id = v_uid;
  return h.verze + 1;
end;
$$;
revoke execute on function public.ulozit_herni_profil(jsonb, integer, text) from anon, public;
grant execute on function public.ulozit_herni_profil(jsonb, integer, text) to authenticated;

-- Přezdívka a účast v žebříčku. p_prezdivka = null nebo '' přezdívku smaže (a hráče ze žebříčku vyřadí).
create or replace function public.nastavit_zebricek(p_prezdivka text, p_zobrazit boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_p   text := nullif(regexp_replace(btrim(coalesce(p_prezdivka, '')), '\s+', ' ', 'g'), '');
begin
  if v_uid is null then raise exception 'Nepřihlášený uživatel'; end if;
  if p_zobrazit and v_p is null then raise exception 'prezdivka_chybi'; end if;
  -- Kdo ještě nic neuložil, dostane prázdný řádek s verzí 0 (první uložení ze hry ho pak normálně naplní)
  insert into public.herni_profily (user_id, verze, prezdivka, v_zebricku)
  values (v_uid, 0, v_p, coalesce(p_zobrazit, false) and v_p is not null)
  on conflict (user_id) do update
    set prezdivka = excluded.prezdivka, v_zebricku = excluded.v_zebricku;
end;
$$;
revoke execute on function public.nastavit_zebricek(text, boolean) from anon, public;
grant execute on function public.nastavit_zebricek(text, boolean) to authenticated;

-- Veřejný žebříček: nejlepších p_pocet hráčů (nejvýš 100) a k tomu řádek přihlášeného hráče, i když je níž.
-- Vrací jen přezdívku, body a pořadí, nic dalšího o hráčích. Smí ho číst kdokoli, i nepřihlášený.
create or replace function public.zebricek(p_pocet integer default 50)
returns table (poradi bigint, prezdivka text, body integer, ja boolean, celkem bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with z as (
    select h.user_id, h.prezdivka, h.body,
           rank() over (order by h.body desc) as poradi,
           row_number() over (order by h.body desc, h.body_zmena asc nulls last, h.prezdivka) as rn,
           count(*) over () as celkem
      from public.herni_profily h
     where h.v_zebricku and not h.skryty and h.prezdivka is not null and h.body > 0
  )
  select z.poradi, z.prezdivka, z.body, coalesce(z.user_id = auth.uid(), false), z.celkem
    from z
   where z.rn <= least(greatest(coalesce(p_pocet, 50), 1), 100) or z.user_id = auth.uid()
   order by z.rn;
$$;
revoke execute on function public.zebricek(integer) from public;
grant execute on function public.zebricek(integer) to anon, authenticated;

-- Smazání účtu tlačítkem na webu: smaže uživatele i jeho skóre a místo v žebříčku (on delete cascade)
create or replace function public.smazat_ucet()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Nepřihlášený uživatel'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke execute on function public.smazat_ucet() from anon, public;
grant execute on function public.smazat_ucet() to authenticated;
