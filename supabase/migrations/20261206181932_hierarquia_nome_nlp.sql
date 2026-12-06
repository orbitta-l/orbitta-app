-- Complemento de 20261206181910: o nome desta competência ainda passava de 4 palavras.

update public.catalogo_base
set competencia = 'Processamento de Linguagem Natural'
where competencia = 'Processamento de Linguagem Natural (NLP)';

update public.competencias co
set nome = 'Processamento de Linguagem Natural'
where lower(co.nome) = lower('Processamento de Linguagem Natural (NLP)')
  and not exists (
    select 1 from public.competencias outra
    where outra.empresa_id = co.empresa_id and lower(outra.nome) = lower('Processamento de Linguagem Natural')
  );
