// Campos encadeados da hierarquia: categoria > especialização. Sugere o que a
// empresa já usa e o catálogo base; aceita nomes novos. O tipo (técnica ou
// comportamental) vem da categoria quando ela já existe.

import { useId, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHierarquia } from "../hooks";
import { opcoesDeHierarquia, type TipoCompetencia } from "../hierarquia";
import type { Classificacao } from "../api";

export const CLASSIFICACAO_VAZIA: Classificacao = { tipo: "tecnica", categoria: "", especializacao: "" };

export const classificacaoCompleta = (c: Classificacao) => !!c.categoria.trim() && !!c.especializacao.trim();

export function CamposHierarquia({
  valor,
  aoMudar,
  tipoFixo,
}: {
  valor: Classificacao;
  aoMudar: (valor: Classificacao) => void;
  /** Ao classificar uma competência que já existe, o tipo dela não muda. */
  tipoFixo?: TipoCompetencia;
}) {
  const id = useId();
  const hierarquia = useHierarquia();
  const opcoes = useMemo(() => {
    const todas = opcoesDeHierarquia(hierarquia.data?.daEmpresa ?? [], hierarquia.data?.base ?? []);
    return tipoFixo ? todas.filter((o) => o.tipo === tipoFixo) : todas;
  }, [hierarquia.data, tipoFixo]);

  const categoriaConhecida = opcoes.find((o) => o.categoria.toLowerCase() === valor.categoria.trim().toLowerCase());

  const mudarCategoria = (categoria: string) => {
    const conhecida = opcoes.find((o) => o.categoria.toLowerCase() === categoria.trim().toLowerCase());
    aoMudar({ ...valor, categoria, tipo: tipoFixo ?? conhecida?.tipo ?? valor.tipo });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor={`${id}-categoria`}>Categoria</Label>
        <Input
          id={`${id}-categoria`}
          list={`${id}-categorias`}
          value={valor.categoria}
          placeholder="Ex.: Desenvolvimento Web"
          autoComplete="off"
          onChange={(e) => mudarCategoria(e.target.value)}
        />
        <datalist id={`${id}-categorias`}>
          {opcoes.map((o) => <option key={o.categoria} value={o.categoria} />)}
        </datalist>
      </div>

      {!tipoFixo && valor.categoria.trim() && !categoriaConhecida && (
        <div className="space-y-1">
          <Label>Tipo da categoria nova</Label>
          <Select value={valor.tipo} onValueChange={(v) => aoMudar({ ...valor, tipo: v as TipoCompetencia })}>
            <SelectTrigger aria-label="Tipo da categoria nova">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tecnica">Técnica</SelectItem>
              <SelectItem value="comportamental">Comportamental</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor={`${id}-especializacao`}>Especialização</Label>
        <Input
          id={`${id}-especializacao`}
          list={`${id}-especializacoes`}
          value={valor.especializacao}
          placeholder={categoriaConhecida?.especializacoes[0] ? `Ex.: ${categoriaConhecida.especializacoes[0]}` : "Ex.: Backend"}
          autoComplete="off"
          disabled={!valor.categoria.trim()}
          onChange={(e) => aoMudar({ ...valor, especializacao: e.target.value })}
        />
        <datalist id={`${id}-especializacoes`}>
          {(categoriaConhecida?.especializacoes ?? []).map((e) => <option key={e} value={e} />)}
        </datalist>
        {categoriaConhecida && (
          <p className="text-xs text-muted-foreground">
            {categoriaConhecida.tipo === "tecnica" ? "Categoria técnica" : "Categoria comportamental"}
            {categoriaConhecida.especializacoes.length > 0 && ` · ${categoriaConhecida.especializacoes.length} especializações sugeridas`}
          </p>
        )}
      </div>
    </div>
  );
}
