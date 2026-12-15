import { Box, Typography, Grid, TextField } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { AddressRequest } from "@/services/location-service";
import { KYCMatchResponse } from "@/interfaces/kyc-match-response-model";

type ValidationResults = KYCMatchResponse["validationResults"]["name"];

interface AddressSimulationProps {
  address: AddressRequest;
  onChange: (field: string, value: string) => void;
  kycResult?: KYCMatchResponse | null;
}

function FieldValidation({ result }: { result?: ValidationResults }) {
    if (!result || typeof result === 'string' || !result.isChecked) {return null;}
    const approved = result.isApproved;
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
            {approved
                ? <CheckCircleIcon sx={{ fontSize: 14, color: 'success.main' }} />
                : <CancelIcon sx={{ fontSize: 14, color: 'error.main' }} />}
            <Typography variant="caption" color={approved ? 'success.main' : 'error.main'}>
                {approved ? 'Validado' : 'Não validado'}
            </Typography>
        </Box>
    );
}

export default function AddressSimulation({ address, onChange, kycResult }: AddressSimulationProps) {
    const validation = kycResult?.validationResults;
    return (
        <Box sx={{ mb: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <LocationOnIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                Endereço
                </Typography>
            </Box>
            
            <Grid container spacing={{ xs: 2, md: 3 }} columns={{ xs: 4, sm: 8, md: 12 }}>     

                <Grid size={{ xs: 5, sm: 5, md: 3 }}>
                <TextField
                    fullWidth
                    label="Estado"
                    value={address.state}
                    onChange={(e) => onChange('state', e.target.value)}
                    placeholder="MG"
                    sx={{ mb: 1 }}
                />
                <FieldValidation result={validation?.region} />
                </Grid>

                <Grid size={{ xs: 5, sm: 5, md: 3 }}>
                <TextField
                    fullWidth
                    label="Cidade"
                    value={address.city}
                    onChange={(e) => onChange('city', e.target.value)}
                    placeholder="Santa Rita do Sapucaí"
                    sx={{ mb: 1 }}
                />
                <FieldValidation result={validation?.locality} />
                </Grid>

                <Grid size={{ xs: 5, sm: 5, md: 3 }}>
                <TextField
                    fullWidth
                    label="Rua"
                    value={address.streetName}
                    onChange={(e) => onChange('streetName', e.target.value)}
                    placeholder="Av. João de Camargo"
                    sx={{ mb: 1 }}
                />
                <FieldValidation result={validation?.streetName} />
                </Grid>

                <Grid size={{ xs: 5, sm: 5, md: 3 }}>
                <TextField
                    fullWidth
                    label="Número"
                    value={address.streetNumber}
                    onChange={(e) => onChange('streetNumber', e.target.value)}
                    placeholder="510"
                    sx={{ mb: 1 }}
                />
                <FieldValidation result={validation?.streetNumber} />
                </Grid>

                <Grid size={{ xs: 5, sm: 5, md: 3 }}>
                <TextField
                    fullWidth
                    label="CEP"
                    value={address.postalCode}
                    onChange={(e) => onChange('postalCode', e.target.value)}
                    placeholder="37540000"
                    sx={{ mb: 1 }}
                />
                <FieldValidation result={validation?.postalCode} />
                </Grid>
            </Grid>
        </Box>
    );
}