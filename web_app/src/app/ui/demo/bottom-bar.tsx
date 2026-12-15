import { Box, Container, Typography, Link } from '@mui/material';

interface DemoBottomBarProps {
    showUnsubscribe?: boolean;
}

export default function DemoBottomBar({ showUnsubscribe = true }: DemoBottomBarProps) {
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
                    <Link href="/" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Teste nosso aplicativo Web
                    </Link>
                    <Link href="/pages/mobileapp" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Teste nosso aplicativo móvel
                    </Link>
                    <Link href="/pages/course" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        Curso sobre Open Gateway
                    </Link>
                    {showUnsubscribe && (
                        <Link href="/pages/demo/subscription" target="_blank" underline="hover" color="primary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Cancelar inscrição
                        </Link>
                    )}
                </Box>
                <Box sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1
                }}>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        © 2026 xGMobile - Inatel
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                        <Link href="https://inatel.br/politica-privacidade/" target="_blank" underline="hover" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                            Política de privacidade
                        </Link>
                    </Box>
                </Box>
            </Container>
        </Box>
    );
}
