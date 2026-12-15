'use client';

import { useState } from 'react';
import {
    Container, Box, Card, CardContent, CardActionArea,
    Typography, Button, Avatar, Grid, Alert,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import LogoutIcon from '@mui/icons-material/Logout';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useUserContext } from '@/services/authenticator/user-provider';
import { useRouter } from 'next/navigation';
import TempEventModal from '@/app/ui/user-info/temp-event-modal';
import { OperationStatusEnum } from '@/types/operation-status-enum';
import DeleteAccountModal from '@/app/ui/profile/delete-account-modal';
import { deleteMobileUserPhone } from '@/services/delete-user-phone-service';

const CARDS = [
    {
        title: 'Informações do Usuário',
        description: 'Visualize as informações e o status do seu usuário.',
        icon: <PersonIcon />,
        headerBg: '#1565C0',
        href: '/app/user-info',
    },
    {
        title: 'Registro do Usuário',
        description: 'Altere seus dados pessoais e valide junto a sua operadora.',
        icon: <AssignmentIndIcon />,
        headerBg: '#1565C0',
        href: '/app/user-registration',
    },
    {
        title: 'Detalhes do número',
        description: 'Visualize todas as operações envolvendo seu número.',
        icon: <AssignmentIndIcon />,
        headerBg: '#1565C0',
        href: '/app/phone/details',
    }
];

export default function ProfilePage() {
    const { authUserInfo, signOutUser } = useUserContext();
    const router = useRouter();
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const userPhoneNumber = authUserInfo?.phoneNumber;

    const handleLogout = async () => {
        setLogoutOpen(false);
        await signOutUser();
    };

    const handleDeleteAccount = async () => {
        setDeleteOpen(false);
        setDeleteError(null);
        try {
            const result = await deleteMobileUserPhone();
            if (!result.success) {
                setDeleteError(result.message);
                return;
            }
            await signOutUser();
        } catch (error) {
            setDeleteError(error instanceof Error ? error.message : 'Erro ao excluir conta');
        }
    };

    const handleNavigate = (href: string) => {
        router.push(href);
    };

    return (
        <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 3, sm: 5 }, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }} >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%'}}>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Typography variant="h5" component="h1" sx={{ fontWeight: 700, color: '#1565C0' }}>
                        Seja bem-vindo!
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 400, bgcolor: '#e3f2fd', px: 2, py: 1, borderRadius: 2 }}>
                        Seu número de telefone: {userPhoneNumber}
                    </Typography>
                    {deleteError && (
                        <Alert severity="error" onClose={() => setDeleteError(null)}>
                            {deleteError}
                        </Alert>
                    )}
                </Box>

                <Grid container spacing={3}>
                    {CARDS.map(({ title, description, icon, headerBg, href }) => (
                        <Grid key={title} size={{ xs: 12, sm: 4 }}>
                            <Card
                                elevation={4}
                                sx={{ borderRadius: 3, overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}
                            >
                                <CardActionArea onClick={() => handleNavigate(href)} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
                                    <Box sx={{ bgcolor: headerBg, px: 3, py: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                                        <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', width: 44, height: 44 }}>
                                            {icon}
                                        </Avatar>
                                        <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, flex: 1 }}>
                                            {title}
                                        </Typography>
                                    </Box>
                                    <CardContent sx={{ px: 3, py: 2, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            {description}
                                        </Typography>
                                        <ChevronRightIcon sx={{ color: headerBg, ml: 1, flexShrink: 0 }} />
                                    </CardContent>
                                </CardActionArea>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, paddingTop: 5 }}>
                    <Button
                        variant="contained"
                        startIcon={<LogoutIcon />}
                        onClick={() => setLogoutOpen(true)}
                        sx={{ bgcolor: '#d32f2f', '&:hover': { bgcolor: '#b71c1c' }, borderRadius: 2, fontWeight: 700, width: { xs: 260, sm: 500 } }}
                    >
                        Sair
                    </Button>

                    <Button
                        variant="outlined"
                        startIcon={<DeleteForeverIcon />}
                        onClick={() => setDeleteOpen(true)}
                        sx={{ borderColor: '#d32f2f', color: '#d32f2f', '&:hover': { bgcolor: '#ffebee', borderColor: '#b71c1c' }, borderRadius: 2, fontWeight: 700, width: { xs: 260, sm: 500 } }}
                    >
                        Excluir Conta
                    </Button>

                    <Button
                        variant="text"
                        onClick={() => window.open('/pages/demo/subscription', '_blank')}
                        sx={{ color: '#d32f2f', fontWeight: 700, width: { xs: 260, sm: 500 } }}
                    >
                        Cancelar inscrição na campanha
                    </Button>
                </Box>
            </Box>

            <TempEventModal
                open={logoutOpen}
                handleClose={() => setLogoutOpen(false)}
                message="Tem certeza que deseja sair?"
                failures={[]}
                status={OperationStatusEnum.RESTRICTED}
                showConfirmButtons
                onConfirm={handleLogout}
            />

            <DeleteAccountModal
                open={deleteOpen}
                handleClose={() => setDeleteOpen(false)}
                onConfirm={handleDeleteAccount}
            />
        </Container>
    );
}
