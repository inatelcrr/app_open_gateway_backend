import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource';
import { Amplify } from 'aws-amplify';
import { randomUUID } from 'crypto';
import { CarrierLookupService } from '../../../../infra_cdk/mobile_app/layers/carrier_lookup';
import { UserPhoneInfoService } from '../../../../infra_cdk/mobile_app/layers/user_phone_info';

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

const LOGGER_SERVICE_NAME = 'KycMatcherLambdaHandler';

const logger = new Logger({ serviceName: 'KYCMatch' });

import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/kyc-matcher';
import { KycMatchOGApiRequest, KycMatchValidationResult, OpenGatewayLog, OpenGatewayService } from "../../../../infra_cdk/mobile_app/layers/open_gateway/open-gateway";
import { extractUserId } from "../services/extract-user-id";
import { BlockageType, ThrottlingService } from '../../../../infra_cdk/alarms/layers/throttling_layer/throttling-layer';
import { ThrottlingApiResponse } from '../../../src/interfaces/throttling-api-response';
import { getCorsHeadersForLambda } from "../services/cors-headers";

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(
  env
);

Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>({ authMode: 'iam' });

const openGatewayService = OpenGatewayService.create(
  LOGGER_SERVICE_NAME,
  process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
  process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
  process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
  process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
)

interface KYCMatchRequest {
  name?: string;
  birthdate?: string;
  idDocument?: string;
  email?: string;
  gender?: string;
  country?: string;
  region?: string;
  locality?: string;
  postalCode?: string;
  streetName?: string;
  streetNumber?: string;
  houseNumberExtension?: string;
  address?: string;
  familyNameAtBirth?: string;
  familyName?: string;
  middleNames?: string;
  nameKanaHankaku?: string;
  nameKanaZenkaku?: string;
  saveRegister: boolean;
}

interface KYCMatchData {
  content: string;
  match: boolean;
  matchScore: number;
  isApproved: boolean;
  isChecked: boolean;
  isAvailable: boolean;
}

interface RegistrationData {
  owner: string;
  phoneNumber: string;
  [key: string]: KYCMatchData | string | null;
}

interface KYCMatchUnfilteredRequest {
  phoneNumber: string;
  name?: string;
  birthdate?: string;
  idDocument?: string;
  email?: string;
  gender?: string;
  country?: string;
  region?: string;
  locality?: string;
  postalCode?: string;
  streetName?: string;
  streetNumber?: string;
  houseNumberExtension?: string;
  address?: string;
  familyNameAtBirth?: string;
  familyName?: string;
  middleNames?: string;
  nameKanaHankaku?: string;
  nameKanaZenkaku?: string;
}

class KYCMatchHandler {
  private carrierLookupService = CarrierLookupService.create();
  private userPhoneInfoService = UserPhoneInfoService.create(
    process.env.USER_INFO_TABLE_NAME!,
    process.env.AWS_REGION!
  );

  async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

    if (event.httpMethod === 'OPTIONS') {
      return { statusCode: 200, headers: corsHeaders, body: "" };
    }

    const userId = extractUserId(event);
    const userPoolId = event.requestContext.authorizer?.claims?.iss?.split('/').pop();

    const blockageType = await throttlingService.checkTokenBucket(userId, userPoolId);

    if (blockageType != BlockageType.NONE) {
        logger.error(`Blockage type: ${blockageType}`)
        const response: ThrottlingApiResponse = {
            blockageType: blockageType,
            message: `Blockage type: ${blockageType}`
        }
        return {
            statusCode: 429,
            headers: corsHeaders,
            body: JSON.stringify(response)
        }
    }

    const transactionId = randomUUID();
    const timestamp = Date.now();

    try {
      logger.info(`Starting KYC Validation`)
      const dataBody: KYCMatchRequest = JSON.parse(event.body!);

      const userInfo = await this.userPhoneInfoService.getUserPhoneInfo(userId);
      
      if (!userInfo?.phoneNumber) {
        return {
          statusCode: 404,
          headers: corsHeaders,
          body: JSON.stringify({
            message: "Número de telefone não encontrado..."
          })
        }
      }

      // Filtrar campos vazios antes de enviar para Open Gateway, campos nulos, indefinidos ou com strings vazias estavam sobrescrevendo
      const unfilteredBody: KYCMatchUnfilteredRequest = {
        phoneNumber: userInfo.phoneNumber,
        name: dataBody.name,
        birthdate: dataBody.birthdate,
        idDocument: dataBody.idDocument,
        email: dataBody.email,
        gender: dataBody.gender,
        country: dataBody.country,
        region: dataBody.region,
        locality: dataBody.locality,
        postalCode: dataBody.postalCode,
        streetName: dataBody.streetName,
        streetNumber: dataBody.streetNumber,
        houseNumberExtension: dataBody.houseNumberExtension,
        address: dataBody.address,
        familyNameAtBirth: dataBody.familyNameAtBirth,
        familyName: dataBody.familyName,
        middleNames: dataBody.middleNames,
        nameKanaHankaku: dataBody.nameKanaHankaku,
        nameKanaZenkaku: dataBody.nameKanaZenkaku
      }

      const filteredBody = Object.fromEntries(
        Object.entries(unfilteredBody).filter(([_, value]) => value !== '' && value !== null && value !== undefined)
      ) as KycMatchOGApiRequest;

      const carrierLookupResponse = await this.carrierLookupService.searchCarrierInfo({
        phoneNumber: userInfo.phoneNumber
      })

      if (carrierLookupResponse?.Carrier == null) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({
            message: "Can't resolve the mobile carrier with this phone number"
          })
        }
      }
      const mobileCarrier = carrierLookupResponse.Carrier;

      const validationResults = await this.performKYCValidation(filteredBody, userId, mobileCarrier);
      logger.info(`KYC Validation completed for user: ${userId}`);

      if (dataBody.saveRegister) {
        await this.saveUserRegistration(userId, userInfo.phoneNumber, dataBody, validationResults);

        logger.info(`User registration saved for user: ${userId}`);
      }

      const status = this.determineStatus(validationResults);

      logger.info('Publishing Open Gateway operation to SQS', { transactionId })
      const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: userInfo.phoneNumber,
        mobileCarrier: mobileCarrier,
        transactionId: transactionId,
        operationType: 'KYC_MATCH',
        status: status,
        openGatewayLogs: [{
          type: 'KYC_MATCH',
          timestamp: timestamp,
          data: {
            isIdDocumentValid: validationResults.idDocument?.match || false,
            nameMatchScore: validationResults.name?.matchScore || 0,
          }
        }] as Partial<OpenGatewayLog>[]
      });
      logger.info(`Operation published for user: ${userId}`, { transactionId });

      logger.info('Writing logs to DynamoDB', { transactionId })
      await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation)
      logger.info('Logs written to DynamoDB', { transactionId })

      return {
        statusCode: 200,
        headers: corsHeaders,
        body: JSON.stringify({
          message: "Validação KYC concluída",
          userId: userId,
          validationResults: validationResults,
        }),
      };
    } catch (error) {
      logger.error(`KYCMatch error: ${error}`);
      return {
        statusCode: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Internal Server Error" }),
      };
    }
  }


  private async performKYCValidation(request: KycMatchOGApiRequest, userId: string, mobileCarrier: string): Promise<KycMatchValidationResult> {
    logger.info(`Performing KYC validation for user: ${userId}`);

    const layerResponse = await openGatewayService.kycMatchCibaFlow("WEB", "KYC_MATCH", request, mobileCarrier);

    return layerResponse;
  }

  private determineStatus(validationResults: KycMatchValidationResult): 'SUCCEED' | 'RESTRICTED' | 'FAILED' {
    const results = Object.values(validationResults).filter(v => v && typeof v === 'object' && 'isApproved' in v);

    if (results.length === 0) {return 'FAILED';}

    const allApproved = results.every(r => r.isApproved);
    const someApproved = results.some(r => r.isApproved);

    if (allApproved) {return 'SUCCEED';}
    if (someApproved) {return 'RESTRICTED';}

    return 'FAILED';
  }

  private async saveUserRegistration(userId: string, phoneNumber: string, userData: KYCMatchRequest, validationResults: KycMatchValidationResult): Promise<void> {
    const registrationData: RegistrationData = {
      owner: userId,
      phoneNumber: phoneNumber,
    };

    const allFields = ['name', 'birthdate', 'idDocument', 'email', 'gender', 'country', 'region', 'locality', 'postalCode', 'streetName', 'streetNumber', 'houseNumberExtension', 'address'];

    allFields.forEach(field => {
      const userDataValue = userData[field as keyof KYCMatchRequest];
      const fieldResult = validationResults[field as keyof KycMatchValidationResult];

      if (!userDataValue || userDataValue === '') {
        registrationData[field] = null;
        return;
      }

      if (fieldResult && typeof fieldResult === 'object' && 'content' in fieldResult && fieldResult.content) {
        registrationData[field] = {
          content: fieldResult.content,
          match: fieldResult.match || false,
          matchScore: fieldResult.matchScore || 0,
          isApproved: fieldResult.isApproved || false,
          isChecked: fieldResult.isChecked || false,
          isAvailable: fieldResult.isAvailable || false
        };
      } else {
        registrationData[field] = null;
      }
    });

    const existingRegistration = await client.models.UserCompleteRegistration.get({ id: userId });
    
    if (existingRegistration.data) {
      const existingId = existingRegistration.data.id;

      await client.mutations.updateUserCompleteRegistrationResolver({
        input: {
          id: existingId,
          ...registrationData
        }
      });

      logger.info(`User registration updated for ${userId}`);
    } else {
      await client.mutations.createUserCompleteRegistrationResolver({input: registrationData});

      logger.info(`User registration created for ${userId}`);
    }
  }
}

const kycMatchHandler = new KYCMatchHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return kycMatchHandler.handle(event);
};