import type { APIGatewayProxyEvent, APIGatewayProxyHandler, APIGatewayProxyResult } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { AuthorizationCodeTransactionService } from "mobile_app/layers/authorization_code/auth-code-transaction";
import { getCorsHeadersForLambda } from "mobile_app/services/cors-headers";
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

const LOGGER_SERVICE_NAME = "CrossDeviceSignIn"

const logger = new Logger({
    serviceName: LOGGER_SERVICE_NAME
});

const authorizationCodeService = AuthorizationCodeTransactionService.create(
    process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
    process.env.AWS_REGION!
);

const ssmClient = new SSMClient({});
let crossDeviceSignInBucketName: string | undefined;
async function getCrossDeviceSignInBucketName(): Promise<string> {
    if (!crossDeviceSignInBucketName) {
        const { Parameter } = await ssmClient.send(
            new GetParameterCommand({ Name: '/xg-open-gateway/ws-cross-device-signin/bucket-name' })
        );
        crossDeviceSignInBucketName = Parameter?.Value;
    }
    return crossDeviceSignInBucketName!;
}

async function isAllowedRedirectUrl(url: string, transactionId: string): Promise<boolean> {
    const bucketName = await getCrossDeviceSignInBucketName();
    return url.startsWith(`https://${bucketName}.s3.${process.env.AWS_REGION!}.amazonaws.com/processed/${transactionId}.html`)
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const corsHeaders = getCorsHeadersForLambda(event.headers?.origin ?? event.headers?.Origin);
    const transactionId = event.pathParameters?.transactionId;
    logger.info('Starting URL lookup...', { transactionId })

    if (!transactionId) {
        logger.error('Missing transactionId parameter.', { transactionId })
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ message: "Transaction ID required" })
        };
    }

    const cdsTransaction = await authorizationCodeService.getAuthorizationCodeCdsTransaction(transactionId);

    if (!cdsTransaction) {
        logger.error('CDS transaction not found', { transactionId })
        return {
            statusCode: 404,
            headers: corsHeaders,
            body: JSON.stringify({ message: "Transaction not found or expired" })
        };
    }

    const isAllowedToRedirect = await isAllowedRedirectUrl(cdsTransaction.longS3Url, transactionId)
    if (isAllowedToRedirect == false) {
        logger.error("Redirect URL does not match allowed S3 bucket domain", { transactionId });
        return {
            statusCode: 403,
            headers: corsHeaders,
            body: JSON.stringify({ message: "Invalid redirect URL" })
        };
    }

    logger.info("Redirecting to S3 URL", { transactionId });
    return {
        statusCode: 302,
        headers: {
            Location: cdsTransaction.longS3Url,
            ...corsHeaders
        },
        body: ""
    };
}