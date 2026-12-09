// Saudação do painel, na faixa do cabeçalho com a cor do tema do perfil.

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/context/AuthContext";
import { CabecalhoEspacial } from "@/shared/ui/CabecalhoEspacial";

const saudacaoDaHora = () => {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
};

export function DashboardHeader({ subtitulo }: { subtitulo?: string } = {}) {
  const { profile, pessoa } = useAuth();
  const nome = (pessoa?.nome ?? profile?.nome)?.split(" ")[0] || "Usuário";
  const hoje = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR });

  return (
    <CabecalhoEspacial
      compacto
      className="mb-8"
      saudacao={hoje.charAt(0).toUpperCase() + hoje.slice(1)}
      titulo={`${saudacaoDaHora()}, ${nome}`}
      descricao={subtitulo ?? "Acompanhe a evolução da sua equipe."}
    />
  );
}
