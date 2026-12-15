import { Box, Typography, Link } from '@mui/material';
import Image from 'next/image';

export default function DemoTopBar() {
    return (
        <Box sx={{
            backgroundColor: 'primary.main',
            py: 1.5,
            px: 2,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            boxShadow: 1
        }}>
            <Link href="https://inatel.br/xgmobile/" target="_blank" sx={{ display: 'flex', alignItems: 'center', gap: 2, textDecoration: 'none' }}>
                <Box sx={{ position: 'relative', width: 40, height: 40, flexShrink: 0 }}>
                    <Image src="/open-gateway.png" alt="Logo" fill style={{ objectFit: 'contain' }} />
                </Box>
                <Typography variant="h6" sx={{ color: 'white', fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                    xGMobile
                </Typography>
            </Link>
        </Box>
    );
}
