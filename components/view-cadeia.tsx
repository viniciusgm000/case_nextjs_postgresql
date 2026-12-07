'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SankeyChart } from "./sankey-chart";
import { useState } from "react";
import { SetorInfoModal } from "./setor-info-modal";

interface Empresa {
	cnpj: string,
	razaoSocial: string,
	setorId: string
}

export interface No {
	setorId: string,
	nome: string,
	nivel: string,
	quantidadeEmpresas: string
}

interface Aresta {
	origem: string
	destino: string
	intensidade: number
}

export interface CadeiaData {
	empresa: Empresa,
	nos: No[],
	arestas: Aresta[]
}

export interface ViewCadeiaProps {
	cadeia: CadeiaData
}

export function ViewCadeia({ cadeia } : ViewCadeiaProps) {
	const [ infoOpen, setInfoOpen ] = useState(false);
	const [ infoParams, setInfoParams ] = useState({
		sourceKey: '', targetKey: ''
	});
	
	function showInfo(sourceKey: string, targetKey: string) {
		setInfoOpen((value) => !value);
		setInfoParams({sourceKey: sourceKey, targetKey: targetKey})
	}
	
  return (
		<div>
			<Card size="default" className="mx-auto w-full h-full">
				<CardHeader>
					<CardTitle>Cadeia</CardTitle>
				</CardHeader>
				<CardContent>
					<SankeyChart cadeiaData={cadeia} showInfo={showInfo}/>
				</CardContent>
			</Card>
			{
				infoOpen && 
				<Card size="default" className="mx-auto w-full h-full mt-4">
					<CardHeader>
						<CardTitle>Informações Adicionais</CardTitle>
					</CardHeader>
					<CardContent>
						<SetorInfoModal cadeiaData={cadeia} infoParams={infoParams}/>
					</CardContent>
				</Card>
			}
		</div>
  );
}
