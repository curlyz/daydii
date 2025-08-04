# Database Transaction Management System

## Overview

The Daydii mobile app now includes a comprehensive database transaction management system that ensures data consistency, provides automatic retry mechanisms, and monitors transaction performance. This system addresses the critical issue of data inconsistency from partial failures by wrapping all related database operations in atomic transactions.

## Architecture

### Core Components

1. **TransactionManager** (`TransactionManager.ts`)
   - Main transaction orchestrator with retry logic
   - Handles timeout, isolation levels, and error recovery
   - Provides convenience wrapper functions

2. **TransactionMonitor** (`TransactionMonitor.service.ts`)
   - Real-time performance monitoring
   - Alert system for transaction issues
   - Performance metrics and reporting

3. **Updated Database Services**
   - SmartAlarmService - Smart alarm creation and management
   - AlarmService - Traditional alarm operations
   - HabitService - Habit creation with completion tracking
   - SleepDataService - Sleep record management with streak updates

## Key Features

### ✅ Atomic Operations

All related database operations are now wrapped in transactions:

- Sleep profile creation + initial smart alarm scheduling
- Smart alarm updates + sleep debt tracking + notification management
- Habit creation + initial completion tracking setup
- Sleep record saving + streak data updates
- Bulk alarm creation operations

### ✅ Retry Mechanisms

- Automatic retry for transient failures (SQLITE_BUSY, SQLITE_LOCKED)
- Exponential backoff strategy (2^n \* base_delay)
- Configurable retry count and delay
- Smart retry detection (only retries recoverable errors)

### ✅ Comprehensive Error Handling

- Proper rollback on transaction failures
- Detailed error logging and analytics tracking
- Graceful degradation for external service failures (notifications)
- Error classification (retryable vs non-retryable)

### ✅ Performance Monitoring

- Real-time transaction metrics collection
- Alert system for performance issues
- Transaction timeout detection
- Deadlock prevention and cleanup

### ✅ Sync Queue Integration

- Automatic sync queue entries for offline-first architecture
- Transactional sync data creation
- Consistent state between local DB and sync queue

## Usage Patterns

### Basic Transaction

```typescript
import { withTransaction } from '@/db/utils/TransactionManager';

const result = await withTransaction(async tx => {
  // All operations in this block are atomic
  const user = await tx.insert(users).values(userData).returning();
  const profile = await tx
    .insert(profiles)
    .values({ userId: user.id })
    .returning();
  return { user, profile };
}, 'create_user_with_profile');
```

### Transaction with Sync Queue

```typescript
import { withSyncTransaction } from '@/db/utils/TransactionManager';

const alarm = await withSyncTransaction(
  async tx => {
    const newAlarm = await tx.insert(alarms).values(alarmData).returning();
    await tx.insert(notifications).values({ alarmId: newAlarm.id });
    return newAlarm;
  },
  {
    tableName: 'alarms',
    recordId: alarmData.userId,
    action: 'create',
    data: alarmData,
  },
  'create_alarm_with_notification'
);
```

### Batch Operations

```typescript
import { withBatchTransaction } from '@/db/utils/TransactionManager';

const results = await withBatchTransaction(
  [
    tx => tx.insert(alarms).values(alarm1),
    tx => tx.insert(alarms).values(alarm2),
    tx => tx.insert(alarms).values(alarm3),
  ],
  'create_multiple_alarms'
);
```

### Custom Retry Configuration

```typescript
import { withRetryableTransaction } from '@/db/utils/TransactionManager';

const result = await withRetryableTransaction(
  async tx => {
    // Transaction logic
  },
  {
    name: 'critical_operation',
    maxRetries: 5,
    retryDelay: 2000,
    timeout: 60000,
    isolationLevel: 'SERIALIZABLE',
  }
);
```

## Transaction-Aware Service Methods

### SmartAlarmService

- `createSleepProfile()` - Creates profile + schedules initial alarm atomically
- `scheduleNextSmartAlarm()` - Creates alarm + notifications + cancels old ones
- `goingToBed()` - Updates alarm + sleep debt + notification rescheduling
- `recordWakeUpFeedback()` - Updates alarm + learning data + schedules next alarm

### AlarmService

- `createAlarm()` - Creates alarm with sync queue entry
- `updateAlarm()` - Updates alarm with sync tracking
- `deleteAlarm()` - Soft delete with sync tracking
- `createMultipleAlarms()` - Bulk creation in single transaction
- `updateAlarmMetadata()` - Metadata updates with sync tracking

### HabitService

- `createHabit()` - Creates habit + initial completion tracking
- `completeHabit()` - Updates completion + recalculates streaks
- `updateHabit()` - Updates habit with sync queue entry

### SleepDataService

- `saveDailySleepRecord()` - Saves record + updates streak data atomically
- `generateMockData()` - Bulk data generation in transaction

## Monitoring and Alerts

### Performance Metrics

The system tracks:

- Total/successful/failed transaction counts
- Average transaction duration
- Retry frequency
- Active transaction count
- Slowest and most retried transactions

### Alert Types

1. **High Failure Rate** - >20% of recent transactions failing
2. **Slow Performance** - Average duration >5 seconds
3. **Excessive Retries** - Average retries >1 per transaction
4. **Potential Deadlocks** - Transactions running >30 seconds

### Monitoring Usage

```typescript
import { transactionMonitor } from '@/services/database/TransactionMonitor.service';

// Start monitoring (automatically started in app initialization)
transactionMonitor.startMonitoring(30000); // Check every 30 seconds

// Get current metrics
const metrics = transactionMonitor.getMetrics();
console.log(`Success rate: ${transactionMonitor.getSuccessRate()}%`);

// Get performance report
const report = transactionMonitor.getPerformanceReport();

// Cleanup long-running transactions if needed
const cleaned = transactionMonitor.cleanupLongRunningTransactions();
```

## Error Recovery Strategies

### Automatic Recovery

1. **Transient Errors** - Automatic retry with exponential backoff
2. **Timeout Recovery** - Transaction timeout prevention
3. **Deadlock Prevention** - Long-running transaction cleanup
4. **Resource Cleanup** - Proper cleanup on failure

### Manual Recovery

1. **Force Cancel** - `transactionManager.cancelTransaction(id)`
2. **Metrics Reset** - `transactionMonitor.reset()`
3. **Long-Running Cleanup** - `transactionMonitor.cleanupLongRunningTransactions()`

## Best Practices

### ✅ Do's

1. **Use transactions for related operations**

   ```typescript
   // ✅ Good: Atomic user creation
   await withTransaction(async tx => {
     const user = await createUser(tx, userData);
     const profile = await createProfile(tx, user.id);
     const settings = await createSettings(tx, user.id);
   });
   ```

2. **Keep transactions focused and short**

   ```typescript
   // ✅ Good: Focused transaction
   await withTransaction(async tx => {
     await updateAlarmStatus(tx, alarmId, 'dismissed');
     await updateStreakData(tx, userId);
   }, 'record_alarm_dismissal');
   ```

3. **Handle external services gracefully**

   ```typescript
   await withTransaction(async tx => {
     await tx.insert(alarms).values(alarmData);

     // External services don't fail the transaction
     try {
       await scheduleNotification(alarmId);
     } catch (error) {
       console.warn('Notification failed:', error);
     }
   });
   ```

4. **Use meaningful transaction names**
   ```typescript
   // ✅ Good: Descriptive name
   await withTransaction(
     tx => updateUserPreferences(tx),
     'update_user_preferences'
   );
   ```

### ❌ Don'ts

1. **Don't make external API calls in transactions**

   ```typescript
   // ❌ Bad: API call in transaction
   await withTransaction(async tx => {
     await tx.insert(users).values(userData);
     await fetch('/api/external'); // Could timeout
   });
   ```

2. **Don't create overly complex transactions**

   ```typescript
   // ❌ Bad: Too many operations
   await withTransaction(async tx => {
     // 20+ different database operations
   });
   ```

3. **Don't ignore transaction failures**
   ```typescript
   // ❌ Bad: Swallowing errors
   try {
     await withTransaction(criticalOperation);
   } catch (error) {
     // Ignoring error
   }
   ```

## Performance Considerations

### Transaction Isolation

SQLite supports these isolation levels:

- `READ_UNCOMMITTED` - Fastest, but allows dirty reads
- `READ_COMMITTED` - Default, good balance
- `REPEATABLE_READ` - Stronger consistency
- `SERIALIZABLE` - Strongest, but slowest

### Optimization Tips

1. **Batch related operations** - Use single transaction instead of multiple
2. **Keep transactions short** - Minimize lock time
3. **Use appropriate isolation levels** - Don't over-constrain
4. **Monitor performance** - Use built-in monitoring tools

## Integration with Existing Code

The transaction system is designed to integrate seamlessly with existing code:

### Backward Compatibility

All existing database operations continue to work. Services have been updated to use transactions internally while maintaining the same public API.

### Migration Path

1. **Immediate Benefits** - All updated services now use transactions
2. **Gradual Enhancement** - Add transactions to remaining services as needed
3. **Monitoring Integration** - Performance insights available immediately

## Troubleshooting

### Common Issues

1. **Transaction Timeouts**
   - Check for long-running operations
   - Consider breaking into smaller transactions
   - Monitor active transactions

2. **High Retry Rates**
   - Database may be overloaded
   - Check for deadlocks
   - Consider read replicas for read-heavy operations

3. **Performance Issues**
   - Review transaction complexity
   - Check isolation levels
   - Monitor slow queries

### Debug Tools

```typescript
// Get transaction statistics
const stats = transactionManager.getTransactionStats();

// Get monitoring report
const report = transactionMonitor.getPerformanceReport();

// Check for alerts
const alerts = transactionMonitor.getAlerts();
```

## Future Enhancements

### Planned Features

1. **Read Replicas** - Separate read/write operations
2. **Connection Pooling** - Better resource management
3. **Distributed Transactions** - Cross-service consistency
4. **Advanced Analytics** - ML-based performance optimization

### Extension Points

The system is designed for extensibility:

- Custom retry strategies
- Additional monitoring metrics
- New alert types
- Integration with external monitoring systems

---

## Summary

The transaction management system provides:

- **✅ Data Consistency** - All related operations are atomic
- **✅ Reliability** - Automatic retry for transient failures
- **✅ Performance Monitoring** - Real-time metrics and alerts
- **✅ Error Recovery** - Comprehensive rollback strategies
- **✅ Sync Integration** - Consistent offline-first architecture
- **✅ Developer Experience** - Simple, powerful APIs

This system eliminates the risk of data inconsistency from partial failures while providing comprehensive monitoring and performance optimization capabilities.
