import Link from "next/link";

export default function NotFoundPage() {
	return (
		<div className="text-center">
			<h1>404 - Página não encontrada</h1>
			<Link href="/">Voltar a página inicial</Link>
		</div>
	)
}