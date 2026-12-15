import { Box, Tooltip, Typography, TooltipProps, useMediaQuery, useTheme } from "@mui/material";
import { ReactElement } from "react";

interface InfoTooltipProps {
  text: string;
  docLink: string;
  children: ReactElement;
  placement?: TooltipProps['placement'];
}

export default function InfoTooltip({ 
  text, 
  docLink, 
  children, 
  placement = "top" 
}: InfoTooltipProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const tooltipContent = (
    <Box sx={{ p: 1 }}>
      <Typography variant="body2" sx={{ mb: 1, color: '#333', lineHeight: 1.4 }}>
        {text}
      </Typography>
      <Typography 
        variant="caption" 
        component="a" 
        href={docLink}
        target="_blank" 
        rel="noopener noreferrer"
        sx={{ 
          color: '#1976d2', 
          textDecoration: 'underline',
          cursor: 'pointer',
          '&:hover': {
            color: '#1565c0'
          }
        }}
      >
        Ver documentação
      </Typography>
    </Box>
  );

  return (
    <Tooltip 
      title={tooltipContent}
      arrow
      placement={placement}
      enterDelay={isMobile ? 0 : 300}
      leaveDelay={isMobile ? 3000 : 0}
      enterTouchDelay={0}
      leaveTouchDelay={3000}
      disableHoverListener={isMobile}
      disableFocusListener={isMobile}
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: '#f5f5f5',
            color: '#333',
            border: '1px solid #ddd',
            borderRadius: 2,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            maxWidth: 280,
            fontSize: '0.875rem'
          }
        },
        arrow: {
          sx: {
            color: '#f5f5f5',
            '&::before': {
              border: '1px solid #ddd'
            }
          }
        }
      }}
    >
      {children}
    </Tooltip>
  );
}
