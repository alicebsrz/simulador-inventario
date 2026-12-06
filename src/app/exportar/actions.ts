"use server";

import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";

// Confere apenas se existe uma sessão válida (ALUNO ou ADMIN) — exportação fica liberada para qualquer usuário logado
async function verificarSessao(): Promise<boolean> {
  const cookieStore = await cookies();
  const sessaoCookie = cookieStore.get("simulador_session")?.value;
  if (!sessaoCookie) return false;

  try {
    const usuario = JSON.parse(sessaoCookie);
    return Boolean(usuario?.id);
  } catch {
    return false;
  }
}

export type ProdutoExportacao = Awaited<ReturnType<typeof buscarProdutos>>[number];
export type ContagemExportacao = Awaited<ReturnType<typeof buscarContagens>>[number];

function buscarProdutos() {
  return prisma.produto.findMany({ orderBy: { codigo: "asc" } });
}

function buscarContagens() {
  return prisma.inventario.findMany({
    include: { produto: true, aluno: true },
    orderBy: { data: "desc" },
  });
}

type ResultadoExportacao =
  | { sucesso: true; produtos: ProdutoExportacao[]; contagens: ContagemExportacao[] }
  | { sucesso: false; erro: string; produtos: []; contagens: [] };

export async function buscarDadosExportacao(): Promise<ResultadoExportacao> {
  const temSessao = await verificarSessao();
  if (!temSessao) {
    return { sucesso: false, erro: "Acesso negado.", produtos: [], contagens: [] };
  }

  try {
    const [produtos, contagens] = await Promise.all([buscarProdutos(), buscarContagens()]);
    return { sucesso: true, produtos, contagens };
  } catch (error) {
    console.error("Erro ao buscar dados de exportação:", error);
    return { sucesso: false, erro: "Erro ao comunicar com a base de dados.", produtos: [], contagens: [] };
  }
}
