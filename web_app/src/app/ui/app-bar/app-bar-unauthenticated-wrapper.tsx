import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Container, Button } from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import { usePathname, useRouter } from 'next/navigation';

export default function AppBarUnauthenticatedWrapper() {
    const router = useRouter();
    const pathname = usePathname();

    const hideSignIn = pathname.startsWith('/pages/demo') || pathname === '/user/signin';

    const handleSignInClick = () => {
        router.push('/user/signin');
    };

    const handleHomeClick = () => {
        router.push('/');
    };

    return (
        <AppBar position="static">
            <Container maxWidth="xl">
                <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography
                            variant="h6"
                            component="div"
                            onClick={handleHomeClick}
                            sx={{
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                letterSpacing: '.3rem',
                                color: 'inherit',
                                cursor: 'pointer',
                                userSelect: 'none',
                            }}
                        >
                            Open Gateway
                        </Typography>
                    </Box>

                    {!hideSignIn && (
                        <Button
                            variant="outlined"
                            startIcon={<LoginIcon />}
                            onClick={handleSignInClick}
                            sx={{
                                color: 'white',
                                borderColor: 'white',
                                '&:hover': {
                                    borderColor: 'white',
                                    backgroundColor: 'rgba(255, 255, 255, 0.1)'
                                }
                            }}
                        >
                            Sign in
                        </Button>
                    )}
                </Toolbar>
            </Container>
        </AppBar>
    );
}