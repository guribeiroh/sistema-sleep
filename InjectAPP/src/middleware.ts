import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Rotas públicas que não exigem autenticação
const publicRoutes = ["/", "/auth/login", "/auth/registro", "/auth/recuperar-senha"];

// Rotas protegidas que exigem autenticação
const protectedRoutes = [
  "/dashboard",
  "/pacientes",
  "/estoque",
  "/aplicacoes",
  "/agendamentos",
  "/relatorios",
  "/configuracoes",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Permitir arquivos estáticos e API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Verificar se é uma rota protegida
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));
  const isPublicRoute = publicRoutes.includes(pathname);

  // Se for rota protegida, verificar autenticação
  if (isProtectedRoute) {
    // Nota: Como o middleware do Next.js não tem acesso ao Firebase Auth client-side,
    // a verificação real de autenticação é feita no layout do dashboard
    // Este middleware serve principalmente para redirecionamento básico
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
