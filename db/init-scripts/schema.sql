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

/*
	Add indexes to optimize queries if necessary, a index for each relevant field of comercio_exterior should work well enough
*/