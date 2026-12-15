import { Box, Button, Modal, Typography } from "@mui/material";
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DoneIcon from '@mui/icons-material/Done';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { OpenGatewayTempEventsStatusEnum } from "@/types/open-gateway-temp-events-status-enum";
import { getMessageTranslate } from "../shared/message-translate";
import { OperationStatusEnum } from "@/types/operation-status-enum";


interface TempEventModalProps {
    open: boolean;
    handleClose: () => void;
    message: string;
    failures: string[],
    status: OpenGatewayTempEventsStatusEnum | OperationStatusEnum;
    showConfirmButtons?: boolean;
    onConfirm?: () => void;
}

export default function TempEventModal({
    open,
    handleClose,
    message,
    failures,
    status,
    showConfirmButtons = false,
    onConfirm
}: TempEventModalProps) {
    const getStatusIcon = (status: OpenGatewayTempEventsStatusEnum | OperationStatusEnum) => {
        const iconProps = { sx: { fontSize: 50 } };
        
        switch (status) {
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_VERIFICATION_SUCCEED:
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_ASSOCIATION_SUCCEED:
        case OperationStatusEnum.SUCCEED:
            return <DoneIcon {...iconProps} sx={{ ...iconProps.sx, color: 'success.main' }} />;
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_VERIFICATION_FAILED:
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_ASSOCIATION_FAILED:
        case OperationStatusEnum.FAILED:
            return <ErrorOutlineIcon {...iconProps} sx={{ ...iconProps.sx, color: 'error.main' }} />;
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_VERIFICATION_RESTRICTED:
        case OpenGatewayTempEventsStatusEnum.PHONE_NUMBER_ASSOCIATION_RESTRICTED:
        case OperationStatusEnum.RESTRICTED:
            return <WarningAmberIcon {...iconProps} sx={{ ...iconProps.sx, color: 'warning.main' }} />;
        default:
            return <AccessTimeIcon {...iconProps} sx={{ ...iconProps.sx, color: 'grey.500' }} />;
        }
    };

    return (
        <Modal
            open={open}
            onClose={handleClose}
            sx={{ display: 'flex', alignItems: 'center', p: 2, justifyContent: 'center', '&:focus': { outline: 'none' } }}>
            <Box sx={{
                bgcolor: 'background.paper',
                boxShadow: 24,
                p: 4,
                borderRadius: 2,
                textAlign: 'center',
                maxWidth: 700
            }}>
                {getStatusIcon(status)}
                
                <Typography variant="h6" gutterBottom>
                    {message}
                </Typography>

                {failures && failures.length > 0 && (
                    <Box sx={{ mt: 2, textAlign: 'left' }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                            Falhas:
                        </Typography>
                        {failures.map((failure, index) => (
                            <Typography key={index} variant="body2" sx={{ mb: 0.5 }}>
                                • {getMessageTranslate(failure)}
                            </Typography>
                        ))}
                    </Box>
                )}
                
                {showConfirmButtons ? (
                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 2 }}>
                        <Button variant="outlined" onClick={handleClose}>
                            Cancelar
                        </Button>
                        <Button variant="contained" onClick={onConfirm} color="warning">
                            Confirmar
                        </Button>
                    </Box>
                ) : (
                    <Button variant="outlined" onClick={handleClose} sx={{ mt: 2 }}>
                        Fechar
                    </Button>
                )}
            </Box>
        </Modal>
    );
}