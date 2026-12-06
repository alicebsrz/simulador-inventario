"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardCheck, Loader2, MapPin, Package, Search } from "lucide-react";
import {
  listarDadosContagem,
  registrarContagem,
  type ContagemRecente,
  type ProdutoContagem,
} from "./actions";

function lerCookie(nome: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${nome}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

const formatadorDataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function ContagemClient() {
  const searchParams = useSearchParams();
  const produtoIdDaUrl = searchParams.get("produtoId");

  const [produtos, setProdutos] = useState<ProdutoContagem[]>([]);
  const [ultimasContagens, setUltimasContagens] = useState<ContagemRecente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const [busca, setBusca] = useState("");
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState<string | null>(null);
  const [quantidade, setQuantidade] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const quantidadeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sessaoCookie = lerCookie("simulador_session");
    if (sessaoCookie) {
      try {
        const usuario = JSON.parse(sessaoCookie);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza estado com o cookie lido do navegador
        setIsAdmin(usuario?.perfil === "ADMIN");
      } catch {
        console.error("Erro ao ler sessão");
      }
    }
    carregarDados();
  }, []);

  // Pré-seleciona o produto vindo da URL (ex: botão "Recontar"/"Contar" do Dashboard)
  useEffect(() => {
    if (produtoIdDaUrl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza seleção com o parâmetro produtoId da URL
      setProdutoSelecionadoId(produtoIdDaUrl);
    }
  }, [produtoIdDaUrl]);

  // Foca o campo de quantidade sempre que um produto é selecionado
  useEffect(() => {
    if (produtoSelecionadoId) {
      quantidadeInputRef.current?.focus();
    }
  }, [produtoSelecionadoId]);

  // Esconde o banner de feedback automaticamente após alguns segundos
  useEffect(() => {
    if (!mensagem) return;
    const timer = setTimeout(() => setMensagem(null), 4000);
    return () => clearTimeout(timer);
  }, [mensagem]);

  async function carregarDados() {
    setCarregando(true);
    const dados = await listarDadosContagem();
    setProdutos(dados.produtos);
    setUltimasContagens(dados.ultimasContagens);
    setCarregando(false);
  }

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return produtos;
    return produtos.filter(
      (p) =>
        p.codigo.toLowerCase().includes(termo) ||
        p.descricao.toLowerCase().includes(termo) ||
        (p.localizacao ?? "").toLowerCase().includes(termo)
    );
  }, [produtos, busca]);

  const produtoSelecionado = produtos.find((p) => p.id === produtoSelecionadoId) ?? null;

  async function handleRegistrar() {
    if (!produtoSelecionado) return;

    const valor = parseInt(quantidade, 10);
    if (quantidade.trim() === "" || Number.isNaN(valor) || valor < 0) {
      setMensagem({ tipo: "erro", texto: "Informe uma quantidade válida (número inteiro maior ou igual a zero)." });
      return;
    }

    setSalvando(true);
    const resultado = await registrarContagem(produtoSelecionado.id, valor);
    setSalvando(false);

    if (resultado.sucesso) {
      setMensagem({ tipo: "sucesso", texto: resultado.mensagem });
      setQuantidade("");
      quantidadeInputRef.current?.focus();
      carregarDados();
    } else {
      setMensagem({ tipo: "erro", texto: resultado.erro });
    }
  }

  if (!carregando && produtos.length === 0) {
    return (
      <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
        <Cabecalho />
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] py-20 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/60">
            <Package size={24} className="text-zinc-600" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-zinc-300">Nenhum item cadastrado para contagem</p>
            {isAdmin && (
              <p className="text-xs text-zinc-500">
                Cadastre produtos em{" "}
                <Link href="/itens" className="text-sky-400 hover:text-sky-300 transition-colors">
                  Itens
                </Link>{" "}
                para começar a contar.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
      <Cabecalho />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Esquerda: formulário de lançamento */}
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-5 lg:col-span-5">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, nome ou localização..."
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] py-2.5 pl-9 pr-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
            />
          </div>

          {mensagem && (
            <p
              className={`rounded-lg border px-3 py-2 text-sm ${
                mensagem.tipo === "sucesso"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                  : "border-rose-500/20 bg-rose-500/10 text-rose-400"
              }`}
            >
              {mensagem.texto}
            </p>
          )}

          <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
            {carregando && (
              <div className="flex items-center justify-center gap-2 py-8 text-zinc-500">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Carregando produtos...</span>
              </div>
            )}

            {!carregando && produtosFiltrados.length === 0 && (
              <p className="py-8 text-center text-sm text-zinc-500">Nenhum item encontrado para a busca.</p>
            )}

            {produtosFiltrados.map((p) => {
              const selecionado = p.id === produtoSelecionadoId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProdutoSelecionadoId(p.id)}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    selecionado
                      ? "border-sky-500/40 bg-sky-500/5"
                      : "border-transparent hover:border-zinc-800 hover:bg-zinc-900/60"
                  }`}
                >
                  {p.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniatura pode ser um Data URL base64 salvo no banco
                    <img src={p.fotoUrl} alt={p.descricao} className="h-9 w-9 rounded-lg object-cover shrink-0" />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 shrink-0">
                      <Package size={16} className="text-zinc-600" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      <span className="font-mono text-sky-400">{p.codigo}</span> · {p.descricao}
                    </p>
                    {p.localizacao && (
                      <p className="flex items-center gap-1 truncate text-xs text-zinc-500">
                        <MapPin size={11} />
                        {p.localizacao}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {produtoSelecionado && (
            <div className="flex flex-col gap-4 border-t border-zinc-800/80 pt-4">
              <div className="flex items-center gap-3">
                {produtoSelecionado.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniatura pode ser um Data URL base64 salvo no banco
                  <img
                    src={produtoSelecionado.fotoUrl}
                    alt={produtoSelecionado.descricao}
                    className="h-12 w-12 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 shrink-0">
                    <Package size={20} className="text-zinc-600" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    <span className="font-mono text-sky-400">{produtoSelecionado.codigo}</span> ·{" "}
                    {produtoSelecionado.descricao}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {produtoSelecionado.unidadeMed}
                    {produtoSelecionado.localizacao ? ` · ${produtoSelecionado.localizacao}` : ""}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Quantidade contada</label>
                <input
                  ref={quantidadeInputRef}
                  type="number"
                  min={0}
                  step={1}
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRegistrar();
                  }}
                  placeholder="0"
                  className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-4 py-3 text-2xl font-semibold text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
                />
              </div>

              <button
                type="button"
                onClick={handleRegistrar}
                disabled={salvando}
                className="flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-sky-500/50 transition-colors"
              >
                {salvando && <Loader2 size={16} className="animate-spin" />}
                Registrar contagem
              </button>
            </div>
          )}
        </div>

        {/* Direita: últimas contagens lançadas */}
        <div className="rounded-2xl border border-zinc-800/80 bg-[#141416] overflow-hidden lg:col-span-7">
          <div className="border-b border-zinc-800/80 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-100">Últimas contagens lançadas</h2>
          </div>

          {ultimasContagens.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-500">Nenhuma contagem registrada ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="p-4 font-semibold">Código</th>
                    <th className="p-4 font-semibold">Produto</th>
                    <th className="p-4 text-right font-semibold">Qtd.</th>
                    <th className="p-4 font-semibold">Responsável</th>
                    <th className="p-4 font-semibold">Horário</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {ultimasContagens.map((c) => (
                    <tr key={c.id} className="hover:bg-zinc-800/20 transition-colors">
                      <td className="p-4 font-mono text-sm text-sky-400">{c.codigo}</td>
                      <td className="p-4 text-sm text-zinc-100">{c.descricao}</td>
                      <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">
                        {c.contagemFisica}
                      </td>
                      <td className="p-4 text-sm text-zinc-400">{c.responsavel}</td>
                      <td className="p-4 text-sm text-zinc-500">{formatadorDataHora.format(new Date(c.data))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Cabecalho() {
  return (
    <div className="flex items-center gap-4">
      <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 sm:flex">
        <ClipboardCheck size={22} className="text-sky-400" />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Contagem</h1>
        <p className="text-sm text-zinc-400">Selecione um item e informe a quantidade encontrada fisicamente.</p>
      </div>
    </div>
  );
}
