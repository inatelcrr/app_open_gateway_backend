import { Box, Typography, Grid, TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import { FormData } from '../hooks/useRegistrationForm';
import StatusIndicator from './status-indicator';
import { KYCMatchResponse } from '@/interfaces/kyc-match-response-model';

interface PersonalInfoSectionProps {
  formData: FormData;
  updateField: (field: keyof FormData, value: string) => void;
  getFieldValidation: (field: keyof FormData) => { isValid: boolean | null; message: string };
  getBorderColor: (status: { isValid: boolean | null; message: string }) => string | undefined;
  validationResults?: KYCMatchResponse['validationResults'];
  phoneNumber?: string;
}

export default function PersonalInfoSection({ 
  formData, 
  updateField, 
  getFieldValidation, 
  getBorderColor,
  validationResults,
  phoneNumber
}: PersonalInfoSectionProps) {
  const formatCPF = (value: string) => {
    const numbers = value.replace(/[^a-zA-Z0-9]/g, '');
    if (numbers.length <= 3) {return numbers;}
    if (numbers.length <= 6) {return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;}
    if (numbers.length <= 9) {return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;}
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
  };

  const handleCPFChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCPF(event.target.value);
    updateField('document', formatted);
  };

  return (
    <Box sx={{ mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
          Informações Pessoais
        </Typography>
      </Box>

      <Grid container spacing={{ xs: 2, md: 3 }} columns={{ xs: 5, sm: 10, md: 10 }}>
        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Nome Completo"
            value={formData.userName}
            onChange={(e) => updateField('userName', e.target.value)}
            placeholder="Digite seu nome completo"
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('userName'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.name} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="Data de Nascimento"
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => updateField('dateOfBirth', e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('dateOfBirth'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.birthdate} />
        </Grid>

        <Grid size={{ xs: 5, sm: 5, md: 3 }}>
          <TextField
            fullWidth
            label="CPF"
            value={formData.document}
            onChange={handleCPFChange}
            placeholder="000.000.000-00"
            inputProps={{ maxLength: 14 }}
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: getBorderColor(getFieldValidation('document'))
                }
              },
              mb: 1
            }}
          />
          <StatusIndicator validationData={validationResults?.idDocument} />
        </Grid>

        {phoneNumber && (
          <Grid size={{ xs: 5, sm: 5, md: 3 }}>
            <TextField
              fullWidth
              label="Número de Telefone"
              value={phoneNumber}
              InputProps={{ readOnly: true }}
              sx={{ mb: 1 }}
            />
          </Grid>
        )}

      </Grid>
    </Box>
  );
}