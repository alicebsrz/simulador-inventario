"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Package, X } from "lucide-react";
import type { Produto } from "@prisma/client";
import { criarItem, atualizarItem, type DadosItem } from "./actions";

const UNIDADES = ["UN", "CX", "FD", "KG", "RL", "PCT", "L"];
const TAMANHO_MAX_IMAGEM = 400;

type ItemModalProps = {
  item: Produto | null;
  onFechar: () => void;
  onSalvo: () => void;
};

// Redimensiona/comprime a imagem escolhida para no máximo 400px de lado via <canvas>
function comprimirImagem(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = (evento) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > TAMANHO_MAX_IMAGEM || height > TAMANHO_MAX_IMAGEM) {
          if (width >= height) {
            height = Math.round((height * TAMANHO_MAX_IMAGEM) / width);
            width = TAMANHO_MAX_IMAGEM;
          } else {
            width = Math.round((width * TAMANHO_MAX_IMAGEM) / height);
            height = TAMANHO_MAX_IMAGEM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Não foi possível processar a imagem."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      img.src = evento.target?.result as string;
    };
    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });
}

export function ItemModal({ item, onFechar, onSalvo }: ItemModalProps) {
  const tituloId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [codigo, setCodigo] = useState(item?.codigo ?? "");
  const [descricao, setDescricao] = useState(item?.descricao ?? "");
  const [unidadeMed, setUnidadeMed] = useState(item?.unidadeMed ?? "UN");
  const [saldoSistemico, setSaldoSistemico] = useState(String(item?.saldoSistemico ?? 0));
  const [custoUnitario, setCustoUnitario] = useState(String(item?.custoUnitario ?? 0));
  const [localizacao, setLocalizacao] = useState(item?.localizacao ?? "");
  const [fotoUrl, setFotoUrl] = useState<string | null>(item?.fotoUrl ?? null);

  const [processandoImagem, setProcessandoImagem] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const ehEdicao = item !== null;

  // Fecha o modal com a tecla Esc
  useEffect(() => {
    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") onFechar();
    }
    document.addEventListener("keydown", aoPressionarTecla);
    return () => document.removeEventListener("keydown", aoPressionarTecla);
  }, [onFechar]);

  async function handleSelecionarImagem(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;

    setProcessandoImagem(true);
    try {
      const dataUrl = await comprimirImagem(arquivo);
      setFotoUrl(dataUrl);
    } catch (error) {
      console.error("Erro ao processar imagem:", error);
      setErro("Não foi possível processar a imagem selecionada.");
    } finally {
      setProcessandoImagem(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSalvar() {
    setErro(null);

    if (!codigo.trim() || !descricao.trim()) {
      setErro("Preencha o código e o nome do item.");
      return;
    }

    const dados: DadosItem = {
      codigo: codigo.trim(),
      descricao: descricao.trim(),
      unidadeMed,
      saldoSistemico: parseInt(saldoSistemico, 10) || 0,
      custoUnitario: parseFloat(custoUnitario.replace(",", ".")) || 0,
      localizacao: localizacao.trim() || null,
      fotoUrl,
    };

    setSalvando(true);
    const resultado = ehEdicao ? await atualizarItem(item.id, dados) : await criarItem(dados);
    setSalvando(false);

    if (resultado.sucesso) {
      onSalvo();
    } else {
      setErro(resultado.erro);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) onFechar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className="w-full max-w-lg rounded-2xl border border-zinc-800/80 bg-[#141416] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-800/80 px-6 py-4">
          <h2 id={tituloId} className="text-lg font-semibold text-zinc-100">
            {ehEdicao ? "Editar item" : "Novo item"}
          </h2>
          <button
            type="button"
            onClick={onFechar}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100 transition-colors"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5 space-y-4">
          {erro && (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
              {erro}
            </p>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Código (SKU)</label>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
                placeholder="Ex: 00015"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Unidade</label>
              <select
                value={unidadeMed}
                onChange={(e) => setUnidadeMed(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
              >
                {UNIDADES.map((un) => (
                  <option key={un} value={un}>
                    {un}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Nome / Descrição</label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
              placeholder="Ex: CAIXA DE PAPELÃO"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Saldo sistêmico</label>
              <input
                type="number"
                value={saldoSistemico}
                onChange={(e) => setSaldoSistemico(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Custo unitário (R$)</label>
              <input
                type="number"
                step="0.01"
                value={custoUnitario}
                onChange={(e) => setCustoUnitario(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Localização</label>
            <input
              type="text"
              value={localizacao}
              onChange={(e) => setLocalizacao(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-2 text-sm text-zinc-100 outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/40"
              placeholder="Ex: Corredor A - Prateleira 2"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Foto do item</label>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
                {fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- imagem é um Data URL base64 gerado no cliente, não um asset estático
                  <img src={fotoUrl} alt="Prévia do item" className="h-full w-full object-cover" />
                ) : (
                  <Package size={22} className="text-zinc-600" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleSelecionarImagem}
                  className="hidden"
                  id="input-foto-item"
                />
                <label
                  htmlFor="input-foto-item"
                  className="cursor-pointer rounded-lg border border-zinc-800 bg-[#0B0B0C] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 transition-colors"
                >
                  {processandoImagem ? "Processando..." : "Escolher imagem"}
                </label>
                {fotoUrl && (
                  <button
                    type="button"
                    onClick={() => setFotoUrl(null)}
                    className="text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
                  >
                    Remover foto
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-zinc-800/80 px-6 py-4">
          <button
            type="button"
            onClick={onFechar}
            className="rounded-lg border border-zinc-800 px-4 py-2 text-sm font-medium text-zinc-300 hover:border-zinc-700 hover:text-zinc-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSalvar}
            disabled={salvando}
            className="flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-sky-500/50 transition-colors"
          >
            {salvando && <Loader2 size={16} className="animate-spin" />}
            Salvar item
          </button>
        </div>
      </div>
    </div>
  );
}
