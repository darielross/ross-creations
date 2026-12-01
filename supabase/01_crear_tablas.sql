-- =============================================================
-- Catálogo de la tienda · Fase 0
-- Pegar completo en Supabase: SQL Editor -> New query -> Run
-- Se puede ejecutar más de una vez sin romper nada.
-- =============================================================


-- 1. ADMINISTRADORES ------------------------------------------
-- Solo las cuentas que estén en esta tabla pueden editar.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado  timestamptz not null default now()
);

-- Función que dice si la persona conectada es administradora.
-- Vive en un esquema privado para que no se pueda llamar desde internet.
create schema if not exists privado;
grant usage on schema privado to anon, authenticated;

create or replace function privado.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function privado.es_admin() from public;
grant execute on function privado.es_admin() to anon, authenticated;


-- 2. CATEGORÍAS Y SUBCATEGORÍAS -------------------------------
create table if not exists public.categorias (
  id        bigint generated always as identity primary key,
  categoria text    not null check (categoria in ('Flores', 'Detalles', 'Accesorios')),
  nombre    text    not null,
  orden     int     not null default 0,
  visible   boolean not null default true,
  creado    timestamptz not null default now(),
  unique (categoria, nombre)
);


-- 3. PRODUCTOS ------------------------------------------------
create table if not exists public.productos (
  id              bigint generated always as identity primary key,
  codigo          text    not null unique,            -- FL-012, DE-003, AC-020
  nombre          text    not null,
  subcategoria_id bigint  not null references public.categorias (id) on delete restrict,
  precio          numeric(10, 2) not null check (precio >= 0),   -- RD$
  descripcion     text    not null default '',
  fotos           text[]  not null default '{}',      -- enlaces; la primera es la portada
  personalizable  boolean not null default false,
  etiqueta        text    check (etiqueta in ('Nuevo', 'Temporada', 'Más vendido')),
  disponible      boolean not null default true,
  destacado       boolean not null default false,
  creado          timestamptz not null default now(),
  actualizado     timestamptz not null default now()
);

create index if not exists productos_subcategoria_idx on public.productos (subcategoria_id);

-- Pone la fecha de "actualizado" sola cada vez que se guarda.
create or replace function public.marcar_actualizado()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.actualizado = now();
  return new;
end;
$$;

drop trigger if exists productos_actualizado on public.productos;
create trigger productos_actualizado
  before update on public.productos
  for each row execute function public.marcar_actualizado();


-- 4. REGLAS DE SEGURIDAD (Row Level Security) -----------------
alter table public.admins     enable row level security;
alter table public.categorias enable row level security;
alter table public.productos  enable row level security;

grant select on public.categorias, public.productos to anon, authenticated;
grant insert, update, delete on public.categorias, public.productos to authenticated;
grant select on public.admins to authenticated;

-- Admins: cada quien solo puede ver si él mismo es admin.
drop policy if exists "ver mi propio registro" on public.admins;
create policy "ver mi propio registro" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Categorías: el público ve las visibles; la admin ve y edita todas.
drop policy if exists "publico ve categorias visibles" on public.categorias;
create policy "publico ve categorias visibles" on public.categorias
  for select to anon, authenticated
  using (visible or (select privado.es_admin()));

drop policy if exists "admin edita categorias" on public.categorias;
create policy "admin edita categorias" on public.categorias
  for all to authenticated
  using ((select privado.es_admin()))
  with check ((select privado.es_admin()));

-- Productos: el público ve los disponibles; la admin ve y edita todos.
drop policy if exists "publico ve productos disponibles" on public.productos;
create policy "publico ve productos disponibles" on public.productos
  for select to anon, authenticated
  using (disponible or (select privado.es_admin()));

drop policy if exists "admin edita productos" on public.productos;
create policy "admin edita productos" on public.productos
  for all to authenticated
  using ((select privado.es_admin()))
  with check ((select privado.es_admin()));


-- 5. FOTOS (Storage) ------------------------------------------
-- Carpeta pública "fotos": cualquiera puede verlas, solo la admin sube o borra.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (select privado.es_admin()));

drop policy if exists "admin cambia fotos" on storage.objects;
create policy "admin cambia fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (select privado.es_admin()));

drop policy if exists "admin borra fotos" on storage.objects;
create policy "admin borra fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (select privado.es_admin()));


-- 6. SUBCATEGORÍAS INICIALES ----------------------------------
-- Se pueden cambiar después desde el panel.
insert into public.categorias (categoria, nombre, orden) values
  ('Flores',     'Arreglos florales',             1),
  ('Flores',     'Ramos',                         2),
  ('Flores',     'Cajas con flores',              3),
  ('Flores',     'Fechas especiales',             4),
  ('Detalles',   'Bandejas y desayunos sorpresa', 1),
  ('Detalles',   'Regalos personalizados',        2),
  ('Detalles',   'Globos y complementos',         3),
  ('Accesorios', 'Cadenas',                       1),
  ('Accesorios', 'Pulseras',                      2),
  ('Accesorios', 'Aretes',                        3),
  ('Accesorios', 'Temporada',                     4)
on conflict (categoria, nombre) do nothing;
