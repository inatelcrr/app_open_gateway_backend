import { SQSEvent, SQSRecord } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource';
import {
  OpenGatewayDeviceSwapData,
  OpenGatewayDeviceSwapCheckData,
  OpenGatewayLog,
  OpenGatewayNumberVerificationData,
  OpenGatewayOperation,
  OpenGatewaySimSwapData,
  OpenGatewaySimSwapCheckData,
  OpenGatewayKycMatchData,
  OpenGatewayMostFrequentLocationData,
  OpenGatewaySms2faData,
  OpenGatewayTenureData,
  OpenGatewayAgeVerificationData,
  OpenGatewayDeviceRoamingStatusData,
  OpenGatewayScamSignalData,
  OpenGatewayTelcoIndexData,
  OpenGatewayDeviceLocationVerificationData
} from '../../../../infra_cdk/mobile_app/layers/open_gateway'

const logger = new Logger({ serviceName: 'OpenGatewayLogsConsumer' });

import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/open-gateway-logs-consumer';
const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(
  env
);


Amplify.configure(resourceConfig, libraryOptions);

const client = generateClient<Schema>({ authMode: 'iam' });

export const handler = async (event: SQSEvent): Promise<void> => {
  for (const record of event.Records) {
    await processMessage(record);
  }
};

async function processMessage(record: SQSRecord): Promise<void> {
  const operation: OpenGatewayOperation = JSON.parse(record.body);

  logger.info('Received the Open Gateway operation...');

  const owner = 'UNKNOWN';

  logger.info('Associated devices queried')

  logger.info('Creating operations list')

  const openGatewayLogs: Schema['OpenGatewayLogs']['type'][] = []
  operation.openGatewayLogs.forEach((log: Partial<OpenGatewayLog>) => {
    const logData: Schema['OpenGatewayLogs']['type'] = {
      cost: log.cost!,
      timestamp: new Date(log.timestamp!).toISOString(),
      type: log.type,
    }

    switch (log.type) {
      case 'NUMBER_VERIFICATION':
        const numberVerificationData = log.data as OpenGatewayNumberVerificationData
        logData.numberVerificationData = {
          isValid: numberVerificationData.isValid,
        }
        break;
      case 'DEVICE_SWAP':
        const deviceSwapData = log.data as OpenGatewayDeviceSwapData
        logData.deviceSwapData = {
          latestChange: deviceSwapData.latestChange ? new Date(deviceSwapData.latestChange).toISOString() : undefined
        }
        break;
      case 'DEVICE_SWAP_CHECK':
        const deviceSwapCheckData = log.data as OpenGatewayDeviceSwapCheckData
        logData.deviceSwapCheckData = {
          swapped: deviceSwapCheckData.swapped,
        }
        break;
      case 'SIM_SWAP':
        const simSwapData = log.data as OpenGatewaySimSwapData
        logData.simSwapData = {
          latestChange: simSwapData.latestChange ? new Date(simSwapData.latestChange).toISOString() : undefined
        }
        break;
      case 'SIM_SWAP_CHECK':
        const simSwapCheckData = log.data as OpenGatewaySimSwapCheckData
        logData.simSwapCheckData = {
          swapped: simSwapCheckData.swapped,
        }
        break;
      case 'KYC_MATCH':
        const kycMatchData = log.data as OpenGatewayKycMatchData
        logData.kycData = {
          isIdDocumentValid: kycMatchData.isIdDocumentValid,
          nameMatchScore: kycMatchData.nameMatchScore
        }
        break;
      case 'MOST_FREQUENT_LOCATION':
        const mostFrequentLocationData = log.data as OpenGatewayMostFrequentLocationData;
        logData.mostFrequentLocationData = {
          isValid: mostFrequentLocationData.isValid,
          score: mostFrequentLocationData.score
        }
        break;
      case 'SMS_2FA_SEND':
      case 'SMS_2FA_VALIDATE':
      case 'SMS_2FA':
        const sms2faData = log.data as OpenGatewaySms2faData;
        logData.sms2faData = {
          isValid: sms2faData.isValid,
          authenticationId: sms2faData.authenticationId
        }
        break;
      
      case 'TENURE':
        const tenureData = log.data as OpenGatewayTenureData;
        logData.tenureData = {
          isValid: tenureData.isValid,
          contractType: tenureData.contractType,
        }
        break;
      case 'DEVICE_ROAMING_STATUS':
        // Device Roaming Status está trabalhando com scopo de connectivity e diverge com a documentação
        const deviceRoamingStatusData = log.data as OpenGatewayDeviceRoamingStatusData;
        logData.deviceRoamingStatusData = {
          isValid: deviceRoamingStatusData.isValid,
          roaming: false, //deviceRoamingStatusData.roaming,
          countryCode: 55 //deviceRoamingStatusData.countryCode
        }
        break;
      case 'AGE_VERIFICATION':
        const ageVerificationData = log.data as OpenGatewayAgeVerificationData;
        logData.ageVerificationData = {
          isValid: ageVerificationData.isValid,
          ageCheck: ageVerificationData.ageCheck,
        }
        break;
      case 'SCAM_SIGNAL':
        const scamSignalData = log.data as OpenGatewayScamSignalData
        logData.scamSignalData = {
          callInProgress: scamSignalData.callInProgress,
          callDuration: scamSignalData.callDuration,
          callStartTime: scamSignalData.callStartTime,
          inboundCall: scamSignalData.inboundCall
        }
        break
      case 'TELCO_INDEX':
        const telcoIndexData = log.data as OpenGatewayTelcoIndexData
        logData.telcoIndexData = {
          scoringValue: telcoIndexData.scoringValue
        }
        break
      case 'DEVICE_LOCATION_CHECK':
        const deviceLocationCheckData = log.data as OpenGatewayDeviceLocationVerificationData
        logData.deviceLocationCheckData = {
          verificationResult: deviceLocationCheckData.verificationResult,
          lastLocationTime: deviceLocationCheckData.lastLocationTime ? new Date(deviceLocationCheckData.lastLocationTime).toISOString() : undefined
        }
        break
      /*      
      case 'DEVICE_CONNECTIVITY_STATUS':
      */
    }
    openGatewayLogs.push(logData)
  })

  logger.info('Operations list created');
  logger.info('Creating Open Gateway Operations through AppSync');

  const creationResponse = await client.models.Operations.create({
    owner: owner,
    phoneNumber: operation.phoneNumber,
    mobileCarrier: operation.mobileCarrier,
    createdAt: new Date(operation.createdAt).toISOString(),
    transactionId: operation.transactionId,
    operationType: operation.operationType,
    status: operation.status,
    totalCost: operation.totalCost,
    openGatewayLogs: openGatewayLogs,
  }, { authMode: 'iam' });

  if (creationResponse.errors) {
    logger.error('Error creating Open Gateway Operations through AppSync', { error: creationResponse.errors });

    return
  } else {
    logger.info('Open Gateway Operations created through AppSync')
  }
}