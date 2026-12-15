import { Box, Button, Divider, Grid, Modal, TextField, Typography } from "@mui/material";
import { useState } from "react";

interface SmsCodeProps {
    open: boolean;
    onConfirm: (code: string) => void;
    onCancel: () => void;
    message: string;
}

export default function SmsCodeModal({ open, onConfirm, onCancel, message }: SmsCodeProps) {
    const [code, setCode] = useState("");

    const handleConfirm = () => {
        onConfirm(code);
        setCode("");
    };

    return (
        <Modal open={open} onClose={onCancel} sx={{ display: 'flex', alignItems: 'center', p: 2, justifyContent: 'center' }}>
            <Box sx={{ bgcolor: 'background.paper', boxShadow: 24, p: 4, borderRadius: 2, textAlign: 'center', maxWidth: 700 }}>
                <Typography variant="h4">Validação via SMS</Typography>
                <Divider sx={{mt:2, mb: 2}}/>
                <Typography variant="h6" gutterBottom>{message}</Typography>
                <Grid size={{ xs: 4, sm: 4, md: 4 }}>
                    <TextField
                        fullWidth
                        type="text"
                        label="Código SMS"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder=""
                        slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                    />
                </Grid>
                <Button variant="outlined" onClick={handleConfirm} sx={{ mt: 2 }}>
                    Enviar
                </Button>
            </Box>
        </Modal>
    );
}
