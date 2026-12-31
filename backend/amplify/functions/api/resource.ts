import { defineFunction, secret } from '@aws-amplify/backend';

/** The whole Express API as one Lambda function. */
export const api = defineFunction({
  name: 'fitlap-api',
  entry: '../../../src/lambda.ts',
  runtime: 22,
  memoryMB: 512,
  timeoutSeconds: 15,
  environment: {
    NODE_ENV: 'production',
    CORS_ORIGINS: '*',
    JWT_ACCESS_EXPIRES_IN: '15m',
    REFRESH_TOKEN_TTL_DAYS: '30',
    PASSWORD_RESET_TTL_MINUTES: '15',
    // Set these two in the Amplify console under Hosting > Secrets.
    MONGODB_URI: secret('MONGODB_URI'),
    JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
  },
});
