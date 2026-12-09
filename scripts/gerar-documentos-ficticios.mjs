// Gera os PDFs fictícios da "Nebulosa Tecnologia" usados nos testes do fluxo do RH
// (A4, Helvetica, acentos em WinAnsi, texto selecionável). Sem dependências.
// Uso: node scripts/gerar-documentos-ficticios.mjs docs/equipe/documentos-ficticios

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const saida = process.argv[2];
if (!saida) throw new Error("Informe a pasta de saída.");
mkdirSync(saida, { recursive: true });

const LARGURA = 595, ALTURA = 842, MARGEM = 56;

// Largura aproximada dos caracteres da Helvetica (em milésimos do tamanho).
function larguraTexto(texto, tamanho, negrito) {
  let total = 0;
  for (const c of texto) {
    if ("il.,:;'|!".includes(c)) total += 278;
    else if ("fjtrI()[] -".includes(c)) total += 333;
    else if ("mwMW".includes(c)) total += 833;
    else if (c >= "A" && c <= "Z") total += 667;
    else total += negrito ? 580 : 556;
  }
  return (total * tamanho) / 1000;
}

function quebrar(texto, tamanho, negrito, largura) {
  const linhas = [];
  let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (larguraTexto(teste, tamanho, negrito) > largura && atual) {
      linhas.push(atual);
      atual = palavra;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

const escapar = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

/** trechos: [{ tipo: "titulo"|"subtitulo"|"paragrafo"|"item", texto }] */
function gerarPdf(trechos) {
  const estilos = {
    titulo: { tamanho: 18, fonte: "F2", antes: 0, depois: 10 },
    subtitulo: { tamanho: 13, fonte: "F2", antes: 12, depois: 4 },
    paragrafo: { tamanho: 11, fonte: "F1", antes: 4, depois: 2 },
    item: { tamanho: 11, fonte: "F1", antes: 2, depois: 0, recuo: 14 },
  };

  const paginas = [];
  let ops = [];
  let y = ALTURA - MARGEM;
  const novaPagina = () => {
    paginas.push(ops);
    ops = [];
    y = ALTURA - MARGEM;
  };

  for (const trecho of trechos) {
    const e = estilos[trecho.tipo];
    const recuo = e.recuo ?? 0;
    const texto = trecho.tipo === "item" ? `- ${trecho.texto}` : trecho.texto;
    const linhas = quebrar(texto, e.tamanho, e.fonte === "F2", LARGURA - 2 * MARGEM - recuo);
    const alturaLinha = e.tamanho * 1.4;
    y -= e.antes;
    if (y - alturaLinha * Math.min(linhas.length, 2) < MARGEM) novaPagina();
    for (const linha of linhas) {
      if (y - alturaLinha < MARGEM) novaPagina();
      y -= alturaLinha;
      ops.push(`BT /${e.fonte} ${e.tamanho} Tf ${MARGEM + recuo} ${y.toFixed(1)} Td (${escapar(linha)}) Tj ET`);
    }
    y -= e.depois;
  }
  paginas.push(ops);

  // Objetos: 1 catálogo, 2 páginas, 3 e 4 fontes, depois página + conteúdo.
  const objetos = [];
  const idsPaginas = paginas.map((_, i) => 5 + i * 2);
  objetos[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objetos[2] = `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${paginas.length} >>`;
  objetos[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objetos[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  paginas.forEach((paginaOps, i) => {
    const conteudo = Buffer.from(paginaOps.join("\n"), "latin1");
    objetos[5 + i * 2] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`;
    objetos[6 + i * 2] = Buffer.concat([
      Buffer.from(`<< /Length ${conteudo.length} >>\nstream\n`, "latin1"),
      conteudo,
      Buffer.from("\nendstream", "latin1"),
    ]);
  });

  const partes = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  const deslocamentos = [];
  let tamanho = partes[0].length;
  for (let id = 1; id < objetos.length; id++) {
    deslocamentos[id] = tamanho;
    const corpo = Buffer.isBuffer(objetos[id]) ? objetos[id] : Buffer.from(objetos[id], "latin1");
    const parte = Buffer.concat([Buffer.from(`${id} 0 obj\n`, "latin1"), corpo, Buffer.from("\nendobj\n", "latin1")]);
    partes.push(parte);
    tamanho += parte.length;
  }
  const xref = [
    "xref",
    `0 ${objetos.length}`,
    "0000000000 65535 f ",
    ...deslocamentos.slice(1).map((d) => `${String(d).padStart(10, "0")} 00000 n `),
    "trailer",
    `<< /Size ${objetos.length} /Root 1 0 R >>`,
    "startxref",
    String(tamanho),
    "%%EOF",
  ].join("\n");
  partes.push(Buffer.from(xref, "latin1"));
  return Buffer.concat(partes);
}

const T = (texto) => ({ tipo: "titulo", texto });
const S = (texto) => ({ tipo: "subtitulo", texto });
const P = (texto) => ({ tipo: "paragrafo", texto });
const I = (texto) => ({ tipo: "item", texto });

const documentos = {
  "01-nebulosa-missao-visao-valores.pdf": [
    T("Nebulosa Tecnologia - Missão, visão e valores"),
    P("Documento institucional fictício, criado para testes da plataforma ORBITTA. Versão 3, revisada pela área de Pessoas em novembro de 2026."),
    S("Quem somos"),
    P("A Nebulosa Tecnologia desenvolve software sob medida para cooperativas de crédito e redes de saúde. Somos 140 pessoas, 62 delas na área de Engenharia, organizadas em squads que trabalham com Scrum e Kanban."),
    S("Missão"),
    P("Nossa missão é construir software confiável que simplifica a vida de quem cuida de pessoas e de dinheiro, formando profissionais que crescem junto com cada entrega."),
    S("Visão"),
    P("Ser, até 2030, a empresa de tecnologia em que um estagiário de hoje encontra o caminho para se tornar a liderança técnica de amanhã."),
    S("Valores"),
    I("Aprender em público: compartilhamos dúvidas, erros e descobertas no quadro do time, sem medo de julgamento."),
    I("Qualidade é responsabilidade de todos: código só está pronto quando tem testes automatizados e passou por revisão de código."),
    I("Colaboração acima de heroísmo: preferimos pedir ajuda cedo a carregar um problema sozinhos."),
    I("Clareza na comunicação: escrevemos de forma simples, documentamos decisões e damos contexto ao pedir algo."),
    I("Cuidado com dados: tratamos dados de clientes com segurança, privacidade e ética em todas as etapas."),
    S("Como vivemos os valores"),
    P("Toda pessoa nova recebe uma madrinha ou padrinho técnico nas primeiras oito semanas. Os times fazem retrospectiva a cada sprint e registram as melhorias combinadas no quadro. Lideranças técnicas dedicam ao menos duas horas por semana ao acompanhamento individual dos liderados."),
  ],

  "02-nebulosa-descricao-de-cargos-engenharia.pdf": [
    T("Nebulosa Tecnologia - Descrição de cargos da Engenharia"),
    P("Documento fictício para testes da plataforma ORBITTA. Vale para os times de produto da área de Engenharia. A trilha técnica tem quatro cargos, do nível 1 ao nível 4."),

    S("Cargo: Estagiário de Desenvolvimento (nível 1)"),
    P("Área: Engenharia. Vínculo: estágio de até dois anos, com jornada de 6 horas por dia."),
    P("Objetivo do cargo: aprender a desenvolver software no dia a dia do time, entregando tarefas pequenas com acompanhamento de uma pessoa mais experiente."),
    P("Responsabilidades:"),
    I("Implementar correções e pequenas funcionalidades a partir de cards bem descritos."),
    I("Escrever testes unitários para o código que produz, com orientação."),
    I("Participar das cerimônias do time (daily, planejamento, revisão e retrospectiva)."),
    I("Registrar dúvidas e dificuldades no card e pedir ajuda quando ficar travado por mais de meio dia."),
    P("Conhecimentos esperados: lógica de programação, noções de Git, noções de HTML, CSS e JavaScript ou TypeScript."),
    P("Comportamentos esperados: curiosidade para aprender, comunicação clara sobre o andamento das tarefas, abertura para receber feedback."),

    S("Cargo: Desenvolvedor Júnior (nível 2)"),
    P("Área: Engenharia. Vínculo: efetivo."),
    P("Objetivo do cargo: entregar funcionalidades de complexidade baixa e média com autonomia crescente, mantendo a qualidade combinada pelo time."),
    P("Responsabilidades:"),
    I("Desenvolver funcionalidades completas em front-end ou back-end a partir de requisitos refinados com o time."),
    I("Escrever testes automatizados unitários e de integração para todo código entregue."),
    I("Participar das revisões de código dos colegas, comentando com respeito e objetividade."),
    I("Investigar e corrigir defeitos em produção com apoio da pessoa de plantão."),
    I("Manter a documentação técnica das partes do sistema em que trabalha."),
    P("Conhecimentos esperados: React com TypeScript, Node.js, bancos de dados relacionais com SQL, versionamento com Git, consumo de APIs REST."),
    P("Comportamentos esperados: colaboração com o time, planejamento das próprias tarefas dentro da sprint, resolução de problemas com método, aprendizado contínuo."),

    S("Cargo: Desenvolvedor Pleno (nível 3)"),
    P("Área: Engenharia. Vínculo: efetivo."),
    P("Objetivo do cargo: resolver problemas técnicos de média e alta complexidade com autonomia e ajudar o time a manter a qualidade e o ritmo das entregas."),
    P("Responsabilidades:"),
    I("Projetar e implementar funcionalidades que atravessam mais de um serviço, propondo o desenho técnico antes de começar."),
    I("Definir a estratégia de testes da funcionalidade, incluindo testes de integração e de ponta a ponta."),
    I("Conduzir revisões de código e orientar pessoas júniores e estagiárias."),
    I("Modelar tabelas e consultas de banco de dados pensando em desempenho e segurança."),
    I("Participar da preparação de releases e acompanhar a implantação em produção."),
    P("Conhecimentos esperados: arquitetura de aplicações web, design de software orientado a domínio, bancos de dados relacionais e índices, integração contínua e entrega contínua."),
    P("Comportamentos esperados: comunicação técnica com pessoas de produto, tomada de decisão com análise de riscos, mentoria de colegas, mentalidade de melhoria contínua."),

    S("Cargo: Tech Lead (nível 4)"),
    P("Área: Engenharia. Vínculo: efetivo. Lidera um time de quatro a oito pessoas."),
    P("Objetivo do cargo: garantir a direção técnica do time e o desenvolvimento das pessoas lideradas, equilibrando entrega e crescimento."),
    P("Responsabilidades:"),
    I("Definir a arquitetura das soluções do time e registrar as decisões técnicas."),
    I("Acompanhar individualmente cada liderado, com conversas quinzenais e plano de desenvolvimento."),
    I("Priorizar a dívida técnica junto com a pessoa de produto."),
    I("Responder pela qualidade, segurança e disponibilidade dos sistemas do time."),
    P("Conhecimentos esperados: arquitetura de soluções, segurança de aplicações, observabilidade, gestão de releases."),
    P("Comportamentos esperados: liderança, comunicação com diferentes públicos, tomada de decisão, adaptabilidade em mudanças de prioridade."),
  ],

  "03-nebulosa-plano-de-carreira.pdf": [
    T("Nebulosa Tecnologia - Plano de carreira da Engenharia"),
    P("Documento fictício para testes da plataforma ORBITTA. Descreve como as pessoas da Engenharia avançam entre os cargos da trilha técnica."),
    S("Princípios"),
    I("A promoção reconhece o que a pessoa já faz de forma consistente no trabalho, e não uma promessa de desempenho futuro."),
    I("Dificuldades registradas pela pessoa ao longo das tarefas nunca contam contra ela; servem para orientar o desenvolvimento."),
    I("A decisão de promoção é tomada em conjunto pela liderança técnica e pela área de Pessoas."),
    S("Ciclo de avaliação"),
    P("A avaliação comportamental acontece a cada seis meses, em abril e outubro. A pessoa responde uma autoavaliação e a liderança técnica registra os comportamentos observados no semestre. A parte técnica é acompanhada pelas entregas registradas no quadro do time."),
    P("Para estagiários, o mesmo ciclo gera o relatório semestral de atividades previsto na Lei do Estágio, revisado pela liderança técnica."),
    S("Critérios de progressão"),
    I("De Estagiário para Desenvolvedor Júnior: entregar tarefas pequenas sem retrabalho relevante, escrever testes unitários sem precisar de lembrete e pedir ajuda no momento certo."),
    I("De Desenvolvedor Júnior para Desenvolvedor Pleno: entregar funcionalidades completas com autonomia, revisar código de colegas com qualidade e investigar defeitos em produção."),
    I("De Desenvolvedor Pleno para Tech Lead: orientar outras pessoas de forma contínua, propor e defender decisões de arquitetura e ter interesse genuíno em desenvolver pessoas."),
    S("Desenvolvimento"),
    P("Cada pessoa tem até 4 horas por semana, fora das tarefas da sprint, para estudo. A empresa paga cursos na plataforma de ensino parceira e uma certificação por ano. Os temas de estudo devem unir o que a pessoa quer aprender ao que os times mais precisam no momento."),
    S("Prioridades de desenvolvimento para 2027"),
    I("Testes automatizados de integração e de ponta a ponta."),
    I("Segurança de aplicações e privacidade de dados."),
    I("Observabilidade e resposta a incidentes."),
  ],
};

for (const [nome, trechos] of Object.entries(documentos)) {
  const pdf = gerarPdf(trechos);
  writeFileSync(join(saida, nome), pdf);
  console.log(`${nome}: ${pdf.length} bytes`);
}
