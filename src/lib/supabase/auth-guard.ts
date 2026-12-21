const PUBLIC_PATHS = ["/login"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function isApiPath(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

/**
 * Decide a ação de proteção de rota com base no pathname e na presença de usuário autenticado.
 */
export function resolveAuthAction(
  pathname: string,
  hasUser: boolean
): { type: "allow" } | { type: "redirect"; location: string } | { type: "unauthorized" } {
  if (isApiPath(pathname)) {
    return hasUser ? { type: "allow" } : { type: "unauthorized" };
  }

  if (!hasUser && !isPublicPath(pathname)) {
    return { type: "redirect", location: "/login" };
  }

  if (hasUser && isPublicPath(pathname)) {
    return { type: "redirect", location: "/plano" };
  }

  return { type: "allow" };
}
