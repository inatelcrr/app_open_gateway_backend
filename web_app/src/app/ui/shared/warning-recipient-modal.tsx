import { Box, Button, Divider, Modal, Typography } from "@mui/material";
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

interface WarningRecipientModalProps {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    message: string;
    logs: string[];
}

export default function WarningRecipientModal({
    open,
    onConfirm,
    onCancel,
    message,
    logs,
}: WarningRecipientModalProps) {
    return (
        <Modal
            open={open}
            onClose={onCancel}
            sx={{ display: 'flex', alignItems: 'center', p: 2, justifyContent: 'center', '&:focus': { outline: 'none' } }}
        >
            <Box sx={{
                bgcolor: 'background.paper',
                boxShadow: 24,
                p: 4,
                borderRadius: 2,
                textAlign: 'center',
                maxWidth: 700
            }}>
                <WarningAmberOutlinedIcon sx={{ fontSize: 50, color: 'warning.main', mb: 2 }} />
                <Typography variant="h4">Falhas nas validações do Destinatário</Typography>
                <Divider sx={{mt:2, mb: 2}}/>
                <Box sx={{display: 'flex', gap: 2 }}>
                     <Typography variant="h6" gutterBottom>
                        {message}
                    </Typography>
                </Box>

                <Divider />

                <Box>
                    {logs.map((log, index) => (
                        <Typography key={index} variant="h6" gutterBottom>
                            {'❌ ' + log}
                        </Typography>
                    ))}
                </Box>

                <Divider />

                <Box sx={{ mt: 2 }}>
                    <Button variant="contained" color="error" sx={{mr: 2}} onClick={onConfirm}>
                        Sim
                    </Button>
                    <Button variant="outlined" onClick={onCancel}>
                        Não
                    </Button>
                </Box>
            </Box>
        </Modal>
    );
}