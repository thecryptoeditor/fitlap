import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import { HttpApi, HttpMethod, HttpStage } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { api } from './functions/api/resource';

const backend = defineBackend({ api });

const stack = backend.createStack('api-stack');
const integration = new HttpLambdaIntegration('ApiIntegration', backend.api.resources.lambda);

// The Express app handles routing and auth itself, so every path goes to the one function.
const httpApi = new HttpApi(stack, 'HttpApi', {
  apiName: 'fitlap-api',
  createDefaultStage: false,
});
httpApi.addRoutes({ path: '/{proxy+}', methods: [HttpMethod.ANY], integration });

// Throttling at the gateway caps total traffic before it reaches Lambda or Atlas.
new HttpStage(stack, 'DefaultStage', {
  httpApi,
  stageName: '$default',
  autoDeploy: true,
  throttle: { rateLimit: 20, burstLimit: 40 },
});

backend.addOutput({
  custom: {
    apiUrl: httpApi.apiEndpoint,
    apiRegion: Stack.of(httpApi).region,
  },
});
