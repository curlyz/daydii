/**
 * Sleep Intelligence Processor Lambda Function
 *
 * Processes sleep data to generate insights, optimize smart alarms, and predict sleep patterns
 */

import type { Handler, APIGatewayProxyEvent, Context } from 'aws-lambda';
import { DynamoDBService, Tables } from '../lib/dynamodb.js';

export const handler: Handler<APIGatewayProxyEvent> = async (
  event: APIGatewayProxyEvent,
  context: Context,
) => {
  console.log('Sleep Processor started', { event, context });

  try {
    const userId =
      event.pathParameters?.userId ||
      (event.body && JSON.parse(event.body).userId);
    if (!userId) {
      throw new Error('User ID is required');
    }

    // Get recent sleep sessions (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sleepSessionsResult = await DynamoDBService.query(
      Tables.SLEEP_SESSIONS,
      {
        indexName: 'userIndex',
        keyConditionExpression:
          'userId = :userId AND startTime >= :thirtyDaysAgo',
        expressionAttributeValues: {
          ':userId': userId,
          ':thirtyDaysAgo': thirtyDaysAgo.toISOString(),
        },
        scanIndexForward: false, // Get most recent first
      },
    );

    const sleepSessions = sleepSessionsResult.items as any[];

    if (sleepSessions.length === 0) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          message: 'No sleep data found for processing',
          data: { userId, sessionsProcessed: 0 },
        }),
      };
    }

    // Calculate sleep insights
    const insights = calculateSleepInsights(sleepSessions);

    // Generate smart alarm recommendations
    const alarmRecommendations =
      generateSmartAlarmRecommendations(sleepSessions);

    // Update user's sleep profile
    await updateUserSleepProfile(userId, insights, alarmRecommendations);

    console.log('Sleep processing completed', {
      userId,
      sessionsProcessed: sleepSessions.length,
      averageSleepDuration: insights.averageDuration,
      averageQuality: insights.averageQuality,
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Sleep data processed successfully',
        data: {
          userId,
          sessionsProcessed: sleepSessions.length,
          insights,
          alarmRecommendations,
        },
      }),
    };
  } catch (error) {
    console.error('Sleep processing failed:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: 'Sleep processing failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};

function calculateSleepInsights(sleepSessions: any[]) {
  const durations = sleepSessions.map(s => s.duration);
  const qualities = sleepSessions.map(s => s.quality).filter(q => q > 0);
  const bedtimes = sleepSessions.map(
    s =>
      new Date(s.startTime).getHours() +
      new Date(s.startTime).getMinutes() / 60,
  );
  const waketimes = sleepSessions.map(
    s => new Date(s.endTime).getHours() + new Date(s.endTime).getMinutes() / 60,
  );

  return {
    averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
    averageQuality:
      qualities.length > 0
        ? qualities.reduce((a, b) => a + b, 0) / qualities.length
        : 0,
    averageBedtime: bedtimes.reduce((a, b) => a + b, 0) / bedtimes.length,
    averageWaketime: waketimes.reduce((a, b) => a + b, 0) / waketimes.length,
    sleepDebt: Math.max(
      0,
      8 * sleepSessions.length - durations.reduce((a, b) => a + b, 0),
    ),
    consistency: calculateSleepConsistency(bedtimes, waketimes),
    trends: {
      durationTrend: calculateTrend(durations.slice(-14)), // Last 14 days
      qualityTrend: calculateTrend(qualities.slice(-14)),
    },
    recommendations: generateSleepRecommendations(
      durations,
      qualities,
      bedtimes,
      waketimes,
    ),
  };
}

function calculateSleepConsistency(
  bedtimes: number[],
  waketimes: number[],
): number {
  const bedtimeVariance = calculateVariance(bedtimes);
  const waketimeVariance = calculateVariance(waketimes);

  // Lower variance = higher consistency
  // Scale to 0-100, where 100 is perfect consistency
  const maxVariance = 4; // 4 hours variance = 0 consistency
  const consistency = Math.max(
    0,
    100 - ((bedtimeVariance + waketimeVariance) / 2) * (100 / maxVariance),
  );

  return Math.round(consistency);
}

function calculateVariance(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
}

function calculateTrend(
  values: number[],
): 'improving' | 'declining' | 'stable' {
  if (values.length < 7) return 'stable';

  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));

  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const diff = secondAvg - firstAvg;
  const threshold = firstAvg * 0.05; // 5% threshold

  if (diff > threshold) return 'improving';
  if (diff < -threshold) return 'declining';
  return 'stable';
}

function generateSleepRecommendations(
  durations: number[],
  qualities: number[],
  bedtimes: number[],
  _waketimes: number[],
): string[] {
  const recommendations: string[] = [];

  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  const avgQuality =
    qualities.length > 0
      ? qualities.reduce((a, b) => a + b, 0) / qualities.length
      : 0;
  const bedtimeVariance = calculateVariance(bedtimes);

  if (avgDuration < 7) {
    recommendations.push(
      'Try to get at least 7-9 hours of sleep per night for optimal health',
    );
  }

  if (avgQuality < 3 && qualities.length > 0) {
    recommendations.push(
      'Focus on improving sleep quality through better sleep hygiene',
    );
  }

  if (bedtimeVariance > 2) {
    recommendations.push(
      'Try to maintain a consistent bedtime to improve sleep quality',
    );
  }

  const avgBedtime = bedtimes.reduce((a, b) => a + b, 0) / bedtimes.length;
  if (avgBedtime > 24 || avgBedtime < 4) {
    // Very late bedtime
    recommendations.push(
      'Consider moving your bedtime earlier for better sleep quality',
    );
  }

  return recommendations;
}

function generateSmartAlarmRecommendations(sleepSessions: any[]) {
  const waketimes = sleepSessions.map(s => ({
    time:
      new Date(s.endTime).getHours() + new Date(s.endTime).getMinutes() / 60,
    quality: s.quality || 0,
  }));

  // Find optimal wake time windows based on historical data
  const optimalWindows: Array<{
    hour: number;
    quality: number;
    confidence: number;
  }> = [];

  // Group by hour and find patterns
  const hourlyData: Record<number, { qualities: number[]; count: number }> = {};

  waketimes.forEach(({ time, quality }) => {
    const hour = Math.floor(time);
    if (!hourlyData[hour]) {
      hourlyData[hour] = { qualities: [], count: 0 };
    }
    hourlyData[hour].qualities.push(quality);
    hourlyData[hour].count++;
  });

  // Find hours with best average quality and sufficient data
  Object.entries(hourlyData).forEach(([hour, data]) => {
    if (data.count >= 3) {
      // At least 3 data points
      const avgQuality =
        data.qualities.reduce((a, b) => a + b, 0) / data.qualities.length;
      if (avgQuality >= 3.5) {
        // Good quality threshold
        optimalWindows.push({
          hour: parseInt(hour),
          quality: avgQuality,
          confidence: Math.min(data.count / 10, 1), // Confidence based on data points
        });
      }
    }
  });

  return {
    optimalWindows,
    recommendations:
      optimalWindows.length > 0
        ? [
            `Best wake time appears to be around ${optimalWindows[0]!.hour}:00 - ${optimalWindows[0]!.hour + 1}:00`,
          ]
        : [
            'Collect more sleep data to generate personalized wake time recommendations',
          ],
  };
}

async function updateUserSleepProfile(
  userId: string,
  insights: any,
  alarmRecommendations: any,
): Promise<void> {
  // Update user's sleep profile in the users table
  const sleepProfile = {
    insights,
    alarmRecommendations,
    lastUpdated: new Date().toISOString(),
  };

  try {
    await DynamoDBService.update(
      Tables.USERS,
      { id: userId },
      { sleepProfile },
    );
  } catch (error) {
    console.error('Failed to update user sleep profile:', error);
    // Don't throw - this is not critical for the main processing
  }
}
