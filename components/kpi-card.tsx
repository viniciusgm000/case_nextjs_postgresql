import { ChevronRightIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatCompactNumber } from "@/lib/utils";

interface KpiCardProps {
	kpis: {
		valorTotalUsd: number;
		variacaoPeriodoAnteriorPct: number;
		quantidadeEmpresas: number;
	}
}

export function KpiCard({ kpis }: KpiCardProps) {
  return (
    <Card size="default" className="mx-auto w-full h-full">
      <CardHeader>
        <CardTitle>KPIs</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2 py-2 text-sm">
          <li className="flex gap-2">
            <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>Valor Total (USD): ${formatCompactNumber(kpis.valorTotalUsd)}</span>
          </li>
          <li className="flex gap-2">
            <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>Variação Período Anterior (%): {kpis.variacaoPeriodoAnteriorPct === null ? 'Indisponível' : kpis.variacaoPeriodoAnteriorPct}</span>
          </li>
          <li className="flex gap-2">
            <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>Número de Empresas: {kpis.quantidadeEmpresas}</span>
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}
