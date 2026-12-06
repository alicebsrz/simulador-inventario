"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertOctagon, Eye, EyeOff, Loader2, Lock, Search, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { criarUsuario, excluirUsuario, listarUsuarios, zerarDadosAula } from "./actions";
import type { Aluno } from "@prisma/client";

const SUPER_ADMIN_MATRICULA = "Leandro_Pimentel";

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

export default function ConfiguracoesPage() {
  const [usuarios, setUsuarios] = useState<Aluno[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState("ALUNO");
  const [salvando, setSalvando] = useState(false);
  const [feedbackNovoUsuario, setFeedbackNovoUsuario] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(
    null
  );

  const [zerando, setZerando] = useState(false);

  const [busca, setBusca] = useState("");
  const [senhasVisiveis, setSenhasVisiveis] = useState<Set<string>>(new Set());

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function carregarUsuarios() {
    setCarregando(true);
    const dados = await listarUsuarios();
    setUsuarios(dados);
    setCarregando(false);
  }

  async function handleCriarUsuario() {
    if (!nome.trim() || !matricula.trim()) {
      setFeedbackNovoUsuario({ tipo: "erro", texto: "Preencha o nome e a matrícula." });
      return;
    }

    setSalvando(true);
    const resultado = await criarUsuario({ nome, matricula, senha, perfil });
    setSalvando(false);

    if (resultado.sucesso) {
      setFeedbackNovoUsuario({ tipo: "sucesso", texto: resultado.mensagem });
      setNome("");
      setMatricula("");
      setSenha("");
      setPerfil("ALUNO");
      carregarUsuarios();
    } else {
      setFeedbackNovoUsuario({ tipo: "erro", texto: resultado.erro });
    }
  }

  async function handleExcluirUsuario(id: string) {
    if (!window.confirm("Deseja realmente excluir este usuário?")) return;
    const resultado = await excluirUsuario(id);
    if (resultado.sucesso) {
      carregarUsuarios();
    } else {
      window.alert(resultado.erro);
    }
  }

  async function handleZerarAula() {
    const confirmado = window.confirm(
      "Isso vai apagar todas as contagens e movimentações da aula atual (os produtos e usuários cadastrados permanecem). Deseja continuar?"
    );
    if (!confirmado) return;

    setZerando(true);
    const resultado = await zerarDadosAula();
    setZerando(false);

    window.alert(resultado.sucesso ? resultado.mensagem : resultado.erro);
  }

  function alternarVisibilidadeSenha(id: string) {
    setSenhasVisiveis((anterior) => {
      const novo = new Set(anterior);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  const usuariosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return usuarios;
    return usuarios.filter(
      (u) => u.nome.toLowerCase().includes(termo) || u.matricula.toLowerCase().includes(termo)
    );
  }, [usuarios, busca]);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Usuários e Configurações</h1>
        <p className="text-sm text-zinc-400">Cadastre contas de alunos e gerencie os dados da simulação.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Esquerda */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* Novo usuário */}
          <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <UserPlus size={16} className="text-sky-400" />
              Novo usuário
            </h2>

            {feedbackNovoUsuario && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  feedbackNovoUsuario.tipo === "sucesso"
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                    : "border-rose-500/20 bg-rose-500/10 text-rose-400"
                }`}
              >
                {feedbackNovoUsuario.texto}
              </p>
            )}

            <div className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="Nome completo"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
              />
              <input
                type="text"
                placeholder="Usuário / Matrícula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
              />
              <input
                type="text"
                placeholder="Senha (padrão: 1234)"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
              />
              <select
                value={perfil}
                onChange={(e) => setPerfil(e.target.value)}
                className="w-full cursor-pointer rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
              >
                <option value="ALUNO">Aluno</option>
                <option value="ADMIN">Administrador</option>
              </select>

              <button
                type="button"
                onClick={handleCriarUsuario}
                disabled={salvando}
                className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-sky-500/50"
              >
                {salvando && <Loader2 size={16} className="animate-spin" />}
                Criar usuário
              </button>
            </div>
          </div>

          {/* Zona de perigo */}
          <div className="flex flex-col gap-3 rounded-2xl border border-rose-900/40 bg-rose-950/20 p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-rose-400">
              <AlertOctagon size={16} />
              Zona de perigo
            </h2>
            <p className="text-xs text-rose-300/70">
              Apaga todas as contagens e movimentações da aula atual. Os produtos e usuários cadastrados são
              mantidos.
            </p>
            <button
              type="button"
              onClick={handleZerarAula}
              disabled={zerando}
              className="flex items-center justify-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-400 transition-colors hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {zerando ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Zerar simulação
            </button>
          </div>
        </div>

        {/* Direita: contas cadastradas */}
        <div className="rounded-2xl border border-zinc-800/80 bg-[#141416] overflow-hidden lg:col-span-8">
          <div className="flex flex-col gap-3 border-b border-zinc-800/80 p-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <Users size={16} className="text-sky-400" />
              Contas cadastradas
            </h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por nome ou matrícula..."
                  className="w-56 rounded-lg border border-zinc-800 bg-[#0B0B0C] py-2 pl-8 pr-3 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
                />
              </div>
              <span className="whitespace-nowrap text-xs text-zinc-500">
                {usuariosFiltrados.length} conta{usuariosFiltrados.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          {carregando ? (
            <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
              <Loader2 size={16} className="animate-spin" />
              <span className="text-sm">Carregando usuários...</span>
            </div>
          ) : usuariosFiltrados.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">Nenhum usuário encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="p-4 font-semibold">Usuário</th>
                    <th className="p-4 font-semibold">Login</th>
                    <th className="p-4 font-semibold">Senha</th>
                    <th className="p-4 font-semibold">Perfil</th>
                    <th className="p-4 text-right font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {usuariosFiltrados.map((usuario) => {
                    const isAdmin = usuario.perfil === "ADMIN";
                    const senhaVisivel = senhasVisiveis.has(usuario.id);
                    return (
                      <tr key={usuario.id} className="hover:bg-zinc-800/20 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-xs font-semibold text-zinc-300">
                              {obterIniciais(usuario.nome)}
                            </span>
                            <span className="truncate text-sm font-medium text-zinc-100">{usuario.nome}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-sm text-sky-400">{usuario.matricula}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Lock size={12} className="text-zinc-600" />
                            <span className="font-mono text-sm text-zinc-400">
                              {senhaVisivel ? usuario.senha : "••••••"}
                            </span>
                            <button
                              type="button"
                              onClick={() => alternarVisibilidadeSenha(usuario.id)}
                              className="text-zinc-600 hover:text-zinc-300 transition-colors"
                              aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
                            >
                              {senhaVisivel ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                              isAdmin
                                ? "border-sky-500/20 bg-sky-500/10 text-sky-400"
                                : "border-zinc-700 bg-zinc-800/60 text-zinc-400"
                            }`}
                          >
                            {isAdmin && <ShieldCheck size={11} />}
                            {usuario.perfil}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {usuario.matricula !== SUPER_ADMIN_MATRICULA && (
                            <button
                              type="button"
                              onClick={() => handleExcluirUsuario(usuario.id)}
                              className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                              title="Excluir usuário"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
