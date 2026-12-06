import { describe, expect, it } from "vitest";
import { calcularProgresso, type DadosProgresso } from "./progresso";

const vazio: DadosProgresso = { documentosLidos: 0, temMissaoOuValores: false, totalCargos: 0, cargosAprovados: 0, totalLideres: 0 };

describe("calcularProgresso", () => {
  it("começa pelos documentos", () => {
    const { proximo, concluidos } = calcularProgresso(vazio);
    expect(proximo?.id).toBe("documentos");
    expect(concluidos).toBe(0);
  });

  it("aceita o mínimo: missão e valores digitados contam como documentos", () => {
    const { passos, proximo } = calcularProgresso({ ...vazio, temMissaoOuValores: true });
    expect(passos[0].situacao).toBe("concluido");
    expect(proximo?.id).toBe("conferencia");
  });

  it("só conclui os modelos quando todos os cargos têm modelo aprovado", () => {
    const parcial = calcularProgresso({ ...vazio, documentosLidos: 1, temMissaoOuValores: true, totalCargos: 5, cargosAprovados: 2 });
    expect(parcial.proximo?.id).toBe("modelos");
    expect(parcial.passos[2].resumo).toBe("2 de 5 aprovado(s)");

    const completo = calcularProgresso({ ...vazio, documentosLidos: 1, temMissaoOuValores: true, totalCargos: 5, cargosAprovados: 5 });
    expect(completo.proximo?.id).toBe("lideres");
  });

  it("marca um só passo como atual, mesmo com passos depois já feitos", () => {
    const { passos } = calcularProgresso({ ...vazio, totalLideres: 2 });
    expect(passos.filter((p) => p.situacao === "atual")).toHaveLength(1);
    expect(passos[3].situacao).toBe("concluido");
  });

  it("sem próximo passo quando tudo está feito", () => {
    const { proximo, concluidos } = calcularProgresso({
      documentosLidos: 1, temMissaoOuValores: true, totalCargos: 3, cargosAprovados: 3, totalLideres: 1,
    });
    expect(proximo).toBeNull();
    expect(concluidos).toBe(4);
  });
});
