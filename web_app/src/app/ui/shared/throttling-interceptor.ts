import { getMessageTranslate } from "./message-translate";

export interface ThrottlingResponse {
  blockageType?: 'TEMPORARILY' | 'PERMANENT';
  message: string;
}

export class ThrottlingError extends Error {
  constructor(public response: ThrottlingResponse, public shouldLogout: boolean = false) {
    super(response.message);
    this.name = 'ThrottlingError';
  }
}

export async function handleThrottlingResponse(response: Response): Promise<void> {
  if (response.status === 429) {
    const data = await response.json() as ThrottlingResponse;
    
    if (!data.blockageType) {
      throw new ThrottlingError({
        message: getMessageTranslate('THROTTLING_UNKNOWN')
      });
    }
    
    if (data.blockageType === 'TEMPORARILY') {
      throw new ThrottlingError({
        blockageType: 'TEMPORARILY',
        message: getMessageTranslate('THROTTLING_TEMPORARY')
      }, true);
    }
    
    if (data.blockageType === 'PERMANENT') {
      throw new ThrottlingError({
        blockageType: 'PERMANENT', 
        message: getMessageTranslate('THROTTLING_PERMANENT')
      }, true);
    }
  }
}