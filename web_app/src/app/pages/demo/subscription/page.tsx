'use client';

import { useState, useRef } from 'react';
import { Box, TextField, Button, Container, Typography, Alert } from '@mui/material';
import { callAuthCodeTransactionAPI, requestAuthorizationCode, signIn } from '@/services/open-gateway-signin';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import outputs from '../../../../../amplify_outputs.json';

function validatePhoneNumber(phone: string): boolean {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 15;
}

export default function OpenPublicDemoSubscription() {
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'info' | 'success' | 'error', text: string } | null>(null);
    const isValid = validatePhoneNumber(phone);

    const handleUnsubscribe = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isValid) {return;}

        setLoading(true);
        setMessage(null);

        try {
            const formattedPhone = phone.trim().startsWith('+') ? phone : `+55${phone}`;
            setMessage({ type: 'info', text: 'Autenticando seu número de telefone. Aguarde...' });

            const authCodeTransactionResponseSignin = await callAuthCodeTransactionAPI({
                phoneNumber: formattedPhone,
                authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                flow: 'SIGNIN'
            })

            await requestAuthorizationCode({
                phoneNumber: formattedPhone,
                authorizeUrl: `${authCodeTransactionResponseSignin.baseUrl}/authorize`,
                clientId: authCodeTransactionResponseSignin.clientId,
                callbackUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodecallback`,
                flow: 'SIGNIN',
                scope: 'dpv:FraudPreventionAndDetection#number-verification-verify-read',
                transactionId: authCodeTransactionResponseSignin.transactionId,
                state: authCodeTransactionResponseSignin.state
            });

            const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({
                region: outputs.custom.API.authorizationCodeApi.region
            });

            const signInResponse = await signIn({
                phoneNumber: formattedPhone,
                clientId: outputs.custom.API.mobileApi.mobileApiCognitoWsWebAppClientId,
                transactionId: authCodeTransactionResponseSignin.transactionId,
                cognitoIdentityProviderClient,
                flow: 'SIGNIN',
                subscription1: false
            });

            if (signInResponse && signInResponse.accessToken) {
                setMessage({ type: 'success', text: 'Inscrição cancelada com sucesso!' });
                setLoading(false);
            }
        } catch {
            setLoading(false);
            setMessage({ type: 'error', text: 'Erro ao cancelar inscrição. Tente novamente.' });
        }
    };

    return (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, bgcolor: 'grey.50' }}>
            <Container maxWidth="sm">
                <Box sx={{ textAlign: 'center', mb: 4 }}>
                    <Typography variant="h4" component="h1" gutterBottom sx={{ fontSize: { xs: '1.75rem', sm: '2.125rem' }, fontWeight: 600 }}>
                        Cancelar Inscrição
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                        Digite seu número de telefone para cancelar sua inscrição da campanha.
                    </Typography>
                </Box>

                {message && (
                    <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage(null)}>
                        {message.text}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleUnsubscribe} sx={{ bgcolor: 'white', p: { xs: 3, sm: 4 }, borderRadius: 2, boxShadow: 2 }}>
                    <TextField
                        fullWidth
                        label="Número de telefone"
                        placeholder="11 98765 4321"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        sx={{ mb: 3 }}
                    />
                    <Button
                        type="submit"
                        variant="contained"
                        color="error"
                        fullWidth
                        disabled={!isValid || loading}
                        sx={{ py: 1.5, fontSize: { xs: '0.875rem', sm: '1rem' } }}
                    >
                        {loading ? 'Processando...' : 'Cancelar Inscrição'}
                    </Button>
                </Box>
            </Container>
        </Box>
    );
}
