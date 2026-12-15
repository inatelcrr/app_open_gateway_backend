import { Box, List, ListItem, ListItemIcon, Paper, Typography } from "@mui/material";
import RefreshIcon from '@mui/icons-material/Refresh';
import DoneIcon from '@mui/icons-material/Done';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoTooltip from '../shared/info-tooltip';
import InfoIcon from '@mui/icons-material/Info';
import InfoToolTipData from "../shared/info-tool-tip-data";

interface VerificationCardProps {
  simSwapStatus: boolean | undefined;
  simSwapDate: Date | null;
  deviceSwapStatus: boolean | undefined;
  deviceSwapDate: Date | null;
  numberVerificationStatus: boolean | undefined;
  numberVerificationDate: Date | null;
}

export default function VerificationCard({ 
  simSwapStatus,
  simSwapDate, 
  deviceSwapStatus,
  deviceSwapDate, 
  numberVerificationStatus,
  numberVerificationDate 
}: VerificationCardProps) {
    const getStatusIcon = (status: string) => {
      const iconProps = { sx: { fontSize: 48 } };
      
      switch (status) {
      case 'completed':
          return <DoneIcon {...iconProps} sx={{ ...iconProps.sx, color: 'success.main' }} />;
      case 'analysis':
          return <RefreshIcon {...iconProps} sx={{ ...iconProps.sx, color: 'warning.main' }} />;
      case 'wait':
          return <AccessTimeIcon {...iconProps} sx={{ ...iconProps.sx, color: 'info.main' }} />;
      case 'error':
          return <ErrorOutlineIcon {...iconProps} sx={{ ...iconProps.sx, color: 'error.main' }} />;
      default:
          return <AccessTimeIcon {...iconProps} sx={{ ...iconProps.sx, color: 'grey.500' }} />;
      }
    };

    const getStatusFromBoolean = (status: boolean | undefined) => {
      if (status === true) {return 'completed';}
      if (status === false) {return 'error';}
      return 'wait';
    };

    const services = [
      { 
        name: 'Number Verification', 
        status: getStatusFromBoolean(numberVerificationStatus),
        date: numberVerificationDate?.toLocaleString(),
        text: InfoToolTipData.NumberVerification.text,
        link: InfoToolTipData.NumberVerification.link
      },
      { 
        name: 'SIM Swap', 
        status: getStatusFromBoolean(simSwapStatus), 
        date: simSwapDate?.toLocaleString(),
        text: InfoToolTipData.SimSwap.text,
        link: InfoToolTipData.SimSwap.link
      },
      { 
        name: 'Device Swap', 
        status: getStatusFromBoolean(deviceSwapStatus), 
        date: deviceSwapDate?.toLocaleString(),
        text: InfoToolTipData.DeviceSwap.text,
        link: InfoToolTipData.DeviceSwap.link
      },
    ];

    return (
      <Paper sx={{ p: 4}}>
        <List sx={{ width: '100%' }}>
          {services.map((service, index) => (
            <InfoTooltip 
              key={index}
              text={service.text}
              docLink={service.link}
            >
              <ListItem 
                sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'initial', 
                  textAlign: 'initial',
                  py: 3,
                  borderBottom: index < services.length - 1 ? '1px solid #e0e0e0' : 'none',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 0, 0, 0.04)'
                  }
                }}
              >
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'space-between', alignItems: 'center', width: '100%' }}> 
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <ListItemIcon sx={{ minWidth: 'auto', mb: 2 }}>
                        {getStatusIcon(service.status)}
                    </ListItemIcon>
                    <Typography
                      variant="h6"
                      sx={{ 
                        fontWeight: 500, 
                        color: 'text.primary'
                      }}
                    >
                      {service.name}
                    </Typography>
                  </Box>
                  <InfoIcon sx={{ fontSize: 20, color: 'primary.main' }} />
                </Box>
                {service.date && (
                    <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                        Última verificação: {service.date}
                    </Typography>
                )}
              </ListItem>
            </InfoTooltip>
          ))}
        </List>
      </Paper>
    );
}