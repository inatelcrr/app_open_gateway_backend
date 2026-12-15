import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';

interface MobileNetworkModalProps {
  open: boolean;
  onClose: () => void;
  onProceed: () => void;
}

export default function MobileNetworkModal({ open, onClose, onProceed }: MobileNetworkModalProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <SignalCellularAltIcon sx={{ fontSize: 48, color: 'primary.main' }} />
        </Box>
        Atenção - Conexão Móvel
      </DialogTitle>
      
      <DialogContent sx={{ textAlign: 'center' }}>
        <Typography variant="body1" sx={{ mb: 2 }}>
          Para realizar a verificação, certifique-se de estar conectado pela sua rede móvel.
        </Typography>
        
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
          <WifiOffIcon sx={{ mr: 1, color: 'warning.main' }} />
          <Typography variant="body2" color="warning.main">
            Desligue o Wi-Fi antes de continuar
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
        <Button onClick={onClose} variant="outlined">
          Cancelar
        </Button>
        <Button onClick={onProceed} variant="contained">
          Continuar
        </Button>
      </DialogActions>
    </Dialog>
  );
}