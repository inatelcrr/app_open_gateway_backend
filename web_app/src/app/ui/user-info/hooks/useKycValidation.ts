import { KycMatchData, KYCMatchRequest } from '@/interfaces/kyc-match-model';
import { FormData } from './useRegistrationForm';

export const useKycValidation = (kycMatch?: KYCMatchRequest | null) => {
  const extractValueAndStatus = (kycData?: KycMatchData | null) => {
    const content = kycData?.content ?? '';
    const isApproved = kycData?.isApproved ?? false;
    const match = kycData?.match ?? false;
    const matchScore = kycData?.matchScore ?? 0;
    
    return { content, isApproved, match, matchScore };
  };

  const getFieldStatus = (kycData?: KycMatchData | null) => {
    if (!kycMatch || !kycData) {return { isValid: null, message: '' };}

    const { match, matchScore, isApproved } = extractValueAndStatus(kycData);
    
    if (isApproved) {
        return { isValid: true, message: 'Campo aprovado pelo KYC.' };
    }
    
    if (matchScore > 0 && matchScore < 100) {
        return { isValid: false, message: `Campo válido com ${matchScore}% de similaridade.` };
    }
    
    if (!match && matchScore === 0) {
        return { isValid: false, message: 'Campo não atende aos critérios.' };
    }
    
    if (matchScore === 100) {
        return { isValid: true, message: 'Correspondência perfeita. Aguardando aprovação.' };
    }
    
    return { isValid: null, message: '' };
  };

  const getFieldValidation = (fieldKey: keyof FormData) => {
    if (!kycMatch) {return { isValid: null, message: '' };}
    
    const kycFieldMap: Record<keyof FormData, keyof KYCMatchRequest> = {
        userName: 'name',
        dateOfBirth: 'birthdate',
        document: 'idDocument',
        gender: 'gender',
        email: 'email',
        city: 'locality',
        postalCode: 'postalCode',
        street: 'streetName',
        state: 'region',
        number: 'streetNumber',
        complement: 'houseNumberExtension',
        country: 'country'
    };
    
    const kycKey = kycFieldMap[fieldKey];
    const kycData = kycMatch[kycKey] as KycMatchData | null | undefined;
    
    return getFieldStatus(kycData);
  };

  const getBorderColor = (status: { isValid: boolean | null, message: string }) => {
    if (status.isValid === true) {return 'green';}
    if (status.isValid === false) {return 'red';}
    return undefined;
  };

  return { getFieldValidation, getBorderColor };
};