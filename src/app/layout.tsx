import { ThemeProvider } from "@theme/index";
import { NextIntlClientProvider } from "next-intl";
import { ClientBootstrap } from "@bootstrap/index";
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
        <meta name="apple-mobile-web-app-capable" content="yes" />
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
      </head>
      <body suppressHydrationWarning>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <AntdRegistry>
              <NotificationProvider>
                <AntdConfigProvider>
                  <RectQueryProvider>
                    <EventProvider>
                      <ClientBootstrap>{children}</ClientBootstrap>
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
