import { useState, useEffect, useRef } from "react";
import {
    Card,
    CardContent,
    Button,
    Box,
    Stepper,
    Step,
    StepLabel,
    useTheme,
    Typography,
    Alert,
    TextField,
} from "@mui/material";
import TransactionInfo from "./steps/transaction-info";
import ValidateLocation from "./steps/validate-location";
import { AddressRequest } from "@/services/location-service";
import { generateClient } from "aws-amplify/api";
import { Schema } from "@/amplify/data/resource";
import ErrorModal from "../shared/error-modal";
import { ThrottlingError } from "../shared/throttling-interceptor";
import { useUserContext } from "@/services/authenticator/user-provider";
import { KYCMatchResponse } from "@/interfaces/kyc-match-response-model";
import { callAuthCodeTransactionAPI, createOpenGatewayDemoWSAccessTicket, requestAuthorizationCode } from "@/services/open-gateway-signin";
import outputs from '../../../../amplify_outputs.json';
import {  OpenGatewayOperationFailurePixData, OpenGatewayPixLog, OpenGatewayPixLogType, OpenGatewayPixOperationFailureReason, OpenGatewayPixRequest, OpenGatewayPixResponse, OpenGatewayPixStatus, OpenGatewaySms2faData } from "../../../../../infra_cdk/mobile_app/layers/open_gateway_demo/open-gateway-demo";
import OpenGatewayPixLogCard, { OpenGatewayPixLogCardProps } from "./open-gateway-pix-log-card";
import WarningModal from "../shared/warning-modal";
import WarningRecipientModal from "../shared/warning-recipient-modal";
import SuccessModal from "../shared/success-modal";
import ValidateRecipientModal from "../shared/validate-recipient-modal";
import SmsCodeModal from "../shared/sms-code-modal";
import WarningDeviceRoamingModal from "../shared/warning-device-roaming-modal";
import { verifyUserRegistration } from "@/services/kyc-service";

const steps = ["Dados", "Localização", "Processamento"];

type UserCompleteRegistrationCustomType = Schema['UserCompleteRegistrationCustomType']['type'];

interface TransactionStepPixProps {
    isMobileDevice: boolean;
}

export default function TransactionStepPix(props: TransactionStepPixProps) {
    const theme = useTheme();
    const userContext = useUserContext();

    const [activeStep, setActiveStep] = useState(0);
    const [amount, setAmount] = useState(5000.00);
    const [recipient, setRecipient] = useState("");
    const [addressOption, setAddressOption] = useState("registered");
    const [registeredAddress, setRegisteredAddress] = useState<AddressRequest | null>(null);
    const [errorModalMessage, setErrorModalMessage] = useState<string | null>(null);
    const [errorModalTitle, setErrorModalTitle] = useState<string | null>(null);
    const [errorModalOpen, setErrorModalOpen] = useState<boolean>(false);
    const [shouldLogoutAfterModal, setShouldLogoutAfterModal] = useState(false);
    const [newAddress, setNewAddress] = useState<AddressRequest>({
        country: "Brasil",
        state: "",
        city: "",
        postalCode: "",
        streetName: "",
        streetNumber: ""
    });

    const [isValidating, setIsValidating] = useState(false);
    const [selectedPhone, setSelectedPhone] = useState("");
    const [mobileCarrier, setMobileCarrier] = useState("");
    const [addressToGeocode, setAddressToGeocode] = useState<AddressRequest | null>(null);
    const [kycResult, setKycResult] = useState<KYCMatchResponse | null>(null);
    const [kycLoading, setKycLoading] = useState(false);
    const [kycApproved, setKycApproved] = useState(false);
    const [idDocument, setIdDocument] = useState("");

    const [transactionId, setTransactionId] = useState<string | null>(null);
    const [successModalMessage, setSuccessModalMessage] = useState<string | null>(null)
    const [successModalOpen, setSuccessModalOpen] = useState<boolean>(false)

    const [logs, setLogs] = useState<OpenGatewayPixLogCardProps[]>([]);
    const [recipientLogs, setRecipientLogs] = useState<string[]>([]);
    const [warningRecipientModalOpen, setWarningRecipientModalOpen] = useState<boolean>(false);
    const [warningRecipientModalMessage, setWarningRecipientModalMessage] = useState<string | null>(null);
    const [warningModalOpen, setWarningModalOpen] = useState<boolean>(false);
    const [warningModalMessage, setWarningModalMessage] = useState<string | null>(null);
    const [warningDeviceRoamingModalOpen, setWarningDeviceRoamingModalOpen] = useState<boolean>(false);
    const [warningDeviceRoamingModalMessage, setWarningDeviceRoamingModalMessage] = useState<string | null>(null);
    const [validateRecipientModalOpen, setValidateRecipientModalOpen] = useState<boolean>(false);
    const [validateRecipientModalMessage, setValidateRecipientModalMessage] = useState<string | null>(null);
    const [smsCodeModalOpen, setSmsCodeModalOpen] = useState(false);
    const [smsCodeModalMessage, setSmsCodeModalMessage] = useState<string | null>(null);
    const [smsAuthenticationId, setSmsAuthenticationId] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isValidateRecipientData, setIsValidateRecipientData] = useState<boolean>(false);
    const recipientLogsRef = useRef<string[]>([]);
    const [enableStepButton, setEnableStepButton] = useState(true);

    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        if (!userContext.authUserInfo) {return;}

        const fetchPhoneInfo = async () => {
            try {
                
                if (userContext.authUserInfo) {
                    setSelectedPhone(userContext.authUserInfo!.phoneNumber);
                    setMobileCarrier(userContext.authUserInfo!.mobileCarrier);
                }
            } catch (error) {
                console.error('Erro ao buscar informações do telefone:', error);
            }
        };

        fetchPhoneInfo();
    }, [userContext]);

    useEffect(() => {
        if (!userContext)
            {return;}

        const client = generateClient<Schema>({});

        const fetchInitialData = async () => {
            try {
                const result = await client.queries.listUserCompleteRegistrationResolvers({ limit: 50 });
                if (result.data && result.data.items) {
                    const filteredItems = result.data.items.filter((item): item is UserCompleteRegistrationCustomType => !!item);
                    if (filteredItems && filteredItems.length > 0) {
                        setRegisteredAddress({
                            country: filteredItems[0].country?.content || "",
                            state: filteredItems[0].region?.content || "",
                            city: filteredItems[0].locality?.content || "",
                            postalCode: filteredItems[0].postalCode?.content || "",
                            streetName: filteredItems[0].streetName?.content || "",
                            streetNumber: filteredItems[0].streetNumber?.content || "",
                        });
                    }
                }
            } catch (error) {
                console.error('Erro ao buscar registros de usuário:', error);
            }
        };

        fetchInitialData();

    }, [userContext]);

    const handleAddressChange = (field: string, value: string) => {
        setNewAddress(prev => ({ ...prev, [field]: value }));
        setKycApproved(false);
        setKycResult(null);
    };

    useEffect(() => {
        if (addressOption !== "new") {return;}
        if (!newAddress.city || !newAddress.streetName || !newAddress.streetNumber) {return;}

        const timer = setTimeout(async () => {
            setKycLoading(true);
            setKycResult(null);
            setKycApproved(false);
            try {
                const kycResponse = await verifyUserRegistration({
                    saveRegister: false,
                    region: { content: newAddress.state || "", match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false },
                    locality: { content: newAddress.city || "", match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false },
                    streetName: { content: newAddress.streetName || "", match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false },
                    streetNumber: { content: newAddress.streetNumber || "", match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false },
                    postalCode: { content: newAddress.postalCode || "", match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false },
                });

                if (kycResponse.success && kycResponse.data) {
                    setKycResult(kycResponse.data);
                    const allApproved = (["region", "locality", "streetName", "streetNumber"] as const).every(
                        (f) => (kycResponse.data!.validationResults as unknown as Record<string, { isApproved: boolean }>)[f]?.isApproved
                    );
                    setKycApproved(allApproved);
                } else {
                    setErrorModalMessage(kycResponse.error ?? "Falha na validação KYC do endereço.");
                    setErrorModalTitle("Erro na validação do endereço");
                    setErrorModalOpen(true);
                }
            } catch (error) {
                if (error instanceof ThrottlingError) {
                    setErrorModalMessage(error.message);
                    setErrorMessage("Limite de requisições atingido");
                    setErrorModalTitle("Limite de requisições atingido");
                    setErrorModalOpen(true);
                    setShouldLogoutAfterModal(error.shouldLogout);
                }
            } finally {
                setKycLoading(false);
            }
        }, 800);

        return () => clearTimeout(timer);
    }, [newAddress, addressOption, selectedPhone]);

    const handleNext = async () => {
        if (activeStep === 0) {
            const addr = addressOption === "registered" ? registeredAddress : newAddress;

            if (!addr) {
                setErrorModalMessage("Nenhum endereço cadastrado encontrado! Por favor, complete seu cadastro em seu perfil.");
                setErrorModalTitle("Endereço inexistente");
                setErrorModalOpen(true);
                return;
            }

            if (!addr.city || !addr.streetName || !addr.streetNumber) {
                setErrorModalMessage("Por favor, preencha os campos do endereço.");
                setErrorModalTitle("Endereço incompleto");
                setErrorModalOpen(true);
                return;
            }

            setAddressToGeocode(addr);
        }

        if (activeStep === 1 && idDocument.length > 0) {
            setEnableStepButton(false);
            setIsValidating(true);
            setLogs([]);
            setRecipientLogs([]);
            setInfoMessage(null);
            setErrorMessage(null);
            setSuccessMessage(null);

            let transaction: string | null = null;

            try {
                setInfoMessage('Iniciando simulação de transferência PIX...');

                if(props.isMobileDevice) {
                    setInfoMessage('Validando seu número de telefone, aguarde...');

                    const authCodeTransactionResponseSignin = await callAuthCodeTransactionAPI({
                        phoneNumber: userContext.authUserInfo!.phoneNumber,
                        authCodeTransactionApiUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodetransactions`,
                        flow: 'PIX_TRANSFER'
                    });

                    await requestAuthorizationCode({
                        phoneNumber: userContext.authUserInfo!.phoneNumber,
                        authorizeUrl: `${authCodeTransactionResponseSignin.baseUrl}/authorize`,
                        clientId: authCodeTransactionResponseSignin.clientId,
                        callbackUrl: `${outputs.custom.API.authorizationCodeApi.endpoint}authorizationcodecallback`,
                        flow: 'PIX_TRANSFER',
                        scope: 'dpv:FraudPreventionAndDetection#number-verification-verify-read',
                        transactionId: authCodeTransactionResponseSignin.transactionId,
                        state: authCodeTransactionResponseSignin.state,
                    });

                    if (authCodeTransactionResponseSignin.transactionId) {
                        transaction = authCodeTransactionResponseSignin.transactionId;

                        setTransactionId(transaction);
                    }
                }

                const token = userContext.getAccessToken();

                if (token) {
                    const ticket = await createOpenGatewayDemoWSAccessTicket({
                        wsDemoTicketUrl: outputs.custom.API.mobileApi.endpoint,
                        accessToken: token
                    });

                    setInfoMessage('Conectando-se ao servidor de transferência...');

                    const ws = new WebSocket(`${outputs.custom.API.wsMobileApi.endpoint}?token=${ticket.wsAccessTicket}`);
                    wsRef.current = ws;
                    
                    ws.onopen = () => {
                        ws.send(JSON.stringify({
                            action: 'pixTransfer',
                            data: { 
                                transactionId: transaction != null ? transaction : transactionId,
                                idDocument: idDocument,
                                isMobile: props.isMobileDevice,
                                carrierLookup: userContext.authUserInfo!.mobileCarrier,
                                recipientPhoneNumberPixKey: formatRecipientPhoneNumber(recipient),
                                step: 1
                            } as OpenGatewayPixRequest 
                        }));
                    };

                    ws.onmessage = (event) => {
                        const openGatewayPixResponse = JSON.parse(event.data) as OpenGatewayPixResponse;

                        setInfoMessage('Iniciando processo de verificação...');

                        if (openGatewayPixResponse.type === 'STATUS') {
                            const openGatewayPixStatus = openGatewayPixResponse.data as OpenGatewayPixStatus;

                            if (openGatewayPixStatus.failure && openGatewayPixStatus.failureData) {
                                switch(openGatewayPixStatus.failureData.reason) {
                                    case 'TRANSACTION_NOT_FOUND':
                                        setErrorMessage('Transação de controle da simulação de transferência PIX não foi encontrado.');                                   
                                    break;

                                    case 'TOO_MANY_REQUESTS':
                                        setErrorModalMessage('Muitas requisições consecutivas. Tente novamente mais tarde.');
                                        setErrorModalTitle('Múltiplas requisições');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'OPEN_GATEWAY_PIX_TRANSACTION_NOT_FOUND':
                                        setErrorMessage('Código de autorização do Open Gateway para a transferência PIX não foi encontrado.');    
                                    break;

                                    case 'CARRIER_LOOKUP_FAILED':
                                        addLogFromFailure('CARRIER_LOOKUP_FAILED');
                                        setErrorModalMessage('Falha ao obter a operadora do número de telefone do destinatário.');
                                        setErrorModalTitle('Operadora não encontrada');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'NUMBER_VERIFICATION_FAILED':
                                        addLogFromFailure('NUMBER_VERIFICATION_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Número de telefone do remetente não verificado pela operadora.');
                                        setErrorModalMessage('Número de telefone do remetente não verificado pela operadora.');
                                        setErrorModalTitle('Número não verificado');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'MOBILE_CARRIER_NOT_SUPPORTED':
                                        setErrorModalMessage('Operação do Open Gateway não suportada pela operadora');
                                        setErrorModalTitle('Operação não suportada');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'NUMBER_VERIFICATION_OPERATION_FAILED':
                                        addLogFromFailure('NUMBER_VERIFICATION_OPERATION_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha no Open Gateway para a operação de verificação do número de telefone do remetente.');
                                        setErrorModalMessage('Falha no Open Gateway para operação de verificação do número de telefone do remetente.');
                                        setErrorModalTitle('Falha na verificação pelo Open Gateway');
                                        setErrorModalOpen(true);                                     
                                    break;

                                    case 'SIM_SWAP_FAILED':
                                        addLogFromFailure('SIM_SWAP_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Troca do cartão SIM realizada em menos de 24 horas.');
                                        setErrorModalMessage('Troca do cartão SIM realizada em menos de 24 horas.');
                                        setErrorModalTitle('Troca de cartão SIM');
                                        setErrorModalOpen(true);  
                                    break;

                                    case 'DEVICE_SWAP_FAILED':
                                        addLogFromFailure('DEVICE_SWAP_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Troca de dispositivo realizada em menos de 24 horas.');
                                        setErrorModalMessage('Troca de dispositivo realizada em menos de 24 horas.');
                                        setErrorModalTitle('Troca de dispositivo');
                                        setErrorModalOpen(true); 
                                    break;

                                    case 'SIM_SWAP_OPERATION_FAILED':
                                        addLogFromFailure('SIM_SWAP_OPERATION_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha no Open Gateway para a operação de verificação de troca de cartão SIM.');
                                    break;

                                    case 'DEVICE_SWAP_OPERATION_FAILED':
                                        addLogFromFailure('DEVICE_SWAP_OPERATION_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha no Open Gateway para a operação de verificação de troca de dispositivo.');
                                    break;

                                    case 'DEVICE_ROAMING_STATUS_ON':
                                        if (amount > 1000) {
                                            setWarningDeviceRoamingModalMessage('O número de telefone está em estado de Roaming, estando em país diferente, o valor da sua transferência será limitado em R$1000,00');
                                            setWarningDeviceRoamingModalOpen(true);
                                            setAmount(1000.00);
                                        }
                                    break;

                                    case 'DEVICE_ROAMING_STATUS_FAILED':
                                        addLogFromFailure('DEVICE_ROAMING_STATUS_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha na operação de verificação de status de roaming.');
                                    break;

                                    case 'SCAM_SIGNAL_INBOUND_FAILED':
                                        addLogFromFailure('SCAM_SIGNAL_INBOUND_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('O usuário recebeu uma ligação telefônica que está em andamento.');
                                        setErrorModalMessage('O usuário recebeu uma ligação telefônica que está em andamento.');
                                        setErrorModalTitle('Ligação telefônica em andamento');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'SCAM_SIGNAL_OUTBOUND_FAILED':
                                        addLogFromFailure('SCAM_SIGNAL_OUTBOUND_FAILED');
                                        setErrorMessage(null);
                                        setSuccessMessage(null);
                                        setInfoMessage('Você realizou uma ligação telefônica que ainda se encontra em andamento.');
                                        setWarningModalMessage('Você realizou uma ligação telefônica que ainda se encontra em andamento. Deseja prosseguir com a transferência?');
                                        setWarningModalOpen(true);
                                    break;

                                    case 'SCAM_SIGNAL_FAILED':
                                        addLogFromFailure('SCAM_SIGNAL_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha na operação de verificação de sinal de fraude.');
                                    break;

                                    case 'TELCO_INDEX_FAILED':
                                        addLogFromFailure('TELCO_INDEX_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Não foi possível consultar seu score financeiro de crédito pela operadora ou seu score é muito baixo.');
                                    break;

                                    case 'TELCO_INDEX_OPERATION_FAILED':
                                        addLogFromFailure('TELCO_INDEX_OPERATION_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setErrorMessage('Falha na operação de consulta de score financeiro de crédito pela operadora.');
                                    break;

                                    case 'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED':
                                        setIsValidateRecipientData(false);
                                        setInfoMessage(null);
                                        setErrorMessage("O destinatário recebeu uma ligação telefônica que está em andamento.");
                                        addLogFromFailure('SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED');
                                        recipientLogsRef.current = [...recipientLogsRef.current, "Está em ligação telefônica"];
                                        setRecipientLogs(recipientLogsRef.current);
                                    break;

                                    case 'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED':
                                        setIsValidateRecipientData(false);
                                        setInfoMessage(null);
                                        setErrorMessage("O destinatário realizou uma ligação telefônica que está em andamento.");
                                        addLogFromFailure('SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED');
                                        recipientLogsRef.current = [...recipientLogsRef.current, "Está em ligação telefônica"];
                                        setRecipientLogs(recipientLogsRef.current);
                                    break;

                                    case 'SIM_SWAP_RECIPIENT_FAILED': 
                                        setIsValidateRecipientData(false);
                                        setInfoMessage(null);
                                        setErrorMessage("O destinatário trocou o cartão SIM em menos de 24 horas.");
                                        addLogFromFailure('SIM_SWAP_RECIPIENT_FAILED');
                                        recipientLogsRef.current = [...recipientLogsRef.current, "Trocou o cartão SIM em menos de 24 horas"];
                                        setRecipientLogs(recipientLogsRef.current);
                                    break;

                                    case 'DEVICE_SWAP_RECIPIENT_FAILED':
                                        setIsValidateRecipientData(false);
                                        setInfoMessage(null);
                                        setErrorMessage("O destinatário trocou o cartão SIM entre dispositivos em menos de 24 horas.");
                                        addLogFromFailure('DEVICE_SWAP_RECIPIENT_FAILED');
                                        recipientLogsRef.current = [...recipientLogsRef.current, "Trocou de dispositivo em menos de 24 horas"];
                                        setRecipientLogs(recipientLogsRef.current);
                                    break;

                                    case 'DEVICE_ROAMING_STATUS_RECIPIENT_ON':
                                        setIsValidateRecipientData(false);
                                        setInfoMessage(null);
                                        setErrorMessage("O destinatário está em outro país.")
                                        addLogFromFailure('DEVICE_ROAMING_STATUS_RECIPIENT_ON');
                                        recipientLogsRef.current = [...recipientLogsRef.current, "Está em outro país"];
                                        setRecipientLogs(recipientLogsRef.current);
                                    break;

                                    case 'SMS_2FA_SEND_FAILED':
                                        addLogFromFailure('SMS_2FA_SEND_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setIsValidateRecipientData(false);
                                        setErrorMessage('Falha ao enviar código OTP ao número destinatário');
                                        setErrorModalMessage('Falha ao enviar código OTP ao número destinatário');
                                        setErrorModalTitle('Erro no envio de código via SMS');
                                        setErrorModalOpen(true);
                                        setEnableStepButton(true);
                                    break;

                                    case 'SMS_2FA_FAILED':
                                        addLogFromFailure('SMS_2FA_FAILED');
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setIsValidateRecipientData(false);
                                        setErrorMessage('Falha ao validar código OTP enviado ao número destinatário');
                                        setErrorModalMessage('Falha ao validar código OTP enviado ao número destinatário');
                                        setErrorModalTitle('Erro de validação de código');
                                        setErrorModalOpen(true);
                                    break;

                                    case 'VALIDATE_RECIPIENT_DATA':
                                        setValidateRecipientModalMessage("Deseja validar os dados do destinatário?");
                                        setValidateRecipientModalOpen(true);
                                        setIsValidateRecipientData(true);
                                    break; 
                                }
                            }

                            if (openGatewayPixStatus.finished) {
                                if (openGatewayPixStatus.failure) {
                                    if (recipientLogsRef.current.length > 0) {
                                        setWarningRecipientModalMessage("As seguintes validações do destinatário falharam. Deseja prosseguir com a transferência?");
                                        setWarningRecipientModalOpen(true);
                                    } else if (isValidateRecipientData) {
                                        setErrorMessage("Verificação interrompida");
                                        setSuccessMessage(null);
                                        setSuccessModalOpen(false);
                                        setWarningModalOpen(false);
                                        setSmsCodeModalOpen(false);
                                        setWarningDeviceRoamingModalOpen(false);
                                        setInfoMessage(null);
                                        setIsValidateRecipientData(false);
                                    } else {
                                        setInfoMessage(null);
                                        setSuccessMessage(null);
                                        setSuccessModalOpen(false);
                                    }
                                } else if (recipientLogsRef.current.length === 0) {
                                    setWarningRecipientModalOpen(false);
                                    setErrorMessage(null);
                                    setInfoMessage(null);
                                    setErrorModalMessage(null);
                                    setErrorModalTitle(null);
                                    setErrorModalOpen(false);
                                    setWarningModalOpen(false);
                                    setSuccessMessage('Verificação concluída com sucesso.');
                                    setSuccessModalMessage('Verificação concluída com sucesso, transferência PIX realizada!');
                                    setSuccessModalOpen(true);
                                }
                            }
                        } 
                        else if (openGatewayPixResponse.type === 'LOG') {
                            const openGatewayPixLog = openGatewayPixResponse.data as OpenGatewayPixLog;

                            setErrorMessage(null);
                            setSuccessMessage(null);

                            switch(openGatewayPixLog.type) {
                                case 'NUMBER_VERIFICATION':
                                    setInfoMessage('Validação de número iniciada');
                                break;

                                case 'SIM_SWAP':
                                    setInfoMessage('Validação de troca de cartão SIM iniciada');
                                break;

                                case 'DEVICE_SWAP':
                                    setInfoMessage('Validação de troca de cartão SIM entre dispositivos iniciada');
                                break;

                                case 'SCAM_SIGNAL':
                                    setInfoMessage('Validação de sinal de fraude iniciada');
                                break;

                                case 'DEVICE_ROAMING_STATUS':
                                    setInfoMessage('Validação de roaming iniciada');    
                                break;

                                case 'TELCO_INDEX':
                                    setInfoMessage('Validação de score de crédito iniciada');
                                break;

                                case 'SMS_2FA_SEND':
                                    setInfoMessage('Enviando código OTP via SMS');
                                break;

                                case 'SMS_2FA_VALIDATE':
                                    setInfoMessage('Validando código OTP recebido via SMS');
                                break;

                                case 'SCAM_SIGNAL_RECIPIENT':
                                    setInfoMessage('Validação de sinal de fraude do destinatário iniciada');
                                break;

                                case 'SIM_SWAP_RECIPIENT':
                                    setInfoMessage('Validação de troca de cartão SIM do destinatário iniciada');
                                break;

                                case 'DEVICE_SWAP_RECIPIENT':
                                    setInfoMessage('Validação de troca de cartão SIM do destinatário entre dispositivos iniciada');
                                break;

                                case 'DEVICE_ROAMING_STATUS_RECIPIENT':
                                    setInfoMessage('Validação de roaming do destinatário iniciada');
                                break;
                            }

                            addLogList(openGatewayPixResponse);
                        }
                    };

                    ws.onerror = (error) => {
                        setSuccessMessage(null);
                        setInfoMessage(null);
                        setErrorModalMessage('Falha no processo de verificação.');
                        setErrorModalTitle('Erro de verificação');
                        setErrorMessage("Falha no processo de verificação.");
                        setErrorModalOpen(true);
                        console.error('WebSocket error:', error);
                        setEnableStepButton(true);
                    };

                    ws.onclose = () => {
                        console.log('WebSocket PIX connection closed');
                        setEnableStepButton(true);
                    };
                } 
                else {
                    setErrorMessage("Falha na obtenção do token de acesso.");
                    setEnableStepButton(true);
                }

            } catch (error) {
                setErrorModalMessage('Falha no processamento da transferência PIX');
                setErrorModalTitle('Erro de transferência PIX');
                setErrorModalOpen(true);
                setInfoMessage(null);
                setErrorMessage('Falha no processamento da transferência PIX');
                setEnableStepButton(true);
            }
        }

        setActiveStep((prev) => prev + 1);
    };

    const addLogFromFailure = (reason: OpenGatewayPixOperationFailureReason) => {
    const logCard: OpenGatewayPixLogCardProps = {
        isMobileDevice: props.isMobileDevice,
        cost: 0,
        success: false,
        isAvailable: true,
        timestamp: Date.now(),
        type: reason as OpenGatewayPixLogType,
        data: { reason } as OpenGatewayOperationFailurePixData,
    };
    setLogs(prev => [...prev, logCard]);
};

    const addLogList = (openGatewayPixResponse: OpenGatewayPixResponse) => {
        const openGatewayPixLog = openGatewayPixResponse.data as OpenGatewayPixLog;

        const logCard: OpenGatewayPixLogCardProps  = {
            isMobileDevice: props.isMobileDevice,
            cost: openGatewayPixLog.cost,
            success: openGatewayPixLog.success,
            isAvailable: openGatewayPixLog.isAvailable,
            timestamp: openGatewayPixLog.timestamp,
            type: openGatewayPixLog.type,
            data: openGatewayPixLog.data,
        };

        setLogs(prev => [...prev, logCard]);

        if ((logCard.type === 'SMS_2FA' || logCard.type === 'SMS_2FA_SEND') 
            && (logCard.data as OpenGatewaySms2faData).authenticationId 
            && (logCard.data as OpenGatewaySms2faData).authenticationId !== 'O') 
            {
            setSmsAuthenticationId((logCard.data as OpenGatewaySms2faData).authenticationId);
            setSmsCodeModalMessage("Digite o código enviado ao destinatário via SMS para autorizar as próximas validações.");
            setSmsCodeModalOpen(true);
        } else if ((logCard.type === 'SMS_2FA' || logCard.type === 'SMS_2FA_SEND') 
            && (logCard.data as OpenGatewaySms2faData).authenticationId 
            && (logCard.data as OpenGatewaySms2faData).authenticationId === 'O') 
            {
            addLogList(openGatewayPixResponse);
            setErrorModalMessage('Falha ao validar código OTP enviado ao número destinatário');
            setErrorModalTitle('Erro de validação de código');
            setErrorModalOpen(true);
        }
    }

    const handleBack = () => setActiveStep((prev) => prev - 1);

    const handleReset = () => {
        setActiveStep(0);
        setAmount(5000.00);
        setRecipient("");
        setIdDocument("");
        setAddressOption("registered");
        setLogs([]);
        setRecipientLogs([]);
        setNewAddress({
            country: "Brasil",
            state: "",
            city: "",
            postalCode: "",
            streetName: "",
            streetNumber: ""
        });
        setInfoMessage(null);
        setIsValidating(false);
        recipientLogsRef.current = [];
    };

    const handleCloseError = async () => {
        setErrorModalOpen(false);

        if (shouldLogoutAfterModal) {
            try {
                await userContext.signOutUser();
            } catch (error) {
                console.error('Erro no logout:', error);
            }
        }
    };

    const handleWarningConfirmRecipientVerification = () => {
        setWarningRecipientModalOpen(false);

        setErrorMessage(null);
        setInfoMessage(null);
        setErrorModalMessage(null);
        setErrorModalTitle(null);
        setErrorModalOpen(false);
        setWarningModalOpen(false);
        setSuccessMessage('Verificação concluída com sucesso.');
        setSuccessModalMessage('Verificação concluída com sucesso, transferência PIX realizada!');
        setSuccessModalOpen(true);
    }

    const handleStopRecipientVerification = () => {
        setWarningRecipientModalOpen(false);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.close();
        }

        setInfoMessage(null);
        setErrorMessage("Transferência PIX cancelada")
        setErrorModalMessage("Transferência PIX cancelada");
        setErrorModalTitle("Transferência cancelada");
        setErrorModalOpen(true);

        setSuccessModalOpen(false);
    }

    const handleStopVerification = () => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.close();
        }

        setWarningModalOpen(false);
    }

    const handleValidateRecipient = () => {
        setValidateRecipientModalOpen(false);
        
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                action: 'pixTransfer',
                data: {
                    transactionId: transactionId,
                    idDocument: idDocument,
                    isMobile: props.isMobileDevice,
                    carrierLookup: userContext.authUserInfo!.mobileCarrier,
                    recipientPhoneNumberPixKey: formatRecipientPhoneNumber(recipient),
                    step: 3
                } as OpenGatewayPixRequest
            }));
        }
    } 

    const handleFinishValidateFlow = () => {
        setValidateRecipientModalOpen(false);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                action: 'pixTransfer',
                data: {
                    transactionId: transactionId,
                    idDocument: idDocument,
                    isMobile: props.isMobileDevice,
                    carrierLookup: userContext.authUserInfo!.mobileCarrier,
                    recipientPhoneNumberPixKey: formatRecipientPhoneNumber(recipient),
                    step: 5
                } as OpenGatewayPixRequest
            }));
        }
    }

    const handleConfirmRecipientVerification = (code: string) => {
        setValidateRecipientModalOpen(false);
        setSmsCodeModalOpen(false); 

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                action: 'pixTransfer',
                data: {
                    transactionId: transactionId,
                    idDocument: idDocument,
                    isMobile: props.isMobileDevice,
                    carrierLookup: userContext.authUserInfo!.mobileCarrier,
                    recipientPhoneNumberPixKey: formatRecipientPhoneNumber(recipient),
                    step: 4,
                    smsCode: code,
                    authenticationId: smsAuthenticationId
                } as OpenGatewayPixRequest
            }));
        }
    }

    const handleScamSignalOutBoundFailed = () => {
        setWarningModalOpen(false);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                action: 'pixTransfer',
                data: {
                    transactionId: transactionId,
                    idDocument: idDocument,
                    isMobile: props.isMobileDevice,
                    carrierLookup: userContext.authUserInfo!.mobileCarrier,
                    recipientPhoneNumberPixKey: formatRecipientPhoneNumber(recipient),
                    step: 2
                } as OpenGatewayPixRequest
            }));
        }
    }

    const formatRecipientPhoneNumber = (recipientPhoneNumber: string) => {
        return recipientPhoneNumber.trim().startsWith('+') ? recipientPhoneNumber : `+55${recipientPhoneNumber}`;
    }

    return (
        <main>
            <Stepper activeStep={activeStep} alternativeLabel={props.isMobileDevice} sx={{ mb: 4 }}>
                {steps.map((label) => (
                    <Step key={label}>
                        <StepLabel>
                            <Box sx={{ fontSize: props.isMobileDevice ? 14 : 20 }}>
                                {label}
                            </Box>
                        </StepLabel>
                    </Step>
                ))}
            </Stepper>

            <Card sx={{ boxShadow: theme.shadows[8] }}>
                <CardContent sx={{ p: 4 }}>
                    {activeStep === 0 && (
                        <TransactionInfo
                            amount={amount}
                            setAmount={setAmount}
                            recipient={recipient}
                            setRecipient={setRecipient}
                            selectedPhone={selectedPhone}
                            mobileCarrier={mobileCarrier}
                            idDocument={idDocument}
                            setIdDocument={setIdDocument}
                            isMobileDevice={props.isMobileDevice}
                        />
                    )}

                    {activeStep === 1 && (
                        <ValidateLocation
                            addressOption={addressOption}
                            setAddressOption={setAddressOption}
                            newAddress={newAddress}
                            onAddressChange={handleAddressChange}
                            kycResult={kycResult}
                            kycLoading={kycLoading}
                        />
                    )}

                    {activeStep === 2 && (
                        <Box>
                            <Typography variant="h6" sx={{ mb: 3, textAlign: "center", fontWeight: "bold", fontSize: props.isMobileDevice ? 18 : 25 }}>
                                Validar APIs do Open Gateway
                            </Typography>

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

                            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, paddingTop: 3}}>
                                {logs.length > 0 && (
                                    <Box>
                                        {logs.map((log, index) => (
                                            <Box key={index} sx={{paddingBottom: 2}}>
                                                <OpenGatewayPixLogCard key={index} log={log} />
                                            </Box>
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        </Box>
                    )}

                    <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}>
                        <Button disabled={activeStep === 0} onClick={handleBack}>
                            Voltar
                        </Button>
                        <Box>
                            {activeStep === steps.length - 1 ? (
                                <Button variant="contained" onClick={handleReset} disabled={!enableStepButton}>
                                    Nova Simulação
                                </Button>
                            ) : (
                                <Button
                                    variant="contained"
                                    onClick={handleNext}
                                    disabled={
                                        (activeStep === 0 && (!amount || !recipient || !idDocument)) ||
                                        (activeStep === 1 && addressOption === "new" && (!kycApproved || kycLoading)) ||
                                        isValidating || kycLoading
                                    }
                                >
                                    Próximo
                                </Button>
                            )}
                        </Box>
                    </Box>
                </CardContent>
            </Card>

            <ErrorModal
                open={errorModalOpen}
                handleClose={handleCloseError}
                message={errorModalMessage ?? ""}
                title={errorModalTitle ?? "Erro"}
            />

            <WarningRecipientModal 
                open = {recipientLogs.length > 0 && warningRecipientModalOpen}
                onConfirm = {handleWarningConfirmRecipientVerification}
                onCancel = {handleStopRecipientVerification}
                message = {warningRecipientModalMessage ?? ""}
                logs = {recipientLogs}
            />

            <WarningModal 
                open={warningModalOpen}
                onConfirm={handleScamSignalOutBoundFailed}
                onCancel={handleStopVerification}
                message={warningModalMessage ?? ""}
            />

            <WarningDeviceRoamingModal 
                open={warningDeviceRoamingModalOpen}
                handleClose={() => {setWarningDeviceRoamingModalOpen(false)}}
                message={warningDeviceRoamingModalMessage ?? ""}
            />

            <SuccessModal 
                open={successModalOpen}
                handleClose={() => {setSuccessModalOpen(false)}}
                message={successModalMessage ?? ""}
            />

            <ValidateRecipientModal 
                open={validateRecipientModalOpen}
                onConfirm={handleValidateRecipient}
                onCancel={handleFinishValidateFlow}
                message={validateRecipientModalMessage ?? ""}
            />

            <SmsCodeModal
                open={smsCodeModalOpen}
                onConfirm={handleConfirmRecipientVerification}
                onCancel={() => setSmsCodeModalOpen(false)}
                message={smsCodeModalMessage ?? ""}
            />
        </main>
    );
}
