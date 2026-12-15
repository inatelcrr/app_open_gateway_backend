'use client'

import { Box, Container, Typography, Link } from '@mui/material';
import { usePathname } from 'next/navigation';

export default function Footer() {
    const pathname = usePathname();

    const isDemoPage = pathname.startsWith('/pages/demo')
    const isAppPage = (pathname.startsWith('/user/signin') || pathname.startsWith('/app'));

    return (
        <Box sx={{
            backgroundColor: 'grey.100',
            py: 2,
            px: 2,
            mt: 'auto',
            borderTop: 1,
            borderColor: 'divider'
        }}>
            <Container maxWidth="md">
                <Box sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 2,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mb: 2
                }}>
                    <Link href="/" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Home
                    </Link>
                    {!isDemoPage && (
                        <Link href="/pages/demo/demo1" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Ir para a Demonstração
                        </Link>
                    )}
                    {isDemoPage && (
                        <Link href="/pages/demo/subscription" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Cancelar inscrição
                        </Link>
                    )}
                    {!isAppPage && (
                        <Link href="/user/signin" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Teste nosso aplicativo Web
                        </Link>
                    )}
                    {/* TODO: add them again when available */}
                    {/* <Link href="/pages/mobileapp" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Teste nosso aplicativo móvel
                    </Link>
                    <Link href="/pages/course" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Curso sobre Open Gateway
                    </Link> */}
                </Box>
                <Box sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1
                }}>
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <Link href="/pages/policies/about" target="_blank" underline="hover" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Sobre
                        </Link>
                        <Link href="/pages/policies/account-deletion" target="_blank" underline="hover" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Exclusão de conta
                        </Link>
                        <Link href="/pages/policies/contact" target="_blank" underline="hover" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Contato
                        </Link>
                        <Link href="https://inatel.br/politica-privacidade/" target="_blank" underline="hover" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Política de privacidade
                        </Link>
                    </Box>
                </Box>
            </Container>
        </Box>
    );
}
