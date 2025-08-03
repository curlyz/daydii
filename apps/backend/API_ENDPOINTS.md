# Daydii Backend API Endpoints

## Overview

Complete API specification for the Daydii Hono serverless backend. All endpoints use `/api/v1` prefix and require authentication unless specified.

**Base URL**: `https://api.daydii.com/api/v1`  
**Authentication**: Bearer JWT tokens from Clerk  
**Rate Limiting**: 1000 requests per hour per user  
**Response Format**: JSON

## Endpoint Summary

**Total Endpoints**: 89  
**Public Endpoints**: 8  
**Authenticated Endpoints**: 81

## 1. Authentication & User Management

### Public Authentication

```
POST /auth/webhook/clerk          # Clerk webhook handler
GET  /auth/health                 # Health check
```

### User Management

```
GET    /users/{userId}            # Get user profile
PUT    /users/{userId}            # Update user profile
DELETE /users/{userId}            # Delete user account
POST   /users/{userId}/avatar     # Upload user avatar
GET    /users/{userId}/preferences # Get user preferences
PUT    /users/{userId}/preferences # Update user preferences
```

**Services Required**:

- UserService: Profile management, preferences
- AuthService: JWT validation, Clerk integration
- FileService: Avatar upload to Cloudflare R2

## 2. Sleep Intelligence System

### Sleep Profiles

```
GET    /sleep/profiles/{userId}         # Get user sleep profiles
POST   /sleep/profiles                  # Create sleep profile
PUT    /sleep/profiles/{profileId}      # Update sleep profile
DELETE /sleep/profiles/{profileId}      # Delete sleep profile
```

### Smart Alarms (AI-Powered)

```
GET    /sleep/smart-alarms/{userId}     # Get user smart alarms
POST   /sleep/smart-alarms              # Create smart alarm
PUT    /sleep/smart-alarms/{alarmId}    # Update smart alarm
DELETE /sleep/smart-alarms/{alarmId}    # Delete smart alarm
POST   /sleep/smart-alarms/{alarmId}/trigger # Trigger alarm
POST   /sleep/smart-alarms/{alarmId}/snooze  # Snooze alarm
POST   /sleep/smart-alarms/{alarmId}/dismiss # Dismiss alarm
```

### Sleep Sessions & Analytics

```
GET    /sleep/sessions/{userId}         # Get sleep sessions
POST   /sleep/sessions                  # Record sleep session
PUT    /sleep/sessions/{sessionId}      # Update sleep session
GET    /sleep/analytics/{userId}/weekly # Weekly sleep analytics
GET    /sleep/analytics/{userId}/monthly # Monthly sleep analytics
POST   /sleep/sessions/mock-data        # Generate mock data (dev only)
```

### Legacy Alarms (Backward Compatibility)

```
GET    /sleep/alarms/{userId}           # Get legacy alarms
POST   /sleep/alarms                    # Create legacy alarm
PUT    /sleep/alarms/{alarmId}          # Update legacy alarm
DELETE /sleep/alarms/{alarmId}          # Delete legacy alarm
```

**Services Required**:

- SleepService: Profile and session management
- SmartAlarmService: AI alarm calculations
- AnalyticsService: Sleep insights and patterns
- AIService: Sleep optimization recommendations
- NotificationService: Alarm scheduling

## 3. Sports Community Platform

### Club Discovery & Management

```
GET    /sports/clubs/nearby             # Find nearby clubs (geospatial)
GET    /sports/clubs/search             # Search clubs with filters
GET    /sports/clubs/{clubId}           # Get club details
POST   /sports/clubs                    # Create new club
PUT    /sports/clubs/{clubId}           # Update club
DELETE /sports/clubs/{clubId}           # Delete club
GET    /sports/clubs/{userId}/my-clubs  # Get user's clubs
GET    /sports/clubs/{userId}/recommended # Get recommended clubs
```

### Club Membership

```
POST   /sports/clubs/{clubId}/join      # Join club
DELETE /sports/clubs/{clubId}/leave     # Leave club
GET    /sports/clubs/{clubId}/members   # Get club members
PUT    /sports/clubs/{clubId}/members/{userId} # Update member role
POST   /sports/clubs/{clubId}/members/{userId}/approve # Approve member
```

### Activities & Sessions

```
GET    /sports/activities/nearby        # Find nearby activities
GET    /sports/activities/{activityId}  # Get activity details
POST   /sports/activities               # Create activity
PUT    /sports/activities/{activityId}  # Update activity
DELETE /sports/activities/{activityId}  # Delete activity
POST   /sports/activities/{activityId}/join # Join activity
DELETE /sports/activities/{activityId}/leave # Leave activity
POST   /sports/activities/{activityId}/complete # Mark completed
```

**Services Required**:

- SportsService: Club and activity management
- GeospatialService: Location-based discovery
- SearchService: Typesense integration for club search
- MembershipService: Join/leave workflows
- RealtimeService: Live updates via Pusher

## 4. Habit Tracking System

### Habit Management

```
GET    /habits/{userId}                 # Get user habits
POST   /habits                          # Create new habit
PUT    /habits/{habitId}                # Update habit
DELETE /habits/{habitId}                # Delete habit
POST   /habits/{habitId}/complete       # Mark habit complete
GET    /habits/{habitId}/completions    # Get completion history
GET    /habits/{userId}/analytics       # Get habit analytics
```

**Services Required**:

- HabitService: CRUD operations and completion tracking
- StreakService: Streak calculation and maintenance
- AnalyticsService: Habit insights and patterns

## 5. Notification & Push System

### Push Notifications

```
POST   /notifications/send              # Send notification
GET    /notifications/{userId}          # Get user notifications
PUT    /notifications/{notificationId}/read # Mark as read
DELETE /notifications/{notificationId}  # Delete notification
POST   /notifications/{userId}/push-token # Register push token
POST   /notifications/test              # Test notification (dev only)
```

**Services Required**:

- NotificationService: Push notification delivery
- PushTokenService: Device token management
- SchedulerService: Notification scheduling

## 6. File Upload & Media Management

### Image Upload

```
POST   /files/images                    # Upload images
POST   /files/avatar                    # Upload user avatar
POST   /files/club-images               # Upload club images
DELETE /files/{fileId}                  # Delete file
GET    /files/{fileId}                  # Get file metadata
GET    /files/{fileId}/url              # Get signed URL
```

**Services Required**:

- FileService: File upload to Cloudflare R2
- ImageService: Image optimization and resizing
- CDNService: Content delivery and caching

## 7. Settings & Configuration

### App Settings

```
GET    /settings/{userId}               # Get user settings
PUT    /settings/{userId}               # Update user settings
GET    /settings/global                 # Get global app settings
```

**Services Required**:

- SettingsService: User and global settings management

## 8. Data Synchronization

### Offline Sync

```
POST   /sync/upload                     # Upload client changes
GET    /sync/download/{userId}          # Download server changes
POST   /sync/conflict-resolution        # Resolve conflicts
GET    /sync/status/{userId}            # Get sync status
POST   /sync/bulk                       # Bulk operations
```

**Services Required**:

- SyncService: Bidirectional data synchronization
- ConflictService: Conflict resolution algorithms
- TimestampService: Client/server timestamp management

## 9. AI & Smart Features

### Sleep AI

```
POST   /ai/sleep/optimization/{userId}  # Get sleep optimization
GET    /ai/sleep/recommendations/{userId} # Get sleep recommendations
POST   /ai/sleep/wake-time-prediction   # Predict optimal wake time
POST   /ai/sleep/quality-analysis       # Analyze sleep quality
```

### Smart Recommendations

```
GET    /ai/recommendations/clubs/{userId} # Recommended clubs
GET    /ai/recommendations/activities/{userId} # Recommended activities
GET    /ai/recommendations/habits/{userId} # Recommended habits
GET    /ai/recommendations/sleep-schedule/{userId} # Optimal schedule
```

**Services Required**:

- AIService: OpenAI/Anthropic integration
- RecommendationService: Personalized recommendations
- PatternService: Behavior pattern analysis

## 10. Analytics & Reporting

### Event Tracking

```
POST   /analytics/events/batch          # Batch event tracking
POST   /analytics/events/sleep          # Sleep events
POST   /analytics/events/habits         # Habit events
POST   /analytics/events/sports         # Sports events
POST   /analytics/events/navigation     # Navigation events
POST   /analytics/events/system         # System events
```

### Analytics Insights

```
GET    /analytics/sleep/{userId}        # Sleep analytics
GET    /analytics/habits/{userId}       # Habit analytics
GET    /analytics/activities/{userId}   # Activity analytics
GET    /analytics/dashboard/{userId}    # Dashboard data
```

**Services Required**:

- AnalyticsService: Event processing and aggregation
- InsightsService: Analytics calculations
- PostHogService: External analytics integration
- ClickHouseService: Time-series data storage

## 11. Real-time Features

### WebSocket Connections

```
WS     /realtime/activities/{activityId} # Activity live updates
WS     /realtime/clubs/{clubId}         # Club live updates
WS     /realtime/users/{userId}/notifications # Live notifications
```

**Services Required**:

- RealtimeService: Pusher Channels integration
- WebSocketService: Connection management
- EventService: Real-time event broadcasting

## 12. Location & Geography

### Location Services

```
GET    /locations/countries             # Get countries list
GET    /locations/cities/{countryId}    # Get cities in country
GET    /locations/wards/{cityId}        # Get wards in city
POST   /locations/{userId}/update       # Update user location
GET    /locations/hierarchy             # Get full location hierarchy
```

**Services Required**:

- LocationService: Geographic data management
- GeospatialService: Distance calculations
- GeocodingService: Address to coordinates conversion

## Service Architecture Overview

### Core Services (Required for all endpoints)

- **AuthService**: JWT validation, user authentication
- **DatabaseService**: PlanetScale connection management
- **CacheService**: Upstash Redis caching
- **LoggingService**: Error tracking and monitoring
- **ValidationService**: Request/response validation

### Feature-Specific Services

- **SleepService**: Sleep profiles, sessions, analytics
- **SmartAlarmService**: AI alarm calculations
- **SportsService**: Club and activity management
- **HabitService**: Habit tracking and streaks
- **NotificationService**: Push notifications
- **FileService**: File upload and management
- **SyncService**: Offline synchronization
- **AIService**: AI-powered features
- **AnalyticsService**: Event tracking and insights
- **RealtimeService**: Live updates

### External Service Integrations

- **Clerk**: Authentication and user management
- **PlanetScale**: Primary database
- **Upstash Redis**: Caching and sessions
- **Cloudflare R2**: File storage
- **Pusher**: Real-time WebSocket connections
- **OpenAI**: AI-powered features
- **PostHog**: Analytics and event tracking
- **Typesense**: Search functionality
- **Expo Push**: Mobile notifications

## Rate Limiting & Performance

### Rate Limits

- **General API**: 1000 requests/hour per user
- **File Upload**: 100 uploads/hour per user
- **Analytics Events**: 10,000 events/hour per user
- **AI Features**: 100 requests/hour per user
- **Sync Operations**: 500 operations/hour per user

### Performance Targets

- **Response Time**: <200ms globally (P95)
- **Database Query**: <50ms (P95)
- **Cache Hit Ratio**: >85%
- **Uptime**: 99.9%
- **Error Rate**: <0.1%

## Security & Compliance

### Authentication

- JWT token validation on all protected endpoints
- Clerk integration for user management
- Role-based access control for admin features

### Data Protection

- Input validation with Zod schemas
- SQL injection prevention
- Rate limiting per user and endpoint
- CORS policy enforcement
- Request/response logging

### Privacy Compliance

- GDPR-compliant data handling
- User data export capabilities
- Data deletion workflows
- Consent management integration
