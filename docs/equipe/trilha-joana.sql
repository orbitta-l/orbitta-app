-- Trilha pronta da Joana Souza para a demonstração de 11/12 (dados fictícios,
-- ADR 0007). Montada a partir dos dados dela, com materiais conferidos:
--   - desafio aberto em Node.js (dificuldade 4 em permissões por rota, SCRUM-32);
--   - Autenticação e APIs REST marcadas como ponto de partida na autoavaliação;
--   - bcrypt (SCRUM-27), OpenAPI (SCRUM-41) e Jest (SCRUM-34) já usados em cards;
--   - SMTP (SCRUM-28) fica fora: o que travou foi o fornecedor (barreira externa).
-- Também espalha as datas dos registros dela de setembro a dezembro, para os
-- gráficos do Início mostrarem a evolução.
-- Pode rodar de novo: não duplica conteúdos, etapas nem materiais.
-- Depende da migração 20261209230000_materiais_da_etapa.

begin;

create temp table j on commit drop as
  select p.id as pessoa_id, p.empresa_id, t.id as trilha_id
  from public.pessoas p left join public.trilhas t on t.pessoa_id = p.id
  where p.id = '1dbbd882-86e9-46f7-ae40-d7c4b6ab5a66';

insert into public.trilhas (empresa_id, pessoa_id)
  select empresa_id, pessoa_id from j where trilha_id is null;
update j set trilha_id = (select id from public.trilhas where pessoa_id = j.pessoa_id);

-- 1. Materiais do catálogo da empresa.
create temp table materiais (tecnologia text, passo text, ordem int, tipo text, titulo text, fornecedor text, url text, duracao_min int, foco text, inicio_seg int) on commit drop;
insert into materiais values
 ('Node.js','entender',1,'video','Curso de Node.js: Controlando acesso #60','Victor Lima (Guia do Programador)','https://www.youtube.com/watch?v=DbKwNEBwZwI',12,'Um middleware que confere o papel do usuário antes de a rota rodar. Usa sessão, mas a ideia é a mesma com token.',null),
 ('Node.js','entender',2,'video','How to Authorize User Roles and Permissions','Dave Gray','https://www.youtube.com/watch?v=fUWkVxCv4IQ',15,'Em inglês. Comece em 10:28: verifyJWT com papéis e o middleware verifyRoles.',628),
 ('Node.js','entender',3,'documentacao','Writing middleware for use in Express apps','Express','https://expressjs.com/en/guide/writing-middleware.html',5,'Seção "Configurable middleware": uma função que recebe parâmetros e devolve o middleware, o formato de autorizar(''admin'').',null),
 ('Node.js','entender',4,'documentacao','Authorization Cheat Sheet','OWASP','https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',10,'"Deny by Default" e "Validate the Permissions on Every Request".',null),
 ('Node.js','praticar',1,'exercicio','Testing Node.js APIs with Jest & Supertest','TopicTrick','https://www.topictrick.com/blog/nodejs-testing-jest-supertest',15,'Seção "Testing Protected Routes": 401 sem token, 403 com papel errado, 200 com o papel certo.',null),
 ('Node.js','praticar',2,'documentacao','supertest','ladjs no GitHub','https://github.com/ladjs/supertest',10,'Exemplos com async/await e ".expect(status)" para conferir o código da resposta.',null),
 ('JWT','entender',1,'video','Autenticação JWT no Node.js: Login, bcrypt e Rotas Protegidas','Desvendando o Código','https://www.youtube.com/watch?v=4TLSlavzy84',25,'Projeto completo: senha com bcrypt, rota de login e middleware que protege as rotas.',null),
 ('JWT','entender',2,'artigo','Hash de senha com bcrypt no Node: salvar e comparar','DevClub','https://blog.devclub.com.br/node/hash-de-senha-bcrypt',15,'O custo do bcrypt, por que o hashSync trava a API e por que comparar com bcrypt.compare, nunca com ===.',null),
 ('JWT','entender',3,'documentacao','Password Storage Cheat Sheet','OWASP','https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',10,'Seções "Salting", "Using Work Factors" e "bcrypt" (custo mínimo 10, limite de 72 bytes).',null),
 ('JWT','entender',4,'documentacao','Introduction to JSON Web Tokens','jwt.io','https://jwt.io/introduction',10,'A estrutura do token e o aviso: o payload não é segredo.',null),
 ('JWT','praticar',1,'artigo','Autenticação com JWT no Express: login e rota protegida','DevClub','https://blog.devclub.com.br/node/autenticacao-jwt-node',15,'A rota de login, o middleware que lê Authorization: Bearer, a expiração de 15 minutos e o segredo no .env.',null),
 ('JWT','praticar',2,'exercicio','Depurador de JWT','jwt.io','https://jwt.io/',10,'Cole um token de teste do seu login, veja o payload legível, mude um campo e veja a assinatura falhar. Só tokens e segredos de teste.',null),
 ('OpenAPI','entender',1,'video','O que é SWAGGER: A Documentação da API Rest','Julio de Lima','https://www.youtube.com/watch?v=cOhguRdlr5A',15,'O que é Swagger e OpenAPI e por que documentar uma API REST.',null),
 ('OpenAPI','entender',2,'video','Documentação de APIs com Swagger','LuizTools','https://www.youtube.com/watch?v=JgO8zY8cKVY',25,'Swagger numa API com Node.js e Express.',null),
 ('OpenAPI','entender',3,'documentacao','Structure of an OpenAPI Description','OpenAPI Initiative','https://learn.openapis.org/specification/structure.html',10,'A estrutura mínima: openapi, info, paths e components.',null),
 ('OpenAPI','entender',4,'documentacao','Códigos de status de respostas HTTP','MDN','https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Reference/Status',10,'200, 201, 400, 401, 403 e 404, com atenção à diferença entre 401 e 403.',null),
 ('OpenAPI','praticar',1,'exercicio','Swagger Editor','SmartBear','https://editor.swagger.io/',45,'Escreva o YAML e veja a documentação aparecer ao lado.',null),
 ('OpenAPI','praticar',2,'documentacao','Bearer Authentication','Swagger','https://swagger.io/docs/specification/v3_0/authentication/bearer-authentication/',5,'"Describing Bearer Authentication" e a resposta 401.',null),
 ('OpenAPI','praticar',3,'artigo','swagger-ui-express','scottie1984 no GitHub','https://github.com/scottie1984/swagger-ui-express',5,'"Usage" e como carregar o YAML para servir em /api-docs.',null);

insert into public.conteudos (empresa_id, tecnologia, titulo, fornecedor, url, tipo, trecho, duracao_min)
  select j.empresa_id, m.tecnologia, m.titulo, m.fornecedor, m.url, m.tipo, m.foco, m.duracao_min
  from materiais m cross join j
  where not exists (select 1 from public.conteudos c where c.empresa_id = j.empresa_id and c.url = m.url);

-- 2. Etapas: a de Node.js já existe (desafio); JWT e OpenAPI são novas.
create temp table etapas_joana (tecnologia text, objetivo text, motivo text, passos jsonb) on commit drop;
insert into etapas_joana values
 ('Node.js',
  'Proteger rotas do Express por papel do usuário, com testes',
  'Você marcou dificuldade 4 no card de permissões por rota (SCRUM-32). Esta etapa ataca exatamente esse ponto.',
  jsonb_build_object(
    'entender', $t$Assista ao vídeo do Victor Lima (12 min, em português) para ver um middleware que confere o papel antes da rota. Depois veja o trecho do Dave Gray a partir de 10:28, que faz o mesmo com JWT. Leia a seção "Configurable middleware" do Express e, no guia da OWASP, "Deny by Default". Saia sabendo explicar: autenticação (quem é você, erro 401) e autorização (o que você pode fazer, erro 403), a ordem dos middlewares na rota e por que o papel vem do token validado, nunca do corpo da requisição.$t$,
    'praticar', $t$Num projeto Express pequeno, fora do trabalho, crie o middleware autenticar (lê o token e preenche req.usuario) e o autorizar(...papeis), que responde 403 quando o papel não está na lista. Proteja GET /admin/relatorio com os dois. Você já usou Jest no SCRUM-34: escreva 3 testes com Jest e Supertest. Sem token responde 401, papel liderado responde 403, papel admin responde 200.$t$,
    'aplicar', $t$No card de permissões por rota (SCRUM-32), liste as rotas e o papel que cada uma exige antes de escrever código. Aplique o autorizar nessas rotas, com negado por padrão para o que não estiver na lista, e escreva para cada rota um teste de 403 e um de sucesso.$t$,
    'comprovar', $t$Conclua um card com Node.js, com os testes de autorização passando, e registre em Meus cards com dificuldade até 3. A etapa fecha sozinha.$t$)),
 ('JWT',
  'Login seguro em Node.js: senha com bcrypt e token JWT com expiração',
  'Na autoavaliação você marcou Autenticação como ponto de partida, e já usou bcrypt no SCRUM-27. Esta etapa completa o fluxo de login.',
  jsonb_build_object(
    'entender', $t$Você já usou bcrypt no SCRUM-27; agora o foco é o porquê de cada escolha. Assista ao vídeo do Desvendando o Código e leia no artigo da DevClub as partes sobre o custo do bcrypt, o hashSync e o bcrypt.compare. Complete com a seção "bcrypt" da OWASP e a estrutura do token no jwt.io. Saia sabendo explicar: por que hash e não criptografia, o que o custo faz, por que o payload do JWT não é segredo e para que serve a expiração.$t$,
    'praticar', $t$Monte uma API pequena com dados fictícios. POST /registro guarda só o hash (bcrypt.hash com custo 12). POST /login confere com bcrypt.compare, nunca com ===, e responde a mesma mensagem genérica nos dois erros. O login emite um JWT com expiração de 15 minutos e o segredo em variável de ambiente. Crie o middleware que lê Authorization: Bearer e chama jwt.verify com algorithms: ['HS256']. Cole um token de teste no jwt.io, mude um campo e veja a assinatura falhar.$t$,
    'aplicar', $t$Escolha um card do time que toque em cadastro, login ou rota protegida e revise o fluxo com esta lista: custo do bcrypt 10 ou mais, comparação pelo bcrypt, mensagem de erro genérica, segredo em variável de ambiente, token com expiração curta e nada sensível no payload.$t$,
    'comprovar', $t$Conclua um card com JWT na API do time e registre em Meus cards com dificuldade até 3. A etapa fecha sozinha.$t$)),
 ('OpenAPI',
  'Documentar a API do time com OpenAPI: status codes certos e autenticação bearer',
  'Na autoavaliação você marcou APIs REST como ponto de partida, e já mexeu com OpenAPI no SCRUM-41. Esta etapa organiza o que você viu.',
  jsonb_build_object(
    'entender', $t$Assista ao vídeo do Julio de Lima e depois ao do LuizTools, que mostra o Swagger com Node.js e Express. Leia a estrutura mínima de um arquivo OpenAPI (openapi, info, paths e components) e revise no MDN a diferença entre 400, 401, 403 e 404. Saia sabendo dizer em duas frases o que um arquivo OpenAPI descreve e quando usar 401 ou 403.$t$,
    'praticar', $t$No Swagger Editor, escreva a especificação de um recurso usuarios: GET /usuarios (200, 401), GET /usuarios/{id} (200, 401, 403, 404) e POST /usuarios (201, 400, 401), com um schema Usuario reutilizado por $ref e um esquema de segurança bearer com bearerFormat JWT. Sem erros no editor, sirva o arquivo em /api-docs com swagger-ui-express e teste pelo botão Authorize.$t$,
    'aplicar', $t$Num card do time que crie ou altere endpoints, documente os endpoints reais: caminho, parâmetros, corpo, respostas com os status que o código devolve e a segurança. Peça a um colega que chame um endpoint só pela documentação e corrija o que ele precisar perguntar.$t$,
    'comprovar', $t$Conclua um card com OpenAPI e Node.js, com a documentação entregue junto, e registre em Meus cards com dificuldade até 3. A etapa fecha sozinha.$t$));

update public.etapas e
  set objetivo = x.objetivo, motivo = x.motivo, passos = x.passos
  from etapas_joana x, j
  where e.pessoa_id = j.pessoa_id and e.tecnologia = x.tecnologia and e.status <> 'comprovada';

insert into public.etapas (empresa_id, trilha_id, pessoa_id, tecnologia, objetivo, motivo, origem, prioridade, passos)
  select j.empresa_id, j.trilha_id, j.pessoa_id, x.tecnologia, x.objetivo, x.motivo, 'necessidade', 2, x.passos
  from etapas_joana x cross join j
  where x.tecnologia in ('JWT', 'OpenAPI')
    and not exists (select 1 from public.etapas e where e.pessoa_id = j.pessoa_id and e.tecnologia = x.tecnologia);

-- O primeiro material de cada etapa fica também em etapas.conteudo_id (telas antigas).
update public.etapas e
  set conteudo_id = c.id
  from j, materiais m, public.conteudos c
  where e.pessoa_id = j.pessoa_id and e.tecnologia = m.tecnologia and m.passo = 'entender' and m.ordem = 1
    and c.empresa_id = j.empresa_id and c.url = m.url;

-- 3. Materiais por passo.
delete from public.etapa_conteudos where pessoa_id = (select pessoa_id from j);
insert into public.etapa_conteudos (empresa_id, etapa_id, pessoa_id, conteudo_id, passo, ordem, foco, inicio_seg)
  select j.empresa_id, e.id, j.pessoa_id, c.id, m.passo, m.ordem, m.foco, m.inicio_seg
  from materiais m cross join j
  join public.etapas e on e.pessoa_id = j.pessoa_id and e.tecnologia = m.tecnologia
  join public.conteudos c on c.empresa_id = j.empresa_id and c.url = m.url;

-- 4. Datas dos registros e das evidências de card, de setembro a dezembro.
--    SCRUM-32 e SCRUM-28 (dificuldade 4) ficam a menos de 30 dias um do outro,
--    como pede a regra do desafio; depois a dificuldade em Node.js cai para 3.
create temp table datas (chave text, data timestamptz) on commit drop;
insert into datas values
 ('SCRUM-32', '2026-09-22 14:00-03'),
 ('SCRUM-28', '2026-10-14 15:30-03'),
 ('SCRUM-27', '2026-10-30 11:00-03'),
 ('SCRUM-34', '2026-11-12 16:00-03'),
 ('SCRUM-41', '2026-11-26 10:30-03'),
 ('SCRUM-40', '2026-12-07 17:00-03');

update public.registros_card r
  set criado_em = d.data, atualizado_em = d.data
  from public.cards c, datas d, j
  where r.card_id = c.id and c.chave_externa = d.chave and r.pessoa_id = j.pessoa_id;

update public.evidencias e
  set criado_em = d.data
  from datas d, j
  where e.pessoa_id = j.pessoa_id and e.tipo = 'card' and e.descricao like '% no card ' || d.chave;

update public.barreiras b
  set detectada_em = '2026-10-14 15:30-03'
  from j
  where b.pessoa_id = j.pessoa_id and b.tecnologia = 'Node.js' and b.status = 'aberta';

-- Conferência: 3 etapas e 19 materiais.
select e.tecnologia, e.origem, e.status, left(e.motivo, 60) as motivo,
  count(ec.id) as materiais,
  count(ec.id) filter (where c.tipo = 'video') as videos
from public.etapas e
join j on e.pessoa_id = j.pessoa_id
left join public.etapa_conteudos ec on ec.etapa_id = e.id
left join public.conteudos c on c.id = ec.conteudo_id
group by e.tecnologia, e.origem, e.status, e.motivo, e.prioridade
order by e.prioridade, e.tecnologia;

commit;
