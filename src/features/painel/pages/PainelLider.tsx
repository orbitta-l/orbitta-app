// Painel do líder no esquema novo (seção 4 do plano). No primeiro acesso, o
// assistente cria o time; depois, a interface completa aparece em estado
// inativo (cinza, sem animação) até a primeira avaliação ser concluída.

import { Link } from "react-router-dom";
import { CheckCircle2, Circle, ClipboardCheck, Sparkles, Users, Waypoints } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MetricCard } from "@/components/MetricCard";
import MaturityQuadrantChart from "@/charts/MaturityQuadrantChart";
import CompetencyBarsChart from "@/charts/CompetencyBarsChart";
import { CabecalhoPagina, Consulta } from "@/shared/ui/Pagina";
import { CriarTimeCard } from "@/features/time/components/CriarTimeCard";
import { useLiderados, useMeuTime } from "@/features/time/hooks";
import { usePainelEstado } from "../estado";

function ProximosPassos({ quantidade }: { quantidade: number }) {
  const passos = [
    { texto: "Criar o time", feito: true },
    { texto: quantidade ? `Liderados cadastrados: ${quantidade}` : "Cadastrar os liderados", feito: quantidade > 0, rota: "/lider/time" },
    { texto: "Liderados respondem a autoavaliação", feito: false },
    { texto: "Fazer a avaliação comportamental de cada liderado", feito: false },
  ];

  return (
    <Card className="mb-8 p-5">
      <h2 className="mb-3 font-medium">Próximos passos</h2>
      <ol className="space-y-2">
        {passos.map((passo) => {
          const Icone = passo.feito ? CheckCircle2 : Circle;
          return (
            <li key={passo.texto} className="flex items-center gap-3 text-sm">
              <Icone className={passo.feito ? "h-4 w-4 text-primary" : "h-4 w-4 text-muted-foreground"} strokeWidth={1.5} aria-hidden="true" />
              <span className={passo.feito ? "text-muted-foreground line-through" : ""}>{passo.texto}</span>
              {passo.rota && !passo.feito && (
                <Button asChild size="sm" variant="outline" className="ml-auto">
                  <Link to={passo.rota}>Cadastrar</Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function Painel({ time }: { time: { id: string; nome: string } }) {
  const liderados = useLiderados(time.id);
  const estado = usePainelEstado();
  const inativo = estado === "inativo";
  const quantidade = liderados.data?.length ?? 0;

  return (
    <div className="p-6">
      <CabecalhoPagina
        titulo={`Painel · ${time.nome}`}
        descricao={
          inativo
            ? quantidade === 0
              ? "Cadastre seu primeiro liderado para começar."
              : "Os gráficos ganham cor quando a primeira avaliação de um liderado for concluída."
            : "Competências demonstradas e evolução do time."
        }
      />

      {inativo && <ProximosPassos quantidade={quantidade} />}

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <MetricCard title="Liderados" value={quantidade} icon={<Users className="h-5 w-5" strokeWidth={1.5} />} />
        <MetricCard title="Primeiras avaliações concluídas" value={0} icon={<ClipboardCheck className="h-5 w-5" strokeWidth={1.5} />} />
        <MetricCard title="Competências demonstradas" value={0} icon={<Sparkles className="h-5 w-5" strokeWidth={1.5} />} />
        <MetricCard title="Etapas comprovadas" value={0} icon={<Waypoints className="h-5 w-5" strokeWidth={1.5} />} />
      </div>

      <div className={inativo ? "grayscale" : undefined} aria-label={inativo ? "Gráficos sem dados ainda" : undefined}>
        <MaturityQuadrantChart empty={inativo} teamMembers={[]} />
        <CompetencyBarsChart empty={inativo} data={[]} />
      </div>
    </div>
  );
}

export default function PainelLider() {
  const time = useMeuTime();
  return (
    <Consulta consulta={time}>
      {(meuTime) =>
        meuTime ? (
          <Painel time={meuTime} />
        ) : (
          <div className="p-6">
            <CabecalhoPagina titulo="Bem-vindo ao ORBITTA" descricao="Comece criando o seu time." />
            <CriarTimeCard />
          </div>
        )
      }
    </Consulta>
  );
}
