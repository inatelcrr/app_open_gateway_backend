'use client';

import { Box, Typography, Paper, Link as MuiLink } from '@mui/material';
import Link from 'next/link';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';

import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import PaymentIcon from '@mui/icons-material/Payment';
import DesktopWindowsIcon from '@mui/icons-material/DesktopWindows';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';

const features = [
  {
    icon: <PhoneAndroidIcon color="primary" />,
    title: 'Login seguro com Number Verification:',
    description: 'Seu número de telefone é verificado automaticamente pela operadora, sem necessidade de senha ou código SMS. Durante o login, as APIs SIM Swap e Device Swap também são consultadas para detectar trocas recentes de cartão SIM ou dispositivo, prevenindo fraudes.',
    docHrefs: [
      { label: 'Number Verification', href: '/pages/docs/number-verification' },
      { label: 'SIM Swap', href: '/pages/docs/sim-swap' },
      { label: 'Device Swap', href: '/pages/docs/device-swap' },
    ],
  },
  {
    icon: <DesktopWindowsIcon color="primary" />,
    title: 'Cross-device signin (Desktop ↔ Mobile):',
    description: 'Inicie o processo de signin no desktop e complete a autenticação no seu dispositivo móvel via QR Code. Seu dispositivo móvel é a chave única de acesso, validado com Number Verification, SIM Swap e Device Swap do Open Gateway.',
    docHrefs: [
      { label: 'Number Verification', href: '/pages/docs/number-verification' },
      { label: 'SIM Swap', href: '/pages/docs/sim-swap' },
      { label: 'Device Swap', href: '/pages/docs/device-swap' },
    ],
  },
  {
    icon: <VerifiedUserIcon color="primary" />,
    title: 'Status de login com validações Open Gateway:',
    description: 'Após o login, consulte o resultado das verificações de segurança realizadas com Number Verification, SIM Swap e Device Swap.',
  },
  {
    icon: <PersonSearchIcon color="primary" />,
    title: 'Validação de dados com KYC Match:',
    description: 'Valide seus dados pessoais junto à operadora de telefonia móvel utilizando a API Know Your Customer Match.',
    docHref: '/pages/docs/know-your-customer-match',
  },
  {
    icon: <PaymentIcon color="primary" />,
    title: 'Simulação de transação PIX:',
    description: 'Simule uma transação PIX protegida por múltiplas APIs: Number Verification, SIM Swap, Device Swap, Scam Signal, SMS 2FA e Most Frequent Location.',
    docHrefs: [
      { label: 'Scam Signal', href: '/pages/docs/scam-signal' },
      { label: 'SMS 2FA', href: '/pages/docs/sms-2fa' },
      { label: 'Most Frequent Location', href: '/pages/docs/most-frequent-location' },
    ],
  },
  {
    icon: <ReceiptLongIcon color="primary" />,
    title: 'Log detalhado de operações e custos:',
    description: 'Acompanhe um histórico completo de todas as APIs do Open Gateway utilizadas, com o custo de cada chamada e o fluxo da aplicação em que foi executada.',
  },

];

export default function SigninFeatures() {
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, mt: 3 }}>
      <Typography variant="h6" component="h2" gutterBottom sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
        O que você pode fazer nesta aplicação:
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Essa aplicação Web demonstra o uso das APIs do{' '}
        <MuiLink component={Link} href="/pages/docs" target="_blank" underline="hover">
          Open Gateway
        </MuiLink>{' '}
        para autenticação e prevenção de fraudes em cenários reais. Faça login para explorar:
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {features.map((f, i) => (
          <Box key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
            <Box sx={{ mt: 0.3, flexShrink: 0 }}>{f.icon}</Box>
            <Box>
              <Typography variant="subtitle2">{f.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {f.description}
              </Typography>
              {f.docHref && (
                <MuiLink component={Link} href={f.docHref} target="_blank" variant="caption" underline="hover">
                  Ver documentação
                </MuiLink>
              )}
              {f.docHrefs && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {f.docHrefs.map((d, j) => (
                    <MuiLink key={j} component={Link} href={d.href} target="_blank" variant="caption" underline="hover">
                      {d.label}
                    </MuiLink>
                  ))}
                </Box>
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
