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
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="PropertyDesk — property management that just works"
        />
        <meta
          name="keywords"
          content="PropertyDesk, property management, landlord, tenant, rental management"
        />
        <meta name="theme-color" content="#062f4f" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="PropDesk" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link
          href="https://unpkg.com/boxicons@2.1.2/css/boxicons.min.css"
          rel="stylesheet"
        />
        <script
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
