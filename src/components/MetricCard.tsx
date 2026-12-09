import { Card } from "@/components/ui/card";
import { ReactNode } from "react";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  description?: string;
}

export function MetricCard({ title, value, icon, description }: MetricCardProps) {
  return (
    <Card className="relative flex items-center gap-4 overflow-hidden rounded-2xl border-0 p-5 shadow-sm transition-shadow duration-300 hover:shadow-md">
      <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-tema to-tema-brilho" aria-hidden="true" />
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-tema to-tema-2 text-tema-texto" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="font-titulo text-2xl leading-tight text-foreground">{value}</p>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
    </Card>
  );
}
