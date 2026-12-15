import { post } from 'aws-amplify/api';
import { KYCMatchRequest } from '@/interfaces/kyc-match-model';
import { KYCMatchResponse } from '@/interfaces/kyc-match-response-model';
import { handleThrottlingResponse } from '@/app/ui/shared/throttling-interceptor';
import { AmplifyError } from '@/interfaces/amplify-error';

export interface KycServiceResult {
  success: boolean;
  data?: KYCMatchResponse;
  error?: string;
}


function isAmplifyError(error: unknown): error is AmplifyError {
  return error instanceof Error && 'response' in error;
}

export async function verifyUserRegistration(submittedData: KYCMatchRequest): Promise<KycServiceResult> {
  try {
    const requestBody = {
      name: submittedData.name?.content || '',
      birthdate: submittedData.birthdate?.content || '',
      idDocument: submittedData.idDocument?.content || '',
      email: submittedData.email?.content || '',
      gender: submittedData.gender?.content || '',
      country: submittedData.country?.content || '',
      region: submittedData.region?.content || '',
      locality: submittedData.locality?.content || '',
      postalCode: submittedData.postalCode?.content || '',
      streetName: submittedData.streetName?.content || '',
      streetNumber: submittedData.streetNumber?.content || '',
      houseNumberExtension: submittedData.houseNumberExtension?.content || '',
      address: submittedData.address?.content || '',
      saveRegister: submittedData.saveRegister || false,
    };

    const restOperation = post({
      apiName: 'webApi',
      path: '/kyc-match',
      options: {
        headers: {
          'Content-Type': 'application/json'
        },
        body: requestBody
      }
    });
    
    const apiResponse = await restOperation.response;
    
    if (apiResponse.statusCode === 403) {
      const errorData = await apiResponse.body.json() as { message: string };
      return {
        success: false,
        error: errorData.message || 'Operação não permitida para esta operadora'
      };
    }

    if (apiResponse.statusCode === 200) {
      const result = (await apiResponse.body.json()) as unknown as KYCMatchResponse;
      return {
        success: true,
        data: result
      };
    }

    return {
      success: false,
      error: 'Falha na verificação KYC'
    };

  } catch (error: unknown) {
    if (isAmplifyError(error) && error.response) {
      const statusCode = error.response.statusCode;
      
      if (statusCode === 403) {
        try {
          const errorData = await error.response.body.json() as { message: string };
          return {
            success: false,
            error: errorData.message ?? 'Operação não permitida para esta operadora'
          };
        } catch {
          return {
            success: false,
            error: 'Operação não permitida para esta operadora'
          };
        }
      }
      
      if (statusCode === 400) {
        try {
          const errorData = await error.response.body.json() as { message: string };
          return {
            success: false,
            error: errorData.message || 'Erro na requisição'
          };
        } catch {
          return {
            success: false,
            error: 'Erro na requisição'
          };
        }
      }
    }

    const response = (error as AmplifyError).response;

    const isThrottled = response?.statusCode === 429 || 
        (error as Error).message?.includes('TEMPORARILY') ||
        (error as Error).name === 'ThrottlingException';

    if (isThrottled) {
        const status = response?.statusCode || 429;
        const headers = response?.headers || {};
        
        const errorBody = { 
            message: (error as Error).message || "Too Many Requests",
            blockageType: "TEMPORARILY" 
        };

        await handleThrottlingResponse(new Response(JSON.stringify(errorBody), {
            status: status,
            statusText: 'Too Many Requests',
            headers: headers
        }));
    }
    
    throw error;
  }
}