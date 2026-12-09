-- Rodar no editor SQL do Supabase (cópia da migração supabase/migrations/20261210010000_album_com_foto.sql).
-- Faz o Álbum de talentos mostrar a foto de perfil. Pode rodar mais de uma vez.

-- Álbum de talentos com a foto de perfil (decisão de 9/12/2026: a foto é vista
-- por toda a empresa). Só acrescenta foto_path ao retorno; o resto não muda.
-- Dados fictícios (ADR 0007).

drop function if exists public.album_da_empresa();

create function public.album_da_empresa()
returns table (pessoa_id uuid, nome text, cargo text, conquistas jsonb, guardada boolean, foto_path text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nome, c.nome, public.conquistas_da_pessoa(p.id),
    exists (select 1 from public.figurinhas_guardadas g where g.lider_id = public.pessoa_atual() and g.pessoa_id = p.id),
    p.foto_path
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
