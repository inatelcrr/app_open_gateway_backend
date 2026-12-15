export const getMessageTranslate = (status: string | null) => {
    switch (status) {
        // OpenGatewayTempEvents status
        case 'PHONE_NUMBER_ASSOCIATION_SUCCEED':
            return 'Associação de número realizada com sucesso!';
        case 'PHONE_NUMBER_ASSOCIATION_RESTRICTED':
            return 'Associação de número realizada com restrições.';
        case 'PHONE_NUMBER_ASSOCIATION_FAILED':
            return 'Falha na associação de número.';
        case 'PHONE_NUMBER_VERIFICATION_SUCCEED':
            return 'Verificação de número realizada com sucesso!';
        case 'PHONE_NUMBER_VERIFICATION_RESTRICTED':
            return 'Verificação de número realizada com restrições.';
        case 'PHONE_NUMBER_VERIFICATION_FAILED':
            return 'Falha na verificação de número.';
        case 'KYC_MATCH_SUCCEED': 
            return 'Validação de cadastro realizada com sucesso';
        case 'KYC_MATCH_FAILED':
            return 'Falha na validação de cadastro';
      
        // failures Open Gateway Temp Failure Reasons Events
        case 'NUMBER_VERIFICATION_FAILED':
            return 'Falha na verificação de número no Open Gateway.';
        case 'SIM_SWAP_FAILED':
            return 'Falha na troca do cartão SIM no Open Gateway.';
        case 'DEVICE_SWAP_FAILED':
            return 'Falha na troca de dispositivo no Open Gateway.';
        case 'PHONE_NUMBER_BELONGS_TO_ANOTHER_USER':
            return 'Número de telefone já associado a outro usuário.';
        case 'KYC_MATCH_FAILED':
            return 'Falha na validação de cadastro';

        // operation type
        case 'SIGNIN':
            return 'Sign in';
        case 'SIGNUP':
            return 'Sign up';
        case 'PHONE_NUMBER_VERIFICATION':
            return 'Verificação de Número';
        case 'PHONE_NUMBER_ASSOCIATION':
            return 'Associação de Número';
        case 'KYC_MATCH':
            return 'Validação de cadastro';
        case 'DEMO1':
            return 'Demonstração';
        case 'SIGNIN_CD': 
            return 'Cross-device sign in';
        case 'SIGNUP_CD':
            return 'Sign Up com Dispositivo';
        case 'PIX_TRANSFER':
            return "Simulação de transferência PIX";
        case 'RIDE_SHARING':
            return "Simulação de carona compartilhada";
        case 'OTHER':
            return 'Operação desconhecida';
        
        //Types
        case 'DEVICE_SWAP':
            return 'Troca de Dispositivo';
        case 'SIM_SWAP':
            return 'Troca de Cartão SIM';
        case 'NUMBER_VERIFICATION':
            return 'Verificação de Número';
        case 'KYC_MATCH':
            return 'Validação de dados do usuário';
        case 'SCAM_SIGNAL':
            return 'Verifica se o usuário está em uma ligação telefônica';
        case 'TENURE':
            return 'Contrato com a Operadora';
        case 'TELCO_INDEX':
            return 'Score de crédito do usuário';
        case 'SMS_2FA':
            return 'Envio ou confirmação de código via SMS';
        case 'MOST_FREQUENT_LOCATION':
            return 'Localização mais frequente';
        case 'DEVICE_ROAMING_STATUS':
            return 'Verifica se o dispositivo do usuário está em outro país';
        case 'DEVICE_LOCATION_CHECK':
            return 'Valida a localização do dispositivo móvel do usuário';
        case 'DEVICE_CONNECTIVITY_STATUS':
            return 'Verificação de Conectividade';
        case 'AGE_VERIFICATION':
            return 'Verificação de Idade';
        case 'SIM_SWAP_CHECK':
            return 'Verificação de troca do cartão SIM';
        case 'SIM_SWAP_CHECK_RECIPIENT':
            return 'Verificação de troca do cartão SIM do destinatário';
        case 'DEVICE_SWAP_CHECK':
            return 'Verificação de troca de dispositivo';
        case 'DEVICE_SWAP_CHECK_RECIPIENT':
            return 'Verificação de troca de dispositivo do destinatário';
        case 'DEVICE_ROAMING_STATUS_RECIPIENT':
            return 'Verifica se o dispositivo do destinatário está em outro país';
        case 'SCAM_SIGNAL_RECIPIENT':
            return 'Verifica se o destinatário está em uma ligação telefônica';
        case 'SIM_SWAP_RECIPIENT':
            return 'Troca do cartão SIM do destinatário';
        case 'DEVICE_SWAP_RECIPIENT':
            return 'Troca de dispositivo do destinatário';
        case 'SMS_2FA_SEND': 
            return 'Envio de código OTP via SMS';
        case 'SMS_2FA_VALIDATE':
            return 'Validação do código OTP via SMS';
        

        // Operations status
        case 'SUCCEED':
            return 'SUCESSO';
        case 'RESTRICTED':
            return 'RESTRITO';
        case 'FAILED':
            return 'FALHA';

        // Mensagens de validação do KYC Match
        case 'KYC_MATCH_VALIDATION_FAILED':
            return 'Falha na validação de Cadastro';
        case 'KYC_MATCH_VALIDATION_SUCCEED':
            return 'Validação de cadastro realizada com sucesso!';
        case 'KYC_MATCH_VALIDATION':
            return 'As informações atuais, incluindo o cadastro do número de telefone, serão sobrescritas. Deseja continuar?'

        case 'ACCOUNT_DELETION_MESSAGE':
            return 'Tem certeza que deseja excluir sua conta? Esta ação é irreversível.';
        case 'ACCOUNT_DELETION_SUCCESS':
            return 'Sua conta foi excluída com sucesso.';
        case 'ACCOUNT_DELETION_FAILURE':
            return 'Houve um problema ao tentar excluir sua conta. Por favor, tente novamente mais tarde.';

        // Mensagens para o Throttling
        case 'THROTTLING_TEMPORARY':
            return 'Seu usuário foi bloqueado temporariamente devido a solicitações consecutivas em um curto período de tempo. Tente novamente mais tarde.';
        case 'THROTTLING_PERMANENT':
            return 'Seu usuário foi bloqueado permanentemente devido a bloqueios consecutivos.';
        case 'THROTTLING_UNKNOWN':
            return 'O sistema está recebendo muitas requisições. Tente novamente mais tarde.';

        default:
            return 'Status desconhecido';
    }
}