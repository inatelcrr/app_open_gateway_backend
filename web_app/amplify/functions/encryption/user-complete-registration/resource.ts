import { defineFunction } from '@aws-amplify/backend';

export const encryptUserCompleteRegistration = defineFunction({
  name: 'encrypt-user-complete-registration',
  entry: './handler.ts',
  runtime: 20,
  resourceGroupName: 'data',
});