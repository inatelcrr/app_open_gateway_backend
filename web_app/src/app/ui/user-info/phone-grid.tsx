import { Box, Grid, Typography, useMediaQuery, useTheme } from "@mui/material";
import PhoneCard from "./phone-card";
import { Schema } from "@/amplify/data/resource";

interface PhoneGridProps {
    devices: Schema['AssociatedDevices']['type'][];
}

export default function PhoneGrid({devices}: PhoneGridProps) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const isLandscape = useMediaQuery('(orientation: landscape)');
    const isMobileLandscape = isMobile && isLandscape;

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={{ flexGrow: 1, px: 5, pr: isMobileLandscape ? 10 : 5 }}>
                <Grid container  spacing={3} columns={12} >
                    {devices.map((device, index) => (
                        <Grid 
                            key={`${device.phoneNumber}-${index}`} 
                            size={{ xs: 12, sm: 6, md: 3, ...(isMobileLandscape && { xs: 4 }) }} >
                            <PhoneCard 
                                phoneNumber={device.phoneNumber}
                                mobileCarrier={device.mobileCarrier ?? "UNKNOWN"}
                                associatedAt={new Date(device.associatedAt).toLocaleDateString('pt-BR')}
                                isRestrict={device.isRestricted}
                            />
                        </Grid>
                    ))}
                </Grid>
            </Box>
        </Box>
    );
}