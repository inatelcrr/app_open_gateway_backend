import { Box, Button, IconButton, Modal, Tooltip, Typography, useMediaQuery, useTheme, Paper } from "@mui/material";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import Image from 'next/image';
import { useEffect, useRef, useState } from "react";

interface QRCodeCdsProps {
    title: string
    description: string
    open: boolean;
    handleClose: () => void;
    qrCodeUrl: string;
    url: string;
}

export default function QRCodeCds({ title, description, open, handleClose, qrCodeUrl, url }: QRCodeCdsProps) {
    const [openTooltip, setOpenTooltip] = useState(false);
    const [timeLeft, setTimeLeft] = useState(300);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (open) {
            setTimeLeft(300);
            intervalRef.current = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
        }
        return () => { if (intervalRef.current) {clearInterval(intervalRef.current);} };
    }, [open]);

    useEffect(() => {
        if (timeLeft <= 0) {
            if (intervalRef.current) {clearInterval(intervalRef.current);}
            handleClose();
        }
    }, [timeLeft]);

    const handleCopy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setOpenTooltip(true);
            setTimeout(() => setOpenTooltip(false), 2000);
        } catch (err) { console.error(err); }
    };

    return (
        <Modal
            open={open}
            onClose={(_event, reason) => { if (reason !== 'backdropClick' && reason !== 'escapeKeyDown') {handleClose();} }}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
        >
            <Paper sx={{
                position: 'relative',
                bgcolor: 'background.paper',
                boxShadow: 24,
                p: { xs: 2, sm: 4 },
                borderRadius: 3,
                textAlign: 'center',
                width: '100%',
                maxWidth: { xs: '100%', sm: 450 },
                maxHeight: '95vh',
                overflowY: 'auto',
                outline: 'none'
            }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                    {title}
                </Typography>

                    <Box sx={{ 
                        display: 'flex', 
                        justifyContent: 'center', 
                        mb: 2,
                        p: 1,
                        bgcolor: '#f9f9f9',
                        borderRadius: 2
                    }}>
                        <Image 
                            src={qrCodeUrl} 
                            alt="QR Code" 
                            width={180}
                            height={180}
                            style={{ height: 'auto' }}
                        />
                    </Box>

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {description}
                </Typography>

                <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    bgcolor: 'grey.100', 
                    p: 1.5, 
                    borderRadius: 2, 
                    border: '1px solid #ddd',
                    mb: 3
                }}>
                    <Typography variant="body2" noWrap sx={{ flex: 1, textAlign: 'left', mr: 1, fontWeight: 500 }}>
                        <a href={url} target="_blank" rel="noopener noreferrer"> {url}</a>
                    </Typography>
                    <Tooltip open={openTooltip} title="Copiado!" placement="top" arrow>
                        <IconButton onClick={() => handleCopy(url)} size="small" color="primary">
                            <ContentCopyIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Tempo restante: {`${Math.floor(timeLeft / 60).toString().padStart(2, '0')}:${(timeLeft % 60).toString().padStart(2, '0')}`}
                </Typography>

                <Button fullWidth variant="contained" onClick={handleClose} sx={{ fontWeight: 'bold' }}>
                    Cancelar
                </Button>
            </Paper>
        </Modal>
    );
}