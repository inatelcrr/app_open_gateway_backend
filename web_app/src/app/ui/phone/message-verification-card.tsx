import { Paper, Typography } from "@mui/material";

interface MessageVerificationCardProps {
    simSwapStatus: boolean | undefined;
    deviceSwapStatus: boolean | undefined;
    numberVerificationStatus: boolean | undefined;
}

export default function MessageVerificationCard({
    simSwapStatus,
    deviceSwapStatus,
    numberVerificationStatus,
} : MessageVerificationCardProps) {
    const verifyRestricts = () => {
        if (simSwapStatus === null && deviceSwapStatus === null && numberVerificationStatus === null) {
            return { status: false, message: "Sem verificações", description: "Nenhuma verificação encontrada para este número", failedChecks: [] };
        }

        if (simSwapStatus === true && deviceSwapStatus === true && numberVerificationStatus === true) {
            return { status: true, message: "Livre", description: "Todas as verificações foram aprovadas pelo Open Gateway", failedChecks: [] };
        } else {
            const failedChecks = [];
            
            if (simSwapStatus === false) {
                failedChecks.push("SIM Swap: Troca de cartão SIM em menos de 24 horas identificada pelo Open Gateway.");
            }
            if (deviceSwapStatus === false) {
                failedChecks.push("Device Swap: Cartão SIM adicionado em outro dispositivo em menos de 24 horas identificado pelo Open Gateway.");
            }
            if (numberVerificationStatus === false) {
                failedChecks.push("Number Verification: Autenticidade do número de telefone inválida pelo Open Gateway.");
            }

            return { 
                status: false, 
                message: "Restrito",  
                description: "Aprovado com restrições pelo Open Gateway. Isso pode impedir o acesso a determinados serviços por questões de segurança.",
                failedChecks: failedChecks
            };
        }
    }

    return (
        <Paper sx={{ p: 4, alignContent: 'center'}}>
            <Typography
                variant="h5"
                sx={{ fontWeight: 500, color: verifyRestricts().status ? 'success.main' : 'error.main' }}
            >
                {verifyRestricts().message}
            </Typography>

            <Typography
                variant="h6"
                sx={{ fontWeight: 500, color: 'text.primary' }}
            >
                {verifyRestricts().description}
            </Typography>
            <br />
            {verifyRestricts().failedChecks.map((check: string, index: number) => (
            <Typography
                key={index}
                variant="body1"
                sx={{ fontWeight: 500, color: 'text.primary' }}
            >
                {check}
            </Typography>
            ))}
        </Paper>
    );
}