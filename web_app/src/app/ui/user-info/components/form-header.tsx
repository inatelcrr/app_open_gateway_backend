import { Box, Typography, Avatar, Link as MuiLink } from '@mui/material';
import Link from 'next/link';
import PersonIcon from '@mui/icons-material/Person';

interface FormHeaderProps {
  phoneNumber: string | undefined;
}

export default function FormHeader({ phoneNumber }: FormHeaderProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
      <Avatar sx={{ bgcolor: 'primary.main', mr: 2, width: 56, height: 56 }}>
        <PersonIcon sx={{ fontSize: 28 }} />
      </Avatar>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          Complete seu registro:
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Preencha suas informações para acessar todas as funcionalidades. O processo de verificação envolve a API {' '}
          <MuiLink component={Link} href="/pages/docs/know-your-customer-match" target="_blank" rel="noopener noreferrer" sx={{ textDecoration: 'underline', cursor: 'pointer' }}>
            KYCMatch
          </MuiLink>
          {' '} do Open Gateway e valida seus dados para o seu número.
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Ao informar os seus dados, você está ciente e concorda com as diretrizes da {' '}
          <MuiLink component={Link} href="https://inatel.br/politica-privacidade/" target="_blank" rel="noopener noreferrer" sx={{ textDecoration: 'underline', cursor: 'pointer' }}>
            Política de privacidade
          </MuiLink> {' '} do Inatel.
        </Typography>
      </Box>
    </Box>
  );
}