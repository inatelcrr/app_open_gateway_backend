export interface KycMatchData {
    content: string;
    match: boolean;
    matchScore: number;
    isApproved: boolean;
    isChecked: boolean;
    isAvailable: boolean;
}

export interface KYCMatchRequest {
  name?: KycMatchData | null;
  birthdate?: KycMatchData | null;
  gender?: KycMatchData | null;
  idDocument?: KycMatchData | null;
  email?: KycMatchData | null;
  country?: KycMatchData | null;
  region?: KycMatchData | null;
  locality?: KycMatchData | null;
  postalCode?: KycMatchData | null;
  streetName?: KycMatchData | null;
  streetNumber?: KycMatchData | null;
  houseNumberExtension?: KycMatchData | null;
  address?: KycMatchData | null;
  saveRegister: boolean;
}