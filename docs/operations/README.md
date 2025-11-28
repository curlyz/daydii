# Daydii Operations & Maintenance Guide

Comprehensive operational procedures, monitoring setup, and maintenance runbooks for the Daydii mobile wellness platform.

## Table of Contents

- [System Overview](#system-overview)
- [Monitoring & Alerting](#monitoring--alerting)
- [Maintenance Procedures](#maintenance-procedures)
- [Incident Response](#incident-response)
- [Performance Management](#performance-management)
- [Security Operations](#security-operations)
- [Data Management](#data-management)
- [Deployment Operations](#deployment-operations)

## System Overview

### Architecture Components

```mermaid
graph TB
    Users[Mobile Users] --> Mobile[React Native App]
    Mobile --> API[Hono Backend API]
    API --> DB[(PlanetScale MySQL)]
    API --> Cache[(Upstash Redis)]
    API --> Storage[Cloudflare R2]
    API --> Push[Expo Push Service]
    Mobile --> Analytics[PostHog]
    API --> AI[OpenAI/Anthropic]
    API --> Search[Typesense]
    API --> Realtime[Pusher Channels]
```

### Service Dependencies

| Service          | Dependencies           | Criticality | Recovery Time |
| ---------------- | ---------------------- | ----------- | ------------- |
| React Native App | Expo, Clerk, SQLite    | Critical    | Immediate     |
| Hono Backend     | PlanetScale, Redis, R2 | Critical    | < 5 minutes   |
| PlanetScale DB   | -                      | Critical    | < 2 minutes   |
| Upstash Redis    | -                      | High        | < 5 minutes   |
| Cloudflare R2    | -                      | Medium      | < 10 minutes  |
| PostHog          | -                      | Low         | Best effort   |

### SLA Targets

| Metric                | Target     | Measurement              |
| --------------------- | ---------- | ------------------------ |
| API Uptime            | 99.9%      | Monthly                  |
| API Response Time     | <200ms P95 | 5-minute windows         |
| Mobile App Crash Rate | <0.1%      | Daily active users       |
| Data Loss             | 0%         | Per incident             |
| Security Response     | <1 hour    | Critical vulnerabilities |

## Monitoring & Alerting

### Health Check Endpoints

```bash
# Backend API Health
curl https://api.daydii.com/health
# Expected: {"status": "healthy", "timestamp": "...", "version": "..."}

# Database Health
curl https://api.daydii.com/health/database
# Expected: {"status": "healthy", "latency": "< 50ms"}

# Cache Health
curl https://api.daydii.com/health/cache
# Expected: {"status": "healthy", "hit_ratio": "> 0.8"}

# External Services Health
curl https://api.daydii.com/health/external
# Expected: {"clerk": "healthy", "pusher": "healthy", "ai": "healthy"}
```

### Key Metrics to Monitor

#### Application Metrics

```typescript
// Critical metrics tracked via PostHog and custom monitoring
const criticalMetrics = {
  // Performance
  api_response_time_p95: "<200ms",
  api_response_time_p99: "<500ms",
  database_query_time_p95: "<50ms",
  cache_hit_ratio: ">85%",

  // Reliability
  api_error_rate: "<0.1%",
  mobile_crash_rate: "<0.1%",
  sync_success_rate: ">99%",
  auth_success_rate: ">99.5%",

  // Business
  daily_active_users: "Trending up",
  user_retention_7d: ">70%",
  feature_adoption_rate: "Tracking",
  revenue_per_user: "Tracking",
};
```

#### Infrastructure Metrics

```bash
# Server Resources (if self-hosted)
cpu_usage_percent < 70
memory_usage_percent < 80
disk_usage_percent < 85
network_latency_ms < 100

# Database Performance
connection_pool_usage < 80%
slow_query_count < 10/hour
deadlock_count < 1/day
replication_lag < 5s

# CDN & Storage
cdn_cache_hit_ratio > 90%
storage_response_time < 100ms
bandwidth_usage_gb (tracking)
```

### Alerting Rules

#### Critical Alerts (Immediate Response)

```yaml
# High-priority alerts requiring immediate attention
- name: API Down
  condition: api_uptime < 99% for 2 minutes
  channels: [pagerduty, slack, email]

- name: Database Connection Failure
  condition: database_connections_failed > 5 in 1 minute
  channels: [pagerduty, slack]

- name: High Error Rate
  condition: api_error_rate > 1% for 5 minutes
  channels: [pagerduty, slack]

- name: Mobile App Crash Spike
  condition: crash_rate > 0.5% for 10 minutes
  channels: [slack, email]
```

#### Warning Alerts (Business Hours Response)

```yaml
# Important but not critical alerts
- name: Slow API Response
  condition: api_response_time_p95 > 300ms for 10 minutes
  channels: [slack]

- name: Low Cache Hit Rate
  condition: cache_hit_ratio < 70% for 15 minutes
  channels: [slack]

- name: High Memory Usage
  condition: memory_usage > 85% for 5 minutes
  channels: [slack]
```

### Monitoring Dashboard Setup

#### PostHog Analytics Dashboard

```typescript
// Key metrics dashboard in PostHog
const dashboardConfig = {
  name: "Daydii Operations Dashboard",
  panels: [
    {
      title: "API Performance",
      metrics: ["api_response_time", "api_error_rate", "throughput"],
    },
    {
      title: "User Experience",
      metrics: ["crash_rate", "session_duration", "feature_usage"],
    },
    {
      title: "Business Metrics",
      metrics: ["dau", "retention", "conversion_rate"],
    },
  ],
};
```

#### Custom Monitoring Integration

```typescript
// Custom monitoring service integration
export class MonitoringService {
  static async reportMetric(
    name: string,
    value: number,
    tags?: Record<string, string>,
  ) {
    // Send to multiple monitoring services
    await Promise.all([
      this.sendToPostHog(name, value, tags),
      this.sendToDatadog(name, value, tags), // If using Datadog
      this.sendToGrafana(name, value, tags), // If using Grafana
    ]);
  }

  static async checkServiceHealth() {
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkCache(),
      this.checkExternalAPIs(),
      this.checkStorageService(),
    ]);

    const healthStatus = {
      overall: checks.every((c) => c.status === "fulfilled")
        ? "healthy"
        : "degraded",
      services: this.parseHealthChecks(checks),
      timestamp: new Date().toISOString(),
    };

    await this.reportMetric(
      "service_health",
      healthStatus.overall === "healthy" ? 1 : 0,
    );
    return healthStatus;
  }
}
```

## Maintenance Procedures

### Regular Maintenance Tasks

#### Daily Tasks (Automated)

```bash
#!/bin/bash
# daily-maintenance.sh

echo "=== Daily Maintenance - $(date) ==="

# Health checks
curl -f https://api.daydii.com/health || echo "ALERT: API health check failed"

# Database maintenance
echo "Running database health checks..."
# Add database-specific checks

# Cache cleanup
echo "Cleaning expired cache entries..."
# Redis cleanup commands

# Log rotation
echo "Rotating application logs..."
# Log rotation commands

# Backup verification
echo "Verifying backup integrity..."
# Backup verification commands

echo "Daily maintenance completed"
```

#### Weekly Tasks (Semi-automated)

```bash
#!/bin/bash
# weekly-maintenance.sh

echo "=== Weekly Maintenance - $(date) ==="

# Performance analysis
echo "Generating performance reports..."
# Performance analysis scripts

# Database optimization
echo "Running database optimization..."
# ANALYZE TABLE commands, index optimization

# Security scans
echo "Running security scans..."
# Security scanning tools

# Dependency updates check
echo "Checking for dependency updates..."
cd apps/mobile && yarn outdated
cd ../backend && yarn outdated

# Cleanup old logs and data
echo "Cleaning up old logs..."
find /var/log -name "*.log" -mtime +30 -delete

echo "Weekly maintenance completed"
```

#### Monthly Tasks (Manual Review Required)

```bash
#!/bin/bash
# monthly-maintenance.sh

echo "=== Monthly Maintenance - $(date) ==="

# Comprehensive performance review
echo "Generating monthly performance report..."
# Generate detailed analytics report

# Dependency updates
echo "Reviewing dependency updates..."
# Check for major version updates, security patches

# Database maintenance
echo "Database maintenance tasks..."
# Table optimization, index rebuilding, statistics update

# Storage cleanup
echo "Storage optimization..."
# Clean up unused files, optimize storage usage

# Security audit
echo "Security audit tasks..."
# Review access logs, update security policies

# Capacity planning
echo "Capacity planning review..."
# Review resource usage trends, plan for scaling

echo "Monthly maintenance completed - Review required"
```

### Database Maintenance

#### PlanetScale Maintenance

```sql
-- Database performance monitoring queries
SELECT
  query_time,
  lock_time,
  rows_sent,
  rows_examined,
  sql_text
FROM performance_schema.events_statements_history_long
WHERE query_time > 1  -- Queries taking more than 1 second
ORDER BY query_time DESC
LIMIT 10;

-- Check for blocking queries
SELECT
  r.trx_id,
  r.trx_mysql_thread_id,
  r.trx_query,
  b.trx_mysql_thread_id AS blocking_thread,
  b.trx_query AS blocking_query
FROM information_schema.innodb_lock_waits w
JOIN information_schema.innodb_trx b ON b.trx_id = w.blocking_trx_id
JOIN information_schema.innodb_trx r ON r.trx_id = w.requesting_trx_id;

-- Table size monitoring
SELECT
  table_name,
  ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'size_mb'
FROM information_schema.tables
WHERE table_schema = 'daydii_production'
ORDER BY size_mb DESC;
```

#### Mobile SQLite Maintenance

```typescript
// Mobile database maintenance
export class MobileDatabaseMaintenance {
  static async performMaintenance() {
    console.log("Starting mobile database maintenance...");

    // Vacuum database to reclaim space
    await db.run(sql`VACUUM`);

    // Analyze tables for query optimization
    await db.run(sql`ANALYZE`);

    // Check database integrity
    const integrityCheck = await db.all(sql`PRAGMA integrity_check`);
    if (integrityCheck[0]?.integrity_check !== "ok") {
      console.error("Database integrity issues found:", integrityCheck);
    }

    // Clean up old sync logs
    await db.run(sql`
      DELETE FROM sync_log 
      WHERE created_at < datetime('now', '-30 days')
    `);

    // Update table statistics
    await db.run(sql`PRAGMA optimize`);

    console.log("Mobile database maintenance completed");
  }

  static async getDatabaseStats() {
    const stats = await db.all(sql`
      SELECT 
        name,
        tbl_name,
        sql
      FROM sqlite_master 
      WHERE type = 'table'
    `);

    const size = await db.get(sql`PRAGMA page_count`);
    const pageSize = await db.get(sql`PRAGMA page_size`);

    return {
      tables: stats,
      totalSize: (size.page_count * pageSize.page_size) / (1024 * 1024), // MB
      lastVacuum: await db.get(sql`PRAGMA user_version`),
    };
  }
}
```

## Incident Response

### Incident Classification

#### Severity Levels

| Level             | Impact                  | Response Time | Examples                                       |
| ----------------- | ----------------------- | ------------- | ---------------------------------------------- |
| **P0 - Critical** | Complete service outage | 15 minutes    | API down, database corruption, security breach |
| **P1 - High**     | Major feature broken    | 1 hour        | Authentication failing, core feature unusable  |
| **P2 - Medium**   | Feature degraded        | 4 hours       | Slow performance, minor feature issues         |
| **P3 - Low**      | Minor issue             | 24 hours      | UI glitches, non-critical features             |

### Incident Response Playbook

#### P0 - Critical Incident Response

```bash
# 1. Immediate Assessment (0-5 minutes)
echo "INCIDENT: P0 Critical - $(date)"

# Check service status
curl -f https://api.daydii.com/health
if [ $? -ne 0 ]; then
  echo "CONFIRMED: API is down"
  # Trigger incident response
fi

# 2. Notification (0-15 minutes)
# - Page on-call engineer
# - Notify incident commander
# - Create incident channel
# - Post to status page

# 3. Initial Response (0-30 minutes)
# Check recent deployments
git log --oneline -10

# Check system resources
# Monitor dashboards for anomalies
# Review recent changes

# 4. Mitigation (0-60 minutes)
# If recent deployment caused issue:
git revert HEAD  # Revert problematic commit
# Deploy rollback

# If infrastructure issue:
# Scale up resources
# Switch to backup systems
# Contact cloud provider

# 5. Communication (Ongoing)
# Update status page every 15 minutes
# Provide regular updates to stakeholders
# Document actions taken
```

#### Database Emergency Procedures

```sql
-- Emergency database diagnostics
-- Check for blocking transactions
SELECT
  id, user, host, db, command, time, state, info
FROM information_schema.processlist
WHERE time > 60 AND command != 'Sleep';

-- Kill long-running queries (use carefully)
-- KILL <process_id>;

-- Check replication status (if applicable)
SHOW SLAVE STATUS\G

-- Emergency read-only mode (if needed)
-- SET GLOBAL read_only = ON;
```

### Post-Incident Procedures

#### Incident Post-Mortem Template

```markdown
# Incident Post-Mortem: [Incident Title]

**Date:** [YYYY-MM-DD]
**Duration:** [Start time - End time]
**Severity:** P[0-3]
**Status:** [Resolved/Ongoing]

## Summary

Brief description of what happened and impact.

## Timeline

- [Time] - Issue detected
- [Time] - Initial response started
- [Time] - Root cause identified
- [Time] - Mitigation deployed
- [Time] - Service restored
- [Time] - Post-mortem completed

## Root Cause

Detailed analysis of what caused the incident.

## Impact

- Users affected: [Number/percentage]
- Duration of impact: [Time]
- Services affected: [List]
- Business impact: [Revenue, reputation, etc.]

## Resolution

Actions taken to resolve the incident.

## Lessons Learned

What we learned from this incident.

## Action Items

- [ ] [Action item 1] - Owner: [Name] - Due: [Date]
- [ ] [Action item 2] - Owner: [Name] - Due: [Date]

## Prevention

How we'll prevent this from happening again.
```

## Performance Management

### Performance Monitoring

#### Mobile App Performance

```typescript
// Performance monitoring in mobile app
export class MobilePerformanceMonitor {
  private static startTime = Date.now();
  private static metrics: Map<string, number[]> = new Map();

  static trackOperation(name: string, duration: number) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(duration);

    // Report to analytics
    analytics.track("performance_metric", {
      operation: name,
      duration,
      timestamp: Date.now(),
    });
  }

  static async trackDatabaseQuery<T>(
    name: string,
    queryFn: () => Promise<T>,
  ): Promise<T> {
    const start = performance.now();
    try {
      const result = await queryFn();
      this.trackOperation(`db_${name}`, performance.now() - start);
      return result;
    } catch (error) {
      this.trackOperation(`db_${name}_error`, performance.now() - start);
      throw error;
    }
  }

  static getPerformanceReport() {
    const report: Record<string, any> = {};

    this.metrics.forEach((values, name) => {
      const sorted = values.sort((a, b) => a - b);
      report[name] = {
        count: values.length,
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        p50: sorted[Math.floor(sorted.length * 0.5)],
        p95: sorted[Math.floor(sorted.length * 0.95)],
        p99: sorted[Math.floor(sorted.length * 0.99)],
      };
    });

    return report;
  }
}
```

#### Backend Performance

```typescript
// Backend performance monitoring
export class BackendPerformanceMonitor {
  static setupMiddleware(app: Hono) {
    app.use("*", async (c, next) => {
      const start = Date.now();
      const path = c.req.path;
      const method = c.req.method;

      await next();

      const duration = Date.now() - start;
      const status = c.res.status;

      // Log slow requests
      if (duration > 1000) {
        console.warn(`Slow request: ${method} ${path} - ${duration}ms`);
      }

      // Track metrics
      await this.recordMetric("api_request_duration", duration, {
        path,
        method,
        status: status.toString(),
      });
    });
  }

  static async recordMetric(
    name: string,
    value: number,
    tags: Record<string, string> = {},
  ) {
    // Send to monitoring service
    await fetch("https://monitoring-service.com/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metric: name,
        value,
        tags,
        timestamp: Date.now(),
      }),
    });
  }
}
```

### Performance Optimization

#### Query Optimization

```sql
-- Identify slow queries
SELECT
  query_time,
  lock_time,
  rows_sent,
  rows_examined,
  sql_text
FROM performance_schema.events_statements_summary_by_digest
ORDER BY avg_timer_wait DESC
LIMIT 10;

-- Add indexes for slow queries
CREATE INDEX idx_user_sleep_date ON sleep_sessions(user_id, sleep_date);
CREATE INDEX idx_habit_completion ON habit_completions(habit_id, completed_at);
CREATE INDEX idx_sync_status ON sleep_profiles(sync_status);
```

#### Mobile App Optimization

```typescript
// Performance optimizations for mobile app
export const performanceOptimizations = {
  // Lazy load components
  lazyLoadScreens: () => {
    const SleepScreen = lazy(() => import("@/screens/Sleep.screen"));
    const HabitScreen = lazy(() => import("@/screens/Habit.screen"));
    return { SleepScreen, HabitScreen };
  },

  // Optimize image loading
  optimizeImages: {
    placeholder: require("@/assets/placeholder.png"),
    cachePolicy: "memory-disk",
    priority: "high",
  },

  // Database query optimization
  optimizeQueries: {
    usePagination: true,
    batchSize: 50,
    useIndexes: true,
    cacheResults: true,
  },
};
```

## Security Operations

### Security Monitoring

#### Security Metrics

```typescript
// Security monitoring metrics
const securityMetrics = {
  authentication: {
    failed_login_attempts: "Count per hour",
    suspicious_login_patterns: "Geographic anomalies",
    token_validation_failures: "Invalid tokens per hour",
    account_lockouts: "Count per day",
  },

  api_security: {
    rate_limit_violations: "Count per hour",
    invalid_api_requests: "Malformed requests",
    unauthorized_access_attempts: "Count per hour",
    sql_injection_attempts: "Pattern detection",
  },

  data_protection: {
    sensitive_data_access: "PII access patterns",
    encryption_failures: "Count per hour",
    backup_integrity: "Daily verification",
    data_export_requests: "GDPR requests",
  },
};
```

#### Security Incident Response

```bash
#!/bin/bash
# security-incident-response.sh

echo "=== Security Incident Response - $(date) ==="

# 1. Immediate containment
echo "Step 1: Containment"
# Isolate affected systems
# Block suspicious IP addresses
# Disable compromised accounts

# 2. Evidence collection
echo "Step 2: Evidence Collection"
# Collect logs
# Take system snapshots
# Document timeline

# 3. Impact assessment
echo "Step 3: Impact Assessment"
# Identify affected data
# Assess breach scope
# Determine notification requirements

# 4. Recovery
echo "Step 4: Recovery"
# Restore from clean backups
# Apply security patches
# Update access controls

# 5. Post-incident
echo "Step 5: Post-Incident"
# Security review
# Update procedures
# Compliance reporting
```

### Regular Security Tasks

#### Daily Security Checks

```bash
# Check for suspicious login patterns
grep "authentication_failed" /var/log/auth.log | tail -100

# Monitor rate limiting violations
grep "rate_limit_exceeded" /var/log/api.log | wc -l

# Check SSL certificate expiry
openssl x509 -in /etc/ssl/daydii.crt -text -noout | grep "Not After"

# Scan for malware (if applicable)
clamscan -r /var/www --exclude-dir=/proc --exclude-dir=/sys
```

#### Weekly Security Reviews

```bash
# Review access logs for anomalies
awk '{print $1}' /var/log/access.log | sort | uniq -c | sort -nr | head -20

# Check for vulnerable dependencies
cd apps/mobile && yarn audit --audit-level moderate
cd apps/backend && yarn audit --audit-level moderate

# Review user permissions
# Check for unused accounts
# Verify principle of least privilege

# Update security patches
apt update && apt upgrade -y  # Ubuntu/Debian
# or
yum update -y  # RHEL/CentOS
```

## Data Management

### Backup Procedures

#### Mobile App Data Backup

```typescript
// Mobile app data backup
export class MobileBackupService {
  static async createBackup(): Promise<string> {
    const backupData = {
      metadata: {
        version: "1.0",
        timestamp: new Date().toISOString(),
        userId: await getUserId(),
      },
      data: {
        sleepProfiles: await getAllSleepProfiles(),
        smartAlarms: await getAllSmartAlarms(),
        habits: await getAllHabits(),
        sleepSessions: await getAllSleepSessions(),
        userPreferences: await getUserPreferences(),
      },
    };

    const backup = JSON.stringify(backupData);
    const compressed = await compress(backup);

    // Store locally and in cloud
    await AsyncStorage.setItem(`backup_${Date.now()}`, compressed);
    await uploadToCloudStorage(compressed);

    return compressed;
  }

  static async restoreFromBackup(backupData: string): Promise<void> {
    const decompressed = await decompress(backupData);
    const data = JSON.parse(decompressed);

    // Validate backup integrity
    if (!this.validateBackup(data)) {
      throw new Error("Invalid backup data");
    }

    // Restore data with transaction
    await db.transaction(async (tx) => {
      await this.restoreSleepProfiles(tx, data.data.sleepProfiles);
      await this.restoreSmartAlarms(tx, data.data.smartAlarms);
      await this.restoreHabits(tx, data.data.habits);
      await this.restoreSleepSessions(tx, data.data.sleepSessions);
    });
  }
}
```

#### Backend Data Backup

```bash
#!/bin/bash
# database-backup.sh

BACKUP_DIR="/backups/$(date +%Y-%m-%d)"
mkdir -p $BACKUP_DIR

echo "Starting database backup - $(date)"

# PlanetScale backup (using their CLI)
pscale backup create daydii-production main --wait

# Export specific tables if needed
mysqldump --host=$DB_HOST --user=$DB_USER --password=$DB_PASS \
  --single-transaction --routines --triggers \
  daydii_production > $BACKUP_DIR/daydii_$(date +%Y%m%d_%H%M%S).sql

# Compress backup
gzip $BACKUP_DIR/*.sql

# Upload to cloud storage
aws s3 cp $BACKUP_DIR/ s3://daydii-backups/$(date +%Y-%m-%d)/ --recursive

# Cleanup old backups (keep 30 days)
find /backups -name "*.gz" -mtime +30 -delete

echo "Database backup completed - $(date)"
```

### Data Retention

#### Automated Data Cleanup

```sql
-- Data retention queries
-- Clean up old sync logs (keep 30 days)
DELETE FROM sync_log WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY);

-- Archive old sleep sessions (keep 2 years, archive older)
INSERT INTO sleep_sessions_archive
SELECT * FROM sleep_sessions
WHERE sleep_date < DATE_SUB(NOW(), INTERVAL 2 YEAR);

DELETE FROM sleep_sessions
WHERE sleep_date < DATE_SUB(NOW(), INTERVAL 2 YEAR);

-- Clean up expired tokens
DELETE FROM auth_tokens WHERE expires_at < NOW();

-- Clean up old notification logs (keep 90 days)
DELETE FROM notification_log WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);
```

## Deployment Operations

### Deployment Checklist

#### Pre-Deployment

```bash
#!/bin/bash
# pre-deployment-checklist.sh

echo "=== Pre-Deployment Checklist ==="

# 1. Code quality checks
echo "Running code quality checks..."
yarn lint
yarn type-check
yarn test

# 2. Build verification
echo "Verifying builds..."
yarn build

# 3. Database migration check
echo "Checking database migrations..."
# Review migration files
# Test migrations on staging

# 4. Environment configuration
echo "Verifying environment configuration..."
# Check environment variables
# Verify secrets are available

# 5. Backup current state
echo "Creating pre-deployment backup..."
# Create database backup
# Tag current deployment

echo "Pre-deployment checklist completed"
```

#### Post-Deployment

```bash
#!/bin/bash
# post-deployment-verification.sh

echo "=== Post-Deployment Verification ==="

# 1. Health checks
echo "Running health checks..."
curl -f https://api.daydii.com/health

# 2. Smoke tests
echo "Running smoke tests..."
# Test critical user journeys
# Verify API endpoints
# Test authentication flow

# 3. Performance verification
echo "Checking performance metrics..."
# Monitor response times
# Check error rates
# Verify cache hit rates

# 4. Database integrity
echo "Verifying database integrity..."
# Check migration status
# Verify data consistency

# 5. Monitoring setup
echo "Verifying monitoring..."
# Check alert configurations
# Verify metric collection
# Test notification channels

echo "Post-deployment verification completed"
```

### Rollback Procedures

#### Emergency Rollback

```bash
#!/bin/bash
# emergency-rollback.sh

echo "=== EMERGENCY ROLLBACK - $(date) ==="

# 1. Stop current deployment
echo "Stopping current deployment..."
# Stop services gracefully

# 2. Revert to previous version
echo "Reverting to previous version..."
git checkout $PREVIOUS_COMMIT
yarn build
# Deploy previous version

# 3. Database rollback (if needed)
echo "Checking database rollback needs..."
# Run rollback migrations if necessary
# Restore from backup if needed

# 4. Verify rollback
echo "Verifying rollback..."
curl -f https://api.daydii.com/health

# 5. Notify stakeholders
echo "Notifying stakeholders..."
# Send rollback notification
# Update status page

echo "Emergency rollback completed"
```

---

## Contact Information

### On-Call Rotation

- **Primary**: [On-call engineer]
- **Secondary**: [Backup engineer]
- **Escalation**: [Technical Lead]

### External Contacts

- **PlanetScale Support**: [Support contact]
- **Clerk Support**: [Support contact]
- **Expo Support**: [Support contact]

### Communication Channels

- **Incidents**: #incidents (Slack)
- **Alerts**: #alerts (Slack)
- **General**: #engineering (Slack)

---

_Last Updated: [Current Date]_  
_Next Review: [Review Date]_
