// Conta que entra, mas não tem pessoa ou área nesta versão. Também aparece
// quando o cadastro não pôde ser lido; aí a saída é tentar de novo, não o RH.

import { LogOut, RotateCw } from "lucide-react";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { CarregandoTela } from "@/shared/ui/CarregandoOrbita";
import { TelaDeAcesso } from "../components/TelaDeAcesso";
import { ROTA_SEM_CADASTRO } from "../sessao";
import { useSair } from "../useSair";

export default function SemCadastro() {
  const { isAuthenticated, loading, erroSessao, destinoInicial, recarregarSessao } = useAuth();
  const sair = useSair();

  if (loading) return <CarregandoTela />;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (destinoInicial && destinoInicial !== ROTA_SEM_CADASTRO) return <Navigate to={destinoInicial} replace />;

  return (
    <TelaDeAcesso
      titulo={erroSessao ? "Não foi possível abrir a sua área" : "Conta sem cadastro"}
      descricao={
        erroSessao
          ? "O seu cadastro não carregou. Confira a conexão e tente de novo."
          : "A sua conta ainda não tem uma área nesta versão do ORBITTA. Fale com o RH da sua empresa para receber o cadastro."
      }
    >
      <div className="space-y-3">
        {erroSessao && (
          <Button size="lg" className="w-full gap-2" onClick={recarregarSessao}>
            <RotateCw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Tentar de novo
          </Button>
        )}
        <Button size="lg" variant="outline" className="w-full gap-2" onClick={() => void sair()}>
          <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Sair
        </Button>
      </div>
    </TelaDeAcesso>
  );
}
