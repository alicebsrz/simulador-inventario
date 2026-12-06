"use server";

import { prisma } from "../../lib/prisma";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

type Resultado = { sucesso: true; mensagem: string } | { sucesso: false; erro: string };

const SUPER_ADMIN_MATRICULA = "Leandro_Pimentel";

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

export async function listarUsuarios() {
  try {
    return await prisma.aluno.findMany({
      orderBy: [{ perfil: "asc" }, { nome: "asc" }],
    });
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    return [];
  }
}

export async function criarUsuario(dados: {
  nome: string;
  matricula: string;
  senha?: string;
  perfil: string;
}): Promise<Resultado> {
  if (!(await verificarAdmin())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    const nome = dados.nome?.trim();
    const matricula = dados.matricula?.trim();

    if (!nome || !matricula) {
      return { sucesso: false, erro: "Preencha o nome e a matrícula." };
    }

    const existe = await prisma.aluno.findUnique({ where: { matricula } });
    if (existe) {
      return { sucesso: false, erro: "Já existe um usuário com esta matrícula/login." };
    }

    const perfil = dados.perfil === "ADMIN" ? "ADMIN" : "ALUNO";

    await prisma.aluno.create({
      data: {
        nome,
        matricula,
        senha: dados.senha?.trim() || "1234",
        perfil,
      },
    });

    revalidatePath("/configuracoes");
    return { sucesso: true, mensagem: "Usuário cadastrado com sucesso!" };
  } catch (error) {
    console.error("Erro ao criar usuário:", error);
    return { sucesso: false, erro: "Erro de comunicação com o banco de dados." };
  }
}

export async function excluirUsuario(id: string): Promise<Resultado> {
  if (!(await verificarAdmin())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    const usuario = await prisma.aluno.findUnique({ where: { id } });

    if (usuario?.matricula === SUPER_ADMIN_MATRICULA) {
      return { sucesso: false, erro: "O Super Administrador não pode ser excluído do sistema." };
    }

    await prisma.aluno.delete({ where: { id } });
    revalidatePath("/configuracoes");
    return { sucesso: true, mensagem: "Usuário excluído com sucesso." };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2003" || error.code === "P2014")
    ) {
      return {
        sucesso: false,
        erro: "Este usuário já possui contagens registradas. Zere a aula antes de excluí-lo.",
      };
    }

    console.error("Erro ao excluir usuário:", error);
    return { sucesso: false, erro: "Erro ao comunicar com a base de dados." };
  }
}

// Apaga apenas os dados transacionais da simulação; produtos e usuários permanecem
export async function zerarDadosAula(): Promise<Resultado> {
  if (!(await verificarAdmin())) {
    return { sucesso: false, erro: "Acesso negado." };
  }

  try {
    await prisma.inventario.deleteMany({});
    await prisma.movimentacao.deleteMany({});

    revalidatePath("/");
    revalidatePath("/contagem");
    revalidatePath("/exportar");

    return {
      sucesso: true,
      mensagem: "Dados da aula limpos com sucesso! O simulador está zerado e pronto para a próxima turma.",
    };
  } catch (error) {
    console.error("Erro ao zerar dados da aula:", error);
    return { sucesso: false, erro: "Erro ao comunicar com o banco de dados para limpar a simulação." };
  }
}
