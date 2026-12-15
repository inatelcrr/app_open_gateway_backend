import { useState, useEffect } from 'react';

export const useDeviceDetection = () => {
  const [isMobileDevice, setIsMobileDevice] = useState(false);

  useEffect(() => {
    const userAgent = navigator.userAgent.toLowerCase();
    
    // Detecta dispositivos móveis baseado no User Agent
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i;
    setIsMobileDevice(mobileRegex.test(userAgent));
  }, []);

  return { isMobileDevice };
};