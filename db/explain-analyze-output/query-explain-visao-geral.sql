EXPLAIN (ANALYZE, BUFFERS)
WITH comercio AS (
				SELECT * FROM comercio_exterior WHERE uf = 'PR' AND fluxo = 'exportacao' AND ano >= 2024 AND ano <= 2025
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
												CASE WHEN 2024 IS NOT NULL THEN 2024 * 12 ELSE NULL END,
												(SELECT MIN(ano * 12 + (mes - 1))::int FROM comercio),
												(SELECT min_cov_idx FROM cobertura)
								) AS start_idx,
								COALESCE(
												CASE WHEN 2025 IS NOT NULL THEN 2025 * 12 + 11 ELSE NULL END,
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
									AND uf = 'PR' AND fluxo = 'exportacao'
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