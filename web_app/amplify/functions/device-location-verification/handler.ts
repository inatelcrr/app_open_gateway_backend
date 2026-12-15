import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { randomUUID } from 'crypto';
import { CarrierLookupService } from '../../../../infra_cdk/mobile_app/layers/carrier_lookup'
import { OpenGatewayService } from "../../../../infra_cdk/mobile_app/layers/open_gateway/open-gateway";
import { extractUserId } from "../services/extract-user-id";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'DeviceLocationVerificationLambdaHandler';

const logger = new Logger({ serviceName: 'DeviceLOcationVerification' });


const openGatewayService = OpenGatewayService.create(
  LOGGER_SERVICE_NAME,
  process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
  process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
  process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
  process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
)

interface ueId {
    msisdn: string;
}

interface DeviceLocationVerificationRequest {
    ueId: ueId;
    latitude: number;
    longitude: number;
    accuracy: number;
}

class DeviceLocationVerificationHandler {
  private carrierLookupService = CarrierLookupService.create()

  async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    
    if (event.httpMethod === 'OPTIONS') {
      return { statusCode: 200, headers: corsHeaders, body: "" };
    }

    const transactionId = randomUUID();

    try {
        logger.info(`Starting Device Location Verification Handler`);

        const userId = extractUserId(event);
        const dataBody: DeviceLocationVerificationRequest = JSON.parse(event.body!);

        const filteredBody = Object.fromEntries(
            Object.entries(dataBody).filter(([_, value]) => value !== '' && value !== null && value !== undefined)
        ) as DeviceLocationVerificationRequest;

        const carrierLookupResponse = await this.carrierLookupService.searchCarrierInfo({
            phoneNumber: filteredBody.ueId.msisdn
        })

        if (carrierLookupResponse?.Carrier == null) {
            return {
                statusCode: 400,
                headers: corsHeaders,
                body: JSON.stringify({
                    message: "Can't resolve the mobile carrier with this phone number..."
                })
            }
        }

        //Moving to another flow
        // const location = await openGatewayService.deviceLocationVerificationCibaFlow(
        //     'WEB', 'PIX_TRANSFER', transactionId, filteredBody, carrierLookupResponse.Carrier);
        
        return {
            statusCode: 200,
            headers: corsHeaders,
            body: JSON.stringify({
            message: "Localização concluída",
            userId: userId,
            // location: location,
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
}

const deviceLocationVerificationHandler = new DeviceLocationVerificationHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return await deviceLocationVerificationHandler.handle(event);
};