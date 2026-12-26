import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import { BuyMeACoffeeWidget } from "@/components/BuyMeACoffeeWidget";
import { LocaleProvider } from "@/components/LocaleProvider";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "VisaScope — Global Visa Requirements & Live Passport Ranking",
  description:
    "Explore real-time visa requirements for 199 passports on an interactive world map and 3D globe in 5 languages (English, 中文, हिन्दी, Español, العربية).",
};

const initPrefsScript = `
(function() {
  try {
    var stored = localStorage.getItem('visa-explorer-theme');
    var override = stored === 'dark' || stored === 'light' ? stored : null;
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', override || 'light dark');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = override ? override === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', isDark);

    var loc = localStorage.getItem('visascope_locale_v1');
    if (loc !== 'en' && loc !== 'zh' && loc !== 'hi' && loc !== 'es' && loc !== 'ar') {
      var nav = (navigator.language || '').toLowerCase();
      if (nav.indexOf('zh') === 0) loc = 'zh';
      else if (nav.indexOf('hi') === 0) loc = 'hi';
      else if (nav.indexOf('es') === 0) loc = 'es';
      else if (nav.indexOf('ar') === 0) loc = 'ar';
      else loc = 'en';
    }
    var bcp = { en: 'en-US', zh: 'zh-Hans', hi: 'hi-IN', es: 'es-ES', ar: 'ar' };
    document.documentElement.lang = bcp[loc] || 'en-US';
    document.documentElement.dir = loc === 'ar' ? 'rtl' : 'ltr';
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
        <script dangerouslySetInnerHTML={{ __html: initPrefsScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <Navbar />
              <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8"
              >
                {children}
              </main>
              <SiteFooter />
              <TravelHubDrawer />
              <SponsorPopup />
              <BuyMeACoffeeWidget />
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
