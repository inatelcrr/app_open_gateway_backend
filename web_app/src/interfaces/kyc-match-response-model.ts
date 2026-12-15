interface ValidationResult {
  content: string;
  match: boolean;
  matchScore: number;
  isApproved: boolean;
  isChecked: boolean;
  isAvailable: boolean;
}

export interface KYCMatchResponse {
  message: string;
  userId: string;
  validationResults: {
    phoneNumber: string;
    name: ValidationResult;
    birthdate: ValidationResult;
    idDocument: ValidationResult;
    email: ValidationResult;
    gender: ValidationResult;
    country: ValidationResult;
    region: ValidationResult;
    locality: ValidationResult;
    postalCode: ValidationResult;
    streetName: ValidationResult;
    streetNumber: ValidationResult;
    houseNumberExtension: ValidationResult;
    address?: ValidationResult;
    saveRegister: boolean;
  };
}