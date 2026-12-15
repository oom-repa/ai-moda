import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { roleOf } from "@/lib/demo-account";
import { FeedbackButton } from "@/components/feedback-button";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zkušebna – AI pro módu",
  description: "Nahraj svou fotku a oblečení, AI ukáže, jak ti to padne.",
};

export const viewport: Viewport = { themeColor: "#1c1917" };

// Navigace podle role: zákazník má zkušebnu, e-shop svůj obchod; bez přihlášení jen veřejné stránky.
const NAV = {
  zakaznice: [
    ["/postava", "Moje postava"],
    ["/satnik", "Šatník"],
    ["/galerie", "Galerie"],
    ["/o-demu", "O tomto demu"],
  ],
  eshop: [
    ["/eshop", "Můj obchod"],
    ["/obchod", "Ukázkový e-shop"],
    ["/o-demu", "O tomto demu"],
  ],
  host: [
    ["/obchod", "Ukázkový e-shop"],
    ["/o-demu", "O tomto demu"],
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-[#faf7f4] text-ink antialiased">
        <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
            <Link href="/" className="font-serif text-2xl tracking-tight">
              Zkušebna
            </Link>
            {NAV[user ? roleOf(user.email) : "host"].map(([href, label]) => (
              <Link key={href} href={href} className="uppercase tracking-widest text-stone-600 hover:text-ink">
                {label}
              </Link>
            ))}
            {user ? (
              <>
                <span className="ml-auto flex gap-4">
                  <Link href="/ucet" className="text-stone-600 hover:text-ink">
                    Účet
                  </Link>
                  <SignOutButton />
                </span>
              </>
            ) : (
              <Link href="/auth/sign-in" className="ml-auto">
                Přihlásit
              </Link>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-24 pt-8">{children}</main>
        <FeedbackButton />
      </body>
    </html>
  );
}
