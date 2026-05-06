import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://broncoboard.org"),
  title: "BroncoBoard — CPP Discord Directory",
  description:
    "Browse and join verified Discord servers for Cal Poly Pomona students. Class servers, clubs, housing, and more — all reviewed and CPP-verified.",
  openGraph: {
    title: "BroncoBoard — CPP Discord Directory",
    description:
      "Browse and join verified Discord servers for Cal Poly Pomona students. Class servers, clubs, housing, and more — all reviewed and CPP-verified.",
    url: "https://broncoboard.org",
    siteName: "BroncoBoard",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BroncoBoard — CPP Discord Directory",
    description:
      "Browse and join verified Discord servers for Cal Poly Pomona students. Class servers, clubs, housing, and more — all reviewed and CPP-verified.",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply theme before first paint to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('theme'),d=window.matchMedia('(prefers-color-scheme:dark)').matches;if(t==='dark'||(t!=='light'&&d))document.documentElement.classList.add('dark')})()`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-TMSSHKRLTJ" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-TMSSHKRLTJ');`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <Navbar />
          {children}
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
