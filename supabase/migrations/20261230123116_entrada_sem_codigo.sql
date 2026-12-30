-- Decisão do dono: entrar sem código. Cada aparelho recebe uma sessão anônima própria, e o
-- link do evento é o que dá acesso. E-mail, senha e celular não abrem dados, mesmo que
-- alguém os ligue no painel do Supabase por engano.
create or replace function privado.usuario() returns uuid
language sql stable set search_path = '' as $$
  select case when auth.jwt() -> 'is_anonymous' = 'true'::jsonb then auth.uid() end
$$;

create or replace function privado.exigir_usuario() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := privado.usuario();
begin
  if v is null then raise exception 'Entre primeiro.' using errcode = 'RA001'; end if;
  return v;
end $$;
