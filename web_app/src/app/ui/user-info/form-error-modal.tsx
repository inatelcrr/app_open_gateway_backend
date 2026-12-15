import { Box, Button, Modal, Typography } from "@mui/material";
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';


interface FormErrorModalProps {
    open: boolean;
    handleClose: () => void;
    message: string;
}

export default function FormErrorModal({
    open,
    handleClose,
    message
}: FormErrorModalProps) {
    return (
        <Modal
            open={open}
            onClose={handleClose}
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
                <ErrorOutlineIcon sx={{ fontSize: 50, color: 'error.main' }} />
                <Box sx={{display: 'flex', gap: 2 }}>
                     <Typography variant="h6" gutterBottom>
                        {message}
                    </Typography>
                </Box>
                <Button variant="outlined" onClick={handleClose} sx={{ mt: 2 }}>
                    Fechar
                </Button>
            </Box>
        </Modal>
    );
}