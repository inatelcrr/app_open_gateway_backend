import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import '@aws-amplify/ui-react/styles.css'
import { Box } from '@mui/material'
import { UserProvider } from '@/services/authenticator/user-provider'
import { getAuthCookies } from '@/services/auth-cookies'
import AmplifyConfig from './amplify-config'
import Footer from './ui/footer/footer'
import TopAppBar from './ui/app-bar/top-app-bar'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'XGMobile OP Web',
  description: 'Painel de Operações XGMobile Open Gateway',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const authCookies = await getAuthCookies()

  return (
    <html lang="pt-br">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <AmplifyConfig accessToken={authCookies.accessToken ?? ''}>
          <AppRouterCacheProvider>
            <UserProvider accessToken={authCookies.accessToken} refreshToken={authCookies.refreshToken}>
              <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
                <TopAppBar />
                {children}
                <Footer />
              </Box>
            </UserProvider>
          </AppRouterCacheProvider>
        </AmplifyConfig>
      </body>
    </html>
  )
}