'use client';

import { useState } from 'react';
import { Box, TextField, Button, Paper, Typography } from '@mui/material';
import { validatePhoneNumber } from '@/services/open-gateway-signin';

export default function CdsSigninForm({ onSubmit, disableSignIn, title }: {
    onSubmit: (phone: string) => void,
    disableSignIn: boolean,
    title?: string
}) {
    const [phoneNumber, setPhoneNumber] = useState('');
    const isValid = validatePhoneNumber(phoneNumber);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isValid) {
            const formattedPhone = phoneNumber.trim().startsWith('+') ? phoneNumber : `+55${phoneNumber}`;
            onSubmit(formattedPhone);
        }
    };

    return (
        <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
            {title && (
                <Typography variant="h5" component="h1" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                    {title}
                </Typography>
            )}
            <Box component="form" onSubmit={handleSubmit}>
                <Box sx={{ position: 'relative' }}>
                    <TextField
                        fullWidth
                        type="tel"
                        label="Número de telefone"
                        placeholder="11 98765 4321"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9+\s()-]/g, ''))}
                        slotProps={{ htmlInput: { inputMode: 'tel' } }}
                        size="small"
                    />
                </Box>

                <Button 
                    type="submit"
                    variant="contained"                     
                    disabled={!isValid || disableSignIn}
                    fullWidth
                    sx={{ mt: 2 }}
                >
                    Sign In
                </Button>
            </Box>
        </Paper>
    )
}