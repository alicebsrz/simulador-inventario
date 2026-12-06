"use server";

import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

type Resultado =
  | { sucesso: true; mensagem: string }
  | { sucesso: false; erro: string };

// Confere, a partir do cookie de sessão, se quem está a chamar a ação é um administrador
async function verificarAdmin(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const sessaoCookie = cookieStore.get("simulador_session")?.value;
    if (!sessaoCookie) return false;

    const usuario = JSON.parse(sessaoCookie);
    return usuario?.perfil === "ADMIN";
  } catch {
    return false;
  }
}

// Confere apenas se existe uma sessão válida (ALUNO ou ADMIN) — usado nas ações que qualquer usuário logado pode executar
async function verificarSessao(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const sessaoCookie = cookieStore.get("simulador_session")?.value;
    if (!sessaoCookie) return false;

    const usuario = JSON.parse(sessaoCookie);
    return Boolean(usuario?.id);
  } catch {
    return false;
  }
}

export async function listarItens() {
  try {
    return await prisma.produto.findMany({
      orderBy: { codigo: "asc" },
    });
  } catch (error) {
    console.error("Erro ao listar itens:", error);
    return [];
  }
}

export type DadosItem = {
  codigo: string;
  descricao: string;
  unidadeMed: string;
  saldoSistemico: number;
  custoUnitario: number;
  localizacao: string | null;
  fotoUrl: string | null;
};

export async function criarItem(dados: DadosItem): Promise<Resultado> {
  if (!(await verificarSessao())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    const codigo = dados.codigo?.trim();
    const descricao = dados.descricao?.trim();

    if (!codigo || !descricao) {
      return { sucesso: false, erro: "Preencha o código e a descrição." };
    }

    const existe = await prisma.produto.findUnique({ where: { codigo } });
    if (existe) {
      return { sucesso: false, erro: "Já existe um item com este código." };
    }

    await prisma.produto.create({
      data: {
        codigo,
        descricao: descricao.toUpperCase(),
        unidadeMed: dados.unidadeMed || "UN",
        saldoSistemico: Number.isFinite(dados.saldoSistemico) ? dados.saldoSistemico : 0,
        custoUnitario: Number.isFinite(dados.custoUnitario) ? dados.custoUnitario : 0,
        localizacao: dados.localizacao || null,
        fotoUrl: dados.fotoUrl || null,
      },
    });

    revalidatePath("/itens");
    return { sucesso: true, mensagem: "Item cadastrado com sucesso!" };
  } catch (error) {
    console.error("Erro ao criar item:", error);
    return { sucesso: false, erro: "Erro de comunicação com a base de dados." };
  }
}

export async function atualizarItem(id: string, dados: DadosItem): Promise<Resultado> {
  if (!(await verificarSessao())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    const codigo = dados.codigo?.trim();
    const descricao = dados.descricao?.trim();

    if (!codigo || !descricao) {
      return { sucesso: false, erro: "Preencha o código e a descrição." };
    }

    const duplicado = await prisma.produto.findFirst({
      where: { codigo, NOT: { id } },
    });
    if (duplicado) {
      return { sucesso: false, erro: "Já existe outro item com este código." };
    }

    await prisma.produto.update({
      where: { id },
      data: {
        codigo,
        descricao: descricao.toUpperCase(),
        unidadeMed: dados.unidadeMed || "UN",
        saldoSistemico: Number.isFinite(dados.saldoSistemico) ? dados.saldoSistemico : 0,
        custoUnitario: Number.isFinite(dados.custoUnitario) ? dados.custoUnitario : 0,
        localizacao: dados.localizacao || null,
        fotoUrl: dados.fotoUrl || null,
      },
    });

    revalidatePath("/itens");
    return { sucesso: true, mensagem: "Item atualizado com sucesso!" };
  } catch (error) {
    console.error("Erro ao atualizar item:", error);
    return { sucesso: false, erro: "Erro de comunicação com a base de dados." };
  }
}

export async function excluirItem(id: string): Promise<Resultado> {
  if (!(await verificarAdmin())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    await prisma.produto.delete({ where: { id } });
    revalidatePath("/itens");
    return { sucesso: true, mensagem: "Item excluído com sucesso!" };
  } catch (error) {
    // P2003/P2014: o produto já possui contagens ou movimentações vinculadas
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2003" || error.code === "P2014")
    ) {
      return {
        sucesso: false,
        erro: "Este item não pode ser excluído enquanto houver contagens ou movimentações vinculadas a ele.",
      };
    }

    console.error("Erro ao excluir item:", error);
    return { sucesso: false, erro: "Erro ao comunicar com a base de dados." };
  }
}

type LinhaExcel = {
  codigo: string;
  descricao?: string;
  unidadeMed?: string;
  saldoSistemico: number;
  custoUnitario?: number;
  localizacao?: string;
};

export async function importarItensExcel(itens: LinhaExcel[]): Promise<Resultado> {
  if (!(await verificarSessao())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    let processados = 0;

    for (const item of itens) {
      const codigo = item.codigo?.trim();
      if (!codigo) continue;

      const existente = await prisma.produto.findUnique({ where: { codigo } });

      if (existente) {
        await prisma.produto.update({
          where: { codigo },
          data: {
            saldoSistemico: Number.isFinite(item.saldoSistemico) ? item.saldoSistemico : existente.saldoSistemico,
            descricao: item.descricao?.trim() ? item.descricao.trim().toUpperCase() : existente.descricao,
            custoUnitario:
              item.custoUnitario !== undefined && Number.isFinite(item.custoUnitario)
                ? item.custoUnitario
                : existente.custoUnitario,
            localizacao: item.localizacao?.trim() ? item.localizacao.trim() : existente.localizacao,
          },
        });
        processados++;
      } else if (item.descricao?.trim()) {
        await prisma.produto.create({
          data: {
            codigo,
            descricao: item.descricao.trim().toUpperCase(),
            unidadeMed: item.unidadeMed?.trim() || "UN",
            saldoSistemico: Number.isFinite(item.saldoSistemico) ? item.saldoSistemico : 0,
            custoUnitario: item.custoUnitario !== undefined && Number.isFinite(item.custoUnitario) ? item.custoUnitario : 0,
            localizacao: item.localizacao?.trim() || null,
          },
        });
        processados++;
      }
    }

    revalidatePath("/itens");
    return { sucesso: true, mensagem: `${processados} itens importados/atualizados com sucesso!` };
  } catch (error) {
    console.error("Erro ao importar itens:", error);
    return { sucesso: false, erro: "Erro ao comunicar com a base de dados durante a importação." };
  }
}
