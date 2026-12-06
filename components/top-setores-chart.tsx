"use client"

import { Pie, PieChart } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "./ui/chart";
import { useMemo } from "react";

const chartConfig = {

} satisfies ChartConfig

interface Setor {
	setorId: string,
	nome: string,
	valorUsd: number,
	participacaoPct: number
}

const getDistinctColor = (index: number) => {
  const color = `var(--chart-${index})`
  return color;
};

interface TopSetoresChartProps {
	topSetores: Array<Setor>
}

export function TopSetoresChart({ topSetores }: TopSetoresChartProps) {
	const data = useMemo(
    () =>
      topSetores.map((item, index) => ({
        ...item,
        fill: getDistinctColor(index + 1),
      })),
    [topSetores]
  );

  return (
    <Card size="default" className="mx-auto w-full max-w-full">
      <CardHeader>
        <CardTitle>Top 10 Setores</CardTitle>
      </CardHeader>
      <CardContent>
				{
					topSetores.length === 0 ?
						<div className="flex justify-center">Não há registros de setores para os filtros selecionados</div>
					:
					<ChartContainer config={chartConfig} className="min-h-auto w-full">
						<PieChart accessibilityLayer data={data}>
							<ChartTooltip content={<ChartTooltipContent />}
								formatter={(value) => (
									<div>
										Porcentagem do todo: {(Number(value))}%
									</div>
								)}
							/>
							<Pie nameKey="nome" dataKey="participacaoPct"
								label={({ payload }) => payload.nome}						
							/>
						</PieChart>
					</ChartContainer>
				}
      </CardContent>
    </Card>
  );
}