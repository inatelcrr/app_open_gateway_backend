'use server'

async function getAuthorizationCodeTransactionId(phoneNumber: string) {
    try {
        const transactionResponse = await fetch(`${process.env.AUTHORIZATION_CODE_API_URL}/authorizationcodetransactions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phoneNumber: phoneNumber,
                deviceType: "WEB",
                flowType: "SIGNIN"
            })
        });

        if (!transactionResponse.ok) {
            console.error("Erro ao criar transação:", transactionResponse.statusText);
            return { success: false };
        }

        const response = await transactionResponse.json();
        const { transactionId, baseUrl, clientId } = response;

        return { success: true, transactionId, baseUrl, clientId };

    } catch (error: unknown) {
        return { success: false, error: (error as Error).message || 'Erro desconhecido na requisição.' };
    }
}

function getScope(flowType: string): string {
    switch (flowType) {
        case 'SIGNUP':
            return 'dpv:FraudPreventionAndDetection#number-verification-verify-read';
        case 'SIGNIN':
            return 'dpv:FraudPreventionAndDetection#number-verification-verify-read';
        case 'KYC_MATCH':
            return 'dpv:FraudPreventionAndDetection#kyc-match:match';
        case 'DEVICE_STATUS_ROAMING':
            return 'dpv:FraudPreventionAndDetection#device-status-roaming-read';
        case 'AGE_VERIFICATION':
            return 'dpv:FraudPreventionAndDetection#kyc-age-verification:verify';
        case 'TELCO_INDEX':
            return 'dpv:CustomerSolvencyMonitoring#customer-insights';
        case 'SCAM_SIGNAL':
            return 'dpv:FraudPreventionAndDetection#scam-signal';
        case 'DEVICE_LOCATION_VERIFICATION':
            return 'dpv:FraudPreventionAndDetection#location-verification';
        default:
            return 'dpv:FraudPreventionAndDetection#number-verification-verify-read';
    }
}
