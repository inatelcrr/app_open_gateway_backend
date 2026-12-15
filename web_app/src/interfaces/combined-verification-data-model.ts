export interface CombinedVerificationData {
  phoneNumber: string;
  timestamp: Date | null;
  isSimSwap: boolean | undefined;
  simSwap: Date | null;
  isDeviceSwap: boolean | undefined;
  deviceSwap: Date | null;
  numberVerification: boolean | undefined;
  deviceLocation: boolean | undefined;
  transactionId: string;
  associatedAt: Date;
  type: string;
  operationType: string;
  cost: number | undefined;
  kycMatch: boolean | undefined | null;
  deviceRoamingStatus: boolean | undefined | null;
  ageVerification: boolean | undefined | null;
  tenure: boolean | undefined | null;
  callInProgress: boolean | undefined | null;
  isRoaming: boolean | undefined | null;
  isScore: boolean | undefined | null;
  sms2faSend: boolean | undefined | null;
  sms2faValidate: boolean | undefined | null;
}