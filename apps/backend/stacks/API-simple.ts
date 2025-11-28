// Deploy Hono app without DynamoDB for now
const api = new sst.aws.ApiGatewayV2('DaydiiAPI', {
  cors: {
    allowCredentials: true,
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowOrigins:
      $app.stage === 'production'
        ? [
            'https://daydii.app',
            'https://www.daydii.app',
            'https://app.daydii.app',
          ]
        : ['http://localhost:3000', 'http://localhost:8081'], // Dev origins
  },
  transform: {
    api: {
      tags: {
        Component: 'API',
        Service: 'APIGateway',
        Frontend: 'ReactNative',
      },
    },
  },
});

// Catch-all route for Hono app
api.route('ANY /{proxy+}', {
  handler: 'src/lambda-minimal.handler',
  timeout: '30 seconds',
  memory: '1024 MB',
  runtime: 'nodejs20.x',
  environment: {
    NODE_ENV: $app.stage === 'production' ? 'production' : 'development',
    STAGE: $app.stage,
    REGION: $app.providers?.aws?.region || 'ap-southeast-1',
    ENABLE_ANALYTICS: 'true',
    ENABLE_REAL_TIME: 'true',
    ENABLE_SLEEP_INTELLIGENCE: 'true',
    ENABLE_SPORTS_COMMUNITY: 'true',
  },
});

export const outputs = {
  apiUrl: api.url,
  region: $app.providers?.aws?.region || 'ap-southeast-1',
  stage: $app.stage,
};
