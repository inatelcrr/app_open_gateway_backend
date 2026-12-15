import { Smartphone } from "@mui/icons-material";
import { Box, Paper, styled, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useRouter } from "next/navigation";
import { useState } from "react";
import LoadingSpinner from "../shared/loading-spinner-component";

interface PhoneCardProps {
    phoneNumber: string;
    mobileCarrier: string;
    associatedAt: string;
    isRestrict: boolean
}

export default function PhoneCard({ phoneNumber, mobileCarrier, associatedAt, isRestrict }: PhoneCardProps) {
    const router = useRouter();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [isQRCodeLoading, setIsQRCodeLoading] = useState(false);
    
    const handleCardClick = () => {
        setIsQRCodeLoading(true);
        router.push('/app/phone/details');
    };

    const Item = styled(Paper)(({ theme }) => ({
        backgroundColor: '#fff',
        ...theme.typography.body2,
        padding: theme.spacing(isMobile ? 1.5 : 2),
        textAlign: 'center',
        color: (theme.vars ?? theme).palette.text.secondary,
        ...theme.applyStyles('dark', {
          backgroundColor: '#1A2027',
        }),
    }));

    return (
        <Item 
            onClick={() => handleCardClick()}
            sx={{ 
                gap: 3,
                cursor: 'pointer',
                width: '100%', 
                flexBasis: 'auto',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: 3,
                    transition: 'all 0.2s ease-in-out'
                }
            }}
        >
            <LoadingSpinner open={isQRCodeLoading} />
            
            <Box sx={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                gap: isMobile ? 1 : 2 
            }}>
                <Smartphone sx={{ 
                    fontSize: isMobile ? 32 : 40, 
                    color: 'primary.main' 
                }} />
                
                <Box sx={{ textAlign: 'center', width: '100%' }}>
                <Typography variant="caption" color="text.secondary" sx={{ 
                    fontSize: isMobile ? '0.7rem' : '0.75rem' 
                }}>
                    Número:
                </Typography>
                <Typography variant={isMobile ? "body2" : "body1"} color="text.primary" sx={{ 
                    fontWeight: 500, 
                    mb: isMobile ? 0.5 : 1 
                }}>
                    {phoneNumber}
                </Typography>

                <Typography variant="caption" color="text.secondary" sx={{ 
                    fontSize: isMobile ? '0.7rem' : '0.75rem' 
                }}>
                    Operadora:
                </Typography>
                <Typography variant={isMobile ? "body2" : "body1"} color="text.primary" sx={{ 
                    fontWeight: 500, 
                    mb: isMobile ? 0.5 : 1 
                }}>
                    {mobileCarrier}
                </Typography>
                
                <Typography variant="caption" color="text.secondary" sx={{ 
                    fontSize: isMobile ? '0.7rem' : '0.75rem' 
                }}>
                    Data de associação:
                </Typography>
                <Typography variant={isMobile ? "body2" : "body1"} color="text.primary" sx={{ 
                    fontWeight: 500, 
                    mb: isMobile ? 0.5 : 1 
                }}>
                    {associatedAt}
                </Typography>
                
                <Typography variant="body2" color={isRestrict ? "warning.main": "success.main"} sx={{ 
                    fontWeight: 600, 
                    mt: isMobile ? 0.5 : 1,
                    fontSize: isMobile ? '0.8rem' : '0.875rem'
                }}>
                    {isRestrict ? 'Restrito': 'Livre'}
                </Typography>
                </Box>
            </Box>
        </Item>
    );
}