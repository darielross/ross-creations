-- Ajustes de la tienda editables desde el panel (por ahora: el logo).
-- Ya aplicado al proyecto. Se puede ejecutar de nuevo sin romper nada.
create table if not exists public.ajustes (
  clave       text primary key,
  valor       text not null default '',
  actualizado timestamptz not null default now()
);

alter table public.ajustes enable row level security;
grant select on public.ajustes to anon, authenticated;
grant insert, update, delete on public.ajustes to authenticated;

drop policy if exists "publico ve ajustes" on public.ajustes;
create policy "publico ve ajustes" on public.ajustes
  for select to anon, authenticated using (true);

drop policy if exists "admin edita ajustes" on public.ajustes;
create policy "admin edita ajustes" on public.ajustes
  for all to authenticated
  using ((select privado.es_admin()))
  with check ((select privado.es_admin()));

-- Valor vacío = usar el logo original que viene con la web
insert into public.ajustes (clave, valor) values ('logo', '')
on conflict (clave) do nothing;

-- Franja de anuncios (se edita desde el panel)
insert into public.ajustes (clave, valor) values ('franja', '{"activa":true,"mensajes":["Pide por WhatsApp al 829-352-9902","Síguenos en Instagram @ross_.creations","Creamos para ti"],"fondo":"#111014","texto":"#F78BB8","emojis":"🌸✨","velocidad":"normal"}')
on conflict (clave) do nothing;
