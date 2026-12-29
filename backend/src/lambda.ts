import type { APIGatewayProxyEventV2, Context } from 'aws-lambda';
import serverless from 'serverless-http';
import { createApp } from './app';
import { connectDatabase } from './config/db';

/**
 * AWS Lambda entry point. It runs the same Express app as server.ts, just without listen().
 * Everything at module level is created once per container and reused across requests.
 */
const handle = serverless(createApp());

export async function handler(event: APIGatewayProxyEventV2, context: Context) {
  // Keep the database socket open between requests instead of waiting for it to close.
  context.callbackWaitsForEmptyEventLoop = false;
  await connectDatabase();
  return handle(event, context);
}
