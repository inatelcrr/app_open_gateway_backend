import { CombinedVerificationData } from "./combined-verification-data-model";

export interface Operation {
  phoneNumber: string;
  operationId: string;
  operationType: string;
  status: string;
  totalCost: number;
  createdAt: Date;
  logs: CombinedVerificationData[];
}