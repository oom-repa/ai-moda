import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Bez přihlášení: úvodní stránka, health, zpětná vazba, webhook Neon Auth a webhook z Replicate (oba se ověřují podpisem),
// stránka „O tomto demu“, ukázkový e-shop se zkoušením pro návštěvníky (stránky, vložitelný prvek a stav zkoušení podle cookie).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: [
      "/",
      "/api/health",
      "/api/feedback",
      "/api/neon-auth-webhook",
      "/api/webhooks",
      "/o-demu",
      "/obchod",
      "/widget",
      "/api/obchod",
    ],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
