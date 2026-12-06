import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Pega o caminho atual que o usuário quer acessar (ex: /configuracoes)
  const path = request.nextUrl.pathname;
  
  // Ignora pastas do sistema do Next.js e arquivos estáticos
  if (path.startsWith('/_next') || path.startsWith('/api') || path.includes('.')) {
    return NextResponse.next();
  }

  const isPublicPath = path === '/login';
  const cookieSessao = request.cookies.get('simulador_session')?.value;
  console.log("[middleware]", path, "| cookie presente?", !!cookieSessao);

  // 1. NÃO TEM CRACHÁ E TENTOU ENTRAR? Expulsa pro Login.
  if (!cookieSessao && !isPublicPath) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. TEM CRACHÁ E TENTOU IR PRO LOGIN? Joga pro Dashboard (já está logado).
  if (cookieSessao && isPublicPath) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // 3. TEM CRACHÁ: Vamos ver se o ALUNO está tentando entrar na área dos Professores.
  if (cookieSessao) {
    try {
      const usuario = JSON.parse(cookieSessao);
      
      // Lista de áreas VIPs (só o Admin pode aceder)
      const rotasAdmin = ['/configuracoes'];
      
      const tentandoAcessarAdmin = rotasAdmin.some(rota => path.startsWith(rota));

      if (tentandoAcessarAdmin && usuario.perfil !== 'ADMIN') {
        // Aluno apanhado a tentar aceder -> Envia de volta pro Dashboard
        return NextResponse.redirect(new URL('/', request.url));
      }
    } catch (e) {
      console.log("[middleware] cookie corrompido, limpando e mandando pro /login:", e);
      // Cookie inválido: remove para não causar loop de redirecionamento
      const resposta = NextResponse.redirect(new URL('/login', request.url));
      resposta.cookies.delete('simulador_session');
      return resposta;
    }
  }

  return NextResponse.next();
}