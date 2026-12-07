EXPLAIN (ANALYZE, BUFFERS)
WITH empresa_alvo AS (
				SELECT
								e.cnpj,
								e.razao_social,
								e.setor_id
				FROM empresas e
				WHERE e.cnpj = '99000010000195'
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