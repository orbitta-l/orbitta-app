-- Foto de perfil (decisão de 9/12/2026): visível para toda a empresa, gravada só
-- pela própria pessoa. O arquivo fica no bucket privado fotos-perfil, no caminho
-- fixo {empresa_id}/{pessoa_id}.webp; o navegador nunca escolhe o caminho.
-- Dados fictícios (ADR 0007).

alter table public.pessoas add column if not exists foto_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-perfil', 'fotos-perfil', false, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Leitura: qualquer pessoa logada da mesma empresa (a pasta é o id da empresa).
create policy fotos_perfil_leitura on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos-perfil' and (storage.foldername(name))[1] = public.empresa_atual()::text);

-- Escrita, troca e remoção: só o próprio arquivo.
create policy fotos_perfil_gravar on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos-perfil' and name = public.empresa_atual()::text || '/' || public.pessoa_atual()::text || '.webp');

create policy fotos_perfil_trocar on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos-perfil' and name = public.empresa_atual()::text || '/' || public.pessoa_atual()::text || '.webp')
  with check (bucket_id = 'fotos-perfil' and name = public.empresa_atual()::text || '/' || public.pessoa_atual()::text || '.webp');

create policy fotos_perfil_remover on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos-perfil' and name = public.empresa_atual()::text || '/' || public.pessoa_atual()::text || '.webp');

-- Marca (ou desmarca) a foto da própria pessoa, sempre no caminho fixo.
create or replace function public.definir_minha_foto(p_tem_foto boolean)
returns text
language sql
volatile security definer set search_path = ''
as $$
  update public.pessoas
     set foto_path = case when p_tem_foto then empresa_id::text || '/' || id::text || '.webp' end
   where id = public.pessoa_atual()
  returning foto_path;
$$;
revoke execute on function public.definir_minha_foto(boolean) from public, anon;
grant execute on function public.definir_minha_foto(boolean) to authenticated;

-- A sessão passa a trazer o caminho da foto.
create or replace function public.minha_sessao()
returns jsonb
language sql
stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'pessoa', jsonb_build_object(
      'id', p.id,
      'nome', p.nome,
      'email', p.email,
      'vinculo', p.vinculo,
      'cargo_id', p.cargo_id,
      'primeiro_acesso', p.primeiro_acesso,
      'foto_path', p.foto_path
    ),
    'perfis', coalesce(
      (select jsonb_agg(pf.perfil order by pf.perfil) from public.perfis pf where pf.pessoa_id = p.id),
      '[]'::jsonb
    ),
    'empresa', jsonb_build_object('id', e.id, 'nome', e.nome)
  )
  from public.pessoas p
  join public.empresas e on e.id = p.empresa_id
  where p.auth_user_id = auth.uid() and p.saiu_em is null
$$;
