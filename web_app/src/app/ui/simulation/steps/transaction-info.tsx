import { Alert, Avatar, Box, Grid, TextField, Typography } from "@mui/material";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import PhoneAndroidIcon from "@mui/icons-material/PhoneAndroid";
import SignalCellularAltIcon from "@mui/icons-material/SignalCellularAlt";

interface TransactionInfoProps {
    amount: number;
    setAmount: (value: number) => void;
    recipient: string;
    setRecipient: (value: string) => void;
    selectedPhone: string;
    mobileCarrier: string;
    idDocument: string;
    setIdDocument: (value: string) => void;
    isMobileDevice: boolean;
}

export default function TransactionInfo({
    amount,
    setAmount,
    recipient,
    setRecipient,
    selectedPhone,
    mobileCarrier,
    idDocument,
    setIdDocument,
    isMobileDevice,
}: TransactionInfoProps) {
    return (
        <Box>
            <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                <AccountBalanceIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h6" sx={{ fontWeight: "bold", color: "primary.main" }}>
                    Informações da Transação
                </Typography>
            </Box>

            <Grid container spacing={{ xs: 2, md: 3 }} columns={{ xs: 4, sm: 8, md: 12 }}>
                <Grid size={{ xs: 4, sm: 5, md: 8 }}>
                    <Grid container spacing={{ xs: 2, md: 3 }} columns={{ xs: 4, sm: 8, md: 12 }}>
                        <Grid size={{ xs: 4, sm: 4, md: 4 }}>

                            <TextField
                                fullWidth
                                type="number"
                                label="Valor da Transferência"
                                value={amount}
                                onChange={(e) => {
                                    const value = e.target.value;

                                    const normalized = value.replace(",", ".");
                                    const parsed = Number(normalized);

                                    setAmount(parsed);
                                }}
                                placeholder="0,00"
                                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                            />

                        </Grid>
                        <Grid size={{xs: 4, sm: 4, md: 4}}>
                            <TextField
                                fullWidth
                                type="text"
                                label="Documento do Remetente"
                                value={idDocument}
                                onChange={(e) => setIdDocument(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="000.000.000-00"
                                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                            />
                        </Grid>
                        <Grid size={{ xs: 4, sm: 4, md: 4 }}>
                            <TextField
                                fullWidth
                                type="tel"
                                label="Chave PIX do Destinatário (Número)"
                                placeholder="11 98765 4321"
                                value={recipient}
                                onChange={(e) => setRecipient(e.target.value.replace(/[^0-9+\s()-]/g, ''))}
                                slotProps={{ htmlInput: { inputMode: 'tel' } }}
                            />
                        </Grid>
                        <Grid size={{ xs: 4, sm: 8, md: 12 }}>
                            <Alert severity="info">
                                Nenhuma transferência real de PIX será realizada, trata-se apenas de uma simulação.
                            </Alert>
                        </Grid>
                        {isMobileDevice && ( 
                            <Grid size={{ xs: 4, sm: 8, md: 12 }}>
                                <Alert severity="warning" sx={{ mb: 2 }}>
                                    Para prosseguir com a verificação do número, desative o Wi-Fi e utilize apenas a rede móvel para realizar esta transferência.
                                </Alert>
                            </Grid>
                        )}
                    </Grid>
                </Grid>

                <Grid size={{ xs: 4, sm: 3, md: 4 }}>
                    <Box sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        p: 2,
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                    }}>
                        <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: "bold" }}>
                            Dispositivo Vinculado
                        </Typography>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                            <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
                                <PhoneAndroidIcon sx={{ fontSize: 20 }} />
                            </Avatar>
                            <Box>
                                <Typography variant="caption" color="text.secondary">
                                    Número
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                                    {selectedPhone || "—"}
                                </Typography>
                            </Box>
                        </Box>

                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                            <Avatar sx={{ bgcolor: "secondary.main", width: 36, height: 36 }}>
                                <SignalCellularAltIcon sx={{ fontSize: 20 }} />
                            </Avatar>
                            <Box>
                                <Typography variant="caption" color="text.secondary">
                                    Operadora
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                                    {mobileCarrier || "—"}
                                </Typography>
                            </Box>
                        </Box>
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
}
