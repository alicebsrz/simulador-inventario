"use server";

import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type ProdutoContagem = {
  id: string;
  codigo: string;
  descricao: string;
  unidadeMed: string;
  localizacao: string | null;
  fotoUrl: string | null;
};

export type ContagemRecente = {
  id: string;
  codigo: string;
  descricao: string;
  contagemFisica: number;
  responsavel: string;
  data: Date;
};

// Dados da contagem cega: os produtos nunca trazem o saldoSistemico para o aluno não copiar o valor
export async function listarDadosContagem(): Promise<{
  produtos: ProdutoContagem[];
  ultimasContagens: ContagemRecente[];
}> {
  try {
    const [produtos, contagens] = await Promise.all([
      prisma.produto.findMany({
        orderBy: { codigo: "asc" },
        select: {
          id: true,
          codigo: true,
          descricao: true,
          unidadeMed: true,
          localizacao: true,
          fotoUrl: true,
        },
      }),
      prisma.inventario.findMany({
        take: 10,
        orderBy: { data: "desc" },
        include: { produto: true, aluno: true },
      }),
    ]);

    const ultimasContagens: ContagemRecente[] = contagens.map((c) => ({
      id: c.id,
      codigo: c.produto.codigo,
      descricao: c.produto.descricao,
      contagemFisica: c.contagemFisica,
      responsavel: c.aluno.nome,
      data: c.data,
    }));

    return { produtos, ultimasContagens };
  } catch (error) {
    console.error("Erro ao listar dados de contagem:", error);
    return { produtos: [], ultimasContagens: [] };
  }
}

type Resultado = { sucesso: true; mensagem: string } | { sucesso: false; erro: string };

export async function registrarContagem(produtoId: string, contagemFisica: number): Promise<Resultado> {
  try {
    const cookieStore = await cookies();
    const sessaoCookie = cookieStore.get("simulador_session")?.value;
    if (!sessaoCookie) {
      return { sucesso: false, erro: "Sessão expirada. Faça login novamente." };
    }

    let usuario: { id: string };
    try {
      usuario = JSON.parse(sessaoCookie);
    } catch {
      return { sucesso: false, erro: "Sessão expirada. Faça login novamente." };
    }

    if (!Number.isInteger(contagemFisica) || contagemFisica < 0) {
      return { sucesso: false, erro: "Informe uma quantidade inteira maior ou igual a zero." };
    }

    const produto = await prisma.produto.findUnique({ where: { id: produtoId } });
    if (!produto) {
      return { sucesso: false, erro: "Produto não encontrado." };
    }

    const status = contagemFisica === produto.saldoSistemico ? "OK" : "DIVERGENTE";

    await prisma.inventario.create({
      data: {
        produtoId,
        alunoId: usuario.id,
        contagemFisica,
        status,
      },
    });

    revalidatePath("/");
    revalidatePath("/contagem");

    return { sucesso: true, mensagem: "Contagem registrada com sucesso!" };
  } catch (error) {
    console.error("Erro ao registrar contagem:", error);
    return { sucesso: false, erro: "Erro ao comunicar com a base de dados." };
  }
}
