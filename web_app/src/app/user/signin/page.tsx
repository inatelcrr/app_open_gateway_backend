'use client';

import { useState, useRef } from 'react';
import { Container, Typography, Alert, Link, Dialog, DialogTitle, DialogContent, DialogActions, Button, FormControlLabel, Checkbox } from '@mui/material';
import CdsSigninForm from '@/app/ui/demo/cds-signin-form';
import SigninFeatures from '@/app/ui/demo/signin-features';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import outputs from '../../../../amplify_outputs.json';
import { callAuthCodeTransactionAPI, callAuthCodeTransactionCdsAPI, deleteAuthCodeTransactionCdsAPI, requestAuthorizationCode, signIn, signUp } from '@/services/open-gateway-signin';
import QRCodeCds from '@/app/ui/user-info/qr-code-cds';
import LoadingSpinner from '@/app/ui/shared/loading-spinner-component';
import QRCode from 'qrcode';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { AuthorizationCodeTransactionCdsDto, AuthorizationCodeTransactionCdsDtoWsResponse, AuthorizationCodeTransactionCdsDtoWsStatus } from '../../../../../infra_cdk/mobile_app/layers/authorization_code/auth-code-transaction';
import { useRouter } from "next/navigation";
import { setAuthCookies } from '@/services/auth-cookies';

export default function CdsSignin() {
    const [disableSignIn, setDisableSignIn] = useState(false);
    const [message, setMessage] = useState<{ type: 'info' | 'success' | 'error', text: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const pendingSubmitRef = useRef<{ phoneNumber: string } | null>(null);
    const [showConsentDialog, setShowConsentDialog] = useState(false);
    const [marketingSubscription, setMarketingSubscription] = useState(false);
    const [openQRCode, setOpenQRCode] = useState(false);
    const [qrCodeUrl, setQrCodeUrl] = useState('');
    const [shortUrl, setShortUrl] = useState('');
    const [cdsTransactionId, setCdsTransactionId] = useState('');
    const [cdsAccessToken, setCdsAccessToken] = useState('');

    const { isMobileDevice } = useDeviceDetection();
    const router = useRouter();

    const wsRef = useRef<WebSocket | null>(null);
    const lastSubmitTimeRef = useRef<number>(0);

    const handleConsentCancel = () => {
        setShowConsentDialog(false);
        pendingSubmitRef.current = null;
    };

    const handleCloseQrCode = async () => {
        await deleteAuthCodeTransactionCdsAPI({
            accessToken: cdsAccessToken,
            transactionId: cdsTransactionId,
            authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactionscds`
        })
        setOpenQRCode(false);
        setQrCodeUrl('')
        setShortUrl('')
        setMessage(null);
        setIsLoading(false)
        setDisableSignIn(false)
    }

    const handlePhoneSubmit = (phoneNumber: string) => {
        const now = Date.now();
        if (now - lastSubmitTimeRef.current < 3000) {return;}
        lastSubmitTimeRef.current = now;

        setOpenQRCode(false)
        setQrCodeUrl('')
        setShortUrl('')
        setMessage(null);
        setIsLoading(false)
        setDisableSignIn(false)

        pendingSubmitRef.current = { phoneNumber };
        setShowConsentDialog(true);
    };

    const handleConsentAccept = async () => {
        setShowConsentDialog(false);
        if (!pendingSubmitRef.current) {return;}

        const { phoneNumber } = pendingSubmitRef.current;

        const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({
            region: outputs.custom.API.authorizationCodeApi.region
        });

        try {
            if (isMobileDevice) {
                setDisableSignIn(true)

                setMessage({ type: 'info', text: 'Verificando seu número de telefone. Aguarde...' });
                const authCodeTransactionResponseResolve = await callAuthCodeTransactionAPI({
                    phoneNumber: phoneNumber,
                    authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                    flow: 'SIGNIN'
                })

                if (authCodeTransactionResponseResolve.resolvedFlow === 'FLOW_A') {
                    setMessage({ type: 'info', text: 'Registrando seu número de telefone. Aguarde...' });

                    await requestAuthorizationCode({
                        phoneNumber: phoneNumber,
                        authorizeUrl: `${authCodeTransactionResponseResolve.baseUrl}/authorize`,
                        clientId: authCodeTransactionResponseResolve.clientId,
                        callbackUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodecallback`,
                        flow: 'SIGNUP',
                        scope: 'dpv:FraudPreventionAndDetection#number-verification-verify-read',
                        transactionId: authCodeTransactionResponseResolve.transactionId,
                        state: authCodeTransactionResponseResolve.state
                    });

                    await signUp({
                        phoneNumber: phoneNumber,
                        transactionId: authCodeTransactionResponseResolve.transactionId,
                        clientId: outputs.custom.API.mobileApi.mobileApiCognitoWsWebAppClientId,
                        cognitoIdentityProviderClient: cognitoIdentityProviderClient,
                    });
                } else {
                    setMessage({ type: 'info', text: 'Usuário já registrado. Aguarde...' });
                }

                setMessage({ type: 'info', text: 'Autenticando seu número de telefone. Aguarde...' });
                const authCodeTransactionResponseSignin = await callAuthCodeTransactionAPI({
                    phoneNumber: phoneNumber,
                    authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                    flow: 'SIGNIN'
                })
                await requestAuthorizationCode({
                    phoneNumber: phoneNumber,
                    authorizeUrl: `${authCodeTransactionResponseSignin.baseUrl}/authorize`,
                    clientId: authCodeTransactionResponseSignin.clientId,
                    callbackUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodecallback`,
                    flow: 'SIGNIN',
                    scope: 'dpv:FraudPreventionAndDetection#number-verification-verify-read',
                    transactionId: authCodeTransactionResponseSignin.transactionId,
                    state: authCodeTransactionResponseSignin.state
                });

                const signInResponse = await signIn({
                    cognitoIdentityProviderClient: cognitoIdentityProviderClient,
                    phoneNumber: phoneNumber,
                    flow: 'SIGNIN',
                    clientId: outputs.auth.user_pool_client_id,
                    transactionId: authCodeTransactionResponseSignin.transactionId,
                    subscription1: marketingSubscription
                });

                if (signInResponse && signInResponse.accessToken) {
                    setMessage({ type: 'info', text: 'Sign in efetuado com sucesso.' });

                    await setAuthCookies(signInResponse)

                    router.refresh()
                    router.replace('/app');
                } else {
                    setMessage({ type: 'error', text: 'Falha ao efetuar o sign in. Tente novamente.' });
                    setDisableSignIn(false)
                }
            } else {
                setIsLoading(true)
                setDisableSignIn(true)

                setMessage({ type: 'info', text: 'Gerando QRCode para continuar o processo através do seu dispositivo móvel. Aguarde...' });

                const authCodeTransactionResponseSigninCds = await callAuthCodeTransactionCdsAPI({
                    phoneNumber: phoneNumber,
                    flow: 'SIGNIN_CD',
                    authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactionscds`,
                })
                setCdsTransactionId(authCodeTransactionResponseSigninCds.transactionId)
                setCdsAccessToken(authCodeTransactionResponseSigninCds.accessToken)

                setMessage({ type: 'info', text: 'Conectando ao servidor de autenticação. Aguarde...' });

                const qrCodeUrl = await QRCode.toDataURL(authCodeTransactionResponseSigninCds.shortUrl, {
                    width: 400,
                    margin: 2
                });

                const connectionUrl = `${authCodeTransactionResponseSigninCds.cdsWsApiEndpoint}?token=${authCodeTransactionResponseSigninCds.accessToken}`
                const ws = new WebSocket(connectionUrl);
                wsRef.current = ws;

                ws.onopen = () => {
                    console.log('Connected to WebSocket')

                    setShortUrl(authCodeTransactionResponseSigninCds.shortUrl)
                    setQrCodeUrl(qrCodeUrl)
                    setOpenQRCode(true)
                };

                ws.onmessage = async (event) => {
                    console.log('Message received from WebSocket')
                    const authorizationCodeTransactionCdsDtoWsResponse = JSON.parse(event.data) as AuthorizationCodeTransactionCdsDtoWsResponse
                    if (authorizationCodeTransactionCdsDtoWsResponse.type === 'COMMAND') {
                        const authorizationCodeTransactionCdsDto = authorizationCodeTransactionCdsDtoWsResponse.data as AuthorizationCodeTransactionCdsDto
                        setOpenQRCode(false)
                        setShortUrl('')
                        setQrCodeUrl('')
                        setMessage({ type: 'info', text: 'Iniciando autenticação. Aguarde...' });

                        const signInResponse = await signIn({
                            cognitoIdentityProviderClient: cognitoIdentityProviderClient,
                            phoneNumber: phoneNumber,
                            flow: 'SIGNIN_CD',
                            clientId: outputs.auth.user_pool_client_id,
                            transactionId: authorizationCodeTransactionCdsDto.transactionId,
                            authorizationCodeCds: authorizationCodeTransactionCdsDto.authorizationCodeCds,
                            subscription1: marketingSubscription
                        })

                        if (signInResponse && signInResponse.accessToken) {
                            setMessage({ type: 'info', text: 'Sign in efetuado com sucesso.' });

                            await setAuthCookies(signInResponse)

                            router.refresh()
                            router.replace('/app');
                        } else {
                            setIsLoading(false)
                            setDisableSignIn(false)
                            setMessage({ type: 'error', text: 'Falha ao efetuar o sign in. Tente novamente.' });
                        }
                    } else if (authorizationCodeTransactionCdsDtoWsResponse.type === 'STATUS') {
                        const authorizationCodeTransactionCdsDtoWsStatus = authorizationCodeTransactionCdsDtoWsResponse.data as AuthorizationCodeTransactionCdsDtoWsStatus
                        if (authorizationCodeTransactionCdsDtoWsStatus.failureReason) {
                            setOpenQRCode(false)
                            setShortUrl('')
                            setQrCodeUrl('')
                            setIsLoading(false)
                            setDisableSignIn(false)

                            switch (authorizationCodeTransactionCdsDtoWsStatus.failureReason) {
                                case 'OPEN_GATEWAY_CALLBACK_ERROR': {
                                    setMessage({ type: 'error', text: 'Falha no processo de autorização. Verifique se o número de telefone está correto e se o dispositivo móvel está conectado somente na rede de dados móveis da sua operadora. Depois tente novamente.' });
                                    break
                                }
                                case 'SIGNUP_FAILED': {
                                    setMessage({ type: 'error', text: 'Falha no processo de verificação do número de telefone. Verifique se o número de telefone está correto e se o dispositivo móvel está conectado somente na rede de dados móveis da sua operadora. Depois tente novamente.' });
                                    break
                                }
                                case 'MISSING_AUTHORIZATION_CODE': {
                                    setMessage({ type: 'error', text: 'Falha no processo de autorização. Verifique se o número de telefone está correto e se o dispositivo móvel está conectado somente na rede de dados móveis da sua operadora. Depois tente novamente.' });
                                    break
                                }
                                default: {
                                    setMessage({ type: 'error', text: 'Falha no processo de autorização. Verifique se o dispositivo móvel está conectado somente na rede de dados móveis da sua operadora. Depois tente novamente.' });
                                }
                            }
                        } else {
                            setMessage({ type: 'error', text: 'Erro desconhecido. Tente novamente.' });
                        }
                    } else {
                        setOpenQRCode(false)
                        setShortUrl('')
                        setQrCodeUrl('')
                        setIsLoading(false)
                        setMessage({ type: 'error', text: 'Erro desconhecido. Tente novamente.' });
                    }
                }

                ws.onerror = () => {
                    setOpenQRCode(false)
                    setQrCodeUrl('')
                    setShortUrl('')
                    setIsLoading(false)
                    setDisableSignIn(false)
                    setMessage({ type: 'error', text: 'Falha no processo de verificação.' });

                    console.error('Error during signup/signin');
                };

                ws.onclose = () => {
                    setOpenQRCode(false)
                    setQrCodeUrl('')
                    setShortUrl('')
                    setIsLoading(false)

                    console.log('WebSocket connection closed');
                };
            }
        } catch (error) {
            setOpenQRCode(false)
            setQrCodeUrl('')
            setShortUrl('')
            setIsLoading(false)
            setDisableSignIn(false)
            setMessage({ type: 'error', text: 'Falha no processo de verificação.' });
            console.error('Error during signup/signin');
        }
    }

    return (
        <Container maxWidth="sm" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 4 }, flex: 1 }}>
            {isMobileDevice && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    Por favor, desative o Wi-Fi e utilize apenas a rede móvel para realizar o sign in.
                </Alert>
            )}

            {message && (
                <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage(null)}>
                    {message.text}
                </Alert>
            )}

            <LoadingSpinner open={isLoading} />

            <QRCodeCds
                title='Sign In'
                description='Clique no link abaixo para iniciar o processo de sign in'
                open={openQRCode}
                handleClose={handleCloseQrCode}
                qrCodeUrl={qrCodeUrl}
                url={shortUrl}
            />

            <CdsSigninForm
                title="Open Gateway Security Demo"
                onSubmit={handlePhoneSubmit}
                disableSignIn={disableSignIn}
            />

            <SigninFeatures />

            <Dialog open={showConsentDialog} disableEscapeKeyDown>
                <DialogTitle>Política de privacidade</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Ao continuar, você concorda com nossa{' '}
                        <Link href="https://inatel.br/politica-privacidade/" target="_blank">Política de privacidade</Link>.
                    </Typography>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={marketingSubscription}
                                onChange={(e) => setMarketingSubscription(e.target.checked)}
                            />
                        }
                        label={
                            <span>
                                Aceito receber comunicações por WhatsApp. Você pode cancelar essa inscrição{' '}
                                <Link href="/pages/demo/subscription" target="_blank">aqui.</Link>
                            </span>
                        }
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleConsentCancel}>Cancelar</Button>
                    <Button onClick={handleConsentAccept} variant="contained">OK</Button>
                </DialogActions>
            </Dialog>
        </Container>
    )
}
