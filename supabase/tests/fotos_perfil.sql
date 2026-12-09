-- Testes da foto de perfil: visível para toda a empresa (decisão de 9/12),
-- gravada só pela própria pessoa no caminho fixo {empresa}/{pessoa}.webp.
-- Um caso permitido e um negado em cada regra.
-- Roda depois da migração 20261210000000 e desfaz tudo no fim (rollback).
-- Resultado esperado: todas as linhas com ok = true.

begin;

insert into public.empresas (id, nome) values ('d3000000-0000-0000-0000-0000000000f1', 'Outra Empresa Teste');
insert into auth.users (id, email, aud, role) values
 ('a3000000-0000-0000-0000-00000000000a','teste-foto-ana@exemplo.invalid','authenticated','authenticated'),
 ('a3000000-0000-0000-0000-00000000000b','teste-foto-bia@exemplo.invalid','authenticated','authenticated'),
 ('a3000000-0000-0000-0000-00000000000c','teste-foto-fora@exemplo.invalid','authenticated','authenticated');
with e as (select id from public.empresas where id <> 'd3000000-0000-0000-0000-0000000000f1' limit 1)
insert into public.pessoas (id, empresa_id, auth_user_id, nome, email) values
 ('b3000000-0000-0000-0000-00000000000a', (select id from e), 'a3000000-0000-0000-0000-00000000000a', 'Ana Foto', 'teste-foto-ana@exemplo.invalid'),
 ('b3000000-0000-0000-0000-00000000000b', (select id from e), 'a3000000-0000-0000-0000-00000000000b', 'Bia Foto', 'teste-foto-bia@exemplo.invalid'),
 ('b3000000-0000-0000-0000-00000000000c', 'd3000000-0000-0000-0000-0000000000f1', 'a3000000-0000-0000-0000-00000000000c', 'Fora Foto', 'teste-foto-fora@exemplo.invalid');

create temp table resultado (caso text, esperado boolean, obtido boolean);
grant all on resultado to authenticated;
create temp table tentativa (caso text, permitido boolean);
grant all on tentativa to authenticated;

insert into resultado values
 ('o bucket fotos-perfil existe e é privado', true, exists (select 1 from storage.buckets where id = 'fotos-perfil' and not public));

set local role authenticated;

-- Ana grava a própria foto e marca na pessoa.
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$
begin
  insert into storage.objects (bucket_id, name) values ('fotos-perfil', public.empresa_atual() || '/' || public.pessoa_atual() || '.webp');
  insert into tentativa values ('própria', true);
exception when others then
  insert into tentativa values ('própria', false);
end $$;
insert into resultado values ('a pessoa grava a própria foto', true, (select permitido from tentativa where caso = 'própria'));

do $$
begin
  insert into storage.objects (bucket_id, name) values ('fotos-perfil', public.empresa_atual() || '/b3000000-0000-0000-0000-00000000000b.webp');
  insert into tentativa values ('de outra', true);
exception when others then
  insert into tentativa values ('de outra', false);
end $$;
insert into resultado values ('a pessoa não grava a foto de outra', false, (select permitido from tentativa where caso = 'de outra'));

select public.definir_minha_foto(true);
insert into resultado values
 ('definir_minha_foto grava o caminho fixo', true,
   (select foto_path = empresa_id || '/' || id || '.webp' from public.pessoas where id = 'b3000000-0000-0000-0000-00000000000a')),
 ('minha_sessao devolve a foto', true, (public.minha_sessao() -> 'pessoa' ->> 'foto_path') like '%/b3000000-0000-0000-0000-00000000000a.webp');

-- Bia, da mesma empresa: vê a foto da Ana.
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
insert into resultado values
 ('colega da mesma empresa vê a foto', true, exists (select 1 from storage.objects where bucket_id = 'fotos-perfil' and name like '%/b3000000-0000-0000-0000-00000000000a.webp'));

-- Pessoa de outra empresa: não vê.
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
insert into resultado values
 ('pessoa de outra empresa não vê a foto', false, exists (select 1 from storage.objects where bucket_id = 'fotos-perfil' and name like '%/b3000000-0000-0000-0000-00000000000a.webp'));

-- Ana remove a foto: o caminho volta a nulo.
select set_config('request.jwt.claims', '{"sub":"a3000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select public.definir_minha_foto(false);
insert into resultado values
 ('remover a foto limpa o caminho', true, (select foto_path is null from public.pessoas where id = 'b3000000-0000-0000-0000-00000000000a'));

reset role;
select caso, esperado, obtido, esperado = obtido as ok from resultado;

rollback;
