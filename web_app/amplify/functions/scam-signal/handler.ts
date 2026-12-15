import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'ScamSignalHandler'

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

class ScamSignalHandler {
    async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
        const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
        try {
            if (event.httpMethod === 'OPTIONS') {
                return { statusCode: 200, headers: corsHeaders, body: "" };
            }

            // TODO: Criar lamda layer e adicionar aqui para a verificação
            return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        message: "Scam signal processed",
                        roaming: true
                    })
                };

        } catch (error) {
            logger.error(`ScamSignal error: ${error}`);

            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ error: "Internal Server Error..." }),
            };
        }
    }
}

const scamSignalHandler = new ScamSignalHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return scamSignalHandler.handle(event);
};