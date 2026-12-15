import { CarrierLookupService } from "../../../../infra_cdk/mobile_app/layers/carrier_lookup/carrier-lookup";
import { Logger } from "@aws-lambda-powertools/logger";
import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { BlockageType, ThrottlingService } from '../../../../infra_cdk/alarms/layers/throttling_layer/throttling-layer';
import { ThrottlingApiResponse } from '../../../src/interfaces/throttling-api-response';
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'CarrierLookupServiceHandler'

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

interface CarrierLookupRequest {
    phoneNumber: string;
}

class CarrierLookupHandler {    
    async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult>{ 
        const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

        try {
            if (event.httpMethod === 'OPTIONS') {
                return { statusCode: 200, headers: corsHeaders, body: "" };
            }

            const userId = event.requestContext.authorizer?.claims?.sub;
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

            if (!event.body) {
                return {
                    statusCode: 400,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Body é obrigatório..." })
                };
            }

            const dataBody: CarrierLookupRequest = JSON.parse(event.body!);

            if (!dataBody.phoneNumber) {
                return {
                    statusCode: 400,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Phone number é obrigatório" })
                };
            }
           
            const carrierLookupService = CarrierLookupService.create();

            const response = await carrierLookupService.searchCarrierInfo({ phoneNumber: dataBody.phoneNumber });

            if (!response) {
                return {
                    statusCode: 404,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Informações do número não encontradas" })
                };
            }
            
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({
                    E164PhoneNumber: response.E164PhoneNumber,
                    DialingCountryCode: response.DialingCountryCode,
                    IsoCountryCode: response.IsoCountryCode,
                    Carrier: response.Carrier,
                    PhoneNumberType: response?.PhoneNumberType,
                    Country: response?.Country,
                    MCC: response?.MCC,
                    MNC: response?.MNC
                })
            };            
        } catch (error) {
            logger.error(`CarrierLookupService error: ${error}`);

            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ error: "Internal Server Error" }),
            };
        }
    }
}

const carrierLookupHandler = new CarrierLookupHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return carrierLookupHandler.handle(event);
};