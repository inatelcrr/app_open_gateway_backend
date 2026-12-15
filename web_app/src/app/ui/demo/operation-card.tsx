import { Card, CardContent, Typography, Box, Chip, Link } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { OpenGatewayLogType } from '../../../../../infra_cdk/mobile_app/layers/open_gateway/open-gateway'
import {OpenGatewayDeviceRoamingStatusDemoData, OpenGatewayOperationFailureDemoData, OpenGatewaySimSwapDemoData, OpenGatewayDeviceSwapDemoData, OpenGatewayTenureDemoData, OpenGatewayKycMatchDemoData, OpenGatewayMostFrequentLocationDemoData, OpenGatewayNumberVerificationDemoData, OpenGatewayScamSignalDemoData, OpenGatewayTelcoIndexDemoData, OpenGatewayDeviceLocationVerificationDemoData } from '../../../../../infra_cdk/mobile_app/layers/open_gateway_demo/open-gateway-demo';

export interface OpenGatewayDemoLogCard {
    type: OpenGatewayLogType;
    timestamp: number;
    cost: number;
    success: boolean;
    isAvailable: boolean;
    data: OpenGatewayOperationFailureDemoData | OpenGatewayNumberVerificationDemoData |
    OpenGatewaySimSwapDemoData | OpenGatewayDeviceSwapDemoData | OpenGatewayTenureDemoData | OpenGatewayKycMatchDemoData |
    OpenGatewayMostFrequentLocationDemoData | OpenGatewayScamSignalDemoData | OpenGatewayTelcoIndexDemoData | OpenGatewayDeviceRoamingStatusDemoData | OpenGatewayDeviceLocationVerificationDemoData;
}

const operationConfig: Record<string, { title: string; docUrl: string, description: string }> = {
    NUMBER_VERIFICATION: {
        title: 'Verificação de Número',
        docUrl: '/pages/docs/number-verification',
        description: "Recurso do Open Gateway para verificar se o número de telefone informado é o do dispositivo em questão."
    },
    SIM_SWAP: {
        title: 'Troca de Cartão SIM',
        docUrl: '/pages/docs/sim-swap',
        description: "Recurso do Open Gateway para verificação de troca de cartão SIM para prevenção de fraudes, como clonagem de cartão SIM."
    },
    DEVICE_SWAP: {
        title: 'Troca de Dispositivo',
        docUrl: '/pages/docs/device-swap',
        description: "Recurso do Open Gateway para verificação de troca de cartão SIM entre dispositivos para prevenção de fraudes. Em caso de roubo, o cartão SIM pode ser inserido em outro dispositivo."
    },
    TENURE: {
        title: 'Contrato com a Operadora',
        docUrl: '/pages/docs/tenure',
        description: "Recurso do Open Gateway para verificação do tempo de relacionamento dos clientes com as operadoras de redes móveis. Em caso de golpe, pode ser uma linha recém ativada."
    },
    KYC_MATCH: {
        title: 'Validação de dados do usuário',
        docUrl: '/pages/docs/know-your-customer-match',
        description: 'Recurso do Open Gateway para validação das informações dos usuários com os dados cadastrados na operadora de rede móvel (MNO), prevenindo fraudes de identidade em cadastros.'
    },
    MOST_FREQUENT_LOCATION: {
        title: 'Localização mais frequente',
        docUrl: '/pages/docs/most-frequent-location',
        description: 'Recurso do Open Gateway para obtenção de um score de localidade, verificando se é uma região visitada pelo usuário. Em caso de roubo, o dispositivo pode ser levado para uma região diferente das habituais.'
    },
    SCAM_SIGNAL: {
        title: 'Verifica se o usuário está em uma ligação telefônica',
        docUrl: '/pages/docs/scam-signal',
        description: 'Recurso do Open Gateway para verificação de ligação telefônica em andamento, seja realizada ou recebida. Em casos de golpes por ligação telefônica, os criminosos tentam induzir a vítima a transferir dinheiro.'
    },
    TELCO_INDEX: {
        title: 'Score de crédito do usuário',
        docUrl: '/pages/docs/telco-index',
        description: 'Uma funcionalidade do Open Gateway é o score de crédito baseado em dados contratuais do usuário junto com a operadora. Pode ser usado como um complemento de score para compras online, empréstimos ou mesmo para uma transferência com PIX parcelado.'
    },
    DEVICE_LOCATION_CHECK: {
        title: 'Valida a localização do dispositivo móvel do usuário',
        docUrl: '/pages/docs/device-location-verification',
        description: 'Recurso do Open Gateway para validação de localização de um dispositivo móvel, se está fisicamente localizado dentro de uma área geográfica informada ou não.'
    },
};

export default function OpenDemoOperationCard({ log }: { log: OpenGatewayDemoLogCard }) {
    const config = operationConfig[log.type] || { title: log.type, docUrl: '#' };

    const renderData = () => {
        if (log.success == false) {
            const openGatewayOperationFailureDemoData = (log.data as OpenGatewayOperationFailureDemoData)
            let reason = "Desconhecido"
            switch (openGatewayOperationFailureDemoData.reason) {
                case 'MOBILE_CARRIER_NOT_SUPPORTED':
                    reason = 'Operadora não suportada'
                    break;
                case 'LOCATION_RETRIEVING_FAILED':
                    reason = 'Falha ao obter a localização do local fornecido'
                    break;
                case 'OPERATION_FAILED':
                    reason = 'Falha ao executar a operação'
                    break
            }
            return <Typography variant="body2" color="error" fontWeight="bold">Motivo da falha: {reason}</Typography>;
        }

        switch (log.type) {
            case 'NUMBER_VERIFICATION':
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Válido: {(log.data as OpenGatewayNumberVerificationDemoData).isValid ? 'Sim' : 'Não'}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Operadora: {(log.data as OpenGatewayNumberVerificationDemoData).mobileCarrier}
                        </Typography>
                    </>
                );
            case 'SIM_SWAP':
                const simSwapData = (log.data as OpenGatewaySimSwapDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Trocado nas últimas 24 horas: {simSwapData.swapped ? "Sim" : 'Não'}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Última troca de cartão SIM: {simSwapData.latestChange ? new Date(simSwapData.latestChange).toLocaleString('pt-BR') : 'Não disponível'}
                        </Typography>
                    </>
                );
            case 'DEVICE_SWAP':
                const deviceSwapData = (log.data as OpenGatewayDeviceSwapDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Trocado nas últimas 24 horas: {deviceSwapData.swapped ? "Sim" : 'Não'}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Última troca de dispositivo: {deviceSwapData.latestChange ? new Date(deviceSwapData.latestChange).toLocaleString('pt-BR') : 'Não disponível'}
                        </Typography>
                    </>
                );
            case 'TENURE':
                const tenureData = (log.data as OpenGatewayTenureDemoData)
                let contractType = 'Desconhecido'
                if (tenureData.contractType === 'PAYM') {
                    contractType = 'Pós-pago'
                } else if (contractType === 'PAYG') {
                    contractType = 'Pré-pago'
                } else if (contractType === 'Business') {
                    contractType = 'Corporativo'
                }

                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Contrato existente antes de 01/01/2026: {tenureData.isValid ? 'Sim' : 'Não'}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Tipo de contrato: {contractType}
                        </Typography>
                    </>
                );
            case 'KYC_MATCH':
                const kycData = (log.data as OpenGatewayKycMatchDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Score de correspondência do nome: {kycData.nameMatchScore.toFixed(0)}%
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            CPF correto com o cadastro: {kycData.isIdDocumentValid ? 'Sim' : 'Não'}
                        </Typography>
                    </>
                );
            case 'MOST_FREQUENT_LOCATION':
                const locationData = (log.data as OpenGatewayMostFrequentLocationDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Cidade: {locationData.city}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Score de cidade mais frequente: {locationData.score.toFixed(0)}%
                        </Typography>
                    </>
                );
            case 'DEVICE_LOCATION_CHECK':
                const deviceLocationCheckData = (log.data as OpenGatewayDeviceLocationVerificationDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Local informado do dispositivo móvel: {deviceLocationCheckData.location}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Está presente na área do local informado: {deviceLocationCheckData.verificationResult ? "Sim" : 'Não'}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Data da última localização: {deviceLocationCheckData.lastLocationTime ? new Date(deviceLocationCheckData.lastLocationTime).toLocaleString('pt-BR') : 'Não disponível'}
                        </Typography>
                    </>
                );
            case 'TELCO_INDEX':
                const telcoIndexData = (log.data as OpenGatewayTelcoIndexDemoData)
                let scoreDescription = "desconhecido"
                if (telcoIndexData.scoringValue >= 0 && telcoIndexData.scoringValue <= 5) {
                    scoreDescription = "bom"
                } else if (telcoIndexData.scoringValue > 5 && telcoIndexData.scoringValue <= 11) {
                    scoreDescription = "regular"
                } else if (telcoIndexData.scoringValue > 11) {
                    scoreDescription = "ruim"
                }
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Score de crédito: {scoreDescription}
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                            Valor do score: {telcoIndexData.scoringValue}
                        </Typography>
                    </>
                );
            case 'SCAM_SIGNAL':
                const scamSignalData = (log.data as OpenGatewayScamSignalDemoData)
                return (
                    <>
                        <Typography variant="body2" fontWeight="bold">
                            Ligação em andamento: {scamSignalData.callInProgress ? 'Sim' : 'Não'}
                        </Typography>
                        {scamSignalData.callInProgress && (
                            <>
                                {scamSignalData.inboundCall !== undefined && (
                                    <Typography variant="body2" fontWeight="bold">
                                        Tipo: {scamSignalData.inboundCall ? 'Recebida' : 'Realizada'}
                                    </Typography>
                                )}
                                {scamSignalData.callDuration !== undefined && (
                                    <Typography variant="body2" fontWeight="bold">
                                        Duração: {formatDuration(scamSignalData.callDuration)}
                                    </Typography>
                                )}
                            </>
                        )}
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <Card sx={{ mb: 2, mx: { xs: 0, sm: 'auto' } }}>
            <CardContent sx={{ p: { xs: 2, sm: 3 }, '&:last-child': { pb: { xs: 2, sm: 3 } } }}>
                <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1} mb={2}>
                    <Typography variant="h6" component="div" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                        {config.title}
                    </Typography>
                    <Chip
                        icon={log.isAvailable == true ? <CheckCircleIcon /> : <CancelIcon />}
                        label={log.isAvailable == true ? 'Disponível' : 'Indisponível'}
                        color={log.isAvailable == true ? 'success' : 'error'}
                        size="small"
                    />
                </Box>

                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    Descrição: {config.description}
                </Typography>

                <Box mt={2} mb={2} sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                    {renderData()}
                </Box>

                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    Data: {new Date(log.timestamp).toLocaleString('pt-BR')}
                </Typography>

                <Typography variant="body2" color="text.secondary" gutterBottom sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    Custo: R$ {log.cost.toFixed(2)}
                </Typography>


                <Box mt={2}>
                    <Link
                        href={config.docUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        underline="hover"
                        sx={{ cursor: 'pointer', fontSize: { xs: '0.875rem', sm: '1rem' } }}
                    >
                        Ver documentação →
                    </Link>
                </Box>
            </CardContent>
        </Card>
    );
}

const formatDuration = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;

    if (h > 0) {return `${h}h ${m}m ${s}s`;}
    if (m > 0) {return `${m}m ${s}s`;}
    return `${s}s`;
};
