"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import * as xlsx from "xlsx";
import type { Produto } from "@prisma/client";
import { listarItens, excluirItem, importarItensExcel } from "./actions";
import { ItemModal } from "./ItemModal";

type CampoOrdenacao = "codigo" | "descricao" | "unidadeMed" | "saldoSistemico" | "custoUnitario" | "localizacao";

const COLUNAS: { campo: CampoOrdenacao; label: string; alinhamento?: "right" | "center" }[] = [
  { campo: "codigo", label: "Código" },
  { campo: "descricao", label: "Nome" },
  { campo: "unidadeMed", label: "Unidade", alinhamento: "center" },
  { campo: "saldoSistemico", label: "Saldo sistêmico", alinhamento: "right" },
  { campo: "custoUnitario", label: "Custo unitário", alinhamento: "right" },
  { campo: "localizacao", label: "Localização" },
];

const formatadorMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Normaliza o nome de uma coluna do Excel (remove acentos/maiúsculas) para casar com variações aceitas
function normalizarChave(chave: string): string {
  return chave
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function buscarValor(linha: Record<string, unknown>, possiveisNomes: string[]): unknown {
  const entradas = Object.entries(linha).reduce<Record<string, unknown>>((acc, [chave, valor]) => {
    acc[normalizarChave(chave)] = valor;
    return acc;
  }, {});

  for (const nome of possiveisNomes) {
    const valor = entradas[normalizarChave(nome)];
    if (valor !== undefined && valor !== null && String(valor).trim() !== "") {
      return valor;
    }
  }
  return undefined;
}

export default function ItensPage() {
  const [itens, setItens] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [ordenacao, setOrdenacao] = useState<{ campo: CampoOrdenacao; direcao: "asc" | "desc" }>({
    campo: "codigo",
    direcao: "asc",
  });
  const [modalAberto, setModalAberto] = useState(false);
  const [itemEditando, setItemEditando] = useState<Produto | null>(null);
  const [importando, setImportando] = useState(false);
  const [mensagemImportacao, setMensagemImportacao] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(
    null
  );
  const [perfil, setPerfil] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = perfil === "ADMIN";

  useEffect(() => {
    carregarItens();
  }, []);

  // Lê o perfil do usuário no cookie de sessão apenas para controlar a visibilidade do botão de excluir
  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )simulador_session=([^;]*)/);
    if (!match) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza estado com o cookie lido do navegador
      setPerfil(null);
      return;
    }
    try {
      const usuario = JSON.parse(decodeURIComponent(match[1]));
      setPerfil(usuario?.perfil ?? null);
    } catch {
      setPerfil(null);
    }
  }, []);

  async function carregarItens() {
    setCarregando(true);
    const dados = await listarItens();
    setItens(dados);
    setCarregando(false);
  }

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = termo
      ? itens.filter(
          (item) =>
            item.codigo.toLowerCase().includes(termo) ||
            item.descricao.toLowerCase().includes(termo) ||
            (item.localizacao ?? "").toLowerCase().includes(termo)
        )
      : itens;

    const ordenados = [...filtrados].sort((a, b) => {
      const valorA = a[ordenacao.campo];
      const valorB = b[ordenacao.campo];

      let comparacao = 0;
      if (typeof valorA === "number" && typeof valorB === "number") {
        comparacao = valorA - valorB;
      } else {
        comparacao = String(valorA ?? "").localeCompare(String(valorB ?? ""), "pt-BR", { sensitivity: "base" });
      }

      return ordenacao.direcao === "asc" ? comparacao : -comparacao;
    });

    return ordenados;
  }, [itens, busca, ordenacao]);

  function alternarOrdenacao(campo: CampoOrdenacao) {
    setOrdenacao((atual) =>
      atual.campo === campo
        ? { campo, direcao: atual.direcao === "asc" ? "desc" : "asc" }
        : { campo, direcao: "asc" }
    );
  }

  function abrirModalNovo() {
    setItemEditando(null);
    setModalAberto(true);
  }

  function abrirModalEdicao(item: Produto) {
    setItemEditando(item);
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
    setItemEditando(null);
  }

  function aoSalvarItem() {
    fecharModal();
    carregarItens();
  }

  async function handleExcluir(item: Produto) {
    const confirmado = window.confirm(`Deseja realmente excluir o item "${item.descricao}"?`);
    if (!confirmado) return;

    const resultado = await excluirItem(item.id);
    if (resultado.sucesso) {
      carregarItens();
    } else {
      window.alert("⚠️ " + resultado.erro);
    }
  }

  function handleImportarExcel(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;

    setImportando(true);
    setMensagemImportacao(null);

    const leitor = new FileReader();
    leitor.onload = async (eventoLeitor) => {
      try {
        const dados = new Uint8Array(eventoLeitor.target?.result as ArrayBuffer);
        const planilha = xlsx.read(dados, { type: "array" });
        const linhas = xlsx.utils.sheet_to_json(planilha.Sheets[planilha.SheetNames[0]]) as Record<
          string,
          unknown
        >[];

        const itensParaImportar = linhas
          .map((linha) => {
            const codigo = buscarValor(linha, ["Codigo", "Código", "SKU", "codigo"]);
            const descricao = buscarValor(linha, ["Descricao", "Descrição", "Nome", "Produto", "descricao"]);
            const saldo = buscarValor(linha, ["Saldo", "Saldo Sistemico", "Saldo Sistêmico", "Quantidade", "saldo"]);
            const custo = buscarValor(linha, ["Custo", "Custo Unitario", "Custo Unitário", "Valor", "custo"]);
            const unidade = buscarValor(linha, ["Unidade", "UN", "unidade"]);
            const localizacao = buscarValor(linha, [
              "Localizacao",
              "Localização",
              "Endereco",
              "Endereço",
              "localizacao",
            ]);

            if (codigo === undefined) return null;

            return {
              codigo: String(codigo).trim(),
              descricao: descricao !== undefined ? String(descricao).trim() : undefined,
              unidadeMed: unidade !== undefined ? String(unidade).trim() : undefined,
              saldoSistemico: saldo !== undefined ? parseInt(String(saldo), 10) || 0 : 0,
              custoUnitario:
                custo !== undefined ? parseFloat(String(custo).replace(",", ".")) || 0 : undefined,
              localizacao: localizacao !== undefined ? String(localizacao).trim() : undefined,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (itensParaImportar.length === 0) {
          setMensagemImportacao({ tipo: "erro", texto: "Nenhuma linha válida encontrada (verifique a coluna de Código)." });
          return;
        }

        const resultado = await importarItensExcel(itensParaImportar);
        if (resultado.sucesso) {
          setMensagemImportacao({ tipo: "sucesso", texto: resultado.mensagem });
          carregarItens();
        } else {
          setMensagemImportacao({ tipo: "erro", texto: resultado.erro });
        }
      } catch (error) {
        console.error("Erro ao ler Excel:", error);
        setMensagemImportacao({ tipo: "erro", texto: "Erro ao ler o arquivo. Verifique o formato e tente novamente." });
      } finally {
        setImportando(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    leitor.readAsArrayBuffer(arquivo);
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
      <div className="flex flex-col gap-5 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 sm:flex">
            <Package size={22} className="text-sky-400" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Itens</h1>
            <p className="text-sm text-zinc-400">
              Cadastre produtos, saldos sistêmicos, custos e localizações.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            ref={fileInputRef}
            onChange={handleImportarExcel}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importando}
            className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#141416] px-4 py-2.5 text-sm font-medium text-zinc-200 shadow-sm shadow-black/20 hover:border-zinc-700 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
          >
            {importando ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            Importar Excel
          </button>
          <button
            type="button"
            onClick={abrirModalNovo}
            className="flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow-sm shadow-sky-500/20 hover:bg-sky-400 hover:shadow-md hover:shadow-sky-500/30 transition-all"
          >
            <Plus size={16} />
            Novo item
          </button>
        </div>
      </div>

      {mensagemImportacao && (
        <p
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            mensagemImportacao.tipo === "sucesso"
              ? "border-sky-500/20 bg-sky-500/10 text-sky-400"
              : "border-rose-500/20 bg-rose-500/10 text-rose-400"
          }`}
        >
          {mensagemImportacao.texto}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código, nome ou localização..."
            className="w-full rounded-lg border border-zinc-800 bg-[#141416] py-2.5 pl-9 pr-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40 transition-colors"
          />
        </div>
        <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 shrink-0">
          {carregando && <Loader2 size={12} className="animate-spin text-sky-500" />}
          {carregando ? "Carregando..." : `${itensFiltrados.length} ${itensFiltrados.length === 1 ? "item" : "itens"}`}
        </span>
      </div>

      <div className="rounded-2xl border border-zinc-800/80 bg-[#141416] shadow-xl shadow-black/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
                {COLUNAS.map((coluna) => (
                  <th
                    key={coluna.campo}
                    className={`p-4 font-semibold select-none cursor-pointer hover:text-zinc-300 transition-colors ${
                      coluna.alinhamento === "right"
                        ? "text-right"
                        : coluna.alinhamento === "center"
                        ? "text-center"
                        : "text-left"
                    }`}
                    onClick={() => alternarOrdenacao(coluna.campo)}
                  >
                    <span
                      className={`inline-flex items-center gap-1 ${
                        coluna.alinhamento === "right" ? "flex-row-reverse" : ""
                      }`}
                    >
                      {coluna.label}
                      {ordenacao.campo === coluna.campo ? (
                        ordenacao.direcao === "asc" ? (
                          <ArrowUp size={12} className="text-sky-400" />
                        ) : (
                          <ArrowDown size={12} className="text-sky-400" />
                        )
                      ) : (
                        <ArrowUpDown size={12} className="text-zinc-700" />
                      )}
                    </span>
                  </th>
                ))}
                <th className="p-4 text-center font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {itensFiltrados.map((item, indice) => (
                <tr
                  key={item.id}
                  className={`transition-colors hover:bg-zinc-800/30 ${indice % 2 === 1 ? "bg-zinc-900/20" : ""}`}
                >
                  <td className="p-4 font-mono text-sm text-sky-400 font-medium">{item.codigo}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {item.fotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- miniatura pode ser um Data URL base64 salvo no banco
                        <img src={item.fotoUrl} alt={item.descricao} className="h-9 w-9 rounded-lg object-cover shrink-0 ring-1 ring-zinc-800" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 shrink-0">
                          <Package size={16} className="text-zinc-600" />
                        </span>
                      )}
                      <span className="text-sm text-zinc-100 font-medium">{item.descricao}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-block rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-400">
                      {item.unidadeMed}
                    </span>
                  </td>
                  <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">{item.saldoSistemico}</td>
                  <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">
                    {formatadorMoeda.format(item.custoUnitario)}
                  </td>
                  <td className="p-4 text-sm text-zinc-400">{item.localizacao || <span className="text-zinc-700">—</span>}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => abrirModalEdicao(item)}
                        className="rounded-lg p-2 text-zinc-400 hover:bg-sky-500/10 hover:text-sky-400 transition-colors"
                        aria-label={`Editar ${item.descricao}`}
                        title="Editar"
                      >
                        <Pencil size={16} />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleExcluir(item)}
                          className="rounded-lg p-2 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
                          aria-label={`Excluir ${item.descricao}`}
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!carregando && itensFiltrados.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/60">
              <Package size={24} className="text-zinc-600" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-zinc-300">
                {itens.length === 0 ? "Nenhum item cadastrado ainda" : "Nenhum item encontrado"}
              </p>
              <p className="text-xs text-zinc-500 max-w-xs">
                {itens.length === 0
                  ? 'Clique em "Novo item" ou "Importar Excel" para começar.'
                  : "Tente buscar por outro código, nome ou localização."}
              </p>
            </div>
          </div>
        )}
      </div>

      {modalAberto && <ItemModal item={itemEditando} onFechar={fecharModal} onSalvo={aoSalvarItem} />}
    </div>
  );
}
