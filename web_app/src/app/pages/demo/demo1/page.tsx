'use client';

import { useState, useRef, useEffect } from 'react';
import { Container, Typography, Box, Alert, Link, Dialog, DialogTitle, DialogContent, DialogActions, Button, FormControlLabel, Checkbox } from '@mui/material';
import OperationCard, { OpenGatewayDemoLogCard } from '@/app/ui/demo/operation-card';
import PhoneInputForm from '@/app/ui/demo/phone-input-form';
import outputs from '../../../../../amplify_outputs.json';
import { callAuthCodeTransactionAPI, createOpenGatewayDemoWSAccessTicket, requestAuthorizationCode, signIn, signUp } from '@/services/open-gateway-signin';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { OpenGatewayDemoLog, OpenGatewayDemoResponse, OpenGatewayDemoStatus, OpenGatewayKycMatchDemoData, OpenGatewayMostFrequentLocationDemoData, OpenGatewayNumberVerificationDemoData } from '../../../../../../infra_cdk/mobile_app/layers/open_gateway_demo/open-gateway-demo';
import { OpenGatewayDemoRequest } from '@/interfaces/open-gateway-demo';
import { DeviceLocationData } from '@/app/ui/demo/phone-input-form';

export default function OpenPublicDemo1() {
    const [logs, setLogs] = useState<OpenGatewayDemoLogCard[]>([]);
    const [infoMessage, setInfoMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [underValidation, setUnderValidation] = useState(false)
    const [phoneNumberRegistered, setPhoneNumberRegistered] = useState<string | null>(null)
    const [phoneVerified, setPhoneVerified] = useState<boolean | undefined>(undefined);
    const [nameScore, setNameScore] = useState<number | undefined>(undefined);
    const [isIdDocumentValid, setIdDocumentValid] = useState<boolean | undefined>(undefined);
    const [cityScore, setCityScore] = useState<number | undefined>(undefined);
    const [showConsentDialog, setShowConsentDialog] = useState(false);
    const [marketingSubscription, setMarketingSubscription] = useState(false);
    const pendingSubmitRef = useRef<{ phoneNumber: string; name: string; city: string, idDocument: string, deviceLocation: DeviceLocationData } | null>(null);
    const [sourceTag, setSourceTag] = useState('WEB');

    const wsRef = useRef<WebSocket | null>(null);
    const lastSubmitTimeRef = useRef<number>(0);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        setSourceTag(params.get('sourcetag') ?? 'WEB');
    }, []);

    const handlePhoneSubmit = (phoneNumber: string, name: string, city: string, idDocument: string, deviceLocation: DeviceLocationData) => {
        const now = Date.now();
        if (now - lastSubmitTimeRef.current < 3000) {return;}
        lastSubmitTimeRef.current = now;

        pendingSubmitRef.current = { phoneNumber, name, city, idDocument, deviceLocation };
        if (phoneNumberRegistered === phoneNumber) {
            handleConsentAccept();
        } else {
            setShowConsentDialog(true);
        }
    };

    const handleConsentCancel = () => {
        setShowConsentDialog(false);
        pendingSubmitRef.current = null;
    };

    const handleConsentAccept = async () => {
        setShowConsentDialog(false);
        if (!pendingSubmitRef.current) {return;}

        const { phoneNumber, name, city, idDocument, deviceLocation } = pendingSubmitRef.current;
        let isNewNumber = false
        setUnderValidation(true)
        setLogs([]);
        setInfoMessage(null)
        setErrorMessage(null)
        setSuccessMessage(null)
        setPhoneVerified(undefined)
        setNameScore(undefined)
        setCityScore(undefined)
        setIdDocumentValid(undefined)

        if (phoneNumberRegistered === null || (phoneNumberRegistered !== phoneNumber)) {
            setPhoneNumberRegistered(null)
            isNewNumber = true
        }

        let token: string | null = null
        const cognitoIdentityProviderClient = new CognitoIdentityProviderClient({
            region: outputs.custom.API.authorizationCodeApi.region
        });

        try {
            if (isNewNumber) {
                setMarketingSubscription(false)
                setInfoMessage('Verificando seu número de telefone. Aguarde...');

                const authCodeTransactionResponseResolve = await callAuthCodeTransactionAPI({
                    phoneNumber: phoneNumber,
                    authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                    flow: 'SIGNIN'
                })

                if (authCodeTransactionResponseResolve.resolvedFlow === 'FLOW_A') {
                    setInfoMessage('Registrando seu número de telefone. Aguarde...');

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
                    setInfoMessage('Usuário já registrado. Aguarde...');
                }

                setPhoneNumberRegistered(phoneNumber)
            }

            setInfoMessage('Autenticando seu número de telefone. Aguarde...');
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
                phoneNumber: phoneNumber,
                flow: 'SIGNIN',
                clientId: outputs.custom.API.mobileApi.mobileApiCognitoWsWebAppClientId,
                transactionId: authCodeTransactionResponseSignin.transactionId,
                cognitoIdentityProviderClient,
                subscription1: marketingSubscription
            });
            if (signInResponse && signInResponse.accessToken) {
                token = signInResponse.accessToken
            }

            setInfoMessage('Iniciando o processo de verificação...');
            const authCodeTransactionResponseValidations = await callAuthCodeTransactionAPI({
                phoneNumber: phoneNumber,
                authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                flow: 'SIGNIN'
            })
            await requestAuthorizationCode({
                phoneNumber: phoneNumber,
                authorizeUrl: `${authCodeTransactionResponseValidations.baseUrl}/authorize`,
                clientId: authCodeTransactionResponseValidations.clientId,
                callbackUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodecallback`,
                flow: 'SIGNIN',
                scope: 'dpv:FraudPreventionAndDetection#number-verification-verify-read',
                transactionId: authCodeTransactionResponseValidations.transactionId,
                state: authCodeTransactionResponseValidations.state
            });

            const ticket = await createOpenGatewayDemoWSAccessTicket({
                wsDemoTicketUrl: outputs.custom.API.mobileApi.endpoint,
                accessToken: token
            })

            const ws = new WebSocket(`${outputs.custom.API.wsMobileApi.endpoint}?token=${ticket.wsAccessTicket}`);
            wsRef.current = ws;

            ws.onopen = () => {
                ws.send(JSON.stringify({
                    action: 'demo1',
                    data: {
                        transactionId: authCodeTransactionResponseValidations.transactionId,
                        city: city,
                        name: name,
                        sourceTag: sourceTag,
                        idDocument: idDocument,
                        testDeviceLocation: deviceLocation.testDeviceLocation,
                        ...(deviceLocation.testDeviceLocation && {
                            locationCity: deviceLocation.locationCity,
                            locationState: deviceLocation.locationState,
                            locationStreetName: deviceLocation.locationStreetName,
                            locationStreetNumber: deviceLocation.locationStreetNumber,
                            locationPostalCode: deviceLocation.locationPostalCode,
                        }),
                    } as OpenGatewayDemoRequest
                }));
                setInfoMessage('Verificação em andamento. Aguarde...');
            };

            ws.onmessage = (event) => {
                const openGatewayDemoResponse = JSON.parse(event.data) as OpenGatewayDemoResponse
                if (openGatewayDemoResponse.type === 'STATUS') {
                    const openGatewayDemoStatus = openGatewayDemoResponse.data as OpenGatewayDemoStatus
                    if (openGatewayDemoStatus.failure && openGatewayDemoStatus.failureData) {
                        switch (openGatewayDemoStatus.failureData.reason) {
                            case 'SECURITY_VALIDATION_FAILED':
                                setErrorMessage('O número de telefone informado falhou nas validações de segurança.');
                                break;
                            case 'DEMO_TRANSACTION_NOT_FOUND':
                                setErrorMessage('Transação de controle da demonstração não encontrada.')
                                break;
                            case 'OPEN_GATEWAY_TRANSACTION_NOT_FOUND':
                                setErrorMessage('Transação de controle do Open Gateway não encontrada.')
                                break;
                            case 'CARRIER_LOOKUP_FAILED':
                                setErrorMessage('Falha ao resolver a operadora do número de telefone.')
                                break;
                            case 'TOO_MANY_REQUESTS':
                                setErrorMessage('Muitas requisições consecutivas. Tente novamente mais tarde.')
                                break;
                            default:
                                setErrorMessage('Falha no processo de verificação.');
                        }
                    }
                    if (openGatewayDemoStatus.finished && openGatewayDemoStatus.failure) {
                        setUnderValidation(false)
                        setInfoMessage('Verificação interrompida.');
                    }
                    if (openGatewayDemoStatus.finished && openGatewayDemoStatus.failure == false) {
                        setUnderValidation(false)
                        setInfoMessage(null)
                        setErrorMessage(null)
                        setSuccessMessage('Verificação concluída com sucesso.');
                    }
                } else if (openGatewayDemoResponse.type === 'LOG') {
                    const openGatewayDemoLog = openGatewayDemoResponse.data as OpenGatewayDemoLog

                    if (openGatewayDemoLog.type === 'NUMBER_VERIFICATION') {
                        setPhoneVerified((openGatewayDemoLog.data as OpenGatewayNumberVerificationDemoData).isValid)
                    }

                    if (openGatewayDemoLog.type === 'KYC_MATCH') {
                        const openGatewayKycMatchDemoData = openGatewayDemoLog.data as OpenGatewayKycMatchDemoData
                        setNameScore(openGatewayKycMatchDemoData.nameMatchScore)
                        setIdDocumentValid(openGatewayKycMatchDemoData.isIdDocumentValid)
                    }

                    if (openGatewayDemoLog.type === 'MOST_FREQUENT_LOCATION') {
                        setCityScore((openGatewayDemoLog.data as OpenGatewayMostFrequentLocationDemoData).score)
                    }

                    const logCard: OpenGatewayDemoLogCard = {
                        cost: openGatewayDemoLog.cost,
                        success: openGatewayDemoLog.success,
                        isAvailable: openGatewayDemoLog.isAvailable,
                        timestamp: openGatewayDemoLog.timestamp,
                        type: openGatewayDemoLog.type,
                        data: openGatewayDemoLog.data,
                    }
                    setLogs(prev => [...prev, logCard]);
                }
            };

            ws.onerror = (error) => {
                setUnderValidation(false)
                setInfoMessage(null)
                setErrorMessage('Falha no processo de verificação.');
                console.error('WebSocket error');
            };

            ws.onclose = () => {
                setUnderValidation(false)
                setInfoMessage(null)
                console.log('WebSocket connection closed');
            };
        } catch (error) {
            setUnderValidation(false)
            setInfoMessage(null)
            setErrorMessage(`Falha ao registrar seu número de telefone.`);
            console.error('Error during signup/signin');
        }
    };

    return (
        <Container maxWidth="sm" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 4 }, flex: 1 }}>
            <Typography variant="h5" component="h1" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Demonstração do Open Gateway
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Digite seu número de telefone para iniciar as verificações com a sua operadora, utilizando a tecnologia Open Gateway.
            </Typography>

            <Alert severity="warning" sx={{ mb: 2 }}>
                Por favor, desative o Wi-Fi e utilize apenas a rede móvel para realizar esta demonstração.
            </Alert>

            {successMessage && successMessage.length > 0 && (
                <Alert severity={"success"} sx={{ mb: 2 }} onClose={() => setSuccessMessage(null)}>
                    {successMessage}
                </Alert>
            )}

            {infoMessage && infoMessage.length > 0 && (
                <Alert severity={"info"} sx={{ mb: 2 }} onClose={() => setInfoMessage(null)}>
                    {infoMessage}
                </Alert>
            )}

            {errorMessage && errorMessage.length > 0 && (
                <Alert severity={"error"} sx={{ mb: 2 }} onClose={() => setErrorMessage(null)}>
                    {errorMessage}
                </Alert>
            )}

            <PhoneInputForm
                onSubmit={handlePhoneSubmit}
                disableSubmission={underValidation}
                phoneVerified={phoneVerified}
                nameScore={nameScore}
                cityScore={cityScore}
                isIdDocumentValid={isIdDocumentValid}
            />

            <Dialog open={showConsentDialog} disableEscapeKeyDown>
                <DialogTitle>Política de privacidade</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Ao continuar, você concorda com nossa{' '}
                        <Link href="https://inatel.br/politica-privacidade/" target="_blank">Política de Privacidade</Link>.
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

            {logs.length > 0 && (
                <>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: 4 }}>
                        Operações executadas:
                    </Typography>
                    <Box>
                        {logs.map((log, index) => (
                            <OperationCard key={index} log={log} />
                        ))}
                    </Box>
                    {successMessage && (
                        <Box sx={{ mt: 3, textAlign: 'center' }}>
                            <Button
                                variant="contained"
                                href="/user/signin"
                                target="_blank"
                                size="large"
                            >
                                Conferir operações realizadas
                            </Button>
                        </Box>
                    )}
                </>
            )}
        </Container>
    );
}