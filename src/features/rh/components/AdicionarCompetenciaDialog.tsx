// Acrescenta um card ao modelo: uma competência do catálogo ou uma nova,
// marcada como "definida pelo RH".

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCompetencias } from "../hooks";
import type { CompetenciaParaAdicionar } from "../api";

const NOVA = "__nova__";

export function AdicionarCompetenciaDialog({
  jaNoModelo,
  aoAdicionar,
  salvando,
}: {
  jaNoModelo: Set<string>;
  aoAdicionar: (competencia: CompetenciaParaAdicionar, fechar: () => void) => void;
  salvando: boolean;
}) {
  const catalogo = useCompetencias();
  const [aberto, setAberto] = useState(false);
  const [escolha, setEscolha] = useState<string>("");
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<"tecnica" | "comportamental">("tecnica");
  const [descricao, setDescricao] = useState("");

  const disponiveis = (catalogo.data ?? []).filter((c) => !jaNoModelo.has(c.id));
  const valido = escolha && (escolha !== NOVA || nome.trim());

  const limpar = () => {
    setEscolha("");
    setNome("");
    setDescricao("");
    setTipo("tecnica");
  };

  const confirmar = () => {
    const competencia: CompetenciaParaAdicionar =
      escolha === NOVA ? { nome: nome.trim(), tipo, descricao: descricao.trim() } : { id: escolha };
    aoAdicionar(competencia, () => {
      setAberto(false);
      limpar();
    });
  };

  return (
    <Dialog open={aberto} onOpenChange={(v) => { setAberto(v); if (!v) limpar(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Adicionar competência
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar competência</DialogTitle>
          <DialogDescription>
            Escolha do catálogo da empresa ou crie uma nova. Ela entra com peso 2 e a rubrica em branco para você preencher.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Competência</Label>
            <Select value={escolha} onValueChange={setEscolha}>
              <SelectTrigger aria-label="Competência">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOVA}>Nova competência</SelectItem>
                {disponiveis.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nome} ({c.tipo === "tecnica" ? "técnica" : "comportamental"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {escolha === NOVA && (
            <>
              <div className="space-y-1">
                <Label htmlFor="nova-nome">Nome</Label>
                <Input id="nova-nome" value={nome} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Select value={tipo} onValueChange={(v) => setTipo(v as "tecnica" | "comportamental")}>
                  <SelectTrigger aria-label="Tipo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tecnica">Técnica</SelectItem>
                    <SelectItem value="comportamental">Comportamental</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="nova-descricao">Descrição</Label>
                <Textarea id="nova-descricao" rows={2} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button onClick={confirmar} disabled={!valido || salvando}>
            {salvando ? "Adicionando..." : "Adicionar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
