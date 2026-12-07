'use client';

import { ChevronRightIcon } from "lucide-react";
import { CadeiaData, No } from "./view-cadeia";

interface SetorInfoModalProps {
  cadeiaData: CadeiaData
	infoParams: {
		sourceKey: string, targetKey: string
	}
}

export function SetorInfoModal({ cadeiaData, infoParams }: SetorInfoModalProps) {
	const setor = cadeiaData['empresa']['setorId'] === infoParams['sourceKey'] ? infoParams['targetKey'] : infoParams['sourceKey'];

	const data = (cadeiaData['nos'].find((no) => no['setorId'] === setor) as No);

	return (
		<div>
			<ul className="grid gap-2 py-2 text-sm">
				<li className="flex gap-2">
					<ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<span>Setor: {data['setorId']}</span>
				</li>
				<li className="flex gap-2">
					<ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<span>Nome: {data['nome']}</span>
				</li>
				<li className="flex gap-2">
					<ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<span>Nível: {data['nivel']}</span>
				</li>
				<li className="flex gap-2">
					<ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<span>Quantidade de Empresas no Setor: {data['quantidadeEmpresas']}</span>
				</li>
			</ul>
		</div>
	);
}