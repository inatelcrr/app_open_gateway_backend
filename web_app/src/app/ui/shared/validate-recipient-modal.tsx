import { Box, Button, Divider, Modal, Typography } from "@mui/material";
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

interface WarningModalProps {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    message: string;
}

export default function ValidateRecipientModal({
    open,
    onConfirm,
    onCancel,
    message
}: WarningModalProps) {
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
                <WarningAmberOutlinedIcon sx={{ fontSize: 50, color: 'warning.main', mb: 2}} />
                <Typography variant="h4">Validações no Destinatário</Typography>
                <Divider sx={{mt:2, mb: 2}}/>
                <Box sx={{display: 'flex', gap: 2 }}>
                     <Typography variant="h6" gutterBottom>
                        {message}
                    </Typography>
                </Box>
               
                <Button variant="contained" color="error" onClick={onConfirm} sx={{mr: 2}}>
                    Sim
                </Button>
                <Button variant="outlined" onClick={onCancel}>
                    Não
                </Button>
                
            </Box>
        </Modal>
    );
}