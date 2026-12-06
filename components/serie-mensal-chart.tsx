"use client"

import { Line, LineChart, CartesianGrid, XAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { ChartConfig, ChartContainer, ChartTooltip, ChartLegend, ChartLegendContent, ChartTooltipContent } from "./ui/chart";
import { formatCompactNumber } from "@/lib/utils";

const chartConfig = {
  valorUsd: {
    label: "Valor total por mês",
    color: "#2563eb",
  },
} satisfies ChartConfig

interface ValorMensal {
	periodo: string,
	valorUsd: number
}

interface SerieMensalChartProps {
	serieMensal: Array<ValorMensal>
}

export function SerieMensalChart({ serieMensal }: SerieMensalChartProps) {

  return (
    <Card size="default" className="mx-auto w-full max-w-full">
      <CardHeader>
        <CardTitle>Evolução Mensal</CardTitle>
      </CardHeader>
      <CardContent>
				{
					serieMensal.every((item) => item.valorUsd === 0) ?
						<div className="flex justify-center">Não há registros mensais para os filtros selecionados</div>
					:
						<ChartContainer config={chartConfig} className="min-h-auto w-full">
							<LineChart accessibilityLayer data={serieMensal}>
								<CartesianGrid vertical={false} />
								<XAxis
									dataKey="periodo"
									tickLine={false}
									tickMargin={10}
									axisLine={false}
								/>
								<ChartTooltip content={<ChartTooltipContent />}
									formatter={(value) => (
										<div>
											Valor em USD: {formatCompactNumber(Number(value))}
										</div>
									)}
								/>
								<Line dataKey="valorUsd"/>
								<ChartLegend
									content={<ChartLegendContent nameKey="valorUsd" />}
								/>
							</LineChart>
						</ChartContainer>
				}
      </CardContent>
    </Card>
  );
}