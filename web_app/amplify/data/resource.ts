import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { openGatewayLogsConsumerHandler } from '../functions/open-gateway-logs-consumer/resource';
import { phoneNumberAssociationHandler } from '../functions/phone-number-association-consumer/resource';

import { kycMatcherHandler } from '../functions/kyc-matcher/resource';
import { accountDeletionHandler } from '../functions/account-deletion/resource';
import { encryptUserCompleteRegistration } from '../functions/encryption/user-complete-registration/resource';
import { deviceLocationVerificationHandler } from '../functions/device-location-verification/resource';

const schema = a.schema({
  AssociatedDevices: a
    .model({
      owner: a.string().required().authorization((allow) => [allow.owner().to(['read'])]),
      phoneNumber: a.string().required(),
      mobileCarrier: a.string().required().default("UNKNOWN"),
      transactionId: a.string().required(),
      associatedAt: a.datetime().required(),
      isSimSwap: a.boolean().required(),
      simSwap: a.datetime(),
      isDeviceSwap: a.boolean().required(),
      deviceSwap: a.datetime(),
      numberVerification: a.boolean().required(),
      isRestricted: a.boolean().required(),
    })
    .identifier(['owner', 'phoneNumber'])
    .secondaryIndexes((index) => [index('phoneNumber')])
    .authorization((allow) => [
      allow.owner(),
    ]),

  OpenGatewayLogs: a
    .customType({ 
      type: a.enum(['SIM_SWAP', 'SIM_SWAP_CHECK', 'NUMBER_VERIFICATION', 'KYC_MATCH', 'DEVICE_ROAMING_STATUS', 'SMS_2FA', 'TENURE', 'DEVICE_SWAP', 'DEVICE_SWAP_CHECK', 
    'SCAM_SIGNAL', 'AGE_VERIFICATION', 'MOST_FREQUENT_LOCATION', 'TELCO_INDEX', 'DEVICE_CONNECTIVITY_STATUS', 'DEVICE_LOCATION_CHECK', 'SMS_2FA_SEND', 'SMS_2FA_VALIDATE',
    'TRANSACTION_NOT_FOUND', 'NUMBER_VERIFICATION_FAILED', 'SIM_SWAP_FAILED', 'TOO_MANY_REQUESTS', 'OPEN_GATEWAY_PIX_TRANSACTION_NOT_FOUND', 'SCAM_SIGNAL_INBOUND_FAILED', 
    'SCAM_SIGNAL_OUTBOUND_FAILED', 'MOBILE_CARRIER_NOT_SUPPORTED', 'SCAM_SIGNAL_FAILED', 'DEVICE_ROAMING_STATUS_ON', 'DEVICE_ROAMING_STATUS_FAILED', 
    'NUMBER_VERIFICATION_OPERATION_FAILED', 'TELCO_INDEX_FAILED', 'TELCO_INDEX_OPERATION_FAILED', 'CARRIER_LOOKUP_FAILED', 'SIM_SWAP_OPERATION_FAILED', 
    'SCAM_SIGNAL_INBOUND_RECIPIENT_FAILED', 'SCAM_SIGNAL_OUTBOUND_RECIPIENT_FAILED', 'SIM_SWAP_RECIPIENT_FAILED', 'DEVICE_ROAMING_STATUS_RECIPIENT_ON', 
    'SMS_2FA_SEND_CODE_OPERATION_FAILED', 'SMS_2FA_FAILED', 'SMS_2FA_SEND_FAILED', 'SMS_2FA_VALIDATE_FAILED', 'SMS_2FA_VALIDATE_CODE_OPERATION_FAILED', 'VALIDATE_RECIPIENT_DATA', 
    'OPEN_GATEWAY_PIX_TRANSACTION_ERROR', 'SCAM_SIGNAL_RECIPIENT', 'DEVICE_ROAMING_STATUS_RECIPIENT', 'SIM_SWAP_RECIPIENT', 'DEVICE_SWAP_RECIPIENT', 'DEVICE_SWAP_RECIPIENT_FAILED', 
    'DEVICE_SWAP_FAILED', 'DEVICE_SWAP_OPERATION_FAILED', 'DEVICE_SWAP_CHECK_RECIPIENT', 'SIM_SWAP_CHECK_RECIPIENT', 'OTHER']),
      timestamp: a.datetime().required(),
      cost: a.float().required(),
      numberVerificationData: a
        .customType({
          isValid: a.boolean().required(),
        }),
      simSwapData: a
        .customType({
          latestChange: a.datetime(),
        }),
      simSwapCheckData: a
        .customType({
          swapped: a.boolean().required()
        }),
      deviceSwapData: a
        .customType({
          latestChange: a.datetime(),
        }),
      deviceSwapCheckData: a
        .customType({
          swapped: a.boolean().required()
        }),
      kycData: a
        .customType({
          isIdDocumentValid: a.boolean(),
          nameMatchScore: a.integer(),
        }),
      deviceLocationCheckData: a
        .customType({
          verificationResult: a.boolean().required(),
          lastLocationTime: a.datetime(),
        }),
      mostFrequentLocationData: a
        .customType({
          isValid: a.boolean().required(),
          score: a.integer().required(),
        }),
      sms2faData: a
        .customType({
          isValid: a.boolean().required(),
          authenticationId: a.string().required(),
        }),
      tenureData: a
        .customType({
          isValid: a.boolean().required(),
          contractType: a.string().required(),
        }),
      deviceRoamingStatusData: a
        .customType({
          isValid: a.boolean().required(),
          roaming: a.boolean().required(),
          countryCode: a.integer().required(),
        }),
      ageVerificationData: a
        .customType({
          isValid: a.boolean().required(),
          ageCheck: a.boolean().required(),
        }),
      scamSignalData: a
        .customType({
          callInProgress: a.boolean().required(),
          inboundCall: a.boolean(),
          callDuration: a.integer(),
          callStartTime: a.integer(),
        }),
      telcoIndexData: a
        .customType({
          scoringValue: a.integer()
        }),
    }),

  Operations: a
    .model({
      owner: a.string().required().authorization((allow) => [allow.owner().to(['read'])]),
      phoneNumber: a.string().required(),
      mobileCarrier: a.string().required(),
      createdAt: a.datetime().required(),
      transactionId: a.string().required(),
      operationType: a.enum(['SIGNIN', 'SIGNUP', 'SIGNIN_CD', 'SIGNUP_CD', 'PHONE_NUMBER_VERIFICATION', 'PHONE_NUMBER_ASSOCIATION', 'KYC_MATCH', 'DEMO1', 'DEVICE_LOCATION_VERIFICATION', 'PIX_TRANSFER', 'RIDE_SHARING', 'OTHER']),
      status: a.enum(['SUCCEED', 'RESTRICTED', 'FAILED']),
      totalCost: a.float().required(),
      openGatewayLogs: a.ref('OpenGatewayLogs').required().array().required(),
    })
    .identifier(['phoneNumber', 'createdAt'])
    .secondaryIndexes((index) => [
      index('phoneNumber').sortKeys(['createdAt']),
    ])
    .authorization((allow) => [
      allow.ownerDefinedIn("owner"),
    ]),

  OpenGatewayTempFailureReasonsEvents: a
    .customType({
      reason: a.enum(['NUMBER_VERIFICATION_FAILED', 'SIM_SWAP_FAILED', 'DEVICE_SWAP_FAILED', 'PHONE_NUMBER_BELONGS_TO_ANOTHER_USER', 'KYC_MATCH_FAILED']),
    }),

  OpenGatewayTempEvents: a
    .model({
      owner: a.string().required().authorization((allow) => [allow.owner().to(['read'])]),
      phoneNumber: a.string().required(),
      createdAt: a.datetime().required(),
      transactionId: a.string().required(),
      operationType: a.enum(['SIGNIN', 'SIGNUP', 'SIGNIN_CD', 'SIGNUP_CD', 'PHONE_NUMBER_VERIFICATION', 'PHONE_NUMBER_ASSOCIATION', 'KYC_MATCH', 'DEMO1', 'PIX_TRANSFER', 'RIDE_SHARING', 'OTHER']),
      status: a.enum(['PHONE_NUMBER_ASSOCIATION_SUCCEED', 'PHONE_NUMBER_ASSOCIATION_RESTRICTED', 'PHONE_NUMBER_ASSOCIATION_FAILED', 'PHONE_NUMBER_VERIFICATION_SUCCEED', 'PHONE_NUMBER_VERIFICATION_RESTRICTED', 'PHONE_NUMBER_VERIFICATION_FAILED', 'KYC_MATCH_SUCCEED', 'KYC_MATCH_FAILED']),
      failures: a.ref('OpenGatewayTempFailureReasonsEvents').required().array().required(),
      ttl: a.integer(),
    })
    .identifier(['owner', 'createdAt'])
    .secondaryIndexes((index) => [
      index('transactionId'),
    ])
    .authorization((allow) => [
      allow.owner(),
    ]),

  KycMatchData: a
    .customType({
      content: a.string().required(),
      match: a.boolean().required(),
      matchScore: a.integer().required(),
      isApproved: a.boolean().required(), // Se o Score está acima do definido para o campo
      isChecked: a.boolean().required(), // Se a informação foi verificada no Open Gateway
      isAvailable: a.boolean().required(), // Se a informação está disponível no Open Gateway (se o campo foi preenchido)
    }),

  UserCompleteRegistration: a
    .model({
      owner: a.string().required().authorization((allow) => [allow.owner().to(['read'])]),
      phoneNumber: a.string(),
      encryptedData: a.string(),
      idDocument: a.ref('KycMatchData'),
      name: a.ref('KycMatchData'),
      givenName: a.ref('KycMatchData'),
      address: a.ref('KycMatchData'),
      streetName: a.ref('KycMatchData'),
      streetNumber: a.ref('KycMatchData'),
      postalCode: a.ref('KycMatchData'),
      region: a.ref('KycMatchData'),
      locality: a.ref('KycMatchData'),
      country: a.ref('KycMatchData'),
      email: a.ref('KycMatchData'),
      birthdate: a.ref('KycMatchData'),
      gender: a.ref('KycMatchData'),
      houseNumberExtension: a.ref('KycMatchData'),
      familyName: a.ref('KycMatchData'),
      nameKanaHankaku: a.ref('KycMatchData'),
      nameKanaZenkaku: a.ref('KycMatchData'),
      middleNames: a.ref('KycMatchData'),
      familyNameAtBirth: a.ref('KycMatchData'),
    })
    .authorization((allow) => [
      allow.owner(),
    ]),

  UserCompleteRegistrationCustomType: a.customType({
    id: a.string().required(),
    owner: a.string().required(),
    phoneNumber: a.string().required(),
    idDocument: a.ref('KycMatchData'),
    name: a.ref('KycMatchData'),
    givenName: a.ref('KycMatchData'),
    address: a.ref('KycMatchData'),
    streetName: a.ref('KycMatchData'),
    streetNumber: a.ref('KycMatchData'),
    postalCode: a.ref('KycMatchData'),
    region: a.ref('KycMatchData'),
    locality: a.ref('KycMatchData'),
    country: a.ref('KycMatchData'),
    email: a.ref('KycMatchData'),
    birthdate: a.ref('KycMatchData'),
    gender: a.ref('KycMatchData'),
    houseNumberExtension: a.ref('KycMatchData'),
    familyName: a.ref('KycMatchData'),
    nameKanaHankaku: a.ref('KycMatchData'),
    nameKanaZenkaku: a.ref('KycMatchData'),
    middleNames: a.ref('KycMatchData'),
    familyNameAtBirth: a.ref('KycMatchData'),
    createdAt: a.string(),
    updatedAt: a.string()
  }),

  UserCompleteRegistrationInput: a.customType({
    id: a.string(),
    owner: a.string().required(),
    phoneNumber: a.string().required(),
    idDocument: a.ref('KycMatchData'),
    name: a.ref('KycMatchData'),
    givenName: a.ref('KycMatchData'),
    address: a.ref('KycMatchData'),
    streetName: a.ref('KycMatchData'),
    streetNumber: a.ref('KycMatchData'),
    postalCode: a.ref('KycMatchData'),
    region: a.ref('KycMatchData'),
    locality: a.ref('KycMatchData'),
    country: a.ref('KycMatchData'),
    email: a.ref('KycMatchData'),
    birthdate: a.ref('KycMatchData'),
    gender: a.ref('KycMatchData'),
    houseNumberExtension: a.ref('KycMatchData'),
    familyName: a.ref('KycMatchData'),
    nameKanaHankaku: a.ref('KycMatchData'),
    nameKanaZenkaku: a.ref('KycMatchData'),
    middleNames: a.ref('KycMatchData'),
    familyNameAtBirth: a.ref('KycMatchData'),
  }),

  PaginatedUserCompleteRegistration: a.customType({
    items: a.ref('UserCompleteRegistrationCustomType').array(),
    nextToken: a.string(),
  }),

  createUserCompleteRegistrationResolver: a.mutation()
    .arguments({ input: a.ref('UserCompleteRegistrationInput') })
    .returns(a.ref('UserCompleteRegistrationCustomType'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  updateUserCompleteRegistrationResolver: a.mutation()
    .arguments({ input: a.ref('UserCompleteRegistrationInput') })
    .returns(a.ref('UserCompleteRegistrationCustomType'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  deleteUserCompleteRegistrationResolver: a.mutation()
    .arguments({ id: a.id().required() })
    .returns(a.ref('UserCompleteRegistrationCustomType'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  getUserCompleteRegistrationResolver: a.query()
    .arguments({ id: a.id().required() })
    .returns(a.ref('UserCompleteRegistrationCustomType'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  listUserCompleteRegistrationResolvers: a.query()
    .arguments({ limit: a.integer(), nextToken: a.string() })
    .returns(a.ref('PaginatedUserCompleteRegistration'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  onCreateUserCompleteRegistrationCustom: a.subscription()
    .for(a.ref('createUserCompleteRegistrationResolver'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  onUpdateUserCompleteRegistrationCustom: a.subscription()
    .for(a.ref('updateUserCompleteRegistrationResolver'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),

  onDeleteUserCompleteRegistrationCustom: a.subscription()
    .for(a.ref('deleteUserCompleteRegistrationResolver'))
    .handler(a.handler.function(encryptUserCompleteRegistration))
    .authorization(allow => [allow.authenticated()]),
})
  .authorization((allow) => [
    allow.resource(openGatewayLogsConsumerHandler),
    allow.resource(phoneNumberAssociationHandler),
    allow.resource(kycMatcherHandler),
    allow.resource(accountDeletionHandler),
    allow.resource(encryptUserCompleteRegistration),
    allow.resource(deviceLocationVerificationHandler),
  ])


export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  }
});