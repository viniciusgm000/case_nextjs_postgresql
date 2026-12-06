import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
	try {
		const result = await pool.query('SELECT * FROM empresas ORDER BY uf ASC');
		return NextResponse.json({ 'empresas': result.rows }, { status: 200 });
	} catch (error) {
		console.error("Erro ao listar empresas:", error);
		return NextResponse.json( { message: "Falha em listar empresas" }, { status: 500 });
	}
}