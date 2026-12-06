'use client';

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SelectFilter } from "./select-filter";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

interface EmpresaItem {
	value: string,
	label: string;
}

interface SelectEmpresaProps {
  empresas: EmpresaItem[];
}

export function SelectEmpresa({ empresas }: SelectEmpresaProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	const params = new URLSearchParams(searchParams.toString());

	const updateQuery = (param: string, value: string) => {
		const params = new URLSearchParams(searchParams.toString());

		if (value) params.set(param, value);
		else params.delete(param);

		const queryString = params.toString();
		router.push(queryString ? `${pathname}?${queryString}` : pathname);
	};

	return (
		<Card size="default">
			<CardHeader>
				<CardTitle>Filtros</CardTitle>
			</CardHeader>
			<CardContent>
				<SelectFilter items={empresas} placeholder={'Selecione uma empresa'} value={params.get('cnpj') ?? ''} param={'cnpj'} updateQuery={updateQuery} />
				<SelectFilter items={['1']} placeholder={'Selecione um nível de cadeia'} value={params.get('niveis') ?? ''} param={'niveis'} updateQuery={updateQuery} />
			</CardContent>
		</Card>
	);
}
