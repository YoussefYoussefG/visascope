import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AuthModal } from "@/components/AuthModal";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { SponsorPopup } from "@/components/SponsorPopup";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TravelHubDrawer } from "@/components/TravelHubDrawer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VisaScope — Global Visa Requirements & Live Passport Ranking",
  description:
    "Explore real-time visa requirements for 199 passports on an interactive world map, track the Live Passport Ranking, analyze global openness, and plan multi-passport trips with AI.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('visa-explorer-theme');
    var override = stored === 'dark' || stored === 'light' ? stored : null;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', override || 'light dark');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = override ? override === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main
              id="main-content"
              tabIndex={-1}
              className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8"
            >
              {children}
            </main>
            <footer className="border-t border-slate-200/80 bg-white/60 py-6 text-xs text-slate-500 dark:border-slate-800/80 dark:bg-slate-950/60 dark:text-slate-400">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
                <p>
                  VisaScope &middot; Next.js 15, Supabase, Firebase &amp; BigQuery Analytics &middot;{" "}
                  <a
                    href="https://github.com/ilyankou/passport-index-dataset"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline decoration-slate-300 underline-offset-2 hover:text-slate-900 dark:decoration-slate-700 dark:hover:text-slate-200"
                  >
                    Passport Index Dataset
                  </a>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href="https://buymeacoffee.com/focuswithyoussef"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/90 px-3 py-1 text-xs font-bold text-slate-950 shadow-xs transition-colors hover:bg-amber-400"
                  >
                    <span aria-hidden="true">☕</span>
                    <span>Support me on Buy Me a Coffee</span>
                  </a>
                  <p>
                    Verify entry rules with official embassy advisories before travel.
                  </p>
                </div>
              </div>
            </footer>
            <AuthModal />
            <TravelHubDrawer />
            <SponsorPopup />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
