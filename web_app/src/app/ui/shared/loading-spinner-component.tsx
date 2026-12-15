import { CircularProgress, Modal } from "@mui/material";

interface LoadingSpinnerProps {
  open: boolean;
}

export default function LoadingSpinner({ open }: LoadingSpinnerProps) {
  return (
    <Modal
      open={open}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)'
      }}
    >
      
      <CircularProgress size={60} sx={{ '&:focus': { outline: 'none' } }} />
      
    </Modal>
  );
};