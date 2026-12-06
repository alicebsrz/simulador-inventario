import { Suspense } from "react";
import { Download } from "lucide-react";
import { buscarDadosExportacao } from "./actions";
import { ExportarClient } from "./ExportarClient";

export default function ExportarPage() {
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
      <div className="flex items-center gap-4">
        <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 sm:flex">
          <Download size={22} className="text-sky-400" />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Exportar</h1>
          <p className="text-sm text-zinc-400">
            Baixe os saldos sistêmicos e as contagens lançadas em CSV pronto para o Excel.
          </p>
        </div>
      </div>

      <Suspense fallback={<ExportarSkeleton />}>
        <ExportarConteudo />
      </Suspense>
    </div>
  );
}

async function ExportarConteudo() {
  const dados = await buscarDadosExportacao();

  if (!dados.sucesso) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800/80 bg-[#141416] py-20 text-center">
        <p className="text-sm font-medium text-rose-400">{dados.erro}</p>
      </div>
    );
  }

  return <ExportarClient produtos={dados.produtos} contagens={dados.contagens} />;
}

function ExportarSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-44 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
        <div className="h-44 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
      </div>
      <div className="h-80 rounded-2xl border border-zinc-800/80 bg-[#141416]" />
    </div>
  );
}
