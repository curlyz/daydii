# Wake Up API Requirements

Backend API specification for the Wake Up community alarm application.

## Overview

The Wake Up API provides backend services for community features, user management, activity coordination, and premium subscription handling.

## Core API Modules

### 🔐 Authentication & User Management

#### User Registration/Login
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
```

**User Profile Management**
```
GET    /api/users/profile
PUT    /api/users/profile
DELETE /api/users/account
GET    /api/users/preferences
PUT    /api/users/preferences
```

**Required User Data:**
- Email, password (hashed)
- Display name, profile picture
- Location preferences
- Alarm preferences (radio stations, wake-up sounds)
- Subscription status
- Privacy settings

### 🗺️ Community & Location Services

#### Activity Discovery
```
GET /api/activities/nearby?lat={lat}&lng={lng}&radius={radius}
GET /api/activities/{activityId}
POST /api/activities/create
PUT /api/activities/{activityId}
DELETE /api/activities/{activityId}
```

#### Activity Participation
```
POST /api/activities/{activityId}/join
POST /api/activities/{activityId}/leave
GET /api/activities/{activityId}/participants
POST /api/activities/{activityId}/checkin
```

**Activity Data Structure:**
```json
{
  "id": "uuid",
  "title": "Morning Yoga in Central Park",
  "description": "Relaxing yoga session to start the day",
  "type": "yoga|run|walk|workout|meditation",
  "location": {
    "lat": 40.7829,
    "lng": -73.9654,
    "address": "Central Park, NY"
  },
  "schedule": {
    "startTime": "07:00",
    "endTime": "08:00",
    "recurring": "daily|weekly|weekdays",
    "timezone": "America/New_York"
  },
  "capacity": 20,
  "currentParticipants": 8,
  "organizer": "userId",
  "requirements": ["beginner-friendly", "bring-mat"],
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### ⏰ Alarm & Scheduling Services

#### Personal Alarms
```
GET /api/alarms/user
POST /api/alarms/create
PUT /api/alarms/{alarmId}
DELETE /api/alarms/{alarmId}
POST /api/alarms/{alarmId}/trigger
```

#### Community Wake-up Coordination
```
POST /api/alarms/community-sync
GET /api/alarms/community-activities
POST /api/alarms/activity-reminder/{activityId}
```

**Alarm Data Structure:**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "time": "07:00",
  "timezone": "America/New_York",
  "days": ["monday", "tuesday", "wednesday"],
  "radioStation": {
    "id": "station-id",
    "name": "Morning Jazz",
    "streamUrl": "https://stream.example.com",
    "fallbackSound": "gentle-chimes"
  },
  "communityActivity": "activityId",
  "enabled": true,
  "snoozeSettings": {
    "maxSnoozes": 3,
    "snoozeInterval": 300
  }
}
```

### 📻 Radio & Audio Services

#### Radio Station Management
```
GET /api/radio/stations
GET /api/radio/stations/popular
GET /api/radio/stations/user-favorites
POST /api/radio/stations/favorite/{stationId}
DELETE /api/radio/stations/favorite/{stationId}
```

#### Custom Audio Content
```
POST /api/audio/upload (Premium)
GET /api/audio/user-uploads
DELETE /api/audio/{audioId}
```

### 💳 Subscription & Payment

#### Subscription Management
```
GET /api/subscriptions/plans
POST /api/subscriptions/subscribe
GET /api/subscriptions/user
PUT /api/subscriptions/modify
POST /api/subscriptions/cancel
```

#### Payment Processing
```
POST /api/payments/create-intent
POST /api/payments/confirm
GET /api/payments/history
POST /api/payments/refund (Admin)
```

## Technical Requirements

### Database Schema

#### Core Tables
- **users**: User accounts and preferences
- **activities**: Community morning activities
- **activity_participants**: Join/leave tracking
- **alarms**: Personal alarm configurations
- **radio_stations**: Available radio streams
- **subscriptions**: User subscription status
- **payments**: Payment transaction history

#### Relationships
- Users → Many Alarms
- Activities → Many Participants (Users)
- Users → Many Favorite Radio Stations
- Users → One Subscription

### Security Requirements

#### Authentication
- JWT tokens with refresh mechanism
- Password hashing with bcrypt/Argon2
- Rate limiting on authentication endpoints
- Account lockout after failed attempts

#### Data Protection
- HTTPS only in production
- Input validation and sanitization
- SQL injection prevention
- CORS configuration for mobile app

#### Privacy Considerations
- Location data encryption at rest
- User data anonymization options
- GDPR compliance for EU users
- Clear data retention policies

### Performance Requirements

#### Scalability Targets
- Support 10,000+ concurrent users
- Sub-200ms response times for core endpoints
- 99.9% uptime for alarm services
- Real-time updates for activity participation

#### Caching Strategy
- Redis for session management
- Activity data caching (5-minute TTL)
- Radio station metadata caching
- User preference caching

### Real-time Features

#### WebSocket Endpoints
```
/ws/activities/{activityId} - Activity participation updates
/ws/user/{userId} - Personal notifications
/ws/community/{location} - Local activity broadcasts
```

#### Push Notifications
- Activity reminders (15 min before)
- Community activity invitations
- Alarm backup notifications
- Subscription status updates

## Infrastructure Requirements

### Deployment Architecture
- **API Server**: Node.js/Express or Python/FastAPI
- **Database**: PostgreSQL with PostGIS for location queries
- **Cache**: Redis for sessions and temporary data
- **File Storage**: AWS S3 for audio files and user uploads
- **CDN**: CloudFront for global radio stream delivery

### Monitoring & Analytics
- API performance monitoring
- User engagement tracking
- Alarm success rate metrics
- Community activity participation rates

### Third-party Integrations

#### Required Services
- **Maps API**: Google Maps or Mapbox for location services
- **Payment Processing**: Stripe for subscription management
- **Push Notifications**: Firebase Cloud Messaging
- **Email Service**: SendGrid for transactional emails
- **Radio Streams**: Integration with radio directory APIs

#### Optional Integrations
- **Weather API**: For weather-aware alarms
- **Calendar Integration**: Google/Apple Calendar sync
- **Health Tracking**: Apple HealthKit, Google Fit
- **Social Features**: Social media sharing

## API Documentation Standards

- OpenAPI 3.0 specification
- Interactive documentation with Swagger UI
- Code examples for mobile integration
- Rate limiting documentation
- Error code reference guide

## Development Priorities

### Phase 1 (MVP)
1. User authentication and profiles
2. Basic alarm functionality
3. Simple activity discovery
4. Core radio integration

### Phase 2 (Community Features)
1. Activity creation and management
2. Real-time participation tracking
3. Community notifications
4. Enhanced location services

### Phase 3 (Premium Features)
1. Subscription and payment system
2. Custom audio uploads
3. Advanced scheduling options
4. Analytics and insights

## Error Handling

### Standard HTTP Response Codes
- 200: Success
- 201: Created
- 400: Bad Request (validation errors)
- 401: Unauthorized
- 403: Forbidden (subscription required)
- 404: Not Found
- 429: Rate Limited
- 500: Internal Server Error

### Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid alarm time format",
    "details": {
      "field": "time",
      "received": "25:00",
      "expected": "HH:MM format (00:00-23:59)"
    }
  }
}
```