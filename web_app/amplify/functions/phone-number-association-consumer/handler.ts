import { SQSEvent, SQSRecord } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource';
import { OpenGatewayLog, OpenGatewayOperationStatus, OpenGatewayService, DeviceNumberVerificationResponse, SimSwapCheckResponse, DeviceSwapCheckResponse, OpenGatewayNumberVerificationData, OpenGatewaySimSwapCheckData, OpenGatewayDeviceSwapCheckData } from '../../../../infra_cdk/mobile_app/layers/open_gateway'
import { AuthorizationCodeFlow, AuthorizationCodeTransactionService, PhoneNumberAssociationCommand } from '../../../../infra_cdk/mobile_app/layers/authorization_code'

const LOGGER_SERVICE_NAME = 'PhoneNumberAssociationConsumer'

const logger = new Logger({ serviceName: LOGGER_SERVICE_NAME });

import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/open-gateway-logs-consumer';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(
  env
);

Amplify.configure(resourceConfig, libraryOptions);

const amplifyClient = generateClient<Schema>({ authMode: 'iam' });

const openGatewayService = OpenGatewayService.create(
  LOGGER_SERVICE_NAME,
  process.env.OPEN_GATEWAY_AUTHORIZATION_REDIRECT_URI!,
  process.env.OPEN_GATEWAY_VIVO_BASE_URL!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_ID!,
  process.env.OPEN_GATEWAY_VIVO_CLIENT_SECRET!,
  process.env.OPEN_GATEWAY_LOGS_QUEUE_URL!,
  process.env.MOBILE_OPEN_GATEWAY_OPERATIONS_TABLE_NAME!,
)

const authorizationCodeService = AuthorizationCodeTransactionService.create(
  process.env.AUTHORIZATION_CODE_TRANSACTION_TABLE_NAME!,
  process.env.AWS_REGION!
);

export const handler = async (event: SQSEvent): Promise<void> => {
  for (const record of event.Records) {
    await processMessage(record);
  }
};

async function processMessage(record: SQSRecord): Promise<void> {
  const phoneNumberAssociationCommand: PhoneNumberAssociationCommand = JSON.parse(record.body);
  const transactionId = phoneNumberAssociationCommand.transactionId
  const flow = phoneNumberAssociationCommand.flow

  logger.info('Received the phone number association command...', { transactionId });

  //Get the complete authorization code transaction, using the layer
  const authorizationCodeTransaction = await authorizationCodeService.getTransaction(phoneNumberAssociationCommand.transactionId)
  if (!authorizationCodeTransaction) {
    logger.error('The authorization code transaction does not exist');
    return;
  }
  if (!authorizationCodeTransaction.authorizationCode) {
    logger.error('There is no authorization code in the transaction', { transactionId })
    await authorizationCodeService.deleteTransaction(transactionId)
    return
  }
  if (!authorizationCodeTransaction.userId) {
    logger.error('There is no userId in the transaction', { transactionId })
    await authorizationCodeService.deleteTransaction(transactionId)
    return
  }
  const userId = authorizationCodeTransaction.userId
  const phoneNumber = authorizationCodeTransaction.phoneNumber

  //Check if the phone number belongs to another userId
  const associatedDevicesData = (await amplifyClient.models.AssociatedDevices.listAssociatedDevicesByPhoneNumber({
    phoneNumber: phoneNumber
  })).data
  if (associatedDevicesData != null && associatedDevicesData.length > 0 && associatedDevicesData[0].owner != userId) {
    logger.error('The phone number is already associated to another user', { transactionId })
    await amplifyClient.models.OpenGatewayTempEvents.create({
      owner: userId,
      phoneNumber: phoneNumber,
      createdAt: new Date().toISOString(),
      transactionId: transactionId,
      operationType: flow,
      status: convertStatusAndFlowToTempEventStatus('FAILED', flow),
      failures: [{ reason: 'PHONE_NUMBER_BELONGS_TO_ANOTHER_USER' }],
      ttl: ~~(Date.now() / 1000 + 300)
    })
    await authorizationCodeService.deleteTransaction(transactionId)
    return
  } else {
    //Perform the validations agains the Open Gateway, using the layer
    const verificationResults = await Promise.allSettled([
      openGatewayService.numberVerificationFlow("WEB", "PHONE_NUMBER_ASSOCIATION", transactionId, authorizationCodeTransaction.authorizationCode, phoneNumber, authorizationCodeTransaction.mobileCarrier),
      openGatewayService.checkLatestSIMSwapDateFlow("WEB", "PHONE_NUMBER_ASSOCIATION", transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 24),
      openGatewayService.checkLatestDeviceSwapDateFlow("WEB", "PHONE_NUMBER_ASSOCIATION", transactionId, phoneNumber, authorizationCodeTransaction.mobileCarrier, 24)
    ]);
    const numberVerificationResult: DeviceNumberVerificationResponse = (verificationResults[0].status === 'fulfilled'
      ? verificationResults[0].value
      : {
        isVerified: false,
        timestamp: Date.now()
      })
    const simSwapCheckResult: SimSwapCheckResponse = verificationResults[1].status === 'fulfilled'
      ? verificationResults[1].value
      : {
        swapped: true,
        timestamp: Date.now(),
      };
    const deviceSwapCheckResult: DeviceSwapCheckResponse = verificationResults[2].status === 'fulfilled'
      ? verificationResults[2].value
      : {
        swapped: true,
        timestamp: Date.now(),
      };

    const failures: Schema['OpenGatewayTempFailureReasonsEvents']['type'][] = []
    if (verificationResults[0].status === 'rejected') {
      logger.error('Number verification failed', { transactionId, error: verificationResults[0].reason });
      failures.push({ reason: 'NUMBER_VERIFICATION_FAILED' });
    } else if (numberVerificationResult.isVerified === false) {
      failures.push({ reason: 'NUMBER_VERIFICATION_FAILED' })
    }

    if (verificationResults[1].status === 'rejected') {
      logger.error('SIM swap check failed', { transactionId, error: verificationResults[1].reason });
      failures.push({ reason: 'SIM_SWAP_FAILED' });
    } else if (simSwapCheckResult.swapped === true) {
      failures.push({ reason: 'SIM_SWAP_FAILED' })
    }

    if (verificationResults[2].status === 'rejected') {
      logger.error('Device swap check failed', { transactionId, error: verificationResults[2].reason });
      failures.push({ reason: 'DEVICE_SWAP_FAILED' });
    } else if (deviceSwapCheckResult.swapped === true) {
      failures.push({ reason: 'DEVICE_SWAP_FAILED' })
    }

    let status: OpenGatewayOperationStatus = 'FAILED'

    if (numberVerificationResult.isVerified && (simSwapCheckResult.swapped || deviceSwapCheckResult.swapped)) {
      status = 'RESTRICTED'
    } else if (numberVerificationResult.isVerified && !simSwapCheckResult.swapped && !deviceSwapCheckResult.swapped) {
      status = 'SUCCEED'
    }

    if (status === 'SUCCEED' || status === 'RESTRICTED') {
      //Associate the phone number to the userId, using the Amplify client
      if (associatedDevicesData.length > 0 && associatedDevicesData[0].owner === userId) {
        await amplifyClient.models.AssociatedDevices.update({
          owner: userId,
          phoneNumber: phoneNumber,
          mobileCarrier: authorizationCodeTransaction.mobileCarrier,
          transactionId: transactionId,
          isSimSwap: simSwapCheckResult.swapped,
          //simSwap: new Date(simSwapCheckResult.latestSimSwapChange).toISOString(),
          isDeviceSwap: deviceSwapCheckResult.swapped,
          //deviceSwap: new Date(deviceSwapCheckResult.latestDeviceChange).toISOString(),
          numberVerification: numberVerificationResult.isVerified,
          isRestricted: status === 'SUCCEED' ? false : true,
        })
      } else {
        await amplifyClient.models.AssociatedDevices.create({
          owner: userId,
          phoneNumber: phoneNumber,
          mobileCarrier: authorizationCodeTransaction.mobileCarrier,
          transactionId: transactionId,
          associatedAt: new Date().toISOString(),
          isSimSwap: simSwapCheckResult.swapped,
          //simSwap: new Date(simSwapCheckResult.latestSimSwapChange).toISOString(),
          isDeviceSwap: deviceSwapCheckResult.swapped,
          //deviceSwap: new Date(deviceSwapCheckResult.latestDeviceChange).toISOString(),
          numberVerification: numberVerificationResult.isVerified,
          isRestricted: status === 'SUCCEED' ? false : true,
        })
      }

      //Associate the past events to the userId, from this phone number
      const operations = (await amplifyClient.models.Operations.listOperationsByPhoneNumberAndCreatedAt({
        phoneNumber: phoneNumber
      })).data

      operations.forEach(operation => {
        if (operation.owner === 'UNKNOWN') {
          operation.owner = userId
          amplifyClient.models.Operations.update(operation)
        }
      })

      await amplifyClient.models.OpenGatewayTempEvents.create({
        owner: userId,
        phoneNumber: phoneNumber,
        createdAt: new Date().toISOString(),
        transactionId: transactionId,
        operationType: flow,
        status: convertStatusAndFlowToTempEventStatus(status, flow),
        failures: failures,
        ttl: ~~(Date.now() / 1000 + 300)
      })

      //Publish the Open Gateway operations, using the SQS client
      const openGatewayLogs: Partial<OpenGatewayLog>[] = [
        {
          type: 'NUMBER_VERIFICATION',
          timestamp: numberVerificationResult.timestamp,
          data: {
            isValid: numberVerificationResult.isVerified,
          } as OpenGatewayNumberVerificationData
        },
        {
          type: 'SIM_SWAP_CHECK',
          timestamp: simSwapCheckResult.timestamp,
          data: {
            swapped: simSwapCheckResult.swapped
          } as OpenGatewaySimSwapCheckData
        },
        {
          type: 'DEVICE_SWAP_CHECK',
          timestamp: deviceSwapCheckResult.timestamp,
          data: {
            swapped: deviceSwapCheckResult.swapped
          } as OpenGatewayDeviceSwapCheckData
        }
      ]

      logger.info('Publishing Open Gateway operation to SQS', { transactionId })
      const openGatewayOperation = await openGatewayService.publishOpenGatewayOperation({
        phoneNumber: phoneNumber,
        mobileCarrier: authorizationCodeTransaction.mobileCarrier,
        transactionId: transactionId,
        operationType: flow,
        status: status,
        openGatewayLogs: openGatewayLogs
      })
      logger.info('Open Gateway operation published to SQS', { transactionId })

      logger.info('Writing logs to DynamoDB', { transactionId })
      await openGatewayService.writeOpenGatewayLogsToDynamoDB(openGatewayOperation)
      logger.info('Logs written to DynamoDB', { transactionId })
      await authorizationCodeService.deleteTransaction(transactionId)
      return
    } else {
      await amplifyClient.models.OpenGatewayTempEvents.create({
        owner: userId,
        phoneNumber: phoneNumber,
        createdAt: new Date().toISOString(),
        transactionId: transactionId,
        operationType: flow,
        status: convertStatusAndFlowToTempEventStatus(status, flow),
        failures: failures,
        ttl: ~~(Date.now() / 1000 + 300)
      })
      await authorizationCodeService.deleteTransaction(transactionId)
      return
    }
  }
}

function convertStatusAndFlowToTempEventStatus(status: OpenGatewayOperationStatus, flow: AuthorizationCodeFlow): Schema['OpenGatewayTempEvents']['type']['status'] {
  if (status === 'SUCCEED') {
    return flow === 'PHONE_NUMBER_ASSOCIATION' ? 'PHONE_NUMBER_ASSOCIATION_SUCCEED' : 'PHONE_NUMBER_VERIFICATION_SUCCEED'
  } else if (status === 'RESTRICTED') {
    return flow === 'PHONE_NUMBER_ASSOCIATION' ? 'PHONE_NUMBER_ASSOCIATION_RESTRICTED' : 'PHONE_NUMBER_VERIFICATION_RESTRICTED'
  } else {
    return flow === 'PHONE_NUMBER_ASSOCIATION' ? 'PHONE_NUMBER_ASSOCIATION_FAILED' : 'PHONE_NUMBER_VERIFICATION_FAILED'
  }
}