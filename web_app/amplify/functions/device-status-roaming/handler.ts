import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'DeviceStatusRoamingHandler'

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

class DeviceStatusRoamingHandler {
    async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
        const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

        try {
            if (event.httpMethod === 'OPTIONS') {
                return { statusCode: 200, headers: corsHeaders, body: "" };
            }

            // TODO: Criar lamda layer e adicionar aqui para a verificação de status de roaming
            return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Device is roaming",
                        roaming: true
                    })
                };

        } catch (error) {
            logger.error(`DeviceStatusRoaming error: ${error}`);

            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ error: "Internal Server Error..." }),
            };
        }
    }
}

const deviceStatusRoamingHandler = new DeviceStatusRoamingHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return deviceStatusRoamingHandler.handle(event);
};