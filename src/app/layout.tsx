import Script from "next/script";
import type { Metadata } from "next";
import { ThemeProvider } from "@theme/index";
import { AppBootstrap } from "@bootstrap/index";
import { NextIntlClientProvider } from "next-intl";
import { RectQueryProvider } from "@hooks/useReactQuery";
import { getMessages, getLocale } from "next-intl/server";
import { EventProvider } from "@components/EventProvider";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { NotificationProvider } from "@hooks/useNotification";
import { AntdConfigProvider } from "@theme/AntdConfigProvider";
import "@styles/main.scss";

export const metadata: Metadata = {
  title: {
    default: "PropertyDesk",
    template: "%s — PropertyDesk",
  },
  description: "PropertyDesk — property management that just works",
  keywords:
    "PropertyDesk, property management, landlord, tenant, rental management",
  manifest: "/api/manifest/default",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": "PropDesk",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <head>
        <meta name="theme-color" content="#062f4f" />
        <link
          href="https://unpkg.com/boxicons@2.1.2/css/boxicons.min.css"
          rel="stylesheet"
        />
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET}&libraries=places`}
          strategy="beforeInteractive"
        />
        <Script
          id="pwa-splash-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                if(document.getElementById('pwa-splash'))return;
                var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches;
                var bg=d?'#172230':'#f5f5f5';
                var fg=d?'#dde5ef':'#124e66';
                var s=document.createElement('div');
                s.id='pwa-splash';
                s.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;background:'+bg+';transition:opacity 0.3s ease';
                s.innerHTML='<img src="/icons/icon-192x192.png" width="80" height="80" style="border-radius:0.8rem" alt=""><p style="color:'+fg+';font-family:Roboto,sans-serif;font-size:0.9rem;font-weight:600">PropertyDesk</p>';
                document.body.prepend(s);
              })();
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <AntdRegistry>
              <NotificationProvider>
                <AntdConfigProvider>
                  <RectQueryProvider>
                    <EventProvider>
                      <AppBootstrap>{children}</AppBootstrap>
                    </EventProvider>
                  </RectQueryProvider>
                </AntdConfigProvider>
              </NotificationProvider>
            </AntdRegistry>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
