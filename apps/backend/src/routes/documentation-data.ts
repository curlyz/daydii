/**
 * API Documentation Data - Static documentation structure
 * Extracted for better maintainability and reduced function complexity
 */

export const API_DOCUMENTATION = {
  title: 'Daydii Rise API Documentation',
  version: '1.0.0',
  description: 'Enterprise-grade wellness platform API with /rise prefix',
  baseUrl: '/rise/api',
  authentication: {
    type: 'Bearer Token (JWT)',
    header: 'Authorization: Bearer <token>',
    endpoints: {
      login: 'POST /rise/api/users/login',
      register: 'POST /rise/api/users/register',
      refresh: 'POST /rise/api/users/refresh',
    },
  },
  modules: {
    userManagement: {
      title: 'User Management',
      description: 'Complete user lifecycle and profile management',
      endpoints: [
        {
          method: 'POST',
          path: '/users/register',
          description: 'Register new user with advanced onboarding',
          auth: false,
          schema: {
            body: {
              email: 'string (required)',
              password: 'string (required, min 8 chars)',
              name: 'string (required)',
              timezone: 'string (optional)',
              preferences: 'object (optional)',
            },
          },
          example: {
            request: {
              email: 'user@example.com',
              password: 'securepassword123',
              name: 'John Doe',
              timezone: 'America/New_York',
            },
            response: {
              success: true,
              data: {
                user: {
                  id: 'user_123',
                  email: 'user@example.com',
                  name: 'John Doe',
                },
                token: 'jwt_token_here',
              },
            },
          },
        },
        // Additional user endpoints would go here
      ],
    },
    sleepIntelligence: {
      title: 'Sleep Intelligence',
      description: 'Advanced sleep tracking and AI-powered insights',
      endpoints: [
        {
          method: 'GET',
          path: '/sleep/profile',
          description: 'Get comprehensive sleep profile with AI insights',
          auth: true,
          schema: {
            response: {
              profile: 'SleepProfile object',
              recommendations: 'array of AI recommendations',
              metadata: 'object with analysis details',
            },
          },
        },
        // Additional sleep endpoints would go here
      ],
    },
    // Additional modules would be added here as needed
  },
  schemas: {
    User: {
      id: 'string (UUID)',
      email: 'string',
      name: 'string',
      timezone: 'string',
      preferences: 'UserPreferences object',
      createdAt: 'ISO timestamp',
      updatedAt: 'ISO timestamp',
    },
    SleepProfile: {
      id: 'string (UUID)',
      userId: 'string (UUID)',
      sleepDurationGoal: 'number (hours)',
      avgSleepOnset: 'number (minutes)',
      sleepDebt: 'number (hours)',
      learningData: 'SleepLearningData object',
      preferences: 'SleepPreferences object',
    },
    // Additional schemas would be defined here
  },
  errorCodes: {
    400: 'Bad Request - Invalid input data',
    401: 'Unauthorized - Invalid or missing authentication',
    403: 'Forbidden - Insufficient permissions',
    404: 'Not Found - Resource does not exist',
    409: 'Conflict - Resource already exists',
    422: 'Unprocessable Entity - Validation failed',
    429: 'Too Many Requests - Rate limit exceeded',
    500: 'Internal Server Error - Server-side error',
    503: 'Service Unavailable - Maintenance mode',
  },
  rateLimits: {
    general: '100 requests per minute',
    auth: '5 requests per minute',
    uploads: '10 requests per minute',
  },
  testing: {
    baseUrl: 'https://api.daydii.com/rise/api',
    authHeader: 'Authorization: Bearer YOUR_TOKEN_HERE',
    contentType: 'application/json',
    examples: {
      curl: {
        register: `curl -X POST https://api.daydii.com/rise/api/users/register \\
  -H "Content-Type: application/json" \\
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'`,
        getSleepProfile: `curl -X GET https://api.daydii.com/rise/api/sleep/profile \\
  -H "Authorization: Bearer YOUR_TOKEN_HERE"`,
      },
    },
  },
} as const;

export const OPENAPI_SPEC = {
  openapi: '3.0.0',
  info: {
    title: API_DOCUMENTATION.title,
    version: API_DOCUMENTATION.version,
    description: API_DOCUMENTATION.description,
  },
  servers: [
    {
      url: 'https://api.daydii.com/rise/api',
      description: 'Production server',
    },
    {
      url: 'http://localhost:3000/rise/api',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
} as const;
