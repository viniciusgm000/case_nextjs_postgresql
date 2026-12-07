import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SankeyChart } from "./sankey-chart";

interface Empresa {
	cnpj: string,
	razaoSocial: string,
	setorId: string
}

interface No {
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
	
	
  return (
    <Card size="default" className="mx-auto w-full h-full">
      <CardHeader>
        <CardTitle>Cadeia</CardTitle>
      </CardHeader>
      <CardContent>
				<SankeyChart cadeiaData={cadeia}/>
      </CardContent>
    </Card>
  );
}
