/**
 * AWS Lambda handler for Hono tRPC API
 *
 * This handler wraps the Hono app for serverless deployment on AWS Lambda
 */

import { handle } from 'hono/aws-lambda';
import app from './index.js';

// Export the Lambda handler
export const handler = handle(app);
