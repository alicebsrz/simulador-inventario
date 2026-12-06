"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Package,
  LayoutDashboard,
  ClipboardCheck,
  Boxes,
  Download,
  Users,
  Trash2,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { fazerLogout } from "@/app/login/actions";
import { zerarDadosAula } from "@/app/configuracoes/actions";

type UsuarioSessao = {
  id: string;
  nome: string;
  perfil: string;
};

type AbaNavegacao = {
  href: string;
  label: string;
  icon: React.ReactNode;
  apenasAdmin?: boolean;
};

// Função auxiliar para ler cookies no cliente
function lerCookie(nome: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${nome}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

const ABAS: AbaNavegacao[] = [
  { href: "/", label: "Início", icon: <LayoutDashboard size={18} /> },
  { href: "/contagem", label: "Contagem", icon: <ClipboardCheck size={18} /> },
  { href: "/itens", label: "Itens", icon: <Boxes size={18} /> },
  { href: "/exportar", label: "Exportar", icon: <Download size={18} /> },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [usuarioInfo, setUsuarioInfo] = useState<UsuarioSessao | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAdmin = usuarioInfo?.perfil === "ADMIN";

  useEffect(() => {
    const sessaoCookie = lerCookie("simulador_session");
    if (sessaoCookie) {
      try {
        const usuario = JSON.parse(sessaoCookie);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza estado com o cookie lido do navegador
        setUsuarioInfo(usuario);
      } catch {
        console.error("Erro ao ler sessão");
        setUsuarioInfo(null);
      }
    } else {
      setUsuarioInfo(null);
    }
  }, [pathname]);

  // Fecha o dropdown ao clicar fora dele
  useEffect(() => {
    function aoClicarFora(evento: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(evento.target as Node)) {
        setMenuAberto(false);
      }
    }
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, []);

  // Fecha o dropdown sempre que o usuário navega
  const [ultimoPathname, setUltimoPathname] = useState(pathname);
  if (pathname !== ultimoPathname) {
    setUltimoPathname(pathname);
    setMenuAberto(false);
  }

  // A própria página de login já ocupa a tela inteira; não renderiza a navbar por cima dela
  if (pathname === "/login") return null;

  const abasVisiveis = ABAS.filter((aba) => !aba.apenasAdmin || isAdmin);

  const handleLogout = async () => {
    await fazerLogout();
    document.cookie = "simulador_session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- força reload completo para limpar todo o estado em memória da sessão anterior
    window.location.href = "/login";
  };

  const handleZerarAula = async () => {
    const confirmado = window.confirm(
      "Isso vai apagar todas as contagens e movimentações da aula atual (os produtos e usuários cadastrados permanecem). Deseja continuar?"
    );
    if (!confirmado) return;

    setMenuAberto(false);
    try {
      const resultado = await zerarDadosAula();
      if (resultado.sucesso) {
        router.refresh();
      } else {
        window.alert("⚠️ " + resultado.erro);
      }
    } catch (error) {
      console.error("Erro ao zerar dados da aula:", error);
      window.alert("⚠️ Não foi possível zerar a aula. Tente novamente.");
    }
  };

  return (
    <>
      {/* ===================== TOPBAR (DESKTOP + MOBILE) ===================== */}
      <header className="sticky top-0 z-40 h-16 w-full backdrop-blur-md bg-[#141416]/90 border-b border-zinc-800/80">
        <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Esquerda: logotipo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Package size={18} />
            </span>
            <span className="hidden sm:block font-semibold text-white tracking-tight">
              Inventário
            </span>
          </Link>

          {/* Centro: abas de navegação (ocultas no mobile) */}
          <nav className="hidden md:flex items-center gap-1">
            {abasVisiveis.map((aba) => {
              const ativo = pathname === aba.href;
              return (
                <Link
                  key={aba.href}
                  href={aba.href}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    ativo
                      ? "bg-sky-500/10 border border-sky-500/20 text-sky-400"
                      : "border border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
                  }`}
                >
                  {aba.icon}
                  {aba.label}
                </Link>
              );
            })}
          </nav>

          {/* Direita: menu do usuário */}
          <div className="relative shrink-0" ref={menuRef}>
            {usuarioInfo ? (
              <>
                <button
                  type="button"
                  onClick={() => setMenuAberto((aberto) => !aberto)}
                  className="flex items-center gap-2 rounded-lg border border-zinc-800/80 py-1.5 pl-1.5 pr-2.5 text-left hover:border-zinc-700 transition-colors"
                  aria-haspopup="menu"
                  aria-expanded={menuAberto}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold shrink-0 ${
                      isAdmin
                        ? "bg-sky-500/20 text-sky-400"
                        : "bg-zinc-700/50 text-zinc-300"
                    }`}
                  >
                    {obterIniciais(usuarioInfo.nome)}
                  </span>
                  <span className="hidden sm:flex flex-col leading-tight">
                    <span className="text-sm font-medium text-zinc-100 truncate max-w-[9rem]">
                      {usuarioInfo.nome}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        isAdmin ? "text-sky-400" : "text-zinc-500"
                      }`}
                    >
                      {isAdmin ? "Admin" : "Aluno"}
                    </span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-zinc-500 transition-transform ${menuAberto ? "rotate-180" : ""}`}
                  />
                </button>

                {menuAberto && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl border border-zinc-800 bg-[#141416] shadow-2xl overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <p className="text-sm font-semibold text-zinc-100 truncate">
                        {usuarioInfo.nome}
                      </p>
                      <p
                        className={`text-xs font-medium uppercase tracking-wide ${
                          isAdmin ? "text-sky-400" : "text-zinc-500"
                        }`}
                      >
                        {isAdmin ? "Administrador" : "Aluno"}
                      </p>
                    </div>

                    {isAdmin && (
                      <>
                        <Link
                          href="/configuracoes"
                          onClick={() => setMenuAberto(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800/60 hover:text-zinc-100 transition-colors"
                        >
                          <Users size={16} />
                          Gerenciar Alunos
                        </Link>
                        <button
                          type="button"
                          onClick={handleZerarAula}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 size={16} />
                          Zerar Aula
                        </button>
                        <div className="border-t border-zinc-800" />
                      </>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut size={16} />
                      Sair
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400 transition-colors"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ===================== BOTTOM NAV (MOBILE) ===================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex h-16 items-stretch justify-around bg-[#141416]/95 backdrop-blur-md border-t border-zinc-800/80">
        {abasVisiveis.map((aba) => {
          const ativo = pathname === aba.href;
          return (
            <Link
              key={aba.href}
              href={aba.href}
              className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                ativo ? "text-sky-400" : "text-zinc-400"
              }`}
            >
              {aba.icon}
              {aba.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
