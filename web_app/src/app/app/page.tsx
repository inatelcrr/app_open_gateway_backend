import { Container, Typography } from '@mui/material';
import AppHomeCards from '@/app/ui/demo/app-home-cards';

export default function AppHomePage() {
    return (
        <Container maxWidth="md" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 4 }, flex: 1 }}>
            <Typography variant="h5" component="h1" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Open Gateway Security Demo
            </Typography>
            <AppHomeCards />
        </Container>
    )
}
