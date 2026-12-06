import { pool } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
	const searchParams = request.nextUrl.searchParams;

	const rawFilters = {
		uf: searchParams.get('uf')?.trim().toUpperCase(),
		fluxo: searchParams.get('fluxo')?.trim(),
		setorId: searchParams.get('setorId')?.trim(),
		anoInicio: searchParams.get('anoInicio')?.trim(),
		anoFim: searchParams.get('anoFim')?.trim(),
	};

	const conditions: string[] = [];
	const filterValues: unknown[] = [];

	function addCondition(clause: string, value: unknown) {
		filterValues.push(value);
		conditions.push(clause.replace('?', `$${filterValues.length}`));
	}

	if (rawFilters.uf) {
		addCondition('uf = ?', rawFilters.uf);
	}

	if (rawFilters.fluxo) {
		if (rawFilters.fluxo !== 'exportacao' && rawFilters.fluxo !== 'importacao')
			return Response.json({ error: 'Filtro fluxo fora dos valores esperados (exportacao e importacao)' }, { status: 400 });
		addCondition('fluxo = ?', rawFilters.fluxo);
	}

	if (rawFilters.setorId) {
		addCondition('setor_id = ?', rawFilters.setorId);
	}

	let inicioNum: number | null = null;
	if (rawFilters.anoInicio) {
		const inicio = Number(rawFilters.anoInicio);
		if (!Number.isInteger(inicio))
			return Response.json({ error: 'Filtro anoInicio não é um número' }, { status: 400 });
		inicioNum = inicio;
		addCondition('ano >= ?', inicio);
	}

	let fimNum: number | null = null;
	if (rawFilters.anoFim) {
		const fim = Number(rawFilters.anoFim);
		if (!Number.isInteger(fim))
			return Response.json({ error: 'Filtro anoFim não é um número' }, { status: 400 });
		fimNum = fim;
		addCondition('ano <= ?', fim);
	}

	const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
	const queryAll = `SELECT * FROM comercio_exterior${whereClause}`;

	// Conditions without year bounds, used to sum the prior window of equal length
	const priorConditions: string[] = [];
	const priorValues: unknown[] = [];

	function addPriorCondition(clause: string, value: unknown) {
		priorValues.push(value);
		priorConditions.push(clause.replace('?', `$${priorValues.length}`));
	}

	if (rawFilters.uf) {
		addPriorCondition('uf = ?', rawFilters.uf);
	}

	if (rawFilters.fluxo) {
		addPriorCondition('fluxo = ?', rawFilters.fluxo);
	}

	if (rawFilters.setorId) {
		addPriorCondition('setor_id = ?', rawFilters.setorId);
	}

	const priorWhereExtra = priorConditions.length > 0 ? ` AND ${priorConditions.join(' AND ')}` : '';

	const anoInicioLiteral = inicioNum !== null ? `${inicioNum}` : 'NULL::int';
	const anoFimLiteral = fimNum !== null ? `${fimNum}` : 'NULL::int';

	const sqlQuery = `
		WITH comercio AS (
			${queryAll}
		),
		cobertura AS (
			SELECT
				MIN(ano * 12 + (mes - 1))::int AS min_cov_idx,
				MAX(ano * 12 + (mes - 1))::int AS max_cov_idx
			FROM comercio_exterior
		),
		intervalo AS (
			SELECT
				COALESCE(
					CASE WHEN ${anoInicioLiteral} IS NOT NULL THEN ${anoInicioLiteral} * 12 ELSE NULL END,
					(SELECT MIN(ano * 12 + (mes - 1))::int FROM comercio),
					(SELECT min_cov_idx FROM cobertura)
				) AS start_idx,
				COALESCE(
					CASE WHEN ${anoFimLiteral} IS NOT NULL THEN ${anoFimLiteral} * 12 + 11 ELSE NULL END,
					(SELECT MAX(ano * 12 + (mes - 1))::int FROM comercio),
					(SELECT max_cov_idx FROM cobertura)
				) AS end_idx
		),
		janela_anterior AS (
			SELECT
				i.start_idx,
				i.end_idx,
				(i.end_idx - i.start_idx + 1) AS span_meses,
				i.start_idx - (i.end_idx - i.start_idx + 1) AS prev_start_idx,
				i.start_idx - 1 AS prev_end_idx,
				c.min_cov_idx,
				c.max_cov_idx
			FROM intervalo i
			CROSS JOIN cobertura c
			WHERE i.start_idx IS NOT NULL
				AND i.end_idx IS NOT NULL
				AND i.end_idx >= i.start_idx
		),
		totais AS (
			SELECT
				COALESCE(SUM(valor_usd_fob), 0)::numeric(14, 2) AS valor_total_usd,
				COUNT(DISTINCT cnpj)::int AS quantidade_empresas
			FROM comercio
		),
		total_anterior AS (
			SELECT
				COALESCE(SUM(ce.valor_usd_fob), 0)::numeric(14, 2) AS valor_anterior_usd
			FROM comercio_exterior ce
			CROSS JOIN janela_anterior ja
			WHERE (ce.ano * 12 + (ce.mes - 1)) BETWEEN ja.prev_start_idx AND ja.prev_end_idx
				${priorWhereExtra}
		),
		variacao AS (
			SELECT
				CASE
					WHEN ja.prev_start_idx IS NULL OR ja.prev_end_idx IS NULL THEN NULL
					WHEN ja.min_cov_idx IS NULL OR ja.max_cov_idx IS NULL THEN NULL
					WHEN ja.prev_start_idx < ja.min_cov_idx OR ja.prev_end_idx > ja.max_cov_idx THEN NULL
					WHEN ta.valor_anterior_usd <= 0 THEN NULL
					ELSE ROUND(
						(((t.valor_total_usd - ta.valor_anterior_usd) / ta.valor_anterior_usd) * 100)::numeric,
						2
					)::float8
				END AS variacao_periodo_anterior_pct
			FROM janela_anterior ja
			CROSS JOIN totais t
			CROSS JOIN total_anterior ta
		),
		calendario AS (
			SELECT
				idx,
				TO_CHAR(MAKE_DATE((idx / 12)::int, ((idx % 12) + 1)::int, 1), 'YYYY-MM') AS periodo
			FROM janela_anterior ja
			CROSS JOIN LATERAL generate_series(ja.start_idx, ja.end_idx) AS idx
		),
		mensal AS (
			SELECT
				ano,
				mes,
				TO_CHAR(MAKE_DATE(ano, mes, 1), 'YYYY-MM') AS periodo,
				COALESCE(SUM(valor_usd_fob), 0)::numeric(14, 2) AS valor_usd
			FROM comercio
			GROUP BY ano, mes
		),
		serie_mensal_json AS (
			SELECT COALESCE(
				json_agg(
					json_build_object(
						'periodo', cal.periodo,
						'valorUsd', COALESCE(m.valor_usd, 0)::float8
					)
					ORDER BY cal.idx ASC
				),
				'[]'::json
			) AS serie_mensal
			FROM calendario cal
			LEFT JOIN mensal m
				ON m.periodo = cal.periodo
		),
		por_setor AS (
			SELECT
				c.setor_id,
				s.nome,
				COALESCE(SUM(c.valor_usd_fob), 0)::numeric(14, 2) AS valor_usd
			FROM comercio c
			JOIN setores s ON s.id = c.setor_id
			GROUP BY c.setor_id, s.nome
			ORDER BY valor_usd DESC, c.setor_id ASC
			LIMIT 10
		),
		top_setores_json AS (
			SELECT COALESCE(
				json_agg(
					json_build_object(
						'setorId', ps.setor_id,
						'nome', ps.nome,
						'valorUsd', ps.valor_usd::float8,
						'participacaoPct', COALESCE(
							ROUND(
								((ps.valor_usd / NULLIF((SELECT valor_total_usd FROM totais), 0)) * 100)::numeric,
								2
							)::float8,
							0
						)
					)
					ORDER BY ps.valor_usd DESC, ps.setor_id ASC
				),
				'[]'::json
			) AS top_setores
			FROM por_setor ps
		)
		SELECT json_build_object(
			'kpis', json_build_object(
				'valorTotalUsd', t.valor_total_usd::float8,
				'variacaoPeriodoAnteriorPct', v.variacao_periodo_anterior_pct,
				'quantidadeEmpresas', t.quantidade_empresas
			),
			'serieMensal', sm.serie_mensal,
			'topSetores', ts.top_setores
		) AS resultado
		FROM totais t
		CROSS JOIN variacao v
		CROSS JOIN serie_mensal_json sm
		CROSS JOIN top_setores_json ts;
	`;
	
	try {
		const result = await pool.query(
			sqlQuery,
			filterValues
		);

		return NextResponse.json(
			result.rows[0]['resultado'],
			{ status: 200 }
		);

	} catch (error) {
		console.error("Erro ao buscar dados de visão geral:", error);
		return NextResponse.json( { message: "Falha ao buscar dados de visão geral" }, { status: 500 });
	}
}