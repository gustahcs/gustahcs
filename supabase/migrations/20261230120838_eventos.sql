-- Racha: eventos, convidados, itens, lançamentos e conversa.
--
-- Acesso: tudo fechado por padrão. O navegador só LÊ tabelas, e só de eventos em que a
-- pessoa participa (RLS). Toda ESCRITA passa pelas funções deste arquivo, que conferem
-- quem está pedindo. Dinheiro é sempre inteiro em centavos.

create schema privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

-- Nada que for criado depois nasce aberto.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- Tabelas -------------------------------------------------------------------------------

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (nome = btrim(nome) and char_length(nome) between 1 and 30),
  criado_em timestamptz not null default clock_timestamp()
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  -- 128 bits aleatórios: o link é o que dá direito a pedir entrada.
  codigo text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  organizador_id uuid not null references auth.users (id) on delete cascade,
  nome text not null check (nome = btrim(nome) and char_length(nome) between 1 and 60),
  quando text not null default '' check (char_length(quando) <= 60),
  onde text not null default '' check (char_length(onde) <= 100),
  valor_por_pessoa integer check (valor_por_pessoa between 1 and 99999999),
  modo text not null default 'ambos' check (modo in ('ambos', 'pix', 'compra')),
  tipo_chave text not null default 'celular' check (tipo_chave in ('celular', 'email', 'cpf', 'aleatoria')),
  chave_pix text not null default '' check (chave_pix ~ '^[!-~]{0,77}$'),
  criado_em timestamptz not null default clock_timestamp()
);
create index on public.eventos (organizador_id);

create table public.convidados (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  usuario_id uuid references auth.users (id) on delete set null,
  nome text not null check (nome = btrim(nome) and char_length(nome) between 1 and 30),
  isento boolean not null default false,
  organiza boolean not null default false,
  criado_em timestamptz not null default clock_timestamp(),
  unique (evento_id, usuario_id),
  unique (evento_id, id)
);
create unique index on public.convidados (evento_id, lower(nome));
create unique index on public.convidados (evento_id) where organiza;
create index on public.convidados (usuario_id);

-- As chaves compostas impedem ligar algo de um evento a alguém de outro.
create table public.itens (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  nome text not null check (nome = btrim(nome) and char_length(nome) between 1 and 60),
  convidado_id uuid,
  feito boolean not null default false,
  criado_em timestamptz not null default clock_timestamp(),
  foreign key (evento_id, convidado_id) references public.convidados (evento_id, id)
    on delete set null (convidado_id)
);
create index on public.itens (evento_id, convidado_id);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  tipo text not null check (tipo in ('compra', 'pix', 'devolucao')),
  convidado_id uuid not null,
  descricao text not null check (char_length(descricao) between 1 and 60),
  valor integer not null check (valor between 1 and 99999999),
  -- Item que a compra marcou como feito, para desfazer.
  item_id uuid references public.itens (id) on delete set null,
  item_convidado_antes uuid,
  criado_em timestamptz not null default clock_timestamp(),
  foreign key (evento_id, convidado_id) references public.convidados (evento_id, id)
);
create index on public.lancamentos (evento_id, convidado_id);
create index on public.lancamentos (item_id);

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  convidado_id uuid,
  do_assistente boolean not null default false,
  texto text not null check (char_length(texto) between 1 and 1000),
  lancamento_id uuid references public.lancamentos (id) on delete set null,
  rotulo text,
  valor integer,
  desfeita boolean not null default false,
  criado_em timestamptz not null default clock_timestamp(),
  foreign key (evento_id, convidado_id) references public.convidados (evento_id, id)
    on delete set null (convidado_id)
);
create index on public.mensagens (evento_id, criado_em);
create index on public.mensagens (evento_id, convidado_id);
create index on public.mensagens (lancamento_id);

-- Tentativas de abrir links, para barrar quem fica adivinhando.
create table privado.tentativas (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  em timestamptz not null default clock_timestamp()
);
create index on privado.tentativas (usuario_id, em);
alter table privado.tentativas enable row level security;

-- Quem está pedindo -----------------------------------------------------------------------

-- Só vale sessão aberta com código enviado ao celular. Senha, e-mail ou conta anônima não
-- servem, mesmo que alguém os ligue no painel do Supabase por engano.
create function privado.usuario() returns uuid
language sql stable set search_path = '' as $$
  select case
    when coalesce(auth.jwt() ->> 'phone', '') <> ''
      and jsonb_path_exists(coalesce(auth.jwt() -> 'amr', '[]'), '$[*] ? (@.method == "otp")')
    then auth.uid()
  end
$$;

create function privado.exigir_usuario() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := privado.usuario();
begin
  if v is null then raise exception 'Entre com seu celular.' using errcode = 'RA001'; end if;
  return v;
end $$;

create function privado.participa(p_evento uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.convidados
    where evento_id = p_evento and usuario_id = (select privado.usuario())
  )
$$;

-- Convidado que corresponde a quem está pedindo. Falha igual se o evento não existe.
create function privado.exigir_participante(p_evento uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  select id into v from public.convidados
  where evento_id = p_evento and usuario_id = privado.exigir_usuario();
  if v is null then raise exception 'Você não participa deste evento.' using errcode = 'RA001'; end if;
  return v;
end $$;

-- Trava a linha do evento: as mudanças do organizador acontecem uma por vez.
create function privado.exigir_organizador(p_evento uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.eventos
  where id = p_evento and organizador_id = privado.exigir_usuario() for update;
  if not found then
    raise exception 'Só quem organiza pode fazer isso.' using errcode = 'RA001';
  end if;
end $$;

-- Leitura -----------------------------------------------------------------------------------

alter table public.perfis enable row level security;
alter table public.eventos enable row level security;
alter table public.convidados enable row level security;
alter table public.itens enable row level security;
alter table public.lancamentos enable row level security;
alter table public.mensagens enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.perfis, public.itens, public.lancamentos, public.mensagens to authenticated;
-- Os ids de usuário ficam de fora: ligariam a mesma pessoa entre eventos.
grant select (id, codigo, nome, quando, onde, valor_por_pessoa, modo, tipo_chave, chave_pix, criado_em)
  on public.eventos to authenticated;
grant select (id, evento_id, nome, isento, organiza, criado_em) on public.convidados to authenticated;

create policy "lê o próprio perfil" on public.perfis for select to authenticated
  using (id = (select privado.usuario()));
create policy "participante lê" on public.eventos for select to authenticated
  using (privado.participa(id));
create policy "participante lê" on public.convidados for select to authenticated
  using (privado.participa(evento_id));
create policy "participante lê" on public.itens for select to authenticated
  using (privado.participa(evento_id));
create policy "participante lê" on public.lancamentos for select to authenticated
  using (privado.participa(evento_id));
create policy "participante lê" on public.mensagens for select to authenticated
  using (privado.participa(evento_id));

-- Quem sou eu em cada evento, já que usuario_id não é legível.
create function public.meus_convites() returns table (evento_id uuid, convidado_id uuid)
language sql stable security definer set search_path = '' as $$
  select c.evento_id, c.id from public.convidados c where c.usuario_id = privado.usuario()
$$;

-- Entrada ----------------------------------------------------------------------------------

create function public.salvar_nome(p_nome text) returns void
language sql security definer set search_path = '' as $$
  insert into public.perfis (id, nome) values (privado.exigir_usuario(), btrim(p_nome))
  on conflict (id) do update set nome = excluded.nome
$$;

create function privado.contar_tentativa(p_usuario uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from privado.tentativas where em < now() - interval '1 hour';
  if (select count(*) from privado.tentativas where usuario_id = p_usuario) >= 60 then
    raise exception 'Muitas tentativas. Espere um pouco.' using errcode = 'RA001';
  end if;
  insert into privado.tentativas (usuario_id) values (p_usuario);
end $$;

-- O mínimo para alguém com o link se identificar: nome do evento e nomes ainda livres.
create function public.ver_convite(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_evento public.eventos;
begin
  perform privado.contar_tentativa(privado.exigir_usuario());
  select * into v_evento from public.eventos where codigo = p_codigo;
  if not found then return null; end if;
  return jsonb_build_object(
    'nome', v_evento.nome,
    'livres', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'nome', nome) order by criado_em, id)
      from public.convidados where evento_id = v_evento.id and usuario_id is null
    ), '[]')
  );
end $$;

create function public.entrar_no_evento(p_codigo text, p_convidado uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := privado.exigir_usuario();
  v_evento uuid;
  v_base text;
  v_nome text;
  v_n integer := 1;
begin
  perform privado.contar_tentativa(v_usuario);
  select id into v_evento from public.eventos where codigo = p_codigo for update;
  if not found then raise exception 'Esse link não vale mais.' using errcode = 'RA001'; end if;
  if exists (select 1 from public.convidados where evento_id = v_evento and usuario_id = v_usuario) then
    return;
  end if;

  if p_convidado is not null then
    update public.convidados set usuario_id = v_usuario
    where id = p_convidado and evento_id = v_evento and usuario_id is null
    returning nome into v_nome;
    if not found then
      raise exception 'Alguém já entrou com esse nome.' using errcode = 'RA001';
    end if;
  else
    v_base := btrim(coalesce(nullif(btrim(p_nome), ''), (select nome from public.perfis where id = v_usuario)));
    if coalesce(char_length(v_base), 0) not between 1 and 30 then
      raise exception 'Diga seu nome.' using errcode = 'RA001';
    end if;
    if (select count(*) from public.convidados where evento_id = v_evento) >= 100 then
      raise exception 'O limite é de 100 pessoas por evento.' using errcode = 'RA001';
    end if;
    v_nome := v_base;
    while exists (select 1 from public.convidados where evento_id = v_evento and lower(nome) = lower(v_nome)) loop
      v_n := v_n + 1;
      v_nome := btrim(left(v_base, 26)) || ' ' || v_n;
    end loop;
    insert into public.convidados (evento_id, usuario_id, nome) values (v_evento, v_usuario, v_nome);
  end if;
  insert into public.perfis (id, nome) values (v_usuario, coalesce(v_base, v_nome)) on conflict (id) do nothing;
  insert into public.mensagens (evento_id, do_assistente, texto) values (v_evento, true, v_nome || ' entrou no evento.');
end $$;

-- Organizador --------------------------------------------------------------------------------

-- p_convidados: nomes, sem o organizador. p_itens: [{nome, quem}], quem = null, '' (organizador) ou nome.
create function public.criar_evento(
  p_nome text, p_quando text, p_onde text, p_valor integer, p_modo text,
  p_tipo_chave text, p_chave_pix text, p_convidados text[], p_itens jsonb
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := privado.exigir_usuario();
  v_meu_nome text;
  v_evento uuid;
  v_eu uuid;
  v_codigo text;
begin
  select nome into v_meu_nome from public.perfis where id = v_usuario for update;
  if not found then raise exception 'Diga seu nome antes.' using errcode = 'RA001'; end if;
  if (select count(*) from public.eventos where organizador_id = v_usuario and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já criou muitos eventos hoje.' using errcode = 'RA001';
  end if;
  if coalesce(cardinality(p_convidados), 0) > 99 or jsonb_array_length(coalesce(p_itens, '[]')) > 200 then
    raise exception 'Pessoas ou itens demais.' using errcode = 'RA001';
  end if;

  insert into public.eventos (organizador_id, nome, quando, onde, valor_por_pessoa, modo, tipo_chave, chave_pix)
  values (v_usuario, btrim(p_nome), p_quando, p_onde, p_valor, p_modo, p_tipo_chave, p_chave_pix)
  returning id, codigo into v_evento, v_codigo;
  insert into public.convidados (evento_id, usuario_id, nome, organiza) values (v_evento, v_usuario, v_meu_nome, true)
  returning id into v_eu;
  insert into public.convidados (evento_id, nome)
  select v_evento, n from unnest(p_convidados) with ordinality t (n, ordem) order by ordem;
  insert into public.itens (evento_id, nome, convidado_id)
  select v_evento, i ->> 'nome',
    case when i ->> 'quem' = '' then v_eu
      else (select id from public.convidados where evento_id = v_evento and nome = i ->> 'quem') end
  from jsonb_array_elements(coalesce(p_itens, '[]')) with ordinality t (i, ordem) order by ordem;
  return v_codigo;
end $$;

create function public.editar_evento(
  p_evento uuid, p_nome text, p_quando text, p_onde text, p_valor integer, p_modo text,
  p_tipo_chave text, p_chave_pix text
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_antes text;
begin
  perform privado.exigir_organizador(p_evento);
  select chave_pix into v_antes from public.eventos where id = p_evento;
  update public.eventos set nome = btrim(p_nome), quando = p_quando, onde = p_onde,
    valor_por_pessoa = p_valor, modo = p_modo, tipo_chave = p_tipo_chave, chave_pix = p_chave_pix
  where id = p_evento;
  -- Contra golpe: ninguém troca o destino do dinheiro em silêncio.
  if v_antes is distinct from p_chave_pix and v_antes <> '' then
    insert into public.mensagens (evento_id, do_assistente, texto)
    values (p_evento, true, 'A chave Pix do evento mudou. Confirme com quem organiza antes de pagar.');
  end if;
end $$;

create function public.trocar_link(p_evento uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform privado.exigir_organizador(p_evento);
  update public.eventos set codigo = encode(extensions.gen_random_bytes(16), 'hex')
  where id = p_evento returning codigo into v;
  return v;
end $$;

create function public.apagar_evento(p_evento uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  delete from public.lancamentos where evento_id = p_evento;
  delete from public.eventos where id = p_evento;
end $$;

create function public.adicionar_item(p_evento uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  if (select count(*) from public.itens where evento_id = p_evento) >= 200 then
    raise exception 'O limite é de 200 itens por evento.' using errcode = 'RA001';
  end if;
  insert into public.itens (evento_id, nome) values (p_evento, btrim(p_nome));
end $$;

create function public.apagar_item(p_evento uuid, p_item uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  delete from public.itens where id = p_item and evento_id = p_evento;
end $$;

create function public.adicionar_convidado(p_evento uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  if (select count(*) from public.convidados where evento_id = p_evento) >= 100 then
    raise exception 'O limite é de 100 pessoas por evento.' using errcode = 'RA001';
  end if;
  insert into public.convidados (evento_id, nome) values (p_evento, btrim(p_nome));
exception when unique_violation then
  raise exception 'Já tem alguém com esse nome.' using errcode = 'RA001';
end $$;

create function public.isentar_convidado(p_evento uuid, p_convidado uuid, p_isento boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  update public.convidados set isento = p_isento where id = p_convidado and evento_id = p_evento;
end $$;

create function public.tirar_convidado(p_evento uuid, p_convidado uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_organizador(p_evento);
  delete from public.convidados
  where id = p_convidado and evento_id = p_evento and not organiza;
exception when foreign_key_violation then
  raise exception 'Essa pessoa tem gastos anotados. Apague os gastos antes.' using errcode = 'RA001';
end $$;

-- Participantes ------------------------------------------------------------------------------

create function public.marcar_item(p_evento uuid, p_item uuid, p_feito boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_participante(p_evento);
  update public.itens set feito = p_feito where id = p_item and evento_id = p_evento;
end $$;

create function public.atribuir_item(p_evento uuid, p_item uuid, p_convidado uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_participante(p_evento);
  update public.itens set convidado_id = p_convidado where id = p_item and evento_id = p_evento;
end $$;

-- Grava a mensagem e, se houver valor, o lançamento. É sempre em nome de quem pede.
create function public.anotar(
  p_evento uuid, p_texto text, p_tipo text, p_descricao text, p_valor integer, p_item uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := privado.exigir_participante(p_evento);
  v_nome text;
  v_lancamento uuid;
  v_item public.itens;
begin
  -- A trava faz o limite valer também para pedidos simultâneos.
  select nome into v_nome from public.convidados where id = v_eu for no key update;
  if (select count(*) from public.mensagens where evento_id = p_evento and convidado_id = v_eu
      and not do_assistente and criado_em > now() - interval '1 minute') >= 20 then
    raise exception 'Muitas mensagens seguidas. Espere um minuto.' using errcode = 'RA001';
  end if;
  insert into public.mensagens (evento_id, convidado_id, texto) values (p_evento, v_eu, btrim(p_texto));

  if p_tipo is null then
    insert into public.mensagens (evento_id, convidado_id, do_assistente, texto)
    values (p_evento, v_eu, true, 'Me diga o que foi e quanto deu. Por exemplo: comprei a carne, deu 120.');
    return;
  end if;
  if p_tipo not in ('compra', 'pix') then
    raise exception 'Registro inválido.' using errcode = 'RA001';
  end if;

  if p_tipo = 'compra' then
    select * into v_item from public.itens
    where id = p_item and evento_id = p_evento and not feito for update;
  end if;
  insert into public.lancamentos (evento_id, tipo, convidado_id, descricao, valor, item_id, item_convidado_antes)
  values (p_evento, p_tipo, v_eu, case p_tipo when 'pix' then 'Pix' else btrim(p_descricao) end,
    p_valor, v_item.id, v_item.convidado_id)
  returning id into v_lancamento;
  update public.itens set feito = true, convidado_id = coalesce(convidado_id, v_eu) where id = v_item.id;
  insert into public.mensagens (evento_id, convidado_id, do_assistente, texto, lancamento_id, rotulo, valor)
  select p_evento, v_eu, true, case p_tipo when 'pix' then 'Anotei seu Pix.' else 'Anotei.' end,
    l.id, l.descricao || ' (' || v_nome || ')', l.valor
  from public.lancamentos l where l.id = v_lancamento;
end $$;

-- "Já mandei" e "Devolvi". O valor chega calculado pelo servidor.
create function public.acertar(p_evento uuid, p_convidado uuid, p_tipo text, p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_eu uuid := privado.exigir_participante(p_evento);
begin
  if p_tipo = 'devolucao' then
    perform privado.exigir_organizador(p_evento);
  elsif p_tipo is distinct from 'pix' or p_convidado is distinct from v_eu then
    raise exception 'Você só pode avisar do seu próprio Pix.' using errcode = 'RA001';
  end if;
  perform 1 from public.convidados where id = v_eu for no key update;
  if (select count(*) from public.lancamentos where evento_id = p_evento and convidado_id = p_convidado
      and criado_em > now() - interval '1 minute') >= 20 then
    raise exception 'Muitos registros seguidos. Espere um minuto.' using errcode = 'RA001';
  end if;
  insert into public.lancamentos (evento_id, tipo, convidado_id, descricao, valor)
  values (p_evento, p_tipo, p_convidado, case p_tipo when 'pix' then 'Pix' else 'Devolução' end, p_valor);
end $$;

-- Apaga um lançamento e desfaz o que ele mudou. Só quem lançou ou quem organiza.
create function public.apagar_lancamento(p_evento uuid, p_lancamento uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := privado.exigir_participante(p_evento);
  v public.lancamentos;
begin
  select * into v from public.lancamentos where id = p_lancamento and evento_id = p_evento for update;
  if not found then return; end if;
  if v.convidado_id <> v_eu then perform privado.exigir_organizador(p_evento); end if;
  update public.itens set feito = false,
    convidado_id = (select id from public.convidados where id = v.item_convidado_antes and evento_id = p_evento)
  where id = v.item_id;
  update public.mensagens set desfeita = true where lancamento_id = v.id;
  delete from public.lancamentos where id = v.id;
end $$;

-- Tempo real --------------------------------------------------------------------------------

-- Avisa só que algo mudou, sem dados. Cada aparelho relê o que tem direito de ver.
create function privado.avisar_mudanca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if tg_table_name = 'eventos' then v := coalesce(new.id, old.id);
  else v := coalesce(new.evento_id, old.evento_id); end if;
  perform realtime.send('{}'::jsonb, 'mudou', 'evento:' || v, true);
  return null;
end $$;

create trigger avisar after update or delete on public.eventos
  for each row execute function privado.avisar_mudanca();
create trigger avisar after insert or update or delete on public.convidados
  for each row execute function privado.avisar_mudanca();
create trigger avisar after insert or update or delete on public.itens
  for each row execute function privado.avisar_mudanca();
create trigger avisar after insert or delete on public.lancamentos
  for each row execute function privado.avisar_mudanca();
create trigger avisar after insert or update on public.mensagens
  for each row execute function privado.avisar_mudanca();

-- Só leitura, e só do canal de um evento próprio. Sem política de escrita, ninguém publica.
create policy "participante ouve o evento" on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and case when (select realtime.topic()) ~ '^evento:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      then privado.participa(substr((select realtime.topic()), 8)::uuid) else false end
  );

-- Permissões das funções -------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.usuario(), privado.participa(uuid) to authenticated;
grant execute on function
  public.meus_convites(), public.salvar_nome(text),
  public.ver_convite(text), public.entrar_no_evento(text, uuid, text),
  public.criar_evento(text, text, text, integer, text, text, text, text[], jsonb),
  public.editar_evento(uuid, text, text, text, integer, text, text, text),
  public.trocar_link(uuid), public.apagar_evento(uuid),
  public.adicionar_item(uuid, text), public.apagar_item(uuid, uuid),
  public.adicionar_convidado(uuid, text), public.isentar_convidado(uuid, uuid, boolean),
  public.tirar_convidado(uuid, uuid), public.marcar_item(uuid, uuid, boolean),
  public.atribuir_item(uuid, uuid, uuid), public.anotar(uuid, text, text, text, integer, uuid),
  public.acertar(uuid, uuid, text, integer), public.apagar_lancamento(uuid, uuid)
to authenticated;
