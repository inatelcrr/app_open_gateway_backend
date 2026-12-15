import { useMemo, useState } from 'react';
import { 
  Box, Table, TableBody, TableCell, TableContainer, TableHead, 
  TableRow, IconButton, Collapse, Chip 
} from '@mui/material';
import { 
  KeyboardArrowDown, 
  KeyboardArrowUp, 
  CheckCircle, 
  Error, 
  Warning 
} from '@mui/icons-material';
import { TypeEnum } from '@/types/type-enum';
import { Operation } from '@/interfaces/operation-model';
import { getMessageTranslate } from '../shared/message-translate';
import InfoTooltip from '../shared/info-tooltip';
import InfoIcon from '@mui/icons-material/Info';
import InfoToolTipData from '../shared/info-tool-tip-data';
import { useMediaQuery, useTheme } from '@mui/material';

interface GroupedOperationsTableProps {
  operations: Operation[];
}

interface OperationRowProps {
  operation: Operation;
  pixTransferIndex?: number;
}

function OperationRow({ operation, pixTransferIndex }: OperationRowProps) {
  const [open, setOpen] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCEED': return 'success';
      case 'FAILED': return 'error';
      case 'RESTRICTED': return 'warning';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'SUCCEED': 
        return <CheckCircle sx={{ color: 'success.main', fontSize: '18px' }} />;
      case 'FAILED': 
        return <Error sx={{ color: 'error.main', fontSize: '18px' }} />;
      case 'RESTRICTED': 
        return <Warning sx={{ color: 'warning.main', fontSize: '18px' }} />;
      default: 
        return <CheckCircle sx={{ color: 'grey.500', fontSize: '18px' }} />;
    }
  };

  const getOperationTypeLabel = () => {
    if (operation.operationType === 'PIX_TRANSFER' && pixTransferIndex !== undefined) {
      return `${getMessageTranslate('PIX_TRANSFER')} (${pixTransferIndex})`;
    }
    return getMessageTranslate(operation.operationType);
  };

  const getTypeTooltipInfo = (type: string) => {
    const tooltips = {
      [TypeEnum.NUMBER_VERIFICATION]: {
        text: InfoToolTipData.NumberVerification.text,
        link: InfoToolTipData.NumberVerification.link
      },
      [TypeEnum.SIM_SWAP]: {
        text: InfoToolTipData.SimSwap.text,
        link: InfoToolTipData.SimSwap.link
      },
      [TypeEnum.SIM_SWAP_CHECK]: {
        text: InfoToolTipData.SimSwap.text,
        link: InfoToolTipData.SimSwap.link
      },
      [TypeEnum.SIM_SWAP_CHECK_RECIPIENT]: {
        text: InfoToolTipData.SimSwap.text,
        link: InfoToolTipData.SimSwap.link
      },
      [TypeEnum.SIM_SWAP_RECIPIENT]: {
        text: InfoToolTipData.SimSwap.text,
        link: InfoToolTipData.SimSwap.link
      },
      [TypeEnum.DEVICE_SWAP]: {
        text: InfoToolTipData.DeviceSwap.text,
        link: InfoToolTipData.DeviceSwap.link
      },
      [TypeEnum.DEVICE_SWAP_CHECK]: {
        text: InfoToolTipData.DeviceSwap.text,
        link: InfoToolTipData.DeviceSwap.link
      },
      [TypeEnum.DEVICE_SWAP_CHECK_RECIPIENT]: {
        text: InfoToolTipData.DeviceSwap.text,
        link: InfoToolTipData.DeviceSwap.link
      },
      [TypeEnum.DEVICE_SWAP_RECIPIENT]: {
        text: InfoToolTipData.DeviceSwap.text,
        link: InfoToolTipData.DeviceSwap.link
      },
      [TypeEnum.KYC_MATCH]: {
        text: InfoToolTipData.KycMatch.text,
        link: InfoToolTipData.KycMatch.link
      },
      [TypeEnum.SCAM_SIGNAL]: {
        text: InfoToolTipData.ScamSignal.text,
        link: InfoToolTipData.ScamSignal.link
      },
      [TypeEnum.SCAM_SIGNAL_RECIPIENT]: {
        text: InfoToolTipData.ScamSignal.text,
        link: InfoToolTipData.ScamSignal.link
      },
      [TypeEnum.TENURE]: {
        text: InfoToolTipData.Tenure.text,
        link: InfoToolTipData.Tenure.link
      },
      [TypeEnum.TELCO_INDEX]: {
        text: InfoToolTipData.TelcoIndex.text,
        link: InfoToolTipData.TelcoIndex.link
      },
      [TypeEnum.SMS_2FA]: {
        text: InfoToolTipData.Sms2fa.text,
        link: InfoToolTipData.Sms2fa.link
      },
      [TypeEnum.SMS_2FA_SEND]: {
        text: InfoToolTipData.Sms2fa.text,
        link: InfoToolTipData.Sms2fa.link
      },
      [TypeEnum.SMS_2FA_VALIDATE]: {
        text: InfoToolTipData.Sms2fa.text,
        link: InfoToolTipData.Sms2fa.link
      },
      [TypeEnum.MOST_FREQUENT_LOCATION]: {
        text: InfoToolTipData.MostFrequentLocation.text,
        link: InfoToolTipData.MostFrequentLocation.link
      },
      [TypeEnum.DEVICE_ROAMING_STATUS]: {
        text: InfoToolTipData.DeviceRoamingStatus.text,
        link: InfoToolTipData.DeviceRoamingStatus.link
      },
      [TypeEnum.DEVICE_ROAMING_STATUS_RECIPIENT]: {
        text: InfoToolTipData.DeviceRoamingStatus.text,
        link: InfoToolTipData.DeviceRoamingStatus.link
      },
      [TypeEnum.DEVICE_LOCATION_CHECK]: {
        text: InfoToolTipData.DeviceLocationCheck.text,
        link: InfoToolTipData.DeviceLocationCheck.link
      },
      [TypeEnum.DEVICE_CONNECTIVITY_STATUS]: {
        text: InfoToolTipData.DeviceConnectivityStatus.text,
        link: InfoToolTipData.DeviceConnectivityStatus.link
      },
      [TypeEnum.AGE_VERIFICATION]: {
        text: InfoToolTipData.AgeVerification.text,
        link: InfoToolTipData.AgeVerification.link
      },
    };

    return tooltips[type as keyof typeof tooltips] || {
      text: 'Informações sobre este tipo de operação.',
      link: '/pages/docs'
    };
  };

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  return (
    <>
      <TableRow sx={{ '& > *': { borderBottom: 'unset' } }}>
        <TableCell sx={{ 
          width: isMobile ? '40px' : '60px', 
          padding: isMobile ? '8px 4px' : '16px',
          minWidth: isMobile ? '40px' : '60px'
        }}>
          <IconButton size="small" onClick={() => setOpen(!open)}>
            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        {!isMobile && <TableCell sx={{ padding: isMobile ? '4px 8px' : '8px 16px' }}>{operation.operationId}</TableCell>}
        <TableCell sx={{ fontSize: isMobile ? '0.75rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
          {getOperationTypeLabel()}
        </TableCell>
        <TableCell sx={{ padding: isMobile ? '4px 8px' : '8px 16px' }}>
          {isMobile ? (
            getStatusIcon(operation.status)
          ) : (
            <Chip 
              label={getMessageTranslate(operation.status)} 
              color={getStatusColor(operation.status)}
              size="small"
              sx={{ 
                fontSize: '0.75rem',
                height: '24px'
              }}
            />
          )}
        </TableCell>
        <TableCell sx={{ fontSize: isMobile ? '0.75rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
          R$ {operation.totalCost.toFixed(2)}
        </TableCell>
        <TableCell sx={{ fontSize: isMobile ? '0.7rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
          {isMobile ? operation.createdAt.toLocaleDateString() : operation.createdAt.toLocaleString()}
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={7}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ marginLeft: (isMobile ? 0 : 20), marginTop:1, marginRight:0}}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {!isMobile && <TableCell sx={{ width: '200px'}}>ID da Transação</TableCell>}
                    <TableCell sx={{ width: isMobile ? '100px' : '120px'}}>Tipo</TableCell>
                    <TableCell sx={{ width: isMobile ? '80px' : '100px'}}>Status</TableCell>
                    <TableCell sx={{ width: isMobile ? '80px' : '120px'}}>Custo</TableCell>
                    <TableCell sx={{ width: isMobile ? '120px' : '180px'}}>Data</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {operation.logs.map((log, index) => {
                    const tooltipInfo = getTypeTooltipInfo(log.type);
                    return (
                      <TableRow key={index}>
                        {!isMobile && <TableCell sx={{ width: '200px', padding: isMobile ? '4px 8px' : '8px 16px' }}>{log.transactionId}</TableCell>}
                        <TableCell sx={{ width: '100px', fontSize: isMobile ? '0.7rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
                          <InfoTooltip 
                            text={tooltipInfo.text}
                            docLink={tooltipInfo.link}
                            placement="top"
                          >
                            <Box
                              sx={{
                                cursor: 'pointer',
                                padding: '2px 4px',
                                borderRadius: '4px',
                                '&:hover': {
                                  backgroundColor: 'rgba(0, 0, 0, 0.04)'
                                },
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 2,
                                width: '100%'
                              }}
                            >
                              {getMessageTranslate(log.type)}
                              <InfoIcon sx={{ fontSize: 15, color: 'primary.main' }} />
                            </Box>
                          </InfoTooltip>                       
                        </TableCell>
                        <TableCell sx={{ width: isMobile ? '80px' : '100px', fontSize: isMobile ? '0.7rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
                          {
                            log.type === TypeEnum.DEVICE_SWAP ? 
                              !log.isDeviceSwap ? '✅ ' + (log.deviceSwap?.toLocaleString() ? log.deviceSwap?.toLocaleString() : '') 
                              : '❌ '  + (log.deviceSwap?.toLocaleString() ? log.deviceSwap?.toLocaleString() : '')
                            : log.type === TypeEnum.DEVICE_SWAP_RECIPIENT ? 
                              !log.isDeviceSwap ? '✅ ' + (log.deviceSwap?.toLocaleString() ? log.deviceSwap?.toLocaleString() : '') 
                              : '❌ '  + (log.deviceSwap?.toLocaleString() ? log.deviceSwap?.toLocaleString() : '')
                            : log.type === TypeEnum.DEVICE_SWAP_CHECK_RECIPIENT ?
                              !log.isDeviceSwap ? '✅ ' : '❌ '
                            : log.type === TypeEnum.DEVICE_SWAP_CHECK ? 
                              !log.isDeviceSwap ? '✅ ' : '❌ ' 
                            : log.type === TypeEnum.NUMBER_VERIFICATION ?
                              log.numberVerification ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SIM_SWAP ?
                              !log.isSimSwap ? '✅ ' + (log.simSwap?.toLocaleString() ? log.simSwap?.toLocaleString() : '') 
                              : '❌ '  + (log.simSwap?.toLocaleString() ? log.simSwap?.toLocaleString() : '')
                            : log.type === TypeEnum.SIM_SWAP_RECIPIENT ?
                              !log.isSimSwap ? '✅ ' + (log.simSwap?.toLocaleString() ? log.simSwap?.toLocaleString() : '') 
                              : '❌ '  + (log.simSwap?.toLocaleString() ? log.simSwap?.toLocaleString() : '')  
                            : log.type === TypeEnum.SIM_SWAP_CHECK ?
                              !log.isSimSwap ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SIM_SWAP_CHECK_RECIPIENT ?
                              !log.isSimSwap ? '✅ ' : '❌ '
                            : log.type === TypeEnum.KYC_MATCH ?
                              log.kycMatch ? '✅ ' : '❌'
                            : log.type === TypeEnum.DEVICE_ROAMING_STATUS ?
                              log.deviceRoamingStatus ? '✅ ' : '❌'
                            : log.type === TypeEnum.AGE_VERIFICATION ?
                              log.ageVerification ? '✅ ' : '❌'
                            : log.type === TypeEnum.TENURE ?
                              log.tenure ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SCAM_SIGNAL ?
                              !log.callInProgress ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SCAM_SIGNAL_RECIPIENT ?
                              !log.callInProgress ? '✅ ' : '❌ '
                            : log.type === TypeEnum.DEVICE_ROAMING_STATUS ?
                              !log.isRoaming ? '✅ ' : '❌ '
                            : log.type === TypeEnum.DEVICE_ROAMING_STATUS_RECIPIENT ?
                              !log.isRoaming ? '✅ ' : '❌ '
                            : log.type === TypeEnum.TELCO_INDEX ?
                              log.isScore ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SMS_2FA_SEND ?
                              log.sms2faSend ? '✅ ' : '❌ '
                            : log.type === TypeEnum.SMS_2FA_VALIDATE ?
                              log.sms2faValidate ? '✅ ' : '❌ '
                            : '❌'
                          }
                        </TableCell>
                        <TableCell sx={{ width: isMobile ? '80px' : '120px', fontSize: isMobile ? '0.7rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>R$ {log.cost?.toFixed(2) || '0.00'}</TableCell>
                        <TableCell sx={{ width: isMobile ? '120px' : '100px', fontSize: isMobile ? '0.7rem' : 'inherit', padding: isMobile ? '4px 8px' : '8px 16px' }}>
                          {isMobile ? log.timestamp?.toLocaleDateString() : log.timestamp?.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

export default function GroupedOperationsTable({ operations }: GroupedOperationsTableProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const pixTransferIndexByIndex = useMemo(() => {
    const indexMap: Record<number, number> = {};
    const grouped: Record<string, number[]> = {};

    operations.forEach((op, i) => {
      if (op.operationType !== 'PIX_TRANSFER') {return;}
      if (!grouped[op.operationId]) {grouped[op.operationId] = [];}
      grouped[op.operationId].push(i);
    });

    Object.values(grouped).forEach(indices => {
      indices
        .sort((a, b) => operations[a].createdAt.getTime() - operations[b].createdAt.getTime())
        .forEach((originalIndex, seqIndex) => {
          indexMap[originalIndex] = seqIndex + 1;
        });
    });

    return indexMap;
  }, [operations]);

  return (
    <TableContainer sx={{ overflowX: isMobile ? 'auto' : 'visible' }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: isMobile ? '40px' : '60px', padding: isMobile ? '8px 4px' : '16px', minWidth: isMobile ? '40px' : '60px' }} />
            {!isMobile && <TableCell sx={{ width: '200px'}}>ID da Operação</TableCell>}
            <TableCell sx={{ width: isMobile ? '100px' : '120px'}}>Tipo</TableCell>
            <TableCell sx={{ width: isMobile ? '80px' : '100px'}}>Status</TableCell>
            <TableCell sx={{ width: isMobile ? '80px' : '120px'}}>Custo</TableCell>
            <TableCell sx={{ width: isMobile ? '120px' : '180px'}}>Data</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {operations.map((operation, key) => (
            <OperationRow
              key={key}
              operation={operation}
              pixTransferIndex={pixTransferIndexByIndex[key]}
            />
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}