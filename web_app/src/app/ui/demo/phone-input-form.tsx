'use client';

import { useState } from 'react';
import { Box, TextField, Button, Paper, Collapse, IconButton, Typography, FormControlLabel, Checkbox } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { validatePhoneNumber } from '@/services/open-gateway-signin';

export interface DeviceLocationData {
    testDeviceLocation: boolean;
    locationCity?: string;
    locationState?: string;
    locationStreetName?: string;
    locationStreetNumber?: string;
    locationPostalCode?: string;
}

export default function PhoneInputForm({ 
    onSubmit, 
    disableSubmission, 
    phoneVerified,
    nameScore,
    cityScore,
    isIdDocumentValid,
}: { 
    onSubmit: (phone: string, name: string, city: string, idDocument: string, deviceLocation: DeviceLocationData) => void, 
    disableSubmission: boolean,
    phoneVerified?: boolean,
    nameScore?: number,
    cityScore?: number,
    isIdDocumentValid?: boolean,
}) {
    const getScoreColor = (score: number) => {
        if (score >= 80) {return '#4caf50';}
        if (score >= 60) {return '#ff9800';}
        return '#f44336';
    };
    const [phone, setPhone] = useState('');
    const [expanded, setExpanded] = useState(false);
    const [name, setName] = useState('');
    const [city, setCity] = useState('');
    const [idDocument, setIdDocument] = useState('');
    const [testDeviceLocation, setTestDeviceLocation] = useState(false);
    const [locationCity, setLocationCity] = useState('');
    const [locationState, setLocationState] = useState('');
    const [locationStreetName, setLocationStreetName] = useState('');
    const [locationStreetNumber, setLocationStreetNumber] = useState('');
    const [locationPostalCode, setLocationPostalCode] = useState('');
    const isValid = validatePhoneNumber(phone);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isValid) {
            const formattedPhone = phone.trim().startsWith('+') ? phone : `+55${phone}`;
            onSubmit(formattedPhone, name, city, idDocument, {
                testDeviceLocation,
                ...(testDeviceLocation && {
                    locationCity: locationCity || undefined,
                    locationState: locationState || undefined,
                    locationStreetName: locationStreetName || undefined,
                    locationStreetNumber: locationStreetNumber || undefined,
                    locationPostalCode: locationPostalCode || undefined,
                }),
            });
        }
    };

    return (
        <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
            <Box component="form" onSubmit={handleSubmit}>
                <Box sx={{ position: 'relative' }}>
                    <TextField
                        fullWidth
                        type="tel"
                        label="Número de telefone"
                        placeholder="11 98765 4321"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s()-]/g, ''))}
                        slotProps={{ htmlInput: { inputMode: 'tel' } }}
                        size="small"
                    />

                    {phoneVerified !== undefined && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                            <Box
                                sx={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: '50%',
                                    backgroundColor: phoneVerified ? '#4caf50' : '#f44336',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                {phoneVerified ? (
                                    <CheckIcon sx={{ fontSize: 10, color: 'white' }} />
                                ) : (
                                    <CloseIcon sx={{ fontSize: 10, color: 'white' }} />
                                )}
                            </Box>
                            <Typography variant="caption" sx={{ fontSize: '0.75rem', color: phoneVerified ? '#4caf50' : '#f44336' }}>
                                {phoneVerified ? 'Verificado' : 'Não verificado'}
                            </Typography>
                        </Box>
                    )}
                </Box>
                
                <Box display="flex" alignItems="center" mt={1}>
                    <IconButton 
                        onClick={() => setExpanded(!expanded)}
                        size="small"
                        sx={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.3s' }}
                    >
                        <ExpandMoreIcon />
                    </IconButton>
                    <Box component="span" sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>Verificações avançadas (opcional)</Box>
                </Box>
                
                <Collapse in={expanded}>
                    <Box display="flex" flexDirection="column" gap={2} mt={2}>
                        <Box>
                            <TextField
                                fullWidth
                                label="Nome"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                size="small"
                            />
                            {nameScore !== undefined && (
                                <Typography variant="caption" sx={{ fontSize: '0.75rem', color: getScoreColor(nameScore), mt: 0.5, display: 'block' }}>
                                    Score: {nameScore}%
                                </Typography>
                            )}
                        </Box>
                        <Box>
                            <TextField
                                fullWidth
                                label="Cidade mais frequente"
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                size="small"
                            />
                            {cityScore !== undefined && (
                                <Typography variant="caption" sx={{ fontSize: '0.75rem', color: getScoreColor(cityScore), mt: 0.5, display: 'block' }}>
                                    Score: {cityScore}%
                                </Typography>
                            )}
                        </Box>
                        <Box>
                            <TextField
                                fullWidth
                                label="CPF"
                                value={idDocument}
                                onChange={(e) => setIdDocument(e.target.value)}
                                size="small"
                            />
                            {isIdDocumentValid !== undefined && (
                                <Typography variant="caption" sx={{ fontSize: '0.75rem', color: getScoreColor(isIdDocumentValid ? 100 : 0), mt: 0.5, display: 'block' }}>
                                    {isIdDocumentValid ? 'Correto' : 'Incorreto'}
                                </Typography>
                            )}
                        </Box>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={testDeviceLocation}
                                    onChange={(e) => setTestDeviceLocation(e.target.checked)}
                                    size="small"
                                />
                            }
                            label="Testar verificação de localização do dispositivo"
                        />
                        <Collapse in={testDeviceLocation}>
                            <Box display="flex" flexDirection="column" gap={2} mt={1}>
                                <TextField fullWidth label="Cidade" value={locationCity} onChange={(e) => setLocationCity(e.target.value)} size="small" />
                                <TextField fullWidth label="Estado" value={locationState} onChange={(e) => setLocationState(e.target.value)} size="small" />
                                <TextField fullWidth label="Rua" value={locationStreetName} onChange={(e) => setLocationStreetName(e.target.value)} size="small" />
                                <TextField fullWidth label="Número" value={locationStreetNumber} onChange={(e) => setLocationStreetNumber(e.target.value)} size="small" />
                                <TextField fullWidth label="CEP" value={locationPostalCode} onChange={(e) => setLocationPostalCode(e.target.value)} size="small" />
                            </Box>
                        </Collapse>
                    </Box>
                </Collapse>

                <Button 
                    type="submit"
                    variant="contained"                     
                    disabled={!isValid || disableSubmission}
                    fullWidth
                    sx={{ mt: 2 }}
                >
                    Iniciar
                </Button>
            </Box>
        </Paper>
    );
}
