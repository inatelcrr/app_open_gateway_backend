
import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "crypto";
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AuthorizationCodeTransactionService, AuthorizationCodeQRCodeTransaction, AuthorizationCodeTransaction } from '../../../../infra_cdk/mobile_app/layers/authorization_code'
import { Logger } from "@aws-lambda-powertools/logger";
import { extractUserId } from "../services/extract-user-id";
import { escapeHtml, jsStringLiteral } from '../../../../infra_cdk/mobile_app/services/html-escape';
import { isValidE164 } from '../../../../infra_cdk/mobile_app/services/phone-number-validation';
import { CarrierLookupService } from '../../../../infra_cdk/mobile_app/layers/carrier_lookup';
import { BlockageType, ThrottlingService } from '../../../../infra_cdk/alarms/layers/throttling_layer/throttling-layer';
import { ThrottlingApiResponse } from '../../../src/interfaces/throttling-api-response';
import { getCorsHeadersForLambda } from "../services/cors-headers";

const logger = new Logger({ serviceName: 'AssociateNumber' });

const throttlingService = new ThrottlingService(process.env.USER_THROTTLE_TABLE_NAME!, process.env.THROTTLE_EVENTS_QUEUE_URL!);

interface AssociateNumberRequest {
  phoneNumber: string;
  authorizationCodeFlow: string;
}

class AssociateNumberHandler {
  private authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
  );

  private carrierLookupService = CarrierLookupService.create()

  private readonly s3Client = new S3Client({});

  private async createProcessedTemplate(transactionId: string, phoneNumber: string, mobileCarrier: string, authorizationCodeFlow: string, clientId: string, baseUrl: string, redirectUrl: string): Promise<string> {
    const bucketName = process.env.BUCKET_NAME!;
    const templateKey = "templates/index.html";
    const processedKey = `processed/${transactionId}.html`;

    try {
      const templateResponse = await this.s3Client.send(new GetObjectCommand({
        Bucket: bucketName,
        Key: templateKey
      }));

      const htmlTemplate = await templateResponse.Body?.transformToString();
      if (!htmlTemplate) {throw new Error("Template not found...");}

      const processedHtml = htmlTemplate
        // HTML text contexts: escape HTML entities.
        .replace(/{{TRANSACTION_ID}}/g, escapeHtml(transactionId))
        .replace(/{{PHONE_NUMBER}}/g, escapeHtml(phoneNumber))
        .replace(/{{MOBILE_CARRIER}}/g, escapeHtml(mobileCarrier))
        // JavaScript literal contexts: serialize with JSON.stringify (jsStringLiteral).
        .replace(/{{JS_TRANSACTION_ID}}/g, jsStringLiteral(transactionId))
        .replace(/{{JS_PHONE_NUMBER}}/g, jsStringLiteral(phoneNumber))
        .replace(/{{JS_AUTHORIZATION_CODE_FLOW}}/g, jsStringLiteral(authorizationCodeFlow))
        .replace(/{{JS_OPEN_GATEWAY_CLIENT_ID}}/g, jsStringLiteral(clientId))
        .replace(/{{JS_OPEN_GATEWAY_BASE_URL}}/g, jsStringLiteral(baseUrl))
        .replace(/{{JS_OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI}}/g, jsStringLiteral(redirectUrl));

      await this.s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: processedKey,
        Body: processedHtml,
        ContentType: "text/html",
        Metadata: {
          transactionId,
          createdAt: new Date().toISOString()
        }
      }));

      const signedUrl = await getSignedUrl(
        this.s3Client,
        new GetObjectCommand({
          Bucket: bucketName,
          Key: processedKey
        }),
        { expiresIn: 300 } // 5 minutos
      );

      return signedUrl;
    } catch (error) {
      logger.error(`Error creating processed template: ${error}`);
      throw error;
    }
  }

  async handle(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);

    const serverError: APIGatewayProxyResult = {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify("Internal Server error"),
    };

    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: ""
      };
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

    try {
      if (event.httpMethod === 'POST') {
        const userId = extractUserId(event);
        const body: AssociateNumberRequest = JSON.parse(event.body!);

        // R08/F-04: validate user-controlled inputs on the server before they are used or
        // injected into the generated page. These fields are fully attacker-controlled here.
        if (!body.phoneNumber || !isValidE164(body.phoneNumber)) {
          return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ message: "Invalid phone number" })
          }
        }
        const allowedFlows = ['PHONE_NUMBER_ASSOCIATION', 'PHONE_NUMBER_VERIFICATION'];
        if (!allowedFlows.includes(body.authorizationCodeFlow)) {
          return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ message: "Invalid authorization code flow" })
          }
        }

        const transactionId = randomUUID();

        const carrierLookupResponse = await this.carrierLookupService.searchCarrierInfo({
          phoneNumber: body.phoneNumber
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
        const mobileCarrier = carrierLookupResponse.Carrier
        const clientId = process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!;
        const baseUrl = process.env.OPEN_GATEWAY_VIVO_BASE_URL!;
        const redirectUrl = process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!;

        const s3SignedUrl = await this.createProcessedTemplate(transactionId, body.phoneNumber, mobileCarrier, body.authorizationCodeFlow, clientId, baseUrl, redirectUrl);

        const shortUrl = `https://${event.requestContext.apiId}.execute-api.${process.env.AWS_REGION!}.amazonaws.com/${event.requestContext.stage}/qrcode/${transactionId}`;

        await this.createTransaction(transactionId, userId, body.phoneNumber, mobileCarrier, shortUrl, s3SignedUrl);

        return {
          statusCode: 200,
          headers: corsHeaders,
          body: JSON.stringify({
            message: `Associando o número ${body.phoneNumber} ao usuário ${userId}`,
            url: shortUrl,
            transactionId: transactionId,
            clientId: clientId,
            baseUrl: baseUrl,
            redirectUrl: redirectUrl
          }),
        };
      }

      return {
        statusCode: 405,
        headers: corsHeaders,
        body: JSON.stringify({ error: "Method not allowed" })
      };
    } catch (error) {
      logger.error(`AssociateNumber error: ${error}`);
      return serverError;
    }
  }

  private async createTransaction(transactionId: string, userId: string, phoneNumber: string, mobileCarrier: string, qrCodeUrl: string, s3Url: string): Promise<string> {
    const expiresInSeconds = 300; // 5 minutos
    const ttl = Math.floor(Date.now() / 1000) + expiresInSeconds;

    try {
      const transaction: AuthorizationCodeQRCodeTransaction = {
        id: transactionId,
        userId: userId,
        phoneNumber: phoneNumber,
        mobileCarrier: mobileCarrier,
        qrCodeUrl: qrCodeUrl,
        s3Url: s3Url,
        expiresInSeconds: expiresInSeconds,
        ttl: ttl,
        createdAt: new Date().toISOString()
      };

      this.authorizationCodeService.createQRCodeTransaction(transaction)

      const authorizationCodeTransaction: AuthorizationCodeTransaction = {
        id: transactionId,
        phoneNumber: phoneNumber,
        mobileCarrier: mobileCarrier,
        expiresInSeconds: expiresInSeconds,
        userId: userId,
        deviceType: "WEB",
        flowType: "PHONE_NUMBER_ASSOCIATION",
        ttl: ttl
      };

      await this.authorizationCodeService.createTransaction(authorizationCodeTransaction)

      return transactionId;

    } catch (error) {
      logger.error(`Failed to create transaction: ${error}`);
      throw new Error(`Failed to create transaction: ${error}`);
    }
  }
}

const associateNumberHandler = new AssociateNumberHandler();

export const handler: APIGatewayProxyHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  return associateNumberHandler.handle(event);
};