import { Box, Button, Modal, Typography } from "@mui/material";
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

interface DeletePhoneModalProps {
    phoneNumber: string;
    open: boolean;
    handleClose: () => void;
    onConfirm: () => void; 
}

export default function DeletePhoneModal({
    phoneNumber,
    open,
    handleClose,
    onConfirm
}: DeletePhoneModalProps) {
    return (
        <Modal
            open={open}
            onClose={handleClose}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
        >
            <Box sx={{
                bgcolor: 'background.paper',
                boxShadow: 24,
                p: 4,
                borderRadius: 2,
                textAlign: 'center',
                maxWidth: 700
            }}>
                <Box sx={{display: 'flex', gap: 2 }}>
                    <ErrorOutlineIcon sx={{ fontSize: 30, color: 'error.main' }} />
                     <Typography variant="h6" gutterBottom>
                        Deseja realmente excluir o número {phoneNumber}?
                    </Typography>
                </Box>
                <Box sx={{display: 'flex', gap: 2, justifyContent: 'center'}}>
                    <Button variant="contained" color="error" onClick={onConfirm} sx={{ mt: 2 }}>
                        Sim
                    </Button>
                    <Button variant="outlined" onClick={handleClose} sx={{ mt: 2 }}>
                        Não
                    </Button>
                </Box>
            </Box>
        </Modal>
    );
}