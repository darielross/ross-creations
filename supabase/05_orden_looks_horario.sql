-- Orden de productos, lookbook editable y horario de la tienda.
-- Ya aplicado al proyecto. Se puede ejecutar de nuevo sin romper nada.

-- 1. Orden manual de productos (0 = arriba; los nuevos salen primero)
alter table public.productos add column if not exists orden int not null default 0;
create index if not exists productos_orden_idx on public.productos (orden, creado desc);

-- 2. Lookbook «Así se lucen»
create table if not exists public.looks (
  id      bigint generated always as identity primary key,
  foto    text    not null,
  titulo  text    not null default '',
  texto   text    not null default '',
  piezas  jsonb   not null default '[]'::jsonb,   -- [{ "codigo": "AC-004", "x": 31, "y": 43 }]
  visible boolean not null default true,
  orden   int     not null default 0,
  creado  timestamptz not null default now()
);

alter table public.looks enable row level security;
grant select on public.looks to anon, authenticated;
grant insert, update, delete on public.looks to authenticated;

drop policy if exists "publico ve looks visibles" on public.looks;
create policy "publico ve looks visibles" on public.looks
  for select to anon, authenticated using (visible or (select privado.es_admin()));

drop policy if exists "admin edita looks" on public.looks;
create policy "admin edita looks" on public.looks
  for all to authenticated
  using ((select privado.es_admin()))
  with check ((select privado.es_admin()));

-- El look que ya estaba en la web
insert into public.looks (foto, titulo, texto, piezas)
select 'https://darielross.github.io/ross-creations/img/lookbook/modelo-1.webp',
       'Color que se nota',
       'Perlas en vino, coral y crema con un toque dorado.',
       '[{"codigo":"AC-004","x":31,"y":43},{"codigo":"AC-005","x":84,"y":96}]'::jsonb
where not exists (select 1 from public.looks);

-- 3. Horario (se edita desde el panel)
insert into public.ajustes (clave, valor) values ('horario', '{
  "activo": true,
  "dias": {
    "lun": {"abierto": true,  "desde": "09:00", "hasta": "19:00"},
    "mar": {"abierto": true,  "desde": "09:00", "hasta": "19:00"},
    "mie": {"abierto": true,  "desde": "09:00", "hasta": "19:00"},
    "jue": {"abierto": true,  "desde": "09:00", "hasta": "19:00"},
    "vie": {"abierto": true,  "desde": "09:00", "hasta": "19:00"},
    "sab": {"abierto": true,  "desde": "09:00", "hasta": "17:00"},
    "dom": {"abierto": false, "desde": "09:00", "hasta": "13:00"}
  },
  "mensajeCerrado": "Ahora estamos cerrados. Puedes enviar tu pedido y te respondemos al abrir.",
  "vacaciones": {"activa": false, "hasta": "", "mensaje": "Estamos de vacaciones. Volvemos pronto."}
}')
on conflict (clave) do nothing;
