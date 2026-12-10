import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { currentAccount } from "@/lib/access";
import { FeedbackWidget } from "@/components/feedback-widget";
import { SignOutButton } from "@/components/sign-out-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pracovní oběd",
  description: "Business lunch networking – oběd na seznámení, ne na prodej.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#047857" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount();
  const profile = account?.profile;

  return (
    <html lang="cs">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
            <Link href="/" className="text-base font-bold text-emerald-700">
              🍽 Pracovní oběd
            </Link>
            {profile && (
              <>
                <Link href="/obed/novy">Vypsat oběd</Link>
                <Link href="/moje">Moje obědy</Link>
                {profile.isAdmin && <Link href="/admin">Admin</Link>}
              </>
            )}
            <span className="ml-auto flex gap-3">
              {account ? (
                <>
                  <Link href="/profil">Profil</Link>
                  <SignOutButton />
                </>
              ) : (
                <Link href="/auth/sign-in">Přihlásit</Link>
              )}
            </span>
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 pt-6 pb-20">{children}</main>
        <FeedbackWidget />
      </body>
    </html>
  );
}
