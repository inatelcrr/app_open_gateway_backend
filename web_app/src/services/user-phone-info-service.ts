// import { get } from 'aws-amplify/api';
// import { handleThrottlingResponse } from '@/app/ui/shared/throttling-interceptor';
// import { AmplifyError } from '@/interfaces/amplify-error';
// import { UserPhoneInfoApiResponse } from '@/interfaces/user-phone-info-api-response';

// export interface UserPhoneInfoResult {
//   success?: boolean;
//   data?: UserPhoneInfoApiResponse;
//   error?: string;
// }

// function isAmplifyError(error: unknown): error is AmplifyError {
//   return error instanceof Error && 'response' in error;
// }

// export async function getUserPhoneInfo(accessToken: string): Promise<UserPhoneInfoResult> {
//   try {
//     const restOperation = get({
//       apiName: 'mobileApi',
//       path: '/userphonesinfo',
//       options: {
//         headers: { 
//           Authorization: `Bearer ${accessToken}`,
//           'Content-Type': 'application/json'
//        },
//       },
//     });

//     const response = await restOperation.response;

//     if (response.statusCode === 200) {
//       const data = (await response.body.json()) as unknown as UserPhoneInfoApiResponse;
//       return { success: true, data };
//     }

//     if (response.statusCode === 404) {
//       return { success: false, error: 'Usuário não encontrado' };
//     }

//     return { success: false, error: 'Erro ao buscar informações do usuário' };
//   } catch (error: unknown) {
//     if (isAmplifyError(error) && error.response) {
//       return { success: false, error: 'Erro ao buscar informações do usuário' };
//     }

//     const response = (error as AmplifyError).response;
//     const isThrottled =
//       response?.statusCode === 429 ||
//       (error as Error).message?.includes('TEMPORARILY') ||
//       (error as Error).name === 'ThrottlingException';

//     if (isThrottled) {
//       await handleThrottlingResponse(
//         new Response(
//           JSON.stringify({ message: (error as Error).message || 'Too Many Requests', blockageType: 'TEMPORARILY' }),
//           { status: response?.statusCode || 429, statusText: 'Too Many Requests', headers: response?.headers || {} }
//         )
//       );
//     }

//     throw error;
//   }
// }
