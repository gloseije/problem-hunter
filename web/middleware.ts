import { NextResponse, type NextRequest } from "next/server";

// Protection simple : si SITE_PASSWORD est défini, le navigateur demande
// un identifiant (n'importe lequel) et ce mot de passe.
export function middleware(req: NextRequest) {
  const password = process.env.SITE_PASSWORD;
  if (!password) return NextResponse.next();

  const header = req.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    const decoded = atob(header.slice(6));
    const given = decoded.slice(decoded.indexOf(":") + 1);
    if (given === password) return NextResponse.next();
  }
  return new NextResponse("Authentification requise", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Problem Hunter"' },
  });
}

export const config = { matcher: "/((?!_next/static|_next/image|favicon.ico|icon.png|sw.js|manifest.webmanifest|offline.html|icons/).*)" };
