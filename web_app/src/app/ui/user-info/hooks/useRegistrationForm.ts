import { useState, useEffect } from 'react';
import { KYCMatchRequest } from '@/interfaces/kyc-match-model';

export interface FormData {
  userName?: string;
  dateOfBirth?: string;
  document?: string;
  gender?: string;
  email?: string;
  city?: string;
  postalCode?: string;
  street?: string;
  state?: string;
  number?: string;
  complement?: string;
  country?: string;
}

export const useRegistrationForm = (kycMatch?: KYCMatchRequest | null) => {
  const [formData, setFormData] = useState<FormData>({
    userName: '',
    dateOfBirth: '',
    document: '',
    gender: '',
    email: '',
    city: '',
    postalCode: '',
    street: '',
    state: '',
    number: '',
    complement: '',
    country: '',
  });

  useEffect(() => {
    if (kycMatch) {
      const newFormData = {
        userName: kycMatch?.name?.content || '',
        dateOfBirth: kycMatch?.birthdate?.content || '',
        document: kycMatch?.idDocument?.content || '',
        gender: kycMatch?.gender?.content || '',
        email: kycMatch?.email?.content || '',
        city: kycMatch?.locality?.content || '',
        postalCode: kycMatch?.postalCode?.content || '',
        street: kycMatch?.streetName?.content || '',
        state: kycMatch?.region?.content || '',
        number: kycMatch?.streetNumber?.content || '',
        complement: kycMatch?.houseNumberExtension?.content || '',
        country: kycMatch?.country?.content || '',
        address: kycMatch?.address?.content || '',
      };
      
      setFormData(prev => {
        const hasChanged = Object.keys(newFormData).some(
          key => prev[key as keyof FormData] !== newFormData[key as keyof FormData]
        );
        return hasChanged ? newFormData : prev;
      });
    }
  }, [kycMatch]);

  const updateField = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return { formData, updateField };
};