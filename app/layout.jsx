import "./globals.css";
import { Bricolage_Grotesque, Nunito, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import AppShell from "../components/AppShell";
import FirebaseAnalytics from "../components/FirebaseAnalytics";
import { APP_NAME, SITE_NAME, SITE_URL, TWITTER_HANDLE } from "../lib/site";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Full-Stack Software Developer`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "Full-stack software developer based in Lagos, Nigeria building SaaS platforms, healthcare software, commerce backends, and web applications.",
  applicationName: APP_NAME,
  authors: [{ name: SITE_NAME, url: "https://github.com/A-believer" }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  keywords: [
    "David Abolade",
    "Full-Stack Software Developer",
    "Product Builder",
    "Next.js",
    "React",
    "TypeScript",
    "Laravel",
    "NestJS",
    "SaaS",
    "Nigeria",
  ],
  openGraph: {
    title: `${SITE_NAME} — Full-Stack Software Developer`,
    description:
      "Full-stack software developer based in Lagos, Nigeria building SaaS platforms, healthcare software, commerce backends, and web applications.",
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Full-Stack Software Developer`,
    description:
      "Full-stack software developer based in Lagos, Nigeria building SaaS platforms, healthcare software, commerce backends, and web applications.",
    creator: TWITTER_HANDLE,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${nunito.variable} ${bricolage.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('theme');
                  var valid = stored === 'dark' || stored === 'light' || stored === 'tecno';
                  var theme = valid ? stored : 'dark';
                  document.documentElement.setAttribute('data-theme', theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <FirebaseAnalytics />
        <ThemeProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
