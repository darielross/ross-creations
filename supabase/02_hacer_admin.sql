-- =============================================================
-- Ejecutar DESPUÉS de crear la cuenta de la dueña en
-- Authentication -> Users -> Add user.
-- Cambia el correo por el suyo y dale a Run.
-- =============================================================

insert into public.admins (user_id)
select id from auth.users where email = 'correo-de-la-duena@ejemplo.com'
on conflict (user_id) do nothing;

-- Comprobación: debe salir una fila con su correo.
select u.email, a.creado
from public.admins a
join auth.users u on u.id = a.user_id;
