import { Box, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';

interface StatusIndicatorProps {
  validationData?: {
    match?: boolean;
    matchScore?: number;
    isApproved?: boolean;
    isChecked?: boolean;
    isAvailable?: boolean;
  };
}

const steps = [
  { name: 'Match', color: '#4caf50', key: 'match' },
  { name: 'Approved', color: '#2196f3', key: 'isApproved' },
  { name: 'Checked', color: '#ff9800', key: 'isChecked' },
  { name: 'Available', color: '#9c27b0', key: 'isAvailable' },
];

export default function StatusIndicator({ validationData }: StatusIndicatorProps) {
  const getStepColor = (stepKey: string) => {
    if (!validationData) {return '#b9b9b9ff';}
    
    const step = steps.find(s => s.key === stepKey);
    const isActive = validationData[stepKey as keyof typeof validationData];

    return isActive ? step?.color || '#b9b9b9ff' : '#b9b9b9ff';
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) {return '#4caf50';}
    if (score >= 60) {return '#ff9800';}
    return '#f44336';
  };

  const matchScore = validationData?.matchScore || 0;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {steps.map((step) => (
          <Box key={step.name} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box
              sx={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                backgroundColor: getStepColor(step.key),
                mb: 0.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {getStepColor(step.key) !== '#b9b9b9ff' && <CheckIcon sx={{ fontSize: 10, color: 'white' }} />}
            </Box>
            <Typography variant="caption" sx={{ fontSize: '0.6rem', textAlign: 'center', color: getStepColor(step.key) }}>
              {step.name}
            </Typography>
          </Box>
        ))}
      </Box>
      
      <Typography variant="caption" sx={{ fontSize: '0.8rem', color: getScoreColor(matchScore) }}>
        Score: {matchScore}%
      </Typography>
    </Box>
  );
}