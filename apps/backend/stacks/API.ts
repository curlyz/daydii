// ==========================================================================
// ENVIRONMENT CONFIGURATION
// ==========================================================================

// JWT Secret for authentication
const jwtSecret = new sst.Secret('JWT_SECRET');

// Database connection secrets
const dbSecret = new sst.Secret('DATABASE_URL');

// Clerk authentication secrets
const clerkPublishableKey = new sst.Secret('CLERK_PUBLISHABLE_KEY');
const clerkSecretKey = new sst.Secret('CLERK_SECRET_KEY');

// RevenueCat secrets for subscriptions
const revenueCatSecrets = {
  ios: new sst.Secret('REVENUECAT_IOS_KEY'),
  android: new sst.Secret('REVENUECAT_ANDROID_KEY'),
  webhook: new sst.Secret('REVENUECAT_WEBHOOK_SECRET'),
};

// PostHog analytics secrets
const postHogSecrets = {
  apiKey: new sst.Secret('POSTHOG_API_KEY'),
  host: new sst.Secret('POSTHOG_HOST'),
};

// ==========================================================================
// DYNAMODB TABLES
// ==========================================================================

// Users table
const usersTable = new sst.aws.Dynamo('Users', {
  fields: {
    id: 'string',
    email: 'string',
    clerkId: 'string',
    createdAt: 'string',
    updatedAt: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    emailIndex: {
      hashKey: 'email',
    },
    clerkIndex: {
      hashKey: 'clerkId',
    },
  },
  ttl: 'ttl',
  transform: {
    table: {
      tags: {
        Component: 'Database',
        DataType: 'UserProfiles',
      },
    },
  },
});

// Habits table
const habitsTable = new sst.aws.Dynamo('Habits', {
  fields: {
    id: 'string',
    userId: 'string',
    name: 'string',
    category: 'string',
    createdAt: 'string',
    updatedAt: 'string',
    status: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    userIndex: {
      hashKey: 'userId',
      rangeKey: 'createdAt',
    },
    categoryIndex: {
      hashKey: 'category',
      rangeKey: 'createdAt',
    },
    statusIndex: {
      hashKey: 'status',
      rangeKey: 'updatedAt',
    },
  },
  ttl: 'ttl',
});

// Habit Completions table
const habitCompletionsTable = new sst.aws.Dynamo('HabitCompletions', {
  fields: {
    id: 'string',
    habitId: 'string',
    userId: 'string',
    completedAt: 'string',
    mood: 'number',
    energy: 'number',
    notes: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    habitIndex: {
      hashKey: 'habitId',
      rangeKey: 'completedAt',
    },
    userIndex: {
      hashKey: 'userId',
      rangeKey: 'completedAt',
    },
  },
  ttl: 'ttl',
});

// Sleep Sessions table
const sleepSessionsTable = new sst.aws.Dynamo('SleepSessions', {
  fields: {
    id: 'string',
    userId: 'string',
    startTime: 'string',
    endTime: 'string',
    quality: 'number',
    duration: 'number',
    createdAt: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    userIndex: {
      hashKey: 'userId',
      rangeKey: 'startTime',
    },
    qualityIndex: {
      hashKey: 'userId',
      rangeKey: 'quality',
    },
  },
  ttl: 'ttl',
});

// Smart Alarms table
const smartAlarmsTable = new sst.aws.Dynamo('SmartAlarms', {
  fields: {
    id: 'string',
    userId: 'string',
    scheduledTime: 'string',
    actualWakeTime: 'string',
    sleepCyclePhase: 'string',
    effectiveness: 'number',
    createdAt: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    userIndex: {
      hashKey: 'userId',
      rangeKey: 'scheduledTime',
    },
    effectivenessIndex: {
      hashKey: 'userId',
      rangeKey: 'effectiveness',
    },
  },
  ttl: 'ttl',
});

// Sports Activities table
const sportsActivitiesTable = new sst.aws.Dynamo('SportsActivities', {
  fields: {
    id: 'string',
    userId: 'string',
    activityType: 'string',
    location: 'string',
    scheduledTime: 'string',
    participants: 'number',
    status: 'string',
    createdAt: 'string',
  },
  primaryKey: 'id',
  globalIndexes: {
    userIndex: {
      hashKey: 'userId',
      rangeKey: 'scheduledTime',
    },
    activityIndex: {
      hashKey: 'activityType',
      rangeKey: 'scheduledTime',
    },
    locationIndex: {
      hashKey: 'location',
      rangeKey: 'scheduledTime',
    },
  },
  ttl: 'ttl',
});

// ==========================================================================
// S3 BUCKETS
// ==========================================================================

// User uploads bucket (profile pictures, habit photos, etc.)
const userUploadsBucket = new sst.aws.Bucket('UserUploads', {
  cors: [
    {
      allowedMethods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedOrigins: ['*'],
      allowedHeaders: ['*'],
      maxAge: '1 day',
    },
  ],
  transform: {
    bucket: {
      tags: {
        Component: 'Storage',
        DataType: 'UserUploads',
        Public: 'true',
      },
    },
  },
});

// Analytics data bucket for data exports and reports
const analyticsDataBucket = new sst.aws.Bucket('AnalyticsData', {
  cors: [
    {
      allowedMethods: ['GET'],
      allowedOrigins: ['*'],
      allowedHeaders: ['*'],
      maxAge: '1 day',
    },
  ],
});

// Backup bucket for data redundancy
const backupBucket = new sst.aws.Bucket('DataBackup');

// ==========================================================================
// LAMBDA FUNCTIONS
// ==========================================================================

// Background job function for analytics processing
const analyticsProcessor = new sst.aws.Function('AnalyticsProcessor', {
  handler: 'src/functions/analyticsProcessor.handler',
  timeout: '5 minutes',
  memory: '1024 MB',
  runtime: 'nodejs20.x',
  environment: {
    HABITS_TABLE: habitsTable.name,
    HABIT_COMPLETIONS_TABLE: habitCompletionsTable.name,
    ANALYTICS_BUCKET: analyticsDataBucket.name,
  },
  link: [habitsTable, habitCompletionsTable, analyticsDataBucket],
  transform: {
    function: {
      tags: {
        Component: 'Compute',
        Service: 'BackgroundJob',
        Purpose: 'Analytics',
      },
    },
  },
});

// Sleep intelligence processor
const sleepProcessor = new sst.aws.Function('SleepProcessor', {
  handler: 'src/functions/sleepProcessor.handler',
  timeout: '2 minutes',
  memory: '512 MB',
  runtime: 'nodejs20.x',
  environment: {
    SLEEP_SESSIONS_TABLE: sleepSessionsTable.name,
    SMART_ALARMS_TABLE: smartAlarmsTable.name,
    USERS_TABLE: usersTable.name,
  },
  link: [sleepSessionsTable, smartAlarmsTable, usersTable],
});

// ==========================================================================
// MAIN API
// ==========================================================================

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
  handler: 'src/lambda.handler',
  timeout: '30 seconds',
  memory: '1024 MB',
  runtime: 'nodejs20.x',
  environment: {
    // DynamoDB Tables
    USERS_TABLE: usersTable.name,
    HABITS_TABLE: habitsTable.name,
    HABIT_COMPLETIONS_TABLE: habitCompletionsTable.name,
    SLEEP_SESSIONS_TABLE: sleepSessionsTable.name,
    SMART_ALARMS_TABLE: smartAlarmsTable.name,
    SPORTS_ACTIVITIES_TABLE: sportsActivitiesTable.name,

    // S3 Buckets
    USER_UPLOADS_BUCKET: userUploadsBucket.name,
    ANALYTICS_DATA_BUCKET: analyticsDataBucket.name,
    BACKUP_BUCKET: backupBucket.name,

    // Environment
    NODE_ENV: $app.stage === 'production' ? 'production' : 'development',
    STAGE: $app.stage,
    REGION: $app.providers?.aws?.region || 'ap-southeast-1',

    // Feature flags
    ENABLE_ANALYTICS: 'true',
    ENABLE_REAL_TIME: 'true',
    ENABLE_SLEEP_INTELLIGENCE: 'true',
    ENABLE_SPORTS_COMMUNITY: 'true',
  },
  link: [
    // Tables
    usersTable,
    habitsTable,
    habitCompletionsTable,
    sleepSessionsTable,
    smartAlarmsTable,
    sportsActivitiesTable,

    // Buckets
    userUploadsBucket,
    analyticsDataBucket,
    backupBucket,

    // Secrets
    jwtSecret,
    dbSecret,
    clerkPublishableKey,
    clerkSecretKey,
    revenueCatSecrets.ios,
    revenueCatSecrets.android,
    revenueCatSecrets.webhook,
    postHogSecrets.apiKey,
    postHogSecrets.host,
  ],
});

export const outputs = {
  apiUrl: api.url,
  region: $app.providers?.aws?.region || 'ap-southeast-1',
  stage: $app.stage,

  // Table names for reference
  usersTable: usersTable.name,
  habitsTable: habitsTable.name,
  habitCompletionsTable: habitCompletionsTable.name,
  sleepSessionsTable: sleepSessionsTable.name,
  smartAlarmsTable: smartAlarmsTable.name,
  sportsActivitiesTable: sportsActivitiesTable.name,

  // Bucket names for reference
  userUploadsBucket: userUploadsBucket.name,
  analyticsDataBucket: analyticsDataBucket.name,
  backupBucket: backupBucket.name,

  // Function ARNs for reference
  analyticsProcessorArn: analyticsProcessor.arn,
  sleepProcessorArn: sleepProcessor.arn,
};
