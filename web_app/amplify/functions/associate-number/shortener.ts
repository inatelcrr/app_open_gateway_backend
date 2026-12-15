import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { AuthorizationCodeTransactionService } from '../../../../infra_cdk/mobile_app/layers/authorization_code'
import { Logger } from "@aws-lambda-powertools/logger";
import { getCorsHeadersForLambda } from "../services/cors-headers";

const logger = new Logger({ serviceName: 'UrlShortener' });

class UrlShortenerHandler {
  private authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
  );
  async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    
    try {
      const transactionId = event.pathParameters?.transactionId;
      
      if (!transactionId) {
        return {
          statusCode: 400,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Transaction ID required..." })
        };
      }

      const transaction = await this.authorizationCodeService.getQRCodeTransaction(transactionId);
      
      if (!transaction) {
        return {
          statusCode: 404,
          headers: corsHeaders,
          body: JSON.stringify({ error: "Transaction not found or expired" })
        };
      }

      logger.info("Redirect to short URL");
      return {
        statusCode: 302,
        headers: {
          Location: transaction.s3Url,
          ...corsHeaders
        },
        body: ""
      };
    } catch (error) {
      logger.error(`Shortener error: ${error}`);
      return {
        statusCode: 500,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Internal server error" })
      };
    }
  }
}

const urlShortenerHandler = new UrlShortenerHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return urlShortenerHandler.handle(event);
};
