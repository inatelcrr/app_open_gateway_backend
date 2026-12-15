import { Avatar, Box, Card, CardContent, Chip, Link, Typography, useTheme } from "@mui/material";
import { OpenGatewayLogType } from "../../../../../infra_cdk/mobile_app/layers/open_gateway/open-gateway";
import { 
    OpenGatewayDeviceRoamingStatusPixData, 
    OpenGatewayDeviceSwapPixData, 
    OpenGatewayNumberVerificationPixData, 
    OpenGatewayOperationFailurePixData, 
    OpenGatewayScamSignalPixData, 
    OpenGatewaySimSwapPixData, 
    OpenGatewaySms2faData, 
    OpenGatewayTelcoIndexPixData, 
    Sms2faValidateCodeData
} from "../../../../../infra_cdk/mobile_app/layers/open_gateway_demo/open-gateway-demo";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";
import PhoneAndroidIcon from "@mui/icons-material/PhoneAndroid";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";

export interface OpenGatewayPixLogCardProps {
    isMobileDevice: boolean;
    type: OpenGatewayLogType;
    timestamp: number;
    cost: number;
    success: boolean;
    isAvailable: boolean;
    data: OpenGatewayOperationFailurePixData | OpenGatewayNumberVerificationPixData | OpenGatewayDeviceSwapPixData |
    OpenGatewaySimSwapPixData | OpenGatewayScamSignalPixData | OpenGatewayTelcoIndexPixData | OpenGatewayDeviceRoamingStatusPixData |
    OpenGatewaySms2faData | Sms2faValidateCodeData;
}

const operationConfig: Record<string, { title: string; docUrl: string, description: string, icon: React.ReactNode, type: string }> = {
    NUMBER_VERIFICATION: {
        title: 'Verificação do seu número',
        docUrl: '/pages/docs/number-verification',
        description: "Recurso do Open Gateway para validação de autenticidade do número de telefone do dispositivo.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'NUMBER_VERIFICATION'
    },
    SIM_SWAP: {
        title: 'Verificação de troca do seu cartão SIM',
        docUrl: '/pages/docs/sim-swap',
        description: "Recurso do Open Gateway para verificação de troca de cartão SIM para prevenção de fraudes, como clonagem de cartão SIM.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SIM_SWAP'
    },
    DEVICE_SWAP: {
        title: 'Verificação de troca do seu cartão SIM entre dispositivos',
        docUrl: '/pages/docs/device-swap',
        description: "Recurso do Open Gateway para verificação de troca cartão SIM entre dispositivos para prevenção de fraudes. Em caso de roubo, o cartão SIM pode ser inserido em outro dispositivo para ter acesso a dados pessoais e contas bancárias.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_SWAP'
    },
    SCAM_SIGNAL: {
        title: 'Verificação de ligação telefônica em andamento',
        docUrl: '/pages/docs/scam-signal',
        description: 'Recurso do Open Gateway para verificação de ligação telefônica em andamento, seja realizada ou recebida. Em casos de golpes por ligação telefônica, os criminosos tentam induzir a vítima a transferir dinheiro.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    TELCO_INDEX: {
        title: 'Verificação do seu score de crédito',
        docUrl: '/pages/docs/telco-index',
        description: 'Uma funcionalidade do Open Gateway é o score de crédito baseado em dados contratuais do usuário junto com a operadora, pode ser usado como um complemento de score para compras online, empréstimos ou mesmo para uma transferência com PIX parcelado.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'TELCO_INDEX'
    },
    DEVICE_ROAMING_STATUS: {
        title: 'Verificação da sua permanência no país',
        docUrl: '/pages/docs/device-roaming-status',
        description: 'Recurso do Open Gateway para verificar se o dispositivo móvel está em roaming e em qual país está conectado. Em caso de roubo, o criminoso pode transportar o dispositivo para outro país e tentar roubar dados pessoais ou realizar transferências de dinheiro.',
        icon: <PhoneAndroidIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_ROAMING_STATUS'
    },
    DEVICE_ROAMING_STATUS_RECIPIENT: {
        title: 'Verificação da permanência do destinatário no país',
        docUrl: '/pages/docs/device-roaming-status',
        description: 'Recurso do Open Gateway para verificar se o dispositivo móvel está em roaming e em qual país está conectado. Em caso de golpe, o criminoso na tentativa de receber uma transferência, pode estar em um país temporariamente.',
        icon: <PhoneAndroidIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_ROAMING_STATUS'
    },
    SCAM_SIGNAL_RECIPIENT: {
        title: 'Verificação de ligação telefônica em andamento no destinatário',
        docUrl: '/pages/docs/scam-signal',
        description: 'Recurso do Open Gateway para verificar se o destinatário está em uma ligação telefônica, realizada ou recebida. Em caso de golpe, a vítima pode estar em ligação telefônica e pode receber uma transferência de dinheiro para enviar ao criminoso.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    SIM_SWAP_RECIPIENT: {
        title: 'Verificação de troca do cartão SIM do destinatário',
        docUrl: '/pages/docs/sim-swap',
        description: "Recurso do Open Gateway para verificar se o destinatário trocou de cartão SIM para prevenção de fraudes. Em caso de golpe, o destinatário pode ser um criminoso com cartão SIM clonado.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SIM_SWAP'
    },
    DEVICE_SWAP_RECIPIENT: {
        title: 'Verificação de troca de cartão SIM entre dispositivos do destinatário',
        docUrl: '/pages/docs/device-swap',
        description: "Recurso do Open Gateway para verificação de troca cartão SIM entre dispositivos para prevenção de fraudes. Em caso de golpe, criminoso pode ter adicionado um cartão SIM recentemente em um dispositivo para por exemplo receber uma transferência de dinheiro.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_SWAP'
    },
    DEVICE_SWAP_RECIPIENT_FAILED: {
        title: 'O destinatário adicionou o cartão SIM em outro dispositivo em menos de 24 horas.',
        docUrl: '/pages/docs/device-swap',
        description: "O recurso do Open Gateway identificou que o cartão SIM do destinatário foi inserido em um novo dispositivo recentemente. Em caso de golpe, o criminoso pode estar utilizando esse dispositivo para receber uma transferência de dinheiro enviada por você.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_SWAP'
    },
    DEVICE_SWAP_FAILED: {
        title: 'Você adicionou o cartão SIM em outro dispositivo em menos de 24 horas.',
        docUrl: '/pages/docs/device-swap',
        description: "O recurso do Open Gateway identificou que seu cartão SIM foi inserido em um novo dispositivo recentemente. Em caso de golpe, o criminoso pode ter adquirido seu cartão SIM e o inserido em outro dispositivo para roubar seus dados pessoais e seu dinheiro.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_SWAP'
    },
    SMS_2FA_SEND: {
        title: 'Envio de código OTP via SMS',
        docUrl: `/pages/docs/sms-2fa`,
        description: "Recurso do Open Gateway para enviar código OTP via SMS para validar autenticidade do número. Em caso de transferência bancária, você pode optar por verificar quem de fato estará recebendo o dinheiro. Pode também notificar e solicitar ao número do destinatário uma verificação via Open Gateway.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SMS_2FA'
    }, 

    SMS_2FA_VALIDATE: {
        title: 'Valida o código OTP recebido via SMS',
        docUrl: `/pages/docs/sms-2fa`,
        description: "Recurso do Open Gateway para validar código OTP enviado via SMS ao número do destinatário autorizando uma verificação e possibilitando a confirmação de autenticidade explícita de um número.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SMS_2FA'
    },
    CARRIER_LOOKUP_FAILED: {
        title: 'Erro ao buscar operadora do número',
        docUrl: 'https://docs.aws.amazon.com/pt_br/sms-voice/latest/userguide/carrier-lookup.html',
        description: "Este recurso não utiliza o Open Gateway para identificar a operadora a partir do número, é um serviço da AWS.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'OTHER'
    },
    NUMBER_VERIFICATION_FAILED: {
        title: 'Falha na verificação do seu número',
        docUrl: '/pages/docs/number-verification',
        description: "O Open Gateway não reconheceu a autenticidade do seu número de telefone pela operadora.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'NUMBER_VERIFICATION'
    },
    NUMBER_VERIFICATION_OPERATION_FAILED: {
        title: 'Falha na operação do Open Gateway para verificação de Número',
        docUrl: '/pages/docs/number-verification',
        description: "Falha no Open Gateway para operação de verificação do seu número de telefone.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'NUMBER_VERIFICATION'
    },
    SIM_SWAP_OPERATION_FAILED: {
        title: 'Falha na operação do Open Gateway para verificação de troca de Cartão SIM',
        docUrl: '/pages/docs/sim-swap',
        description: "Falha no Open Gateway para a operação de verificação de troca de cartão SIM.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SIM_SWAP'
    },
    SIM_SWAP_FAILED: {
        title: 'Você trocou de cartão SIM em menos de 24 horas.',
        docUrl: '/pages/docs/sim-swap',
        description: "O recurso do Open Gateway identificou que seu cartão SIM foi trocado recentemente. Em caso de golpe, o criminoso pode ter clonado seu cartão SIM para se passar por você, atacar seus contatos e ter acesso a dados pessoais e contas bancárias.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SIM_SWAP'
    },
    SIM_SWAP_RECIPIENT_FAILED: {
        title: 'O destinatário trocou o cartão SIM em menos de 24 horas.',
        docUrl: '/pages/docs/sim-swap',
        description: "O recurso do Open Gateway identificou que o cartão SIM do destinatário foi trocado recentemente. Em caso de golpe, o destinatário pode ser um criminoso utilizando um cartão SIM clonado para receber a transferência.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SIM_SWAP'
    },
    DEVICE_ROAMING_STATUS_ON: {
        title: 'Você está em outro país',
        docUrl: '/pages/docs/device-roaming-status',
        description: 'O recurso do Open Gateway identificou que seu dispositivo está conectado em uma rede estrangeira. Em caso de roubo, um criminoso pode ter levado seu dispositivo para outro país e estar tentando acessar seus dados pessoais e contas bancárias.',
        icon: <PhoneAndroidIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_ROAMING_STATUS'
    },
    DEVICE_ROAMING_STATUS_FAILED: {
        title: 'Falha na verificação do dispositivo para detectar presença em outro país',
        docUrl: '/pages/docs/device-roaming-status',
        description: 'Falha no Open Gateway para a operação de verificação de status de roaming, identificando presença em outro país.',
        icon: <PhoneAndroidIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_ROAMING_STATUS'
    },
    DEVICE_ROAMING_STATUS_RECIPIENT_ON: {
        title: 'O dispositivo móvel do destinatário está em outro país',
        docUrl: '/pages/docs/device-roaming-status',
        description: 'O recurso do Open Gateway identificou que o dispositivo do destinatário está conectado em uma rede estrangeira. Em caso de golpe, um criminoso sob posse de um celular roubado pode estar tentando induzi-lo a realizar uma transferência de dinheiro.',
        icon: <PhoneAndroidIcon sx={{ fontSize: 32 }} />,
        type: 'DEVICE_ROAMING_STATUS'
    },
    SCAM_SIGNAL_OUTBOUND_FAILED: {
        title: 'Você está realizando uma ligação telefônica no momento',
        docUrl: '/pages/docs/scam-signal',
        description: 'O recurso do Open Gateway identificou que você está realizando uma ligação telefônica no momento. Em caso de golpe, o criminoso pode estar do outro lado da linha tentando induzi-lo a realizar uma transferência de dinheiro.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    SCAM_SIGNAL_FAILED: {
        title: 'Falha na verificação de ligação telefônica',
        docUrl: '/pages/docs/scam-signal',
        description: 'Falha no Open Gateway para a operação de verificação de golpe por ligação telefônica.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    SCAM_SIGNAL_INBOUND_FAILED: {
        title: 'Você está recebendo uma ligação telefônica de outra pessoa no momento.',
        docUrl: '/pages/docs/scam-signal',
        description: 'O recurso do Open Gateway identificou que você está recebendo uma ligação telefônica de outra pessoa no momento. Em caso de golpe, o criminoso pode estar do outro lado da linha tentando induzi-lo a realizar uma transferência de dinheiro.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED: {
        title: 'O destinatário está recebendo uma ligação telefônica de outra pessoa no momento.',
        docUrl: '/pages/docs/scam-signal',
        description: 'O recurso do Open Gateway identificou que o destinatário está recebendo uma ligação telefônica de outra pessoa no momento. Em caso de golpe, o criminoso pode estar orientando o destinatário a solicitar uma transferência de dinheiro a você.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED: {
        title: 'O destinatário está realizando uma ligação telefônica no momento.',
        docUrl: '/pages/docs/scam-signal',
        description: 'O recurso do Open Gateway identificou que o destinatário está realizando uma ligação telefônica no momento. Em caso de golpe, o criminoso pode estar orientando o destinatário a solicitar uma transferência de dinheiro a você.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SCAM_SIGNAL'
    },
    TELCO_INDEX_FAILED: {
        title: 'Falha na verificação do seu score de crédito ou seu nível de score está baixo',
        docUrl: '/pages/docs/telco-index',
        description: 'Uma funcionalidade do Open Gateway é o score de crédito baseado em dados contratuais do usuário junto com a operadora, pode ser usado como um complemento de score para compras online, empréstimos ou mesmo para uma transferência com PIX parcelado.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'TELCO_INDEX'
    },
    TELCO_INDEX_OPERATION_FAILED: {
        title: 'Falha na verificação do seu score de crédito. Verifique seu documento',
        docUrl: '/pages/docs/telco-index',
        description: 'Uma funcionalidade do Open Gateway é o score de crédito baseado em dados contratuais do usuário junto com a operadora, pode ser usado como um complemento de score para compras online, empréstimos ou mesmo para uma transferência com PIX parcelado.',
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'TELCO_INDEX'
    },
    SMS_2FA_FAILED: {
        title: 'Falha na validação do código OTP recebido via SMS',
        docUrl: `/pages/docs/sms-2fa`,
        description: "Falha no Open Gateway ao validar código OTP enviado ao número destinatário.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SMS_2FA'   
    },
    SMS_2FA_SEND_FAILED: {
      title: 'Falha ao enviar código OTP via SMS',
        docUrl: `/pages/docs/sms-2fa`,
        description: "Falha no Open Gateway ao enviar código OTP ao número do destinatário.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SMS_2FA'    
    },
    SMS_2FA_VALIDATE_FAILED: {
        title: 'Código OTP recebido via SMS é inválido',
        docUrl: `/pages/docs/sms-2fa`,
        description: "Código fornecido pelo destinatário foi classificado pelo Open Gateway como inválido.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'SMS_2FA'   
    },
    MOBILE_CARRIER_NOT_SUPPORTED: {
        title: 'Operação do Open Gateway não suportada pela operadora',
        docUrl: `#`,
        description: "A operação de verificação do Open Gateway desejada não está disponível para a sua Operadora.",
        icon: <SignalCellularAltIcon sx={{ fontSize: 32 }} />,
        type: 'OTHER' 
    }
};

const formatDuration = (seconds: number): string => {
    const hour = Math.floor(seconds / 3600);
    const minute = Math.floor((seconds % 3600) / 60);
    const second = seconds % 60;

    if (hour > 0) 
        {return `${hour}h ${minute}m ${second}s`;}
    if (minute > 0) 
        {return `${minute}m ${second}s`;}

    return `${second}s`;
};

export default function OpenGatewayPixLogCard({ log }: { log: OpenGatewayPixLogCardProps }) {
    const theme = useTheme();
    
    const logData = operationConfig[log.type] || { title: log.type, docUrl: '#' };

    const renderData = () => {
        if (log.success == false) {
            const openGatewayOperationFailurePixData = (log.data as OpenGatewayOperationFailurePixData);

            let reason = "Desconhecido";
            
            switch (openGatewayOperationFailurePixData.reason) {
                case 'MOBILE_CARRIER_NOT_SUPPORTED':
                    reason = 'Operadora não suportada.';
                    break;
                case 'OPERATION_FAILED':
                    reason = 'Falha ao executar a operação no Open Gateway.';
                    break
                case 'TELCO_INDEX_OPERATION_FAILED':
                    reason = 'Falha no Open Gateway para a operação de consulta de score financeiro de crédito pela operadora.';
                    break;
                case 'DEVICE_ROAMING_STATUS_FAILED':
                    reason = 'Falha no Open Gateway para a operação de verificação de permanência do dispositivo no país.';
                    break;
                case 'SIM_SWAP_OPERATION_FAILED':
                    reason = 'Falha no Open Gateway para a operação de verificação de troca de cartão SIM.';
                    break;
                case 'DEVICE_SWAP_OPERATION_FAILED':
                    reason = 'Falha no Open Gateway para a operação de verificação de troca de cartão SIM entre dispositivos.';
                    break;
                case 'SIM_SWAP_RECIPIENT_FAILED':
                    reason = 'O Open Gateway identificou que o destinatário trocou o cartão SIM em menos de 24 horas.';
                    break;
                case 'DEVICE_SWAP_RECIPIENT_FAILED':
                    reason = 'O Open Gateway identificou que o cartão SIM do destinatário foi adicionado em outro dispositivo em menos de 24 horas.';
                    break;
                case 'NUMBER_VERIFICATION_OPERATION_FAILED': 
                    reason = 'Falha no Open Gateway para operação de verificação do seu número de telefone.';
                    break;
                case 'CARRIER_LOOKUP_FAILED':
                    reason = 'Erro ao buscar Operadora do número.';
                    break;
                case 'NUMBER_VERIFICATION_FAILED': 
                    reason = 'O Open Gateway não reconheceu a autenticidade do seu número de telefone pela operadora.';
                    break;
                case 'DEVICE_ROAMING_STATUS_ON':
                    reason = 'O Open Gateway identificou que o dispositivo móvel está em outro país.';
                    break;
                case 'DEVICE_ROAMING_STATUS_RECIPIENT_ON':
                    reason = 'O Open Gateway identificou que o dispositivo móvel do destinatário está em outro país.';
                    break;
                case 'TELCO_INDEX_FAILED':
                    reason = 'O Open Gateway não encontrou a informação de score financeiro de crédito ou é muito baixo para a operação de possível PIX parcelado.';
                    break;
                case 'SMS_2FA_FAILED':
                    reason = 'Falha na validação do código OTP recebido via SMS.';
                    break;
                case 'SMS_2FA_SEND_FAILED': 
                    reason = 'Falha ao enviar código OTP ao número do destinatário.';
                    break;
                case 'SMS_2FA_VALIDATE_FAILED':
                    reason = 'Código OTP fornecido pelo destinatário está inválido.';
                    break;
                case 'SIM_SWAP_FAILED':
                    reason='O Open Gateway identificou troca de cartão SIM realizada em menos de 24 horas.';
                    break;
                case 'DEVICE_SWAP_FAILED':
                    reason='O Open Gateway identificou que o cartão SIM foi adicionado em outro dispositivo em menos de 24 horas.';
                    break;
                case 'SCAM_SIGNAL_OUTBOUND_FAILED':
                    reason = 'O Open Gateway identificou ligação telefônica realizada e em andamento.';
                    break;
                case 'SCAM_SIGNAL_INBOUND_FAILED':
                    reason = 'O Open Gateway identificou ligação telefônica recebida que está em andamento.';
                    break;
                case 'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED':
                    reason = 'O Open Gateway identificou que o destinatário recebeu uma ligação telefônica que está em andamento.';
                    break;
                case 'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED':
                    reason = 'O Open Gateway identificou que o destinatário realizou uma ligação telefônica no qual ainda se encontra em andamento.';
                    break;
                case 'SCAM_SIGNAL_FAILED': 
                    reason = 'Falha no Open Gateway para a operação de verificação de sinal de fraude.';
                    break;
            }
            return <Typography variant="body2" color="error">Motivo da falha: {reason}</Typography>;
        }

        switch (log.type) {
            case 'NUMBER_VERIFICATION':
                return (
                    <>
                        <Typography variant="body2">
                            Válido: {(log.data as OpenGatewayNumberVerificationPixData).isValid ? 'Sim' : 'Não'}
                        </Typography>
                        <Typography variant="body2">
                            Operadora: {(log.data as OpenGatewayNumberVerificationPixData).mobileCarrier}
                        </Typography>
                    </>
                );
            case 'SIM_SWAP':
                const simSwapData = (log.data as OpenGatewaySimSwapPixData)
                return (
                    <>
                        <Typography variant="body2">
                            Trocado nas últimas 24 horas: {simSwapData.swapped ? "Sim" : 'Não'}
                        </Typography>
                        <Typography variant="body2">
                            Última troca de cartão SIM: {simSwapData.latestChange ? new Date(simSwapData.latestChange).toLocaleString('pt-BR') : 'Não disponível'}
                        </Typography>
                    </>
                );

            case 'TELCO_INDEX':
                const telcoIndexData = (log.data as OpenGatewayTelcoIndexPixData)
                let scoreDescription = "desconhecido"
                if (telcoIndexData.scoreValue >= 0 && telcoIndexData.scoreValue <= 5) {
                    scoreDescription = "bom"
                } else if (telcoIndexData.scoreValue > 5 && telcoIndexData.scoreValue <= 11) {
                    scoreDescription = "regular"
                } else if (telcoIndexData.scoreValue > 11) {
                    scoreDescription = "ruim"
                }
                return (
                    <>
                        <Typography variant="body2">
                            Score de crédito: {scoreDescription}
                        </Typography>
                        <Typography variant="body2">
                            Valor do score: {telcoIndexData.scoreValue}
                        </Typography>
                    </>
                );
            case 'SCAM_SIGNAL':
                const scamSignalData = (log.data as OpenGatewayScamSignalPixData)
                return (
                    <>
                        <Typography variant="body2">
                            Ligação em andamento: {scamSignalData.callInProgress ? 'Sim' : 'Não'}
                        </Typography>
                        {scamSignalData.callInProgress && (
                            <>
                                {scamSignalData.inboundCall !== undefined && (
                                    <Typography variant="body2">
                                        Tipo: {scamSignalData.inboundCall ? 'Recebida' : 'Realizada'}
                                    </Typography>
                                )}
                                {scamSignalData.callDuration !== undefined && (
                                    <Typography variant="body2">
                                        Duração: {formatDuration(scamSignalData.callDuration)}
                                    </Typography>
                                )}
                            </>
                        )}
                    </>
                );
            case 'DEVICE_ROAMING_STATUS':
                const deviceRoamingStatusData = (log.data as OpenGatewayDeviceRoamingStatusPixData)
                return (
                    <>
                        <Typography variant="body2">
                            Está em outro país? {deviceRoamingStatusData.eventStatus === "ROAMING_ON" ? "Sim" : "Não"}
                        </Typography>    
                    </>
                );
            case 'DEVICE_SWAP':
                const deviceSwapData = (log.data as OpenGatewayDeviceSwapPixData)
                return (
                    <>
                        <Typography variant="body2">
                            Trocado nas últimas 24 horas: {deviceSwapData.swapped ? "Sim" : 'Não'}
                        </Typography>
                        <Typography variant="body2">
                            Última troca de dispositivo: {deviceSwapData.latestChange ? new Date(deviceSwapData.latestChange).toLocaleString('pt-BR') : 'Não disponível'}
                        </Typography>
                    </>
                );
            default:
                return null;
        }
    };

    const isSuccess = log.success;
    const isError = !log.success;

    const borderColor = isSuccess
        ? theme.palette.success.main
        : isError
        ? theme.palette.error.main
        : theme.palette.grey[300];

    const avatarColor = isSuccess ? "success.main" : isError ? "error.main" : "grey.300";

    return (
        <Card key={logData.type} sx={{ border: `2px solid ${borderColor}`, transition: "all 0.3s ease" }}>
            <CardContent>
                <Box 
                sx={{ 
                    display: "flex", 
                    gap: 2, 
                    flexDirection: log.isMobileDevice ? "column" : "row",
                    alignItems: log.isMobileDevice ? "flex-start" : "center" 
                }}>
                    {!log.isMobileDevice && (
                        <Avatar
                            sx={{
                                bgcolor: avatarColor,
                                width: 56,
                                height: 56
                            }}
                        >
                            {logData.icon}
                        </Avatar>
                    )}
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: "bold", fontSize: log.isMobileDevice ? 15 : 23 }}>
                            {logData.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: log.isMobileDevice ? 13 : 16 }}>
                            {logData.description}
                        </Typography>

                        <Box mt={2} mb={2} sx={{ fontWeight: "bold" ,fontSize: log.isMobileDevice ? 13 : 16 }}>
                            {renderData()}
                        </Box>

                        <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: log.isMobileDevice ? 13 : 16 }}>
                            Data: {new Date(log.timestamp).toLocaleString('pt-BR')}
                        </Typography>

                        <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: log.isMobileDevice ? 13 : 16 }}>
                            Custo: R$ {log.cost ? log.cost.toFixed(2) : 0.00}
                        </Typography>

                        {logData.docUrl !== "#" && (
                            <Box mt={2}>
                            <Link
                                href={logData.docUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                underline="hover"
                                sx={{ cursor: 'pointer', fontSize: log.isMobileDevice ? 13 : 16 }}
                            >
                                {log.isMobileDevice ? "Documentação" : "Ver documentação →"}
                            </Link>
                        </Box>
                        )}

                    </Box>
                    <Chip
                        icon={
                            isSuccess ? (
                                <CheckCircleIcon />
                            ) : isError ? (
                                <ErrorIcon />
                            ) : (
                                <HourglassEmptyIcon />
                            )
                        }
                        label={
                            log.isMobileDevice
                                ? undefined
                                : isSuccess
                                ? "Validado"
                                : isError
                                ? "Falhou"
                                : "Aguardando"
                        }
                        color={isSuccess ? "success" : isError ? "error" : "default"}
                        sx={{
                            fontWeight: "bold",
                            fontSize: log.isMobileDevice ? 12 : 16
                        }}
                    />
                </Box>
            </CardContent>
        </Card>
    );
}