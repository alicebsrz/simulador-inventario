"use server";

import { prisma } from "../../lib/prisma";
import { cookies } from "next/headers";

type ResultadoLogin = { sucesso: true } | { sucesso: false; erro: string };

export async function fazerLogin(matricula: string, senha: string): Promise<ResultadoLogin> {
  try {
    const matriculaLimpa = matricula.trim();

    const usuario = await prisma.aluno.findUnique({
      where: { matricula: matriculaLimpa },
    });

    if (!usuario || usuario.senha !== senha) {
      return { sucesso: false, erro: "Usuário ou senha incorretos." };
    }

    const dadosSessao = {
      id: usuario.id,
      nome: usuario.nome,
      perfil: usuario.perfil,
    };

    // httpOnly: false pois a Navbar precisa ler nome e perfil via document.cookie no cliente
    const cookieStore = await cookies();
    cookieStore.set("simulador_session", JSON.stringify(dadosSessao), {
      httpOnly: false,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12,
    });

    return { sucesso: true };
  } catch (error) {
    console.error("[fazerLogin] erro inesperado (Prisma/DB?):", error);
    return { sucesso: false, erro: "Erro ao tentar conectar à base de dados." };
  }
}

export async function fazerLogout() {
  const cookieStore = await cookies();
  cookieStore.delete({ name: "simulador_session", path: "/" });
}
