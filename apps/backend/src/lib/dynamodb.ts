/**
 * DynamoDB Client Configuration for Serverless Architecture
 *
 * Replaces Prisma with native DynamoDB operations for better Lambda performance
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  BatchGetCommand,
  BatchWriteCommand,
} from '@aws-sdk/lib-dynamodb';

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
});

export const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: false,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

// Table names from environment
export const Tables = {
  USERS: process.env.USERS_TABLE!,
  HABITS: process.env.HABITS_TABLE!,
  HABIT_COMPLETIONS: process.env.HABIT_COMPLETIONS_TABLE!,
  SLEEP_SESSIONS: process.env.SLEEP_SESSIONS_TABLE!,
  SMART_ALARMS: process.env.SMART_ALARMS_TABLE!,
  SPORTS_ACTIVITIES: process.env.SPORTS_ACTIVITIES_TABLE!,
} as const;

// Utility functions for common DynamoDB operations
export class DynamoDBService {
  static async get<T>(
    tableName: string,
    key: Record<string, any>,
  ): Promise<T | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: tableName,
          Key: key,
        }),
      );
      return (result.Item as T) || null;
    } catch (error) {
      console.error('DynamoDB Get Error:', error);
      throw error;
    }
  }

  static async put<T extends Record<string, any>>(
    tableName: string,
    item: T,
  ): Promise<void> {
    try {
      await docClient.send(
        new PutCommand({
          TableName: tableName,
          Item: item,
        }),
      );
    } catch (error) {
      console.error('DynamoDB Put Error:', error);
      throw error;
    }
  }

  static async update<T>(
    tableName: string,
    key: Record<string, any>,
    updates: Partial<T>,
    conditionExpression?: string,
  ): Promise<T> {
    try {
      const updateExpressions: string[] = [];
      const expressionAttributeNames: Record<string, string> = {};
      const expressionAttributeValues: Record<string, any> = {};

      Object.entries(updates).forEach(([field, value], index) => {
        const attrName = `#attr${index}`;
        const attrValue = `:val${index}`;

        updateExpressions.push(`${attrName} = ${attrValue}`);
        expressionAttributeNames[attrName] = field;
        expressionAttributeValues[attrValue] = value;
      });

      // Always update the updatedAt timestamp
      const timestampAttr = `#updatedAt`;
      const timestampVal = `:updatedAt`;
      updateExpressions.push(`${timestampAttr} = ${timestampVal}`);
      expressionAttributeNames[timestampAttr] = 'updatedAt';
      expressionAttributeValues[timestampVal] = new Date().toISOString();

      const result = await docClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: key,
          UpdateExpression: `SET ${updateExpressions.join(', ')}`,
          ExpressionAttributeNames: expressionAttributeNames,
          ExpressionAttributeValues: expressionAttributeValues,
          ConditionExpression: conditionExpression,
          ReturnValues: 'ALL_NEW',
        }),
      );

      return result.Attributes as T;
    } catch (error) {
      console.error('DynamoDB Update Error:', error);
      throw error;
    }
  }

  static async delete(
    tableName: string,
    key: Record<string, any>,
    conditionExpression?: string,
  ): Promise<void> {
    try {
      await docClient.send(
        new DeleteCommand({
          TableName: tableName,
          Key: key,
          ConditionExpression: conditionExpression,
        }),
      );
    } catch (error) {
      console.error('DynamoDB Delete Error:', error);
      throw error;
    }
  }

  static async query<T>(
    tableName: string,
    options: {
      indexName?: string;
      keyConditionExpression: string;
      expressionAttributeNames?: Record<string, string>;
      expressionAttributeValues?: Record<string, any>;
      filterExpression?: string;
      limit?: number;
      exclusiveStartKey?: Record<string, any>;
      scanIndexForward?: boolean;
    },
  ): Promise<{
    items: T[];
    lastEvaluatedKey?: Record<string, any>;
    count: number;
  }> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: tableName,
          IndexName: options.indexName,
          KeyConditionExpression: options.keyConditionExpression,
          ExpressionAttributeNames: options.expressionAttributeNames,
          ExpressionAttributeValues: options.expressionAttributeValues,
          FilterExpression: options.filterExpression,
          Limit: options.limit,
          ExclusiveStartKey: options.exclusiveStartKey,
          ScanIndexForward: options.scanIndexForward,
        }),
      );

      return {
        items: (result.Items as T[]) || [],
        lastEvaluatedKey: result.LastEvaluatedKey,
        count: result.Count || 0,
      };
    } catch (error) {
      console.error('DynamoDB Query Error:', error);
      throw error;
    }
  }

  static async scan<T>(
    tableName: string,
    options: {
      filterExpression?: string;
      expressionAttributeNames?: Record<string, string>;
      expressionAttributeValues?: Record<string, any>;
      limit?: number;
      exclusiveStartKey?: Record<string, any>;
    } = {},
  ): Promise<{
    items: T[];
    lastEvaluatedKey?: Record<string, any>;
    count: number;
  }> {
    try {
      const result = await docClient.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: options.filterExpression,
          ExpressionAttributeNames: options.expressionAttributeNames,
          ExpressionAttributeValues: options.expressionAttributeValues,
          Limit: options.limit,
          ExclusiveStartKey: options.exclusiveStartKey,
        }),
      );

      return {
        items: (result.Items as T[]) || [],
        lastEvaluatedKey: result.LastEvaluatedKey,
        count: result.Count || 0,
      };
    } catch (error) {
      console.error('DynamoDB Scan Error:', error);
      throw error;
    }
  }

  static async batchGet<T>(
    requests: Array<{
      tableName: string;
      keys: Record<string, any>[];
    }>,
  ): Promise<Record<string, T[]>> {
    try {
      const requestItems: Record<string, any> = {};

      requests.forEach(({ tableName, keys }) => {
        requestItems[tableName] = {
          Keys: keys,
        };
      });

      const result = await docClient.send(
        new BatchGetCommand({
          RequestItems: requestItems,
        }),
      );

      return (result.Responses as Record<string, T[]>) || {};
    } catch (error) {
      console.error('DynamoDB BatchGet Error:', error);
      throw error;
    }
  }

  static async batchWrite(
    requests: Array<{
      tableName: string;
      putRequests?: any[];
      deleteRequests?: Record<string, any>[];
    }>,
  ): Promise<void> {
    try {
      const requestItems: Record<string, any> = {};

      requests.forEach(({ tableName, putRequests, deleteRequests }) => {
        const operations: any[] = [];

        putRequests?.forEach(item => {
          operations.push({ PutRequest: { Item: item } });
        });

        deleteRequests?.forEach(key => {
          operations.push({ DeleteRequest: { Key: key } });
        });

        if (operations.length > 0) {
          requestItems[tableName] = operations;
        }
      });

      await docClient.send(
        new BatchWriteCommand({
          RequestItems: requestItems,
        }),
      );
    } catch (error) {
      console.error('DynamoDB BatchWrite Error:', error);
      throw error;
    }
  }
}

// Type definitions for our DynamoDB entities
export interface DynamoDBUser {
  id: string;
  email: string;
  clerkId: string;
  name?: string;
  authProvider: string;
  profilePictureUrl?: string;
  preferences?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  ttl?: number;
}

export interface DynamoDBHabit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category: string;
  targetCount: number;
  targetFrequency: string;
  difficulty: string;
  color: string;
  icon?: string;
  reminderTime?: string;
  status: 'active' | 'paused' | 'archived';
  currentStreak: number;
  longestStreak: number;
  completionRate: number;
  motivationScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  nextMilestone?: number;
  createdAt: string;
  updatedAt: string;
  ttl?: number;
}

export interface DynamoDBHabitCompletion {
  id: string;
  habitId: string;
  userId: string;
  completedAt: string;
  mood?: number;
  energy?: number;
  notes?: string;
  duration?: number;
  quality?: number;
  createdAt: string;
  ttl?: number;
}

export interface DynamoDBSleepSession {
  id: string;
  userId: string;
  startTime: string;
  endTime: string;
  duration: number;
  quality: number;
  deepSleepDuration?: number;
  remSleepDuration?: number;
  awakenings?: number;
  sleepScore?: number;
  notes?: string;
  createdAt: string;
  ttl?: number;
}

export interface DynamoDBSmartAlarm {
  id: string;
  userId: string;
  scheduledTime: string;
  actualWakeTime?: string;
  sleepCyclePhase?: string;
  effectiveness?: number;
  wasOptimal: boolean;
  snoozeCount?: number;
  wakeUpMood?: number;
  createdAt: string;
  ttl?: number;
}

export interface DynamoDBSportsActivity {
  id: string;
  userId: string;
  activityType: string;
  title: string;
  description?: string;
  location: string;
  latitude?: number;
  longitude?: number;
  scheduledTime: string;
  duration?: number;
  maxParticipants?: number;
  currentParticipants?: number;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  difficulty?: string;
  equipment?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  ttl?: number;
}

export default docClient;
