import { Box, Button, Divider, Modal, Typography } from "@mui/material";
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';


interface ErrorModalProps {
    open: boolean;
    handleClose: () => void;
    message: string;
    title: string;
}

export default function ErrorModal({
    open,
    handleClose,
    message,
    title
}: ErrorModalProps) {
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
                <ErrorOutlineIcon sx={{ fontSize: 50, color: 'error.main', mb: 2}} />
                <Typography variant="h4">{title}</Typography>
                <Divider sx={{mt:2, mb: 2}}/>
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