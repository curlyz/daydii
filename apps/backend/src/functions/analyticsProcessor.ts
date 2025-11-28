/**
 * Analytics Processor Lambda Function
 *
 * Processes habit and user analytics data for insights and reporting
 */

import type { Handler, APIGatewayProxyEvent, Context } from 'aws-lambda';
import { DynamoDBService, Tables } from '../lib/dynamodb.js';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({ region: process.env.AWS_REGION });

export const handler: Handler<APIGatewayProxyEvent> = async (
  event: APIGatewayProxyEvent,
  context: Context,
) => {
  console.log('Analytics Processor started', { event, context });

  try {
    // Process daily analytics aggregation
    const today = new Date().toISOString().split('T')[0];

    // Get all habit completions for today
    const completionsResult = await DynamoDBService.scan(
      Tables.HABIT_COMPLETIONS,
      {
        filterExpression: 'begins_with(completedAt, :today)',
        expressionAttributeValues: {
          ':today': today,
        },
      },
    );

    // Get all active habits
    const habitsResult = await DynamoDBService.scan(Tables.HABITS, {
      filterExpression: '#status = :status',
      expressionAttributeNames: {
        '#status': 'status',
      },
      expressionAttributeValues: {
        ':status': 'active',
      },
    });

    // Calculate analytics
    const analytics = {
      date: today,
      totalCompletions: completionsResult.count,
      totalActiveHabits: habitsResult.count,
      completionsByCategory: {},
      averageMood: 0,
      averageEnergy: 0,
      userEngagement: {
        activeUsers: 0,
        averageCompletionsPerUser: 0,
        topPerformers: [] as { userId: string; completions: number }[],
      },
      trends: {
        dailyGrowth: 0,
        weeklyGrowth: 0,
        monthlyGrowth: 0,
      },
    };

    // Process completions data
    const completions = completionsResult.items as any[];
    const moodScores: number[] = [];
    const energyScores: number[] = [];
    const userCompletions: Record<string, number> = {};

    completions.forEach(completion => {
      // Track mood and energy
      if (completion.mood) moodScores.push(completion.mood);
      if (completion.energy) energyScores.push(completion.energy);

      // Track user engagement
      userCompletions[completion.userId] =
        (userCompletions[completion.userId] || 0) + 1;
    });

    // Calculate averages
    analytics.averageMood =
      moodScores.length > 0
        ? moodScores.reduce((a, b) => a + b, 0) / moodScores.length
        : 0;

    analytics.averageEnergy =
      energyScores.length > 0
        ? energyScores.reduce((a, b) => a + b, 0) / energyScores.length
        : 0;

    analytics.userEngagement = {
      activeUsers: Object.keys(userCompletions).length,
      averageCompletionsPerUser:
        Object.keys(userCompletions).length > 0
          ? Object.values(userCompletions).reduce((a, b) => a + b, 0) /
            Object.keys(userCompletions).length
          : 0,
      topPerformers: Object.entries(userCompletions)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([userId, count]) => ({ userId, completions: count })),
    };

    // Store analytics in S3
    const analyticsKey = `analytics/daily/${today}.json`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.ANALYTICS_DATA_BUCKET,
        Key: analyticsKey,
        Body: JSON.stringify(analytics, null, 2),
        ContentType: 'application/json',
      }),
    );

    console.log('Analytics processed successfully', {
      date: today,
      completions: analytics.totalCompletions,
      activeHabits: analytics.totalActiveHabits,
      activeUsers: analytics.userEngagement.activeUsers,
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Analytics processed successfully',
        data: {
          date: today,
          completions: analytics.totalCompletions,
          activeHabits: analytics.totalActiveHabits,
          activeUsers: analytics.userEngagement.activeUsers,
        },
      }),
    };
  } catch (error) {
    console.error('Analytics processing failed:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: 'Analytics processing failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};
