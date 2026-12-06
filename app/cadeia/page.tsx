import { SelectEmpresa } from "@/components/select-empresa";
import { CadeiaData, ViewCadeia } from "@/components/view-cadeia";

async function fetchDataEmpresas() {
	const url = process.env.API_URL + 'empresas'
	const res = await fetch(url);
	if (!res.ok)
		throw new Error("Falha ao buscar dados");

	return res.json();
}

interface Empresa {
	cnpj: string,
	razao_social: string,
	uf: string,
	setor_id: string,
	porte: string
}

interface ListEmpresasProps {
	empresas: Array<Empresa>
}

function listEmpresas(data: ListEmpresasProps) {
	const empresas = data['empresas'].map((empresa) => ({
		'value': empresa['cnpj'],
		'label': `CNPJ: ${empresa['cnpj']} | Razão Social: ${empresa['razao_social']} | Setor: ${empresa['setor_id']} | UF: ${empresa['uf']} | Porte: ${empresa['porte']}`
	}));

	return empresas;
}

async function fetchDataCadeia(query: URLSearchParams): Promise<CadeiaData> {
	const queryString = query.toString();
	const url = queryString ? process.env.API_URL + 'cadeia?' + queryString : process.env.API_URL + 'cadeia';
	const res = await fetch(url);
	if (!res.ok)
		throw new Error("Falha ao buscar dados");

	return res.json();
}

export default async function Cadeia(
	{ searchParams }
	:
	{
		searchParams:
			Promise<{ cnpj?: string; niveis?: string }>
	}
){
	const resolvedParams = await searchParams;

	const query = new URLSearchParams();
	if (resolvedParams.cnpj) query.set('cnpj', resolvedParams.cnpj);
	if (resolvedParams.niveis) query.set('niveis', resolvedParams.niveis);

	const dataEmpresas = await fetchDataEmpresas();
	const empresas = listEmpresas(dataEmpresas);

	let cadeiaData = null;

	if (query.get('cnpj') && query.get('niveis'))
		cadeiaData = await fetchDataCadeia(query);
	
	return (
		<div>
			<div className="full mx-4">
				<SelectEmpresa empresas={empresas}/>
			</div>
			<div className="full mx-4 mt-4">
				{cadeiaData && <ViewCadeia cadeia={cadeiaData}/>}
			</div>
		</div>
	)
}