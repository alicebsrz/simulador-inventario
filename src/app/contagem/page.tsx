import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { ContagemClient } from "./ContagemClient";

export default function ContagemPage() {
  return (
    <Suspense fallback={<ContagemFallback />}>
      <ContagemClient />
    </Suspense>
  );
}

function ContagemFallback() {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-zinc-500">
      <Loader2 size={20} className="animate-spin text-sky-500" />
      <span className="text-sm font-medium">Carregando contagem...</span>
    </div>
  );
}
