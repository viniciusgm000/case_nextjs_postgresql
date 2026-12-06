'use client'

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SelectFilter } from "./select-filter";
import { UFS } from "@/lib/constants/ufs";
import { FLUXOS } from "@/lib/constants/fluxos";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
// import { InputFilter } from "./input-filter";

const YEARS: string[] = Array.from({ length: 6 }, (_, i) => (2020 + i).toString());

export function Filters() {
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
		<Card size="default" className="mx-auto w-full h-full">
      <CardHeader>
        <CardTitle>Filtros</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col full gap-4">
					<div className="flex justify-center gap-4">
						<div className="w-1/2">
							<SelectFilter items={UFS} placeholder={'UF'} value={params.get('uf') ?? ''} param={'uf'} updateQuery={updateQuery}/>
						</div>
						<div className="w-1/2">
							<SelectFilter items={FLUXOS} placeholder={'Fluxo'} value={params.get('fluxo') ?? ''} param={'fluxo'} updateQuery={updateQuery}/>
						</div>
					</div>
					<div className="flex justify-center gap-4">
						<div className="w-1/2">
							<SelectFilter items={YEARS} placeholder={'Início'} value={params.get('anoInicio') ?? ''} param={'anoInicio'} updateQuery={updateQuery}/>
						</div>
						<div className="w-1/2">
							<SelectFilter items={YEARS} placeholder={'Fim'} value={params.get('anoFim') ?? ''} param={'anoFim'} updateQuery={updateQuery}/>
						</div>
					</div>
					{/* <div className="flex justify-center gap-4">
						<InputFilter placeholder={'Setor'} value={params.get('setorId') ?? ''} param={'setorId'} updateQuery={updateQuery}/>
					</div> */}
				</div>
      </CardContent>
    </Card>
	);
}