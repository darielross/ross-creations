-- Reseñas de clientes («Clientes felices»), las sube la dueña desde el panel.
-- Ya aplicado al proyecto. Se puede ejecutar de nuevo sin romper nada.
create table if not exists public.resenas (
  id              bigint generated always as identity primary key,
  nombre          text    not null,
  texto           text    not null,
  estrellas       int     not null default 5 check (estrellas between 1 and 5),
  foto            text    not null default '',
  producto_codigo text,
  visible         boolean not null default true,
  creado          timestamptz not null default now()
);

alter table public.resenas enable row level security;
grant select on public.resenas to anon, authenticated;
grant insert, update, delete on public.resenas to authenticated;

drop policy if exists "publico ve resenas visibles" on public.resenas;
create policy "publico ve resenas visibles" on public.resenas
  for select to anon, authenticated using (visible or (select privado.es_admin()));

drop policy if exists "admin edita resenas" on public.resenas;
create policy "admin edita resenas" on public.resenas
  for all to authenticated
  using ((select privado.es_admin()))
  with check ((select privado.es_admin()));
