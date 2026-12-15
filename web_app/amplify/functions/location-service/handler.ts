import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { CarrierLookupService } from "../../../../infra_cdk/mobile_app/layers/carrier_lookup";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const LOGGER_SERVICE_NAME = 'LocationServiceHandler'

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

interface AddressRequest {
  country?: string;
  state?: string;
  city?: string;
  neighborhood?: string;
  postalCode?: string;
  streetName?: string;
  streetNumber?: string;
  houseNumberExtension?: string;
}

class LocationServiceHandler {
    private carrierLookupService = CarrierLookupService.create()

    async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
        const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

        try {
            if (event.httpMethod === 'OPTIONS') {
                return { statusCode: 200, headers: corsHeaders, body: "" };
            }

            if (!event.body) {
                return {
                    statusCode: 400,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Body é obrigatório..." })
                };
            }

            let addressBody: AddressRequest;

            try {
                const parsed = JSON.parse(event.body);
                
                addressBody = typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
            } catch (parseError) {
                return {
                    statusCode: 400,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Body inválido" })
                };
            }

            const addressParts = [
                addressBody.streetName,
                addressBody.streetNumber,
                addressBody.houseNumberExtension,
                addressBody.neighborhood,
                addressBody.city,
                addressBody.state,
                addressBody.postalCode,
                addressBody.country
            ].filter(Boolean);

            if (addressParts.length === 0) {
                return {
                    statusCode: 400,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Pelo menos um campo de endereço deve ser preenchido" })
                };
            }

            const response = await this.carrierLookupService.searchLocation(addressBody);

            if (response && response.ResultItems && response.ResultItems.length > 0) {
                const result = response.ResultItems[0];

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify({
                        latitude: result.Position?.[1],
                        longitude: result.Position?.[0],
                        label: result.Title
                    })
                };
            }

            return {
                statusCode: 404,
                headers: corsHeaders,
                body: JSON.stringify({ message: "Endereço não encontrado" })
            };
        } catch (error) {
            logger.error(`LocationService error: ${error}`);

            return {
                statusCode: 500,
                headers: corsHeaders,
                body: JSON.stringify({ error: "Internal Server Error" }),
            };
        }
    }
}

const locationServiceHandlerHandler = new LocationServiceHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return locationServiceHandlerHandler.handle(event);
};