import { Filters } from "@/components/filters";
import { KpiCard } from "@/components/kpi-card";
import { SerieMensalChart } from "@/components/serie-mensal-chart";
import { TopSetoresChart } from "@/components/top-setores-chart";

async function fetchData(query: URLSearchParams) {
	const queryString = query.toString();
	const url = queryString ? process.env.API_URL + 'visao-geral?' + queryString : process.env.API_URL + 'visao-geral';
	const res = await fetch(url);
	if (!res.ok)
		throw new Error("Falha ao buscar dados");

	return res.json();
}

export default async function VisaoGeral(
	{ searchParams }
	:
	{
		searchParams:
			Promise<{ uf?: string; fluxo?: string; setorId?: string; anoInicio?: number; anoFim: number }>
	}
){
	const resolvedParams = await searchParams;

	const query = new URLSearchParams();
	if (resolvedParams.uf) query.set('uf', resolvedParams.uf);
	if (resolvedParams.fluxo) query.set('fluxo', resolvedParams.fluxo);
	if (resolvedParams.setorId) query.set('setorId', resolvedParams.setorId);
	if (resolvedParams.anoInicio) query.set('anoInicio', String(resolvedParams.anoInicio));
	if (resolvedParams.anoFim) query.set('anoFim', String(resolvedParams.anoFim));

	const data = await fetchData(query);
	
	return (
		<div>
			<div className="full mx-4">
				<div className="flex gap-4">
					<div className="w-1/2">
						<KpiCard kpis={data['kpis']}/>
					</div>
					<div className="w-1/2">
						<Filters/>
					</div>
				</div>
			</div>
			<div className="full mx-4 mt-4">
				<div className="flex gap-4">
					<div className="w-1/2">
						<SerieMensalChart serieMensal={data['serieMensal']}/>
					</div>
					<div className="w-1/2">
						<TopSetoresChart topSetores={data['topSetores']}/>
					</div>
				</div>
			</div>
			
		</div>
	)
}