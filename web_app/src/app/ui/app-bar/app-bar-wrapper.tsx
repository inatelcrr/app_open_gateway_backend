import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Button, ButtonGroup, Container, useMediaQuery, useTheme } from '@mui/material';
import { useRouter } from 'next/navigation';
import PermIdentityOutlinedIcon from '@mui/icons-material/PermIdentityOutlined';
import Avatar from '@mui/material/Avatar';
import AutoGraphIcon from '@mui/icons-material/AutoGraph';
import HomeIcon from '@mui/icons-material/Home';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import Logout from '@mui/icons-material/Logout';
import { UserContextType } from '@/services/authenticator/user-provider';

interface AppBarProps {
    userContext: UserContextType;
}

export default function AppBarWrapper({ userContext }: AppBarProps) {
    const router = useRouter();

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [menu, setMenu] = React.useState<null | HTMLElement>(null);
    const open = Boolean(menu);

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setMenu(event.currentTarget);
    };
    const handleClose = () => {
        setMenu(null);
    };

    const handleHomeClick = () => {
        router.push('/app');
    };

    const handleUserInfoClick = () => {
        router.push('/app/profile');
    };

    const handleSimulationClick = () => {
        router.push('/app/simulation');
    };

    const handleSignOut = async () => {
        await userContext.signOutUser()
    }

    const initialPage = () => {
        router.push('/');
    }
    
    return (
        <AppBar position="static">
            <Container maxWidth="xl">
                <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
                    <Typography
                        variant={isMobile ? "body1" : "h6"}
                        component="div"
                        onClick={initialPage}
                        sx={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            letterSpacing: isMobile ? '.1rem' : '.3rem',
                            color: 'inherit',
                            cursor: 'pointer',
                            userSelect: 'none',
                        }}
                    >
                        Open Gateway
                    </Typography>

                    {!isMobile && (
                        <ButtonGroup variant="contained" aria-label="Basic button group">
                            <Button onClick={handleHomeClick}>Home</Button>
                            <Button onClick={handleUserInfoClick}>Perfil</Button>
                            <Button onClick={handleSimulationClick}>Simulação</Button>
                            {/*<Button>Three</Button>*/}
                        </ButtonGroup>
                    )}

                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: isMobile ? 1 : 2,
                            cursor: 'pointer',
                            userSelect: 'none'
                        }}
                        onClick={handleClick}
                    >
                        <PermIdentityOutlinedIcon sx={{ fontSize: isMobile ? 30 : 40 }} />
                        {!isMobile && (
                            <Typography variant="body1">
                                {userContext.authUserInfo?.phoneNumber}
                            </Typography>
                        )}
                    </Box>
                </Toolbar>
            </Container>

            <Menu
                anchorEl={menu}
                id="account-menu"
                open={open}
                onClose={handleClose}
                onClick={handleClose}
                slotProps={{
                    paper: {
                        elevation: 0,
                        sx: {
                            overflow: 'visible',
                            filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                            mt: 1.5,
                            '& .MuiAvatar-root': {
                                width: 32,
                                height: 32,
                                ml: -0.5,
                                mr: 1,
                            },
                            '&::before': {
                                content: '""',
                                display: 'block',
                                position: 'absolute',
                                top: 0,
                                right: 14,
                                width: 10,
                                height: 10,
                                bgcolor: 'background.paper',
                                transform: 'translateY(-50%) rotate(45deg)',
                                zIndex: 0,
                            },
                        },
                    },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <MenuItem onClick={handleUserInfoClick}>
                    <Avatar /> Perfil do usuário
                </MenuItem>

                {isMobile && [
                    <Divider key="divider" />,
                    <MenuItem key="two" onClick={handleHomeClick}>
                        <HomeIcon sx={{ mr: 2 }} /> Home
                    </MenuItem>,
                    <MenuItem key="two" onClick={handleSimulationClick}>
                        <AutoGraphIcon sx={{ mr: 2 }} /> Simulação
                    </MenuItem>,
                    //<MenuItem key="three" onClick={handleUserInfoClick}>
                    //    <AutoGraphIcon sx={{mr: 2}}/> Three
                    //</MenuItem>
                ]}

                <Divider />

                <MenuItem onClick={handleSignOut}>
                    <ListItemIcon>
                        <Logout fontSize="small" />
                    </ListItemIcon>
                    Logout
                </MenuItem>
            </Menu>

        </AppBar>
    );
}