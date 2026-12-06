import json
import os
from pathlib import Path
import time
import psycopg

DATABASE_URL = os.environ["DATABASE_URL"]
SEEDER_DIR = Path(__file__).resolve().parent
DATA_DIR = SEEDER_DIR / "data"


def load_list(filename: str) -> list[dict]:
	path = DATA_DIR / filename
	with path.open("r", encoding="utf-8") as f:
		rows = json.load(f)
	if not isinstance(rows, list):
		raise ValueError(f"{filename} must be a JSON array")
	return rows


def connect_with_retry(dsn: str, retries: int = 15, delay: float = 1.0) -> psycopg.Connection:
	last_exc: Exception | None = None
	for _ in range(retries):
		try:
			return psycopg.connect(dsn)
		except psycopg.OperationalError as exc:
			last_exc = exc
			time.sleep(delay)
	assert last_exc is not None
	raise last_exc


def main() -> None:
	setores = load_list("setores.json")
	empresas = [
		{
			"cnpj": "".join(c for c in r["cnpj"].strip() if c.isdigit()),
			"razao_social": r["razaoSocial"].strip(),
			"uf": r["uf"].strip().upper(),
			"setor_id": r["setorId"].strip(),
			"porte": r["porte"].strip(),
		}
		for r in load_list("empresas.json")
	]
	cadeia = [
		{
			"origem_setor_id": r["origemSetorId"].strip(),
			"destino_setor_id": r["destinoSetorId"].strip(),
			"intensidade": r["intensidade"],
		}
		for r in load_list("cadeia.json")
	]

	empresa_lookup = {e["cnpj"]: e for e in empresas}
	comex = []
	for r in load_list("comercio-exterior.json"):
		cnpj = "".join(c for c in r["cnpj"].strip() if c.isdigit())
		emp = empresa_lookup.get(cnpj)
		uf = (r.get("uf") or (emp["uf"] if emp else "")).strip().upper()
		setor_id = (
			r.get("setor_id") or r.get("setorId") or (emp["setor_id"] if emp else "")
		).strip()

		if emp and (uf != emp["uf"] or setor_id != emp["setor_id"]):
			raise ValueError(
				f"Mismatch for {cnpj} ({r['ano']}-{r['mes']}): "
				f"comex ({uf}, {setor_id}) != empresa ({emp['uf']}, {emp['setor_id']})"
			)

		comex.append(
			{
				"ano": int(r["ano"]),
				"mes": int(r["mes"]),
				"cnpj": cnpj,
				"uf": uf,
				"setor_id": setor_id,
				"pais_parceiro": r["paisParceiro"].strip(),
				"fluxo": r["fluxo"].strip().lower(),
				"valor_usd_fob": r["valorUsdFob"],
				"peso_kg": r["pesoKg"],
			}
		)

	with connect_with_retry(DATABASE_URL) as conn:
		with conn.cursor() as cur:
			cur.executemany(
				"""
				INSERT INTO setores (id, nome, grupo)
				VALUES (%(id)s, %(nome)s, %(grupo)s)
				ON CONFLICT (id) DO UPDATE SET
					nome = EXCLUDED.nome,
					grupo = EXCLUDED.grupo;
				""",
				setores,
			)

			cur.executemany(
				"""
				INSERT INTO empresas (cnpj, razao_social, uf, setor_id, porte)
				VALUES (%(cnpj)s, %(razao_social)s, %(uf)s, %(setor_id)s, %(porte)s)
				ON CONFLICT (cnpj) DO UPDATE SET
					razao_social = EXCLUDED.razao_social,
					uf = EXCLUDED.uf,
					setor_id = EXCLUDED.setor_id,
					porte = EXCLUDED.porte;
				""",
				empresas,
			)

			cur.executemany(
				"""
				INSERT INTO cadeia (origem_setor_id, destino_setor_id, intensidade)
				VALUES (%(origem_setor_id)s, %(destino_setor_id)s, %(intensidade)s)
				ON CONFLICT (origem_setor_id, destino_setor_id) DO UPDATE SET
					intensidade = EXCLUDED.intensidade;
				""",
				cadeia,
			)

			cur.executemany(
				"""
				INSERT INTO comercio_exterior (
					ano, mes, cnpj, uf, setor_id, pais_parceiro, fluxo, valor_usd_fob, peso_kg
				)
				VALUES (
					%(ano)s, %(mes)s, %(cnpj)s, %(uf)s, %(setor_id)s,
					%(pais_parceiro)s, %(fluxo)s, %(valor_usd_fob)s, %(peso_kg)s
				)
				ON CONFLICT (ano, mes, cnpj, pais_parceiro, fluxo) DO UPDATE SET
					uf = EXCLUDED.uf,
					setor_id = EXCLUDED.setor_id,
					valor_usd_fob = EXCLUDED.valor_usd_fob,
					peso_kg = EXCLUDED.peso_kg;
				""",
				comex,
			)

		conn.commit()

	print(
		f"Seeded {len(setores)} setores, {len(empresas)} empresas, "
		f"{len(cadeia)} cadeia rows, and {len(comex)} comercio_exterior rows."
	)


if __name__ == "__main__":
	main()