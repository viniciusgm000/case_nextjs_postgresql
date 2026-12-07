CREATE TABLE IF NOT EXISTS setores (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    grupo TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS empresas (
    cnpj TEXT PRIMARY KEY,
    razao_social TEXT NOT NULL,
    uf CHAR(2) NOT NULL,
    setor_id TEXT NOT NULL REFERENCES setores(id),
    porte TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cadeia (
    origem_setor_id TEXT NOT NULL REFERENCES setores(id),
    destino_setor_id TEXT NOT NULL REFERENCES setores(id),
    intensidade NUMERIC(6, 4) NOT NULL CHECK (intensidade >= 0),
    PRIMARY KEY (origem_setor_id, destino_setor_id),
    CHECK (origem_setor_id <> destino_setor_id)
);

CREATE TABLE IF NOT EXISTS comercio_exterior (
    id BIGSERIAL PRIMARY KEY,
    ano SMALLINT NOT NULL CHECK (ano >= 1900),
    mes SMALLINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    cnpj TEXT NOT NULL REFERENCES empresas(cnpj),
    uf CHAR(2) NOT NULL,
    setor_id TEXT NOT NULL REFERENCES setores(id),
    pais_parceiro TEXT NOT NULL,
    fluxo TEXT NOT NULL CHECK (fluxo IN ('exportacao', 'importacao')),
    valor_usd_fob NUMERIC(14, 2) NOT NULL CHECK (valor_usd_fob >= 0),
    peso_kg NUMERIC(14, 3) NOT NULL CHECK (peso_kg >= 0),
    UNIQUE (ano, mes, cnpj, pais_parceiro, fluxo)
);

CREATE INDEX CONCURRENTLY idx_ce_fluxo_uf_setor_ano_mes_inc
ON comercio_exterior (fluxo, uf, setor_id, ano, mes)
INCLUDE (valor_usd_fob, cnpj);

CREATE INDEX CONCURRENTLY idx_ce_ano_mes_idx_fluxo_uf_setor
ON comercio_exterior (((ano * 12) + (mes - 1)), fluxo, uf, setor_id)
INCLUDE (valor_usd_fob);

CREATE INDEX CONCURRENTLY idx_ce_uf_fluxo_ano_inc
ON comercio_exterior (uf, fluxo, ano)
INCLUDE (setor_id, valor_usd_fob, cnpj);


CREATE INDEX CONCURRENTLY idx_cadeia_origem_setor_id
ON cadeia (origem_setor_id)
INCLUDE (destino_setor_id, intensidade);

CREATE INDEX CONCURRENTLY idx_cadeia_destino_setor_id
ON cadeia (destino_setor_id)
INCLUDE (origem_setor_id, intensidade);

CREATE INDEX CONCURRENTLY idx_empresas_setor_id_cnpj
ON empresas (setor_id)
INCLUDE (cnpj);