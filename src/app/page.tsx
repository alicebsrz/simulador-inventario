import { Suspense } from "react";
import Link from "next/link";
import type { Produto } from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Package,
  PiggyBank,
  Target,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

const META_ACURACIDADE = 98;

const formatarMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function Home() {
  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Início</h1>
        <p className="text-sm text-zinc-400">
          Resumo da acuracidade, divergências e impacto financeiro do inventário.
        </p>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardConteudo />
      </Suspense>
    </div>
  );
}

type InventarioComProduto = Awaited<ReturnType<typeof buscarInventarios>>[number];

async function buscarInventarios() {
  return prisma.inventario.findMany({
    include: { produto: true },
    orderBy: { data: "desc" },
  });
}

async function DashboardConteudo() {
  const [produtos, inventarios] = await Promise.all([prisma.produto.findMany(), buscarInventarios()]);

  // Mapa com a última contagem de cada produto (inventarios já vem ordenado por data desc)
  const ultimaContagemPorProduto = new Map<string, InventarioComProduto>();
  for (const inv of inventarios) {
    if (!ultimaContagemPorProduto.has(inv.produtoId)) {
      ultimaContagemPorProduto.set(inv.produtoId, inv);
    }
  }

  const itensContados = Array.from(ultimaContagemPorProduto.values());
  const itensOK = itensContados.filter((inv) => inv.contagemFisica === inv.produto.saldoSistemico);
  const itensDivergentes = itensContados.filter((inv) => inv.contagemFisica !== inv.produto.saldoSistemico);
  const itensSemContagem = produtos.filter((p) => !ultimaContagemPorProduto.has(p.id));

  const acuracidade =
    itensContados.length > 0 ? Math.round((itensOK.length / itensContados.length) * 100) : 0;

  // Impacto financeiro
  const itensComImpacto = itensContados
    .map((inv) => {
      const diferencaQtd = inv.contagemFisica - inv.produto.saldoSistemico;
      const impacto = diferencaQtd * inv.produto.custoUnitario;
      return { inv, diferencaQtd, impacto };
    })
    .filter((i) => i.impacto !== 0);

  const impactoLiquido = itensComImpacto.reduce((acc, i) => acc + i.impacto, 0);
  const totalPerda = itensComImpacto.filter((i) => i.impacto < 0).reduce((acc, i) => acc + i.impacto, 0);
  const totalGanho = itensComImpacto.filter((i) => i.impacto > 0).reduce((acc, i) => acc + i.impacto, 0);
  const maiorDiferenca = itensComImpacto.reduce<(typeof itensComImpacto)[number] | null>((maior, atual) => {
    if (!maior || Math.abs(atual.impacto) > Math.abs(maior.impacto)) return atual;
    return maior;
  }, null);

  const topImpacto = [...itensComImpacto].sort((a, b) => Math.abs(b.impacto) - Math.abs(a.impacto)).slice(0, 6);

  // Série de acuracidade dos últimos 7 dias (considera todas as contagens feitas em cada dia)
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const serieSemana = Array.from({ length: 7 }, (_, i) => {
    const dia = new Date(hoje);
    dia.setDate(hoje.getDate() - (6 - i));

    const doDia = inventarios.filter((inv) => {
      const d = new Date(inv.data);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === dia.getTime();
    });
    const okDoDia = doDia.filter((inv) => inv.contagemFisica === inv.produto.saldoSistemico).length;

    return {
      label: dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      contagens: doDia.length,
      valor: doDia.length > 0 ? Math.round((okDoDia / doDia.length) * 100) : null,
    };
  });

  return (
    <div className="space-y-6">
      {/* Linha 1 - KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CardAcuracidade acuracidade={acuracidade} itensOK={itensOK.length} itensContados={itensContados.length} />
        <CardDivergencias divergentes={itensDivergentes.length} semContagem={itensSemContagem.length} />
        <CardImpacto
          impactoLiquido={impactoLiquido}
          totalPerda={totalPerda}
          totalGanho={totalGanho}
          maiorDiferenca={maiorDiferenca}
        />
      </div>

      {/* Linha 2 - Gráficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GraficoGauge valor={acuracidade} />
        <GraficoSemana serie={serieSemana} />
        <GraficoImpacto itens={topImpacto} />
      </div>

      {/* Linha 3 - Listas de Ação */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ListaDivergencias itens={itensDivergentes.map((inv) => ({ ...inv, impacto: calcularImpacto(inv) }))} />
        <ListaSemContagem itens={itensSemContagem} />
      </div>
    </div>
  );
}

function calcularImpacto(inv: InventarioComProduto) {
  return (inv.contagemFisica - inv.produto.saldoSistemico) * inv.produto.custoUnitario;
}

/* =========================================================================
   KPIs
   ========================================================================= */

function corFaixaAcuracidade(valor: number) {
  if (valor >= 98) return { texto: "text-emerald-400", fundo: "bg-emerald-500/10 border-emerald-500/20" };
  if (valor >= 70) return { texto: "text-amber-400", fundo: "bg-amber-500/10 border-amber-500/20" };
  return { texto: "text-rose-400", fundo: "bg-rose-500/10 border-rose-500/20" };
}

function CardAcuracidade({
  acuracidade,
  itensOK,
  itensContados,
}: {
  acuracidade: number;
  itensOK: number;
  itensContados: number;
}) {
  const cor = corFaixaAcuracidade(acuracidade);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-400">Acuracidade do estoque</span>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cor.fundo} ${cor.texto}`}>
          Meta {META_ACURACIDADE}%
        </span>
      </div>
      <span className={`text-4xl font-bold tracking-tight ${cor.texto}`}>{acuracidade}%</span>
      <span className="text-xs text-zinc-500">
        {itensOK} de {itensContados} itens conferidos corretos
      </span>
    </div>
  );
}

function CardDivergencias({ divergentes, semContagem }: { divergentes: number; semContagem: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-400">Itens com divergência</span>
        <span className={`rounded-lg p-2 ${divergentes === 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
          <AlertTriangle size={16} />
        </span>
      </div>
      <span className={`text-4xl font-bold tracking-tight ${divergentes === 0 ? "text-emerald-400" : "text-rose-400"}`}>
        {divergentes}
      </span>
      <span className="text-xs text-zinc-500">{semContagem} itens sem contagem (pendentes)</span>
    </div>
  );
}

function CardImpacto({
  impactoLiquido,
  totalPerda,
  totalGanho,
  maiorDiferenca,
}: {
  impactoLiquido: number;
  totalPerda: number;
  totalGanho: number;
  maiorDiferenca: { inv: InventarioComProduto; impacto: number } | null;
}) {
  const positivo = impactoLiquido >= 0;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-400">Impacto financeiro líquido</span>
        <span className={`rounded-lg p-2 ${positivo ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
          <PiggyBank size={16} />
        </span>
      </div>
      <span className={`text-3xl font-bold tracking-tight ${positivo ? "text-emerald-400" : "text-rose-400"}`}>
        {formatarMoeda.format(impactoLiquido)}
      </span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
        <span className="text-rose-400">Perda: {formatarMoeda.format(Math.abs(totalPerda))}</span>
        <span className="text-zinc-700">|</span>
        <span className="text-emerald-400">Ganho: {formatarMoeda.format(totalGanho)}</span>
        <span className="text-zinc-700">|</span>
        <span className="truncate">
          Maior dif.:{" "}
          {maiorDiferenca ? `${maiorDiferenca.inv.produto.codigo} (${formatarMoeda.format(maiorDiferenca.impacto)})` : "—"}
        </span>
      </div>
    </div>
  );
}

/* =========================================================================
   Gráficos
   ========================================================================= */

function pontoNoArco(percentual: number) {
  const theta = Math.PI * (1 - percentual / 100);
  return {
    x: 50 + 40 * Math.cos(theta),
    y: 50 - 40 * Math.sin(theta),
  };
}

function arcoFaixa(de: number, ate: number) {
  const inicio = pontoNoArco(de);
  const fim = pontoNoArco(ate);
  return `M ${inicio.x} ${inicio.y} A 40 40 0 0 1 ${fim.x} ${fim.y}`;
}

function GraficoGauge({ valor }: { valor: number }) {
  const cor = corFaixaAcuracidade(valor);
  const status = valor >= 98 ? "Meta atingida" : valor >= 70 ? "Atenção" : "Crítico";
  const agulha = pontoNoArco(valor);
  const corAgulha = valor >= 98 ? "#34d399" : valor >= 70 ? "#fbbf24" : "#fb7185";

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <div className="flex w-full items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-100">Acuracidade atual</h3>
        <Target size={16} className="text-zinc-500" />
      </div>

      <svg viewBox="0 0 100 58" className="w-48">
        <path d={arcoFaixa(0, 70)} fill="none" stroke="#fb7185" strokeWidth="8" strokeLinecap="round" />
        <path d={arcoFaixa(70, 98)} fill="none" stroke="#fbbf24" strokeWidth="8" strokeLinecap="round" />
        <path d={arcoFaixa(98, 100)} fill="none" stroke="#34d399" strokeWidth="8" strokeLinecap="round" />

        <line x1="50" y1="50" x2={agulha.x} y2={agulha.y} stroke={corAgulha} strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="50" r="4" fill={corAgulha} />
      </svg>

      <div className="-mt-6 flex flex-col items-center gap-2">
        <span className={`text-3xl font-bold tracking-tight ${cor.texto}`}>{valor}%</span>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${cor.fundo} ${cor.texto}`}>{status}</span>
      </div>
    </div>
  );
}

function GraficoSemana({
  serie,
}: {
  serie: { label: string; contagens: number; valor: number | null }[];
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <h3 className="text-sm font-semibold text-zinc-100">Acuracidade ao longo do tempo (%)</h3>

      <div className="flex h-48">
        <div className="flex w-8 flex-col justify-between pb-6 text-[10px] font-medium text-zinc-500">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>

        <div className="relative flex flex-1 items-end justify-between gap-1.5 pt-2">
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sky-500/40"
            style={{ bottom: `calc(24px + (100% - 24px) * ${META_ACURACIDADE / 100})` }}
          />

          {serie.map((ponto, i) => {
            const cor =
              ponto.valor === null
                ? "bg-zinc-800"
                : ponto.valor >= 98
                  ? "bg-emerald-500/70"
                  : ponto.valor >= 70
                    ? "bg-amber-500/70"
                    : "bg-rose-500/70";
            return (
              <div key={i} className="group/bar relative flex h-full w-full flex-col items-center">
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={`w-full max-w-[2rem] rounded-t transition-all ${cor}`}
                    style={{ height: ponto.valor === null ? "3px" : `${Math.max(ponto.valor, 3)}%` }}
                  />
                  <div className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-200 shadow-lg group-hover/bar:block">
                    {ponto.valor === null ? "Sem contagens" : `${ponto.valor}% · ${ponto.contagens} itens`}
                  </div>
                </div>
                <span className="h-6 pt-1 text-[10px] font-medium text-zinc-500">{ponto.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GraficoImpacto({ itens }: { itens: { inv: InventarioComProduto; impacto: number }[] }) {
  if (itens.length === 0) {
    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
        <h3 className="text-sm font-semibold text-zinc-100">Impacto financeiro por item (R$)</h3>
        <div className="flex flex-1 items-center justify-center py-12 text-center text-sm text-zinc-500">
          Sem divergências financeiras
        </div>
      </div>
    );
  }

  const maiorAbsoluto = Math.max(...itens.map((i) => Math.abs(i.impacto)));

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <h3 className="text-sm font-semibold text-zinc-100">Impacto financeiro por item (R$)</h3>
      <div className="flex flex-col gap-3">
        {itens.map(({ inv, impacto }) => {
          const positivo = impacto >= 0;
          const largura = maiorAbsoluto > 0 ? (Math.abs(impacto) / maiorAbsoluto) * 100 : 0;
          return (
            <div key={inv.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-zinc-400">
                  <span className="font-mono text-zinc-300">{inv.produto.codigo}</span> · {inv.produto.descricao}
                </span>
                <span className={`shrink-0 font-semibold ${positivo ? "text-emerald-400" : "text-rose-400"}`}>
                  {formatarMoeda.format(impacto)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                <div
                  className={`h-full rounded-full ${positivo ? "bg-emerald-500" : "bg-rose-500"}`}
                  style={{ width: `${Math.max(largura, 4)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
   Listas de Ação
   ========================================================================= */

function Miniatura({ fotoUrl, descricao }: { fotoUrl: string | null; descricao: string }) {
  if (fotoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- miniatura pode ser um Data URL base64 salvo no banco
    return <img src={fotoUrl} alt={descricao} className="h-10 w-10 shrink-0 rounded-lg object-cover" />;
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
      <Package size={16} className="text-zinc-600" />
    </span>
  );
}

function ListaDivergencias({ itens }: { itens: (InventarioComProduto & { impacto: number })[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <h3 className="text-sm font-semibold text-zinc-100">Divergências entre contagem e saldo</h3>

      {itens.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <CheckCircle2 size={24} className="text-emerald-400" />
          <p className="text-sm text-zinc-400">Nenhuma divergência encontrada</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {itens.map((item) => {
            const diferenca = item.contagemFisica - item.produto.saldoSistemico;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-3"
              >
                <Miniatura fotoUrl={item.produto.fotoUrl} descricao={item.produto.descricao} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    <span className="font-mono text-sky-400">{item.produto.codigo}</span> · {item.produto.descricao}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Sist: {item.produto.saldoSistemico} | Fís: {item.contagemFisica} ·{" "}
                    <span className={diferenca >= 0 ? "text-emerald-400" : "text-rose-400"}>
                      {diferenca >= 0 ? "+" : ""}
                      {diferenca} un
                    </span>{" "}
                    ·{" "}
                    <span className={item.impacto >= 0 ? "text-emerald-400" : "text-rose-400"}>
                      {formatarMoeda.format(item.impacto)}
                    </span>
                  </p>
                </div>
                <Link
                  href={`/contagem?produtoId=${item.produto.id}`}
                  className="shrink-0 rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-sky-500/50 hover:text-sky-400"
                >
                  Recontar
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ListaSemContagem({ itens }: { itens: Produto[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/80 bg-[#141416] p-6">
      <h3 className="text-sm font-semibold text-zinc-100">Itens sem contagem</h3>

      {itens.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <CheckCircle2 size={24} className="text-emerald-400" />
          <p className="text-sm text-zinc-400">Todos os itens já foram contados</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {itens.map((produto) => (
            <div
              key={produto.id}
              className="flex items-center gap-3 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-3"
            >
              <Miniatura fotoUrl={produto.fotoUrl} descricao={produto.descricao} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-100">
                  <span className="font-mono text-sky-400">{produto.codigo}</span> · {produto.descricao}
                </p>
                {produto.localizacao && (
                  <p className="flex items-center gap-1 truncate text-xs text-zinc-500">
                    <MapPin size={11} />
                    {produto.localizacao}
                  </p>
                )}
              </div>
              <Link
                href={`/contagem?produtoId=${produto.id}`}
                className="shrink-0 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
              >
                Contar
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   Skeleton
   ========================================================================= */

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-72 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-60 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
        ))}
      </div>
    </div>
  );
}
