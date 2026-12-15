"use client";

import {
  Container,
} from "@mui/material";
import CardHistory from "@/app/ui/simulation/card-history";
import TransactionStepPix from "@/app/ui/simulation/transaction-step-pix";
import { useDeviceDetection } from "@/hooks/useDeviceDetection";
import CardApis from "@/app/ui/simulation/steps/card-apis";

export default function Simulation() {
  const { isMobileDevice } = useDeviceDetection();
  
  const notification = "Esta é uma simulação de transferência bancária via PIX, onde as APIs do Open Gateway são utilizadas para validações de segurança adicionais.";
  const introduction = "Em uma situação hipotética, você precisa realizar uma transferência PIX para alguém. ";
  const context = "Por segurança, seu banco utiliza as APIs do Open Gateway para validar algumas informações. ";
  const condition = "Com base nos resultados obtidos, a partir das validações feitas com as APIs do Open Gateway, você conseguirá transferir o valor total, parcial ou ser impedido de realizar a transferência, caso haja alguma suspeita de fraude."
  const generalHistory = introduction + context + condition;

  return (

    <main>
        <Container maxWidth="xl" sx={{ py: 4 }}>
    
          <CardHistory notification={notification} generalHistory={generalHistory} showIcon={true} title="Simulação de Transação PIX"/>

          <TransactionStepPix isMobileDevice={isMobileDevice}/>

          <CardApis
            apis={[
              { name: "SIM Swap", url: "/pages/docs/sim-swap", description: "Detecta troca recente do cartão SIM do remetente e do destinatário." },
              { name: "Device Swap", url: "/pages/docs/device-swap", description: "Detecta troca recente de dispositivo do remetente e do destinatário." },
              { name: "Number Verification", url: "/pages/docs/number-verification", description: "Confirma posse do número do remetente." },
              { name: "Scam Signal", url: "/pages/docs/scam-signal", description: "Verifica se o remetente e o destinatário estão sob risco de golpe por ligação telefônica." },
              { name: "Device Roaming Status", url: "/pages/docs/device-roaming-status", description: "Verifica se o remetente e o destinatário estão em outro país." },
              { name: "Telco Index", url: "/pages/docs/telco-index", description: "Verifica o Score de crédito do remetente baseado na operadora." },
              { name: "KYC Match", url: "/pages/docs/know-your-customer-match", description: "Valida identidade do remetente." },
              { name: "SMS 2FA", url: "/pages/docs/sms-2fa", description: "Confirma posse do número do destinatário via código SMS." },
            ]}
          />

      </Container>
    </main>
  );
}
