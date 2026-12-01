-- Correos autorizados como administradores: al crearse la cuenta reciben permisos solos.
-- Ya aplicado al proyecto. Para autorizar a alguien más: agrega su correo en el insert y ejecútalo.
create table if not exists privado.admins_autorizados (
  email text primary key
);
revoke all on privado.admins_autorizados from anon, authenticated;

insert into privado.admins_autorizados (email) values ('rcruzgenao@gmail.com'), ('dariel.stalin26@gmail.com')
on conflict (email) do nothing;

create or replace function privado.dar_admin_si_autorizado()
returns trigger
language plpgsql
security definer
set search_path = public, privado
as $$
begin
  if exists (select 1 from privado.admins_autorizados where lower(email) = lower(new.email)) then
    insert into public.admins (user_id) values (new.id) on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function privado.dar_admin_si_autorizado() from public, anon, authenticated;

drop trigger if exists dar_admin_al_crear on auth.users;
create trigger dar_admin_al_crear
  after insert on auth.users
  for each row execute function privado.dar_admin_si_autorizado();
