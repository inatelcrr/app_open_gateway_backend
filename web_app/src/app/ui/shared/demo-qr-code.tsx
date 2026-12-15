"use client";

import { useState, useEffect, Suspense } from 'react';
import { Button } from '@mui/material';
import QRCode from 'qrcode';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import QRCodeModal from '@/app/ui/user-info/qr-code-modal';

export default function DemoQRCode() {
  const [open, setOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const { isMobileDevice } = useDeviceDetection();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/pages/demo/demo1`;
      setDemoUrl(url);

      if (!isMobileDevice) {
        QRCode.toDataURL(url, { width: 400, margin: 2 })
          .then(setQrCodeUrl)
          .catch(console.error);
      }
    }
  }, [isMobileDevice]);

  const handleClick = () => {
    if (isMobileDevice) {
      window.open(demoUrl, '_blank');
    } else {
      setOpen(true);
    }
  };

  return (
    <>
      <Button
        variant="outlined"
        size="large"
        onClick={handleClick}
        sx={{ px: 4, py: 1.5, fontSize: '1.1rem', borderRadius: 2, textTransform: 'none' }}
      >
        Demonstração Pública
      </Button>

      <Suspense>
        <QRCodeModal
          title='Demonstração do Open Gateway'
          description='Clique no link abaixo para iniciar a demonstração.'
          open={open}
          handleClose={() => setOpen(false)}
          qrCodeUrl={qrCodeUrl}
          url={demoUrl}
        />
      </Suspense>
    </>
  );
}
