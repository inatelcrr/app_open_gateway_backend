import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";
import { readUserEmail } from "@/lib/auth/cookies";

export const metadata: Metadata = {
  title: "Dashboard de Marketing",
  description: "Painel de análise de leads de marketing por campanhas",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Display label only (httpOnly cookie read on the server). No token reaches the client.
  const email = await readUserEmail();

  return (
    <html lang="pt-br">
      <body>
        <AppRouterCacheProvider>
          <Providers>
            <AppShell email={email}>{children}</AppShell>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
