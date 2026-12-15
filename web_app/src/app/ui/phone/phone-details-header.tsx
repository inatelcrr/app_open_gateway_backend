import { Box, Button, Typography, useMediaQuery, useTheme } from "@mui/material";

interface PhoneDetailsHeaderProps {
    phoneNumber: string;
    mobileCarrier: string;
}

export default function DetailsHeader({phoneNumber, mobileCarrier }: PhoneDetailsHeaderProps) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    return (
        <Box sx={{
            display: 'flex',
            flexDirection: 'column', 
            p: isMobile ? 2 : 5,
            gap: 1
        }}>
            <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexDirection: isMobile ? 'column' : 'row',
                gap: isMobile ? 2 : 0
            }}>
                <Typography variant={isMobile ? "h5" : "h4"} component="h4" sx={{ mb: isMobile ? 1 : 0 }}>
                    {phoneNumber} - {mobileCarrier}
                </Typography>
            </Box>

            <Typography variant="body1" color="text.secondary">
                Esta página reúne todas as operações realizadas no número {phoneNumber}, mostrando também os custos de utilização 
                dos serviços do Open Gateway.
            </Typography>
                
        </Box>
    );
}