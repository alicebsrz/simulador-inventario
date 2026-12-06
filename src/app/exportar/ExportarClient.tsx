"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, Download, FileSpreadsheet } from "lucide-react";
import { baixarCsv, dataParaSufixoArquivo, formatarNumeroCsvBR, montarCsv } from "@/lib/csv";
import type { ContagemExportacao, ProdutoExportacao } from "./actions";

const formatarMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatarDataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function ExportarClient({
  produtos,
  contagens,
}: {
  produtos: ProdutoExportacao[];
  contagens: ContagemExportacao[];
}) {
  const [abaAtiva, setAbaAtiva] = useState<"saldos" | "contagens">("saldos");

  const sufixoData = useMemo(() => dataParaSufixoArquivo(), []);

  function handleBaixarSaldos() {
    const colunas = ["Codigo", "Descricao", "Unidade", "Saldo_Sistemico", "Custo_Unitario", "Localizacao"];
    const linhas = produtos.map((p) => [
      p.codigo,
      p.descricao,
      p.unidadeMed,
      String(p.saldoSistemico),
      formatarNumeroCsvBR(p.custoUnitario),
      p.localizacao ?? "",
    ]);
    const csv = montarCsv(colunas, linhas);
    baixarCsv(csv, `saldos_sistemicos_${sufixoData}.csv`);
  }

  function handleBaixarContagens() {
    const colunas = [
      "Data_Hora",
      "Codigo",
      "Descricao",
      "Aluno",
      "Saldo_Sistemico",
      "Contagem_Fisica",
      "Diferenca",
      "Custo_Unitario",
      "Impacto_Financeiro",
      "Status",
    ];
    const linhas = contagens.map((c) => {
      const diferenca = c.contagemFisica - c.produto.saldoSistemico;
      const impacto = diferenca * c.produto.custoUnitario;
      return [
        formatarDataHora.format(new Date(c.data)),
        c.produto.codigo,
        c.produto.descricao,
        c.aluno.nome,
        String(c.produto.saldoSistemico),
        String(c.contagemFisica),
        String(diferenca),
        formatarNumeroCsvBR(c.produto.custoUnitario),
        formatarNumeroCsvBR(impacto),
        c.status,
      ];
    });
    const csv = montarCsv(colunas, linhas);
    baixarCsv(csv, `contagens_lancadas_${sufixoData}.csv`);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
              <FileSpreadsheet size={20} className="text-sky-400" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">Saldos sistêmicos</h2>
              <p className="text-xs text-zinc-500">{produtos.length} itens</p>
            </div>
          </div>
          <p className="text-sm text-zinc-400">
            Exporta o cadastro completo de produtos com saldo, custo unitário e localização.
          </p>
          <button
            type="button"
            onClick={handleBaixarSaldos}
            disabled={produtos.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-sky-500/40"
          >
            <Download size={16} />
            Baixar CSV — Saldos
          </button>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
              <ClipboardCheck size={20} className="text-emerald-400" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">Contagens lançadas</h2>
              <p className="text-xs text-zinc-500">{contagens.length} contagens</p>
            </div>
          </div>
          <p className="text-sm text-zinc-400">
            Exporta todas as contagens registradas, com diferenças e impacto financeiro calculados.
          </p>
          <button
            type="button"
            onClick={handleBaixarContagens}
            disabled={contagens.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#141416] px-4 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:border-sky-500/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={16} />
            Baixar CSV — Contagens
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800/80 bg-[#141416] overflow-hidden">
        <div className="flex items-center gap-1 border-b border-zinc-800/80 p-2">
          <button
            type="button"
            onClick={() => setAbaAtiva("saldos")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              abaAtiva === "saldos" ? "bg-sky-500/10 text-sky-400 border border-sky-500/20" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Prévia dos saldos
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("contagens")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              abaAtiva === "contagens" ? "bg-sky-500/10 text-sky-400 border border-sky-500/20" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Prévia das contagens
          </button>
        </div>

        {abaAtiva === "saldos" ? (
          <PreviaSaldos produtos={produtos} />
        ) : (
          <PreviaContagens contagens={contagens} />
        )}
      </div>
    </div>
  );
}

function PreviaSaldos({ produtos }: { produtos: ProdutoExportacao[] }) {
  if (produtos.length === 0) {
    return <p className="py-16 text-center text-sm text-zinc-500">Nenhum produto cadastrado.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
            <th className="p-4 font-semibold">Código</th>
            <th className="p-4 font-semibold">Descrição</th>
            <th className="p-4 font-semibold">Unidade</th>
            <th className="p-4 text-right font-semibold">Saldo</th>
            <th className="p-4 text-right font-semibold">Custo unit.</th>
            <th className="p-4 font-semibold">Localização</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/60">
          {produtos.map((p) => (
            <tr key={p.id} className="hover:bg-zinc-800/20 transition-colors">
              <td className="p-4 font-mono text-sm text-sky-400">{p.codigo}</td>
              <td className="p-4 text-sm text-zinc-100">{p.descricao}</td>
              <td className="p-4 text-sm text-zinc-400">{p.unidadeMed}</td>
              <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">{p.saldoSistemico}</td>
              <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">
                {formatarMoeda.format(p.custoUnitario)}
              </td>
              <td className="p-4 text-sm text-zinc-400">{p.localizacao ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PreviaContagens({ contagens }: { contagens: ContagemExportacao[] }) {
  if (contagens.length === 0) {
    return <p className="py-16 text-center text-sm text-zinc-500">Nenhuma contagem registrada ainda.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
            <th className="p-4 font-semibold">Data/Hora</th>
            <th className="p-4 font-semibold">Código</th>
            <th className="p-4 font-semibold">Descrição</th>
            <th className="p-4 font-semibold">Aluno</th>
            <th className="p-4 text-right font-semibold">Sist.</th>
            <th className="p-4 text-right font-semibold">Físico</th>
            <th className="p-4 text-right font-semibold">Impacto</th>
            <th className="p-4 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/60">
          {contagens.map((c) => {
            const diferenca = c.contagemFisica - c.produto.saldoSistemico;
            const impacto = diferenca * c.produto.custoUnitario;
            return (
              <tr key={c.id} className="hover:bg-zinc-800/20 transition-colors">
                <td className="p-4 text-sm text-zinc-400">{formatarDataHora.format(new Date(c.data))}</td>
                <td className="p-4 font-mono text-sm text-sky-400">{c.produto.codigo}</td>
                <td className="p-4 text-sm text-zinc-100">{c.produto.descricao}</td>
                <td className="p-4 text-sm text-zinc-400">{c.aluno.nome}</td>
                <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">
                  {c.produto.saldoSistemico}
                </td>
                <td className="p-4 text-right text-sm text-zinc-200 font-mono tabular-nums">{c.contagemFisica}</td>
                <td
                  className={`p-4 text-right text-sm font-mono tabular-nums ${
                    impacto >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatarMoeda.format(impacto)}
                </td>
                <td className="p-4 text-sm">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      c.status === "OK"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                        : "border-rose-500/20 bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
