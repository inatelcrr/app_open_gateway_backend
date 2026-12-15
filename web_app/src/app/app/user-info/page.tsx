"use client";

import { Container, Card, CardContent, Typography, Box, Chip, Divider } from '@mui/material';
import { useUserContext } from '@/services/authenticator/user-provider';
import { UserPhoneInfoBlockedReason, UserPhoneInfoGrantedScope } from "../../../../../infra_cdk/mobile_app/layers/user_phone_info";

const formatDate = (timestamp?: number) =>
  timestamp ? new Date(timestamp).toLocaleString('pt-BR') : '—';

const blockedReasonLabel: Record<UserPhoneInfoBlockedReason, string> = {
  NONE: 'Nenhum',
  TOO_MANY_ATTEMPTS: 'Muitas solicitações em um período de tempo',
};

const grantedScopeLabel: Record<UserPhoneInfoGrantedScope, string> = {
  READ: 'Leitura',
  READ_WRITE: 'Leitura e escrita',
};

const BooleanChip = ({ value }: { value?: boolean }) =>
  value === undefined ? (
    <Chip label="Sem dados" size="small" variant="outlined" />
  ) : (
    <Chip label={value ? 'Sim' : 'Não'} size="small" variant="outlined" color={value ? 'error': 'success' } />
  );

  const BooleanChipNumberVerification = ({ value }: { value?: boolean }) =>
  value === undefined ? (
    <Chip label="Sem dados" size="small" variant="outlined" />
  ) : (
    <Chip label={value ? 'Sim' : 'Não'} size="small" variant="outlined" color={value ? 'success':'error' } />
  );

const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="body2" fontWeight={500} component="span">{value}</Typography>
  </Box>
);

const InfoCard = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <Card variant="outlined" sx={{ borderRadius: 3, mb: 2 }}>
    <CardContent>
      {title && (
        <>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>{title}</Typography>
          <Divider sx={{ mb: 1 }} />
        </>
      )}
      {children}
    </CardContent>
  </Card>
);

export default function UserInfo() {
  const userContext = useUserContext();
  const authUserInfo = userContext.authUserInfo;

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>

      <InfoCard title="Informações do Usuário">
        <InfoRow label="Usuário criado em:" value={formatDate(authUserInfo?.createdAt)} />
      </InfoCard>

      <InfoCard>
        <InfoRow label="Número:" value={authUserInfo?.phoneNumber ?? '—'} />
        <InfoRow label="Grupo:" value={authUserInfo?.group ?? '—'} />
        <InfoRow label="Operadora:" value={authUserInfo?.mobileCarrier ?? '—'} />
      </InfoCard>

      <InfoCard title="Status">
        <InfoRow label="Bloqueado:" value={<BooleanChip value={authUserInfo?.isBlocked} />} />
        <InfoRow
          label="Motivo do bloqueio:"
          value={authUserInfo?.blockedReason ? blockedReasonLabel[authUserInfo.blockedReason] : '—'}
        />
        <InfoRow
          label="Escopo concedido:"
          value={authUserInfo?.grantedScope ? grantedScopeLabel[authUserInfo.grantedScope] : '—'}
        />
      </InfoCard>

      <InfoCard title="Verificações do Open Gateway">
        <InfoRow label="Última verificação:" value={formatDate(authUserInfo?.latestOpenGatewayVerification)} />
        <InfoRow label="Verificação de número válida:" value={<BooleanChipNumberVerification value={authUserInfo?.isNumberVerificationValid} />} />
        <InfoRow label="Trocou de SIM nas últimas 24 horas:" value={<BooleanChip value={!authUserInfo?.isSimSwapValid} />} />
        {authUserInfo?.latestSimSwapChange !== undefined && (
          <InfoRow label="Última troca de SIM:" value={formatDate(authUserInfo.latestSimSwapChange)} />
        )}
        <InfoRow label="Trocou o SIM de dispositivo nas últimas 24 horas:" value={<BooleanChip value={!authUserInfo?.isDeviceSwapValid} />} />
        {authUserInfo?.latestDeviceSwap !== undefined && (
          <InfoRow label="Última troca de dispositivo" value={formatDate(authUserInfo.latestDeviceSwap)} />
        )}
      </InfoCard>
    </Container>
  );
}
