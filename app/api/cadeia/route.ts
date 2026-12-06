import { pool } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
	const searchParams = request.nextUrl.searchParams;
	const cnpj = searchParams.get('cnpj');
	const niveis = searchParams.get('niveis');

	if (cnpj === null && niveis === null)
		return NextResponse.json( { message: "Informe um CNPJ e um nível para pesquisar" }, { status: 400 });
	else if (cnpj === null)
		return NextResponse.json( { message: "Informe um CNPJ para pesquisar" }, { status: 400 });
	else if (niveis === null)
		return NextResponse.json( { message: "Informe um nível para pesquisar" }, { status: 400 });

	if (niveis !== '1')
		return NextResponse.json( { message: "Nível informado inválido. No momento apenas 1 é suportado" }, { status: 400 });

	let empresa = null;

	try { // check if empresa exists
		const result = await pool.query(
			'SELECT * FROM empresas WHERE cnpj = $1',
			[cnpj]
		);

		empresa = result.rows[0];

		if (result.rows.length === 0 || empresa === null) {
			console.error("Empresa não encontrada para o CNPJ:", cnpj);
			return NextResponse.json( { message: "Empresa não encontrada" }, { status: 404 });
		}

	} catch (error) {
		console.error("Erro ao buscar empresa:", error);
		return NextResponse.json( { message: "Falha em consultar empresa ao listar cadeia" }, { status: 500 });
	}

	try {
		const result = await pool.query(
			`
			WITH empresa_alvo AS (
				SELECT
					e.cnpj,
					e.razao_social,
					e.setor_id
				FROM empresas e
				WHERE e.cnpj = $1
			),
			conexoes AS (
				SELECT
					c.origem_setor_id,
					c.destino_setor_id,
					c.intensidade,
					CASE
						WHEN c.origem_setor_id = ea.setor_id AND c.destino_setor_id = ea.setor_id THEN 0
						WHEN c.destino_setor_id = ea.setor_id THEN -1
						WHEN c.origem_setor_id = ea.setor_id THEN 1
					END AS nivel,
					CASE
						WHEN c.destino_setor_id = ea.setor_id THEN c.origem_setor_id
						ELSE c.destino_setor_id
					END AS setor_conectado_id
				FROM cadeia c
				CROSS JOIN empresa_alvo ea
				WHERE c.origem_setor_id = ea.setor_id
					OR c.destino_setor_id = ea.setor_id
			),
			nos_agregados AS (
				SELECT
					con.setor_conectado_id AS "setorId",
					s.nome,
					con.nivel,
					COUNT(DISTINCT emp.cnpj)::int AS "quantidadeEmpresas"
				FROM conexoes con
				JOIN setores s
					ON s.id = con.setor_conectado_id
				LEFT JOIN empresas emp
					ON emp.setor_id = con.setor_conectado_id
				GROUP BY
					con.setor_conectado_id,
					s.nome,
					con.nivel
			),
			arestas_agregadas AS (
				SELECT
					con.origem_setor_id AS origem,
					con.destino_setor_id AS destino,
					con.intensidade::float8 AS intensidade
				FROM conexoes con
			)
			SELECT json_build_object(
				'empresa', json_build_object(
					'cnpj', ea.cnpj,
					'razaoSocial', ea.razao_social,
					'setorId', ea.setor_id
				),
				'nos', COALESCE(
					(SELECT json_agg(row_to_json(n) ORDER BY n."setorId") FROM nos_agregados n),
					'[]'::json
				),
				'arestas', COALESCE(
					(SELECT json_agg(row_to_json(a) ORDER BY a.origem, a.destino) FROM arestas_agregadas a),
					'[]'::json
				)
			) AS resultado
			FROM empresa_alvo ea;
			`,
			[cnpj]
		);

		return NextResponse.json(
			result.rows[0]['resultado'],
			{ status: 200 }
		);

	} catch (error) {
		console.error("Erro ao listar cadeia:", error);
		return NextResponse.json( { message: "Falha em listar cadeia" }, { status: 500 });
	}
}