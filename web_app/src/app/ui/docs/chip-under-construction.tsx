import { Box, Chip } from "@mui/material";
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

export default function ChipUnderConstruction() {
    return (
        <Box sx={{ mb: 6, display: 'flex', justifyContent: 'center' }}>
            <Chip 
                icon={<WarningAmberIcon style={{ color: '#fff' }} />} 
                label="EM CONSTRUÇÃO" 
                color="error" 
                variant="filled"
                sx={{ 
                    px: 2,
                    py: 3,
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    letterSpacing: '1px',
                    borderRadius: '8px',
                    boxShadow: '0px 4px 20px rgba(211, 47, 47, 0.4)',
                    '& .MuiChip-label': {
                        paddingLeft: '12px',
                    },
                    animation: 'pulse 2s infinite ease-in-out',
                    '@keyframes pulse': {
                        '0%': { transform: 'scale(1)', opacity: 1 },
                        '50%': { transform: 'scale(1.05)', opacity: 0.9 },
                        '100%': { transform: 'scale(1)', opacity: 1 },
                    }
                }} 
            />
        </Box>
    );
}