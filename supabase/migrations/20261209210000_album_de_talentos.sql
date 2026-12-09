-- Álbum de talentos (RF29, RF30; regra 25). A figurinha e o card de
-- habilidades mostram só conquistas: competências comprovadas no trabalho
-- (força 3 ou mais, sem autoavaliação), etapas comprovadas e desafios
-- superados. Nunca maturidade, prontidão, dificuldade ou desafio aberto.
-- Líderes de outros times não leem esses dados pelo RLS; por isso o álbum sai
-- de funções que devolvem só as conquistas. Quem sai da busca não aparece.

alter table public.pessoas add column fora_da_busca boolean not null default false;

create table public.figurinhas_guardadas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  lider_id uuid not null references public.pessoas (id) on delete cascade,
  pessoa_id uuid not null references public.pessoas (id) on delete cascade,
  criado_em timestamptz not null default now(),
  unique (lider_id, pessoa_id)
);

create index figurinhas_guardadas_pessoa_idx on public.figurinhas_guardadas (pessoa_id);
create index figurinhas_guardadas_empresa_idx on public.figurinhas_guardadas (empresa_id);

alter table public.figurinhas_guardadas enable row level security;
create policy figurinhas_do_lider on public.figurinhas_guardadas for select to authenticated
  using (lider_id = (select public.pessoa_atual()));
grant select on public.figurinhas_guardadas to authenticated;

-- Conquistas de uma pessoa: competências comprovadas (com categoria), etapas
-- comprovadas e desafios superados. Só conquistas (regra 25).
create function public.conquistas_da_pessoa(p_pessoa uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'competencias', coalesce((
      select jsonb_agg(jsonb_build_object('nome', x.nome, 'categoria', x.categoria, 'especializacao', x.especializacao) order by x.forca desc, x.nome)
      from (
        select c.nome, cat.nome as categoria, esp.nome as especializacao, sum(e.forca) as forca
        from public.evidencias e
        join public.competencias c on c.id = e.competencia_id
        left join public.especializacoes esp on esp.id = c.especializacao_id
        left join public.categorias cat on cat.id = esp.categoria_id
        where e.pessoa_id = p_pessoa and e.tipo <> 'autoavaliacao'
        group by c.id, c.nome, cat.nome, esp.nome
        having sum(e.forca) >= 3
      ) x
    ), '[]'::jsonb),
    'etapas', coalesce((
      select jsonb_agg(distinct et.tecnologia) from public.etapas et where et.pessoa_id = p_pessoa and et.status = 'comprovada'
    ), '[]'::jsonb),
    'desafios_superados', coalesce((
      select jsonb_agg(distinct b.tecnologia) from public.barreiras b where b.pessoa_id = p_pessoa and b.escopo = 'individual' and b.status = 'superada'
    ), '[]'::jsonb)
  )
$$;

revoke execute on function public.conquistas_da_pessoa(uuid) from public, anon, authenticated;

-- Figurinhas da empresa, para líderes: liderados que não saíram da busca, em
-- ordem alfabética, com cargo e conquistas. Nada de nível ou prontidão.
create function public.album_da_empresa()
returns table (pessoa_id uuid, nome text, cargo text, conquistas jsonb, guardada boolean)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, c.nome, public.conquistas_da_pessoa(p.id),
    exists (select 1 from public.figurinhas_guardadas g where g.lider_id = public.pessoa_atual() and g.pessoa_id = p.id)
  from public.pessoas p
  join public.perfis pf on pf.pessoa_id = p.id and pf.perfil = 'liderado'
  left join public.cargos c on c.id = p.cargo_id
  where p.empresa_id = public.empresa_atual()
    and public.tenho_perfil('lider')
    and not p.fora_da_busca
  order by p.nome
$$;

revoke execute on function public.album_da_empresa() from public, anon;
grant execute on function public.album_da_empresa() to authenticated;

-- Abrir a figurinha: o liderado é avisado (uma vez por dia por líder).
create function public.ver_figurinha(p_pessoa uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_lider text;
begin
  if not public.tenho_perfil('lider') then
    raise exception 'Só líderes abrem o álbum.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.pessoas where id = p_pessoa and empresa_id = public.empresa_atual() and not fora_da_busca) then
    raise exception 'Figurinha não encontrada.' using errcode = 'P0002';
  end if;
  select nome into v_lider from public.pessoas where id = public.pessoa_atual();
  perform public.notificar(p_pessoa, 'figurinha_vista', 'Viram a sua figurinha',
    v_lider || ' abriu a sua figurinha no álbum de talentos.', '/liderado',
    'vista-' || public.pessoa_atual() || '-' || current_date);
end
$$;

-- Guardar (ou tirar) a figurinha; guardar avisa o liderado.
create function public.guardar_figurinha(p_pessoa uuid, p_guardar boolean default true)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_lider text;
begin
  if not public.tenho_perfil('lider') then
    raise exception 'Só líderes guardam figurinhas.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.pessoas where id = p_pessoa and empresa_id = public.empresa_atual() and not fora_da_busca) then
    raise exception 'Figurinha não encontrada.' using errcode = 'P0002';
  end if;
  if not p_guardar then
    delete from public.figurinhas_guardadas where lider_id = public.pessoa_atual() and pessoa_id = p_pessoa;
    return;
  end if;
  insert into public.figurinhas_guardadas (empresa_id, lider_id, pessoa_id)
    values (public.empresa_atual(), public.pessoa_atual(), p_pessoa)
    on conflict (lider_id, pessoa_id) do nothing;
  if found then
    select nome into v_lider from public.pessoas where id = public.pessoa_atual();
    perform public.notificar(p_pessoa, 'figurinha_guardada', 'Guardaram a sua figurinha',
      v_lider || ' guardou a sua figurinha no álbum de talentos.', '/liderado',
      'guardada-' || public.pessoa_atual());
  end if;
end
$$;

revoke execute on function public.ver_figurinha(uuid) from public, anon;
revoke execute on function public.guardar_figurinha(uuid, boolean) from public, anon;
grant execute on function public.ver_figurinha(uuid) to authenticated;
grant execute on function public.guardar_figurinha(uuid, boolean) to authenticated;
