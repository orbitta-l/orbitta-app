import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, LabelList, Cell } from 'recharts';
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge"; // removido import não usado

type BarItem = { 
  competencia: string; 
  media: number; 
  tipo: 'TECNICA' | 'COMPORTAMENTAL';
  categoria?: string;
  especializacao?: string | null;
};

interface CompetencyBarsChartProps {
  empty?: boolean;
  data: BarItem[];
  defaultMode?: 'TECNICA' | 'COMPORTAMENTAL';
}

// Cores
const COLOR_DEFAULT = "hsl(var(--primary))"; // Azul Principal
const COLOR_BELOW_AVERAGE = "hsl(var(--accent))"; // Laranja

export default function CompetencyBarsChart({ empty = false, data, defaultMode = "TECNICA" }: CompetencyBarsChartProps) {
  const [mode, setMode] = useState<'TECNICA' | 'COMPORTAMENTAL'>(defaultMode);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>("all");
  
  const availableCategories = useMemo(() => {
    if (empty) return [];
    const categories = new Set(data.filter(d => d.tipo === 'TECNICA').map(d => d.categoria).filter(Boolean));
    return ["all", ...Array.from(categories)];
  }, [data, empty]);

  const availableSpecializations = useMemo(() => {
    if (empty) return [];
    const specializations = new Set(data
        .filter(d => d.tipo === 'TECNICA' && (selectedCategory === 'all' || d.categoria === selectedCategory))
        .map(d => d.especializacao)
        .filter(Boolean)
    );
    return ["all", ...Array.from(specializations)];
  }, [data, empty, selectedCategory]);

  useEffect(() => {
    setSelectedSpecialization("all");
  }, [selectedCategory]);

  useEffect(() => {
    setSelectedCategory("all");
    setSelectedSpecialization("all");
  }, [mode]);

  const chartData = useMemo(() => {
    if (empty) {
      return {
        data: [{ name: 'Categoria A', media: 1.5 }, { name: 'Categoria B', media: 2.8 }, { name: 'Categoria C', media: 3.5 }],
        dataKey: 'name'
      };
    }

    const relevantData = data.filter(item => item.tipo === mode);

    // Level 3: Competency view
    if (selectedSpecialization !== 'all') {
      return {
        data: relevantData
          .filter(item => item.especializacao === selectedSpecialization)
          .map(item => ({ name: item.competencia, media: item.media })),
        dataKey: 'name'
      };
    }

    // Level 2: Specialization view
    if (selectedCategory !== 'all') {
      const groupedBySpec = relevantData
        .filter(item => item.categoria === selectedCategory && item.especializacao)
        .reduce((acc, item) => {
          const key = item.especializacao!;
          if (!acc[key]) {
            acc[key] = { soma: 0, count: 0 };
          }
          acc[key].soma += item.media;
          acc[key].count++;
          return acc;
        }, {} as Record<string, { soma: number, count: number }>);

      return {
        data: Object.entries(groupedBySpec).map(([name, { soma, count }]) => ({
          name,
          media: soma / count
        })),
        dataKey: 'name'
      };
    }

    // Level 1: Category view (for Technical)
    if (mode === 'TECNICA') {
      const groupedByCat = relevantData
        .filter(item => item.categoria)
        .reduce((acc, item) => {
          const key = item.categoria!;
          if (!acc[key]) {
            acc[key] = { soma: 0, count: 0 };
          }
          acc[key].soma += item.media;
          acc[key].count++;
          return acc;
        }, {} as Record<string, { soma: number, count: number }>);

      return {
        data: Object.entries(groupedByCat).map(([name, { soma, count }]) => ({
          name,
          media: soma / count
        })),
        dataKey: 'name'
      };
    }

    // Default for Comportamental (no hierarchy, just show competencies)
    return {
      data: relevantData.map(item => ({ name: item.competencia, media: item.media })),
      dataKey: 'name'
    };

  }, [data, empty, mode, selectedCategory, selectedSpecialization]);

  // Custom Tooltip para exibir a média
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value;
      return (
        <div className="p-3 bg-card border rounded-lg shadow-lg text-sm">
          <p className="font-bold text-foreground mb-1">{label}</p>
          <p className="text-muted-foreground">Média da Equipe: <span className="font-semibold text-primary">{value.toFixed(1)}/4.0</span></p>
        </div>
      );
    }
    return null;
  };

  const THRESHOLD = 2.5;
  const isFilterActive = selectedCategory !== 'all' || selectedSpecialization !== 'all';

  return (
    <Card className="p-6 mb-8 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 gap-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Desempenho por Competência</h3>
          <p className="text-sm text-muted-foreground">Média da equipe em cada competência</p>
        </div>
        <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
          <TabsList>
            <TabsTrigger 
              value="TECNICA" 
              className="transition-all duration-200 hover:bg-primary/10 hover:text-primary"
            >
              Técnicas
            </TabsTrigger>
            <TabsTrigger 
              value="COMPORTAMENTAL"
              className="transition-all duration-200 hover:bg-primary/10 hover:text-primary"
            >
              Comportamentais
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {mode === 'TECNICA' && !empty && (
        <div className="flex justify-center mb-6"> {/* Centraliza o painel de filtros e adiciona margem inferior */}
          <div className="w-full max-w-3xl"> {/* Limita a largura do painel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Filtro de Categoria usando Select */}
              <div className="flex flex-col items-center"> {/* Centraliza o conteúdo da coluna */}
                <Label className="text-sm font-semibold text-foreground mb-2 block">Filtrar por Categoria</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full max-w-xs hover:bg-muted/50 transition-colors">
                    <SelectValue placeholder="Todas as Categorias" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCategories.map(cat => (
                      <SelectItem key={cat} value={cat as string}>
                        {cat === 'all' ? 'Todas as Categorias' : cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            
              {/* Filtro de Especialização usando Select */}
              {selectedCategory !== 'all' && availableSpecializations.length > 1 && (
                <div className="flex flex-col items-center"> {/* Centraliza o conteúdo da coluna */}
                  <Label className="text-sm font-semibold text-foreground mb-2 block">Filtrar por Especialização</Label>
                  <Select value={selectedSpecialization} onValueChange={setSelectedSpecialization}>
                    <SelectTrigger className="w-full max-w-xs hover:bg-muted/50 transition-colors">
                      <SelectValue placeholder="Todas as Especializações" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSpecializations.map(spec => (
                        <SelectItem key={spec} value={spec as string}>{spec === 'all' ? 'Todas as Especializações' : spec}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            
            {/* Botão para limpar filtros - Exibido apenas se houver filtro ativo */}
            {isFilterActive && (
              <div className="flex justify-center mt-4"> {/* Centraliza o botão de limpar e adiciona margem superior */}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => { setSelectedCategory('all'); setSelectedSpecialization('all'); }}
                  className="gap-1 text-destructive hover:bg-destructive/10"
                >
                  <X className="w-4 h-4" /> Limpar Filtros
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <ResponsiveContainer width="100%" height={350}>
        <BarChart 
          data={chartData.data} 
          margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={empty ? "hsl(var(--muted) / 0.2)" : "hsl(var(--border))"} />
          <XAxis 
            dataKey={chartData.dataKey} 
            tick={{ fontSize: 12 }} 
            stroke={empty ? "hsl(var(--muted) / 0.5)" : "hsl(var(--foreground))"}
            angle={-45}
            textAnchor="end"
            interval={0}
          />
          <YAxis 
            type="number" 
            domain={[0, 4]} 
            ticks={[0, 1, 2, 3, 4]} 
            stroke={empty ? "hsl(var(--muted) / 0.5)" : "hsl(var(--foreground))"} 
            tick={{ fill: 'hsl(var(--muted-foreground) / 0.8)', fontSize: 11 }} 
          />
          
          {/* Tooltip nativo do Recharts, ativado por hover */}
          <Tooltip
            cursor={{ fill: 'hsl(var(--muted) / 0.3)' }} // Cursor sutil
            contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
            content={<CustomTooltip />}
          />
          
          {/* Linha de referência no 2.5 usando --color-accent (Laranja) */}
          <ReferenceLine y={THRESHOLD} stroke="hsl(var(--color-accent))" strokeDasharray="4 4" />
          <Bar 
            dataKey="media" 
            barSize={40} 
            radius={[8, 8, 0, 0]} // Arredondamento no topo
            fillOpacity={0.7} // Opacidade padrão
            isAnimationActive={!empty} // Estado inativo: sem animação (plano-implementacao.md, seção 8)
          >
            {chartData.data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={
                  empty 
                    ? "hsl(var(--color-muted))" 
                    : entry.media < THRESHOLD && entry.media > 0
                      ? COLOR_BELOW_AVERAGE // Laranja para abaixo da média
                      : entry.media >= THRESHOLD
                        ? COLOR_DEFAULT // Azul para na média ou acima
                        : "hsl(var(--muted))" // Cinza para 0 ou menos
                } 
                className="transition-all duration-200"
              />
            ))}
            <LabelList 
              dataKey="media" 
              position="top" 
              formatter={(value: number) => (value > 0 ? value.toFixed(1) : '')} 
              fill={empty ? "hsl(var(--muted-foreground))" : "hsl(var(--foreground) / 0.8)"} // Aplicando opacidade aqui
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}