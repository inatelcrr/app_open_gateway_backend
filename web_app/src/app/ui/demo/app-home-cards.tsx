'use client';

import { Box, Typography, Card, CardContent, CardActions, Button, Chip, Link as MuiLink } from '@mui/material';
import Link from 'next/link';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import PaymentIcon from '@mui/icons-material/Payment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';

const cards = [
  {
    icon: <VerifiedUserIcon sx={{ fontSize: 40 }} />,
    title: 'Perfil e Validações do Sign In',
    description: 'Veja o resultado das verificações de segurança realizadas durante o seu login: Number Verification confirmou seu número pela operadora, SIM Swap verificou se o seu número trocou de cartão SIM recentemente e Device Swap validou se o seu cartão SIM trocou de dispositivo recentemente.',
    href: '/app/user-info',
    buttonLabel: 'Ver meu perfil',
    docHrefs: [
      { label: 'Number Verification', href: '/pages/docs/number-verification' },
      { label: 'SIM Swap', href: '/pages/docs/sim-swap' },
      { label: 'Device Swap', href: '/pages/docs/device-swap' },
    ],
  },
  {
    icon: <PersonSearchIcon sx={{ fontSize: 40 }} />,
    title: 'Validação KYC Match',
    description: 'Valide seus dados pessoais diretamente com a operadora de telefonia móvel. A API Know Your Customer Match compara suas informações com os registros da operadora em tempo real.',
    href: '/app/user-registration',
    buttonLabel: 'Validar meus dados',
    docHrefs: [
      { label: 'KYC Match', href: '/pages/docs/know-your-customer-match' },
    ],
  },
  {
    icon: <PaymentIcon sx={{ fontSize: 40 }} />,
    title: 'Simulação de Transação PIX',
    description: 'Simule uma transferência PIX protegida por múltiplas camadas de segurança do Open Gateway: verificação de número, análises de trocas de cartão SIM e dispositivo e detecção de fraude por ligação telefônica em andamento.',
    href: '/app/simulation',
    buttonLabel: 'Simular PIX',
    docHrefs: [
      { label: 'Number Verification', href: '/pages/docs/number-verification' },
      { label: 'SIM Swap', href: '/pages/docs/sim-swap' },
      { label: 'Device Swap', href: '/pages/docs/device-swap' },
      { label: 'Scam Signal', href: '/pages/docs/scam-signal' },
      { label: 'SMS 2FA', href: '/pages/docs/sms-2fa' },
      { label: 'Most Frequent Location', href: '/pages/docs/most-frequent-location' },
    ],
  },
  {
    icon: <ReceiptLongIcon sx={{ fontSize: 40 }} />,
    title: 'Log de Operações e Custos',
    description: 'Acompanhe o histórico detalhado de todas as APIs do Open Gateway que você utilizou, com o custo de cada chamada e o fluxo da aplicação em que foi executada.',
    href: '/app/phone/details',
    buttonLabel: 'Ver log de operações',
  },
];

export default function AppHomeCards() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ mb: 1 }}>
        <Chip label="✓ Sign in realizado com sucesso" color="success" size="small" sx={{ mb: 1.5 }} />
        <Typography variant="body2" color="text.secondary">
          Seu acesso foi autenticado utilizando seu dispositivo móvel e número de telefone como chave única,
          com as APIs{' '}
          <MuiLink component={Link} href="/pages/docs/number-verification" target="_blank" underline="hover">Number Verification</MuiLink>,{' '}
          <MuiLink component={Link} href="/pages/docs/sim-swap" target="_blank" underline="hover">SIM Swap</MuiLink> e{' '}
          <MuiLink component={Link} href="/pages/docs/device-swap" target="_blank" underline="hover">Device Swap</MuiLink> do{' '}
          <MuiLink component={Link} href="/pages/docs" target="_blank" underline="hover">Open Gateway</MuiLink>.
          Confira o status do seu login e o custo desse processo no{' '}
          <MuiLink component={Link} href="/app/phone/details" underline="hover">log de operações</MuiLink>.
        </Typography>
      </Box>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
        gap: 2,
      }}>
        {cards.map((card, i) => (
          <Card key={i} variant="outlined" sx={{
            borderRadius: 3,
            display: 'flex',
            flexDirection: 'column',
            transition: 'box-shadow 0.2s',
            '&:hover': { boxShadow: 6 },
          }}>
            <CardContent sx={{ flex: 1 }}>
              <Box sx={{ color: 'primary.main', mb: 1 }}>{card.icon}</Box>
              <Typography variant="h6" component="h2" gutterBottom sx={{ fontSize: { xs: '1rem', sm: '1.15rem' } }}>
                {card.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {card.description}
              </Typography>
              {card.docHrefs && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                  {card.docHrefs.map((d, j) => (
                    <MuiLink key={j} component={Link} href={d.href} target="_blank" variant="caption" underline="hover">
                      {d.label}
                    </MuiLink>
                  ))}
                </Box>
              )}
            </CardContent>
            <CardActions sx={{ px: 2, pb: 2 }}>
              <Button component={Link} href={card.href} variant="contained" size="small" fullWidth>
                {card.buttonLabel}
              </Button>
            </CardActions>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
