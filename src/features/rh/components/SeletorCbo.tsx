// Lista de ocupações CBO conferidas (tabela referencias_publicas).

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useReferencias } from "../hooks";

export function SeletorCbo({
  valor,
  aoMudar,
  desabilitado,
}: {
  valor: string | null;
  aoMudar: (id: string) => void;
  desabilitado?: boolean;
}) {
  const cbo = useReferencias("cbo");

  return (
    <Select value={valor ?? undefined} onValueChange={aoMudar} disabled={desabilitado || cbo.isLoading}>
      <SelectTrigger aria-label="Ocupação CBO">
        <SelectValue placeholder={cbo.isLoading ? "Carregando..." : "Escolha a ocupação"} />
      </SelectTrigger>
      <SelectContent>
        {(cbo.data ?? []).map((ref) => (
          <SelectItem key={ref.id} value={ref.id}>
            {ref.codigo} · {ref.titulo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
