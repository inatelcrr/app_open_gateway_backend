import { Box, Typography, Grid, TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { FormData } from '../hooks/useRegistrationForm';
import StatusIndicator from './status-indicator';
import { KYCMatchResponse } from '@/interfaces/kyc-match-response-model';

interface AddressSectionProps {
  formData: FormData;
  updateField: (field: keyof FormData, value: string) => void;
  getFieldValidation: (field: keyof FormData) => { isValid: boolean | null; message: string };
  getBorderColor: (status: { isValid: boolean | null; message: string }) => string | undefined;
  validationResults?: KYCMatchResponse['validationResults'];
}

const countries = [
  { code: '', name: 'Vazio'},
  { code: 'BR', name: 'Brasil' },
  { code: 'US', name: 'Estados Unidos' },
  { code: 'JP', name: 'Japão' },
  { code: 'DE', name: 'Alemanha' },
  { code: 'FR', name: 'França' },
  { code: 'IT', name: 'Itália' },
  { code: 'ES', name: 'Espanha' },
  { code: 'GB', name: 'Reino Unido' },
  { code: 'CA', name: 'Canadá' },
  { code: 'AU', name: 'Austrália' },
  { code: 'AR', name: 'Argentina' },
  { code: 'CL', name: 'Chile' },
  { code: 'CO', name: 'Colômbia' },
  { code: 'MX', name: 'México' },
  { code: 'PE', name: 'Peru' },
  { code: 'UY', name: 'Uruguai' },
  { code: 'PY', name: 'Paraguai' },
  { code: 'BO', name: 'Bolívia' },
  { code: 'VE', name: 'Venezuela' },
  { code: 'EC', name: 'Equador' },
  { code: 'CN', name: 'China' },
  { code: 'IN', name: 'Índia' },
  { code: 'KR', name: 'Coreia do Sul' },
  { code: 'RU', name: 'Rússia' },
  { code: 'ZA', name: 'África do Sul' },
  { code: 'EG', name: 'Egito' },
  { code: 'NG', name: 'Nigéria' },
  { code: 'PT', name: 'Portugal' },
];

export default function AddressSection({ 
  formData, 
  updateField, 
  getFieldValidation, 
  getBorderColor,
  validationResults
}: AddressSectionProps) {
  return (
    <Box sx={{ mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <LocationOnIcon sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Endereço
        </Typography>
      </Box>
      
      <Grid container spacing={{ xs: 2, md: 3 }} columns={{ xs: 5, sm: 10, md: 10 }}>
        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <FormControl fullWidth>
            <InputLabel>País</InputLabel>
            <Select
              value={formData.country}
              label="País"
              onChange={(e) => updateField('country', e.target.value)}
              sx={{
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: getBorderColor(getFieldValidation('country'))
                },
                mb: 1
              }}
            >
              {countries.map((country) => (
                <MenuItem key={country.code} value={country.code}>
                  {country.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <StatusIndicator validationData={validationResults?.country} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Estado"
            value={formData.state}
            onChange={(e) => updateField('state', e.target.value)}
            placeholder="MG"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('state'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.region} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Cidade"
            value={formData.city}
            onChange={(e) => updateField('city', e.target.value)}
            placeholder="Santa Rita do Sapucaí"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('city'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.locality} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="CEP"
            value={formData.postalCode}
            onChange={(e) => updateField('postalCode', e.target.value)}
            placeholder="37540000"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('postalCode'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.postalCode} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Rua"
            value={formData.street}
            onChange={(e) => updateField('street', e.target.value)}
            placeholder="Av. João de Camargo"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('street'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.streetName} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Número"
            value={formData.number}
            onChange={(e) => updateField('number', e.target.value)}
            placeholder="510"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('number'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.streetNumber} />
        </Grid>
      </Grid>
    </Box>
  );
}