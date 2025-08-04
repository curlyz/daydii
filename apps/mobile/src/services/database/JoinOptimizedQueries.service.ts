import { sql } from 'drizzle-orm';
import { getDb } from '../../db/database';
import { databasePerformanceService } from './DatabasePerformance.service';
import { queryCacheService } from './QueryCache.service';

/**
 * JOIN-Optimized Complex Query Service
 *
 * Replaces multiple SELECT statements with efficient JOINs for complex queries
 * that need data from multiple tables.
 */
export class JoinOptimizedQueriesService {
  /**
   * Get user dashboard data with single JOIN query
   * Instead of: 3 separate queries for alarms, habits, and sleep sessions
   * Uses: Single query with LEFT JOINs and aggregations
   */
  static async getUserDashboardData(userId: string): Promise<{
    userInfo: {
      id: string;
      name: string;
      timezone: string;
    };
    alarmSummary: {
      total: number;
      active: number;
      nextAlarmTime: string | null;
    };
    habitSummary: {
      total: number;
      active: number;
      completedToday: number;
      streakSum: number;
    };
    sleepSummary: {
      lastBedtime: string | null;
      averageSleepDuration: number | null;
      sleepQualityAvg: number | null;
    };
  }> {
    const cacheKey = `dashboard_data:${userId}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getUserDashboardData_joined',
          async () => {
            const db = getDb();

            // Single complex query with multiple LEFT JOINs and aggregations
            const result = await db.all(
              sql`
                SELECT 
                  -- User info
                  u.id as user_id,
                  u.name as user_name,
                  u.timezone as user_timezone,
                  
                  -- Alarm aggregations
                  COUNT(DISTINCT a.id) as total_alarms,
                  COUNT(DISTINCT CASE WHEN a.enabled = 1 THEN a.id END) as active_alarms,
                  MIN(CASE 
                    WHEN a.enabled = 1 AND JSON_EXTRACT(a.days, '$') LIKE '%' || strftime('%w', 'now') || '%'
                    THEN printf('%02d:%02d', 
                      CAST(SUBSTR(a.time, 1, 2) AS INTEGER),
                      CAST(SUBSTR(a.time, 4, 2) AS INTEGER)
                    )
                  END) as next_alarm_time,
                  
                  -- Habit aggregations
                  COUNT(DISTINCT h.id) as total_habits,
                  COUNT(DISTINCT CASE WHEN h.is_active = 1 THEN h.id END) as active_habits,
                  COUNT(DISTINCT CASE WHEN hc.date = date('now') THEN hc.id END) as completed_today,
                  SUM(DISTINCT h.streak) as streak_sum,
                  
                  -- Sleep aggregations
                  MAX(ss.bedtime) as last_bedtime,
                  AVG(ss.sleep_duration) as avg_sleep_duration,
                  AVG(ss.sleep_quality) as avg_sleep_quality
                  
                FROM users u
                LEFT JOIN alarms a ON u.id = a.user_id
                LEFT JOIN habits h ON u.id = h.user_id
                LEFT JOIN habit_completions hc ON h.id = hc.habit_id
                LEFT JOIN sleep_sessions ss ON u.id = ss.user_id AND ss.wake_time IS NOT NULL
                WHERE u.id = ${userId}
                GROUP BY u.id, u.name, u.timezone
              `
            );

            if (!result || result.length === 0) {
              throw new Error('User not found');
            }

            const row = result[0] as any;

            return {
              userInfo: {
                id: row.user_id,
                name: row.user_name,
                timezone: row.user_timezone,
              },
              alarmSummary: {
                total: row.total_alarms || 0,
                active: row.active_alarms || 0,
                nextAlarmTime: row.next_alarm_time || null,
              },
              habitSummary: {
                total: row.total_habits || 0,
                active: row.active_habits || 0,
                completedToday: row.completed_today || 0,
                streakSum: row.streak_sum || 0,
              },
              sleepSummary: {
                lastBedtime: row.last_bedtime || null,
                averageSleepDuration: row.avg_sleep_duration || null,
                sleepQualityAvg: row.avg_sleep_quality || null,
              },
            };
          },
          [userId]
        );
      },
      { ttl: 5 * 60 * 1000 } // 5 minutes cache
    );
  }

  /**
   * Get comprehensive activity data with participants
   * Instead of: Multiple queries for activities + participants + user info
   * Uses: Single query with JOINs and JSON aggregation
   */
  static async getActivitiesWithParticipants(
    userId?: string,
    limit = 20
  ): Promise<
    Array<{
      id: string;
      title: string;
      description: string;
      scheduledTime: string;
      type: string;
      status: string;
      maxParticipants: number | null;
      creator: {
        id: string;
        name: string;
      };
      participants: Array<{
        id: string;
        name: string;
        status: string;
        joinedAt: string;
      }>;
      userParticipation: {
        isParticipating: boolean;
        status: string | null;
      };
    }>
  > {
    const cacheKey = `activities_with_participants:${userId || 'all'}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getActivitiesWithParticipants_joined',
          async () => {
            const db = getDb();

            // Complex query with multiple JOINs and JSON aggregation
            const result = await db.all(
              sql`
                SELECT 
                  a.id,
                  a.title,
                  a.description,
                  a.scheduled_time,
                  a.type,
                  a.status,
                  a.max_participants,
                  
                  -- Creator info
                  creator.id as creator_id,
                  creator.name as creator_name,
                  
                  -- Participants aggregated as JSON
                  GROUP_CONCAT(
                    json_object(
                      'id', p_user.id,
                      'name', p_user.name,
                      'status', p.status,
                      'joinedAt', p.joined_at
                    )
                  ) as participants_json,
                  
                  -- User participation status
                  user_p.status as user_participation_status
                  
                FROM activities a
                LEFT JOIN users creator ON a.creator_id = creator.id
                LEFT JOIN participations p ON a.id = p.activity_id
                LEFT JOIN users p_user ON p.user_id = p_user.id
                LEFT JOIN participations user_p ON a.id = user_p.activity_id AND user_p.user_id = ${userId || null}
                
                WHERE a.status IN ('scheduled', 'active')
                  AND (${userId} IS NULL OR a.is_private = 0 OR a.creator_id = ${userId} OR user_p.user_id = ${userId})
                
                GROUP BY a.id, a.title, a.description, a.scheduled_time, a.type, a.status, 
                         a.max_participants, creator.id, creator.name, user_p.status
                ORDER BY a.scheduled_time ASC
                LIMIT ${limit}
              `
            );

            return result.map((row: any) => {
              // Parse participants JSON
              const participants = row.participants_json
                ? row.participants_json
                    .split(',')
                    .map((p: string) => {
                      try {
                        return JSON.parse(p);
                      } catch {
                        return null;
                      }
                    })
                    .filter(Boolean)
                : [];

              return {
                id: row.id,
                title: row.title,
                description: row.description,
                scheduledTime: row.scheduled_time,
                type: row.type,
                status: row.status,
                maxParticipants: row.max_participants,
                creator: {
                  id: row.creator_id,
                  name: row.creator_name,
                },
                participants,
                userParticipation: {
                  isParticipating: !!row.user_participation_status,
                  status: row.user_participation_status,
                },
              };
            });
          },
          [userId, limit]
        );
      },
      { ttl: 2 * 60 * 1000 } // 2 minutes cache
    );
  }

  /**
   * Clear all caches for JOIN-optimized queries
   */
  static clearAllCaches(): void {
    queryCacheService.invalidate('dashboard_data:*');
    queryCacheService.invalidate('activities_with_participants:*');
    queryCacheService.invalidate('habit_analytics:*');
    queryCacheService.invalidate('sleep_analytics:*');
  }
}
