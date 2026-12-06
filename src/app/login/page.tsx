"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Package, User } from "lucide-react";
import { fazerLogin } from "./actions";

export default function LoginPage() {
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (!matricula.trim() || !senha) {
      setErro("Preencha o usuário e a senha.");
      return;
    }

    setCarregando(true);
    const resultado = await fazerLogin(matricula, senha);

    if (resultado.sucesso) {
      // Força o recarregamento total para o middleware e a Navbar lerem o novo cookie imediatamente
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/";
    } else {
      setErro(resultado.erro);
      setCarregando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B0B0C] p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-500/20 bg-sky-500/10 text-sky-400">
            <Package size={26} />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">Inventário</h1>
            <p className="text-sm text-zinc-400">Entre com seu usuário e senha para acessar o simulador.</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-zinc-800/80 bg-[#141416] p-6 shadow-2xl sm:p-8"
        >
          {erro && (
            <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              <AlertCircle size={16} className="shrink-0" />
              {erro}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Usuário / Matrícula</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  placeholder="Digite seu usuário..."
                  className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] py-3 pl-10 pr-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Senha</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] py-3 pl-10 pr-10 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-sky-500/50"
            >
              {carregando && <Loader2 size={16} className="animate-spin" />}
              Entrar
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-600">Sistema de Gestão de Inventário Didático</p>
      </div>
    </div>
  );
}
