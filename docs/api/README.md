# Daydii API Documentation

Complete API reference for the Daydii wellness platform with practical examples, authentication flows, and service integrations.

## Table of Contents

- [Quick Start](#quick-start)
- [Authentication](#authentication)
- [Core Services](#core-services)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Examples](#examples)

## Quick Start

```bash
# Base URL
export DAYDII_API_URL="https://api.daydii.com/api/v1"

# Get your JWT token from Clerk
export DAYDII_TOKEN="your_jwt_token_here"

# Make authenticated request
curl -H "Authorization: Bearer $DAYDII_TOKEN" \
     -H "Content-Type: application/json" \
     "$DAYDII_API_URL/users/me"
```

## Authentication

All API endpoints require authentication via JWT tokens from Clerk, except for public endpoints.

### Getting a JWT Token

1. **Mobile App**: Clerk SDK automatically handles token refresh
2. **Web App**: Use Clerk's `useAuth()` hook
3. **Server-to-Server**: Use Clerk's backend SDK

```typescript
// React Native with Clerk
import { useAuth } from "@clerk/clerk-expo";

export function useApiCall() {
  const { getToken } = useAuth();

  const callApi = async (endpoint: string, options: RequestInit = {}) => {
    const token = await getToken();

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  };

  return { callApi };
}
```

### Token Validation Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Clerk

    Client->>API: Request with JWT token
    API->>Clerk: Validate token
    Clerk->>API: Token valid/invalid
    API->>Client: Response or 401 Unauthorized
```

## Core Services

### 1. User Management API

#### Get User Profile

```http
GET /users/{userId}
Authorization: Bearer {jwt_token}
```

**Response:**

```json
{
  "id": "user_123",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "avatar": "https://cdn.daydii.com/avatars/user_123.jpg",
  "preferences": {
    "theme": "dark",
    "notifications": true,
    "hapticFeedback": true
  },
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-02T10:30:00Z"
}
```

#### Update User Profile

```http
PUT /users/{userId}
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith",
  "preferences": {
    "theme": "light",
    "notifications": false
  }
}
```

### 2. Sleep Intelligence API

#### Create Smart Alarm

```http
POST /sleep/smart-alarms
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "userId": "user_123",
  "targetWakeTime": "07:00",
  "sleepDuration": 480,
  "isActive": true,
  "daysOfWeek": [1, 2, 3, 4, 5],
  "label": "Work Alarm",
  "smartMode": {
    "enabled": true,
    "windowMinutes": 30,
    "sleepCycleOptimization": true
  }
}
```

**Response:**

```json
{
  "id": "alarm_456",
  "userId": "user_123",
  "targetWakeTime": "07:00",
  "calculatedWakeTime": "06:45",
  "nextAlarmTime": "2025-01-03T06:45:00Z",
  "sleepDuration": 480,
  "isActive": true,
  "label": "Work Alarm",
  "smartMode": {
    "enabled": true,
    "windowMinutes": 30,
    "sleepCycleOptimization": true,
    "confidence": 0.89
  },
  "createdAt": "2025-01-02T22:00:00Z"
}
```

#### Get Sleep Analytics

```http
GET /sleep/analytics/{userId}/weekly?startDate=2025-01-01&endDate=2025-01-07
Authorization: Bearer {jwt_token}
```

**Response:**

```json
{
  "period": {
    "start": "2025-01-01",
    "end": "2025-01-07",
    "type": "weekly"
  },
  "summary": {
    "averageSleepDuration": 462,
    "averageBedtime": "23:15",
    "averageWakeTime": "06:57",
    "sleepEfficiency": 0.87,
    "sleepQualityScore": 8.2
  },
  "sessions": [
    {
      "date": "2025-01-01",
      "bedtime": "23:00",
      "wakeTime": "07:00",
      "duration": 480,
      "quality": 8.5,
      "deepSleepMinutes": 120,
      "remSleepMinutes": 90,
      "interruptions": 2
    }
  ],
  "trends": {
    "sleepDurationTrend": "improving",
    "sleepQualityTrend": "stable",
    "bedtimeConsistency": 0.92
  }
}
```

### 3. Sports Community API

#### Search Nearby Clubs

```http
GET /sports/clubs/nearby?lat=37.7749&lng=-122.4194&radius=10&sport=tennis&limit=20
Authorization: Bearer {jwt_token}
```

**Response:**

```json
{
  "clubs": [
    {
      "id": "club_789",
      "name": "Golden Gate Tennis Club",
      "sport": "tennis",
      "location": {
        "address": "123 Market St, San Francisco, CA",
        "coordinates": {
          "lat": 37.7749,
          "lng": -122.4194
        },
        "distance": 2.5
      },
      "memberCount": 45,
      "maxMembers": 100,
      "skillLevel": "intermediate",
      "description": "Friendly tennis club for players of all levels",
      "images": ["https://cdn.daydii.com/clubs/club_789_1.jpg"],
      "nextActivity": {
        "date": "2025-01-03T10:00:00Z",
        "title": "Weekend Mixed Doubles"
      },
      "isPublic": true,
      "createdBy": "user_456",
      "createdAt": "2024-12-01T00:00:00Z"
    }
  ],
  "totalCount": 5,
  "hasMore": false
}
```

#### Join Club

```http
POST /sports/clubs/{clubId}/join
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "introduction": "Hi! I'm an intermediate tennis player looking to join regular games.",
  "skillLevel": "intermediate",
  "availability": ["weekends", "evening_weekdays"]
}
```

### 4. Habit Tracking API

#### Create Habit

```http
POST /habits
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "userId": "user_123",
  "title": "Morning Meditation",
  "description": "10 minutes of mindfulness meditation",
  "category": "wellness",
  "frequency": {
    "type": "daily",
    "daysOfWeek": [1, 2, 3, 4, 5, 6, 7]
  },
  "target": {
    "value": 10,
    "unit": "minutes"
  },
  "reminder": {
    "enabled": true,
    "time": "07:30",
    "message": "Time for your morning meditation"
  }
}
```

**Response:**

```json
{
  "id": "habit_101",
  "userId": "user_123",
  "title": "Morning Meditation",
  "description": "10 minutes of mindfulness meditation",
  "category": "wellness",
  "frequency": {
    "type": "daily",
    "daysOfWeek": [1, 2, 3, 4, 5, 6, 7]
  },
  "target": {
    "value": 10,
    "unit": "minutes"
  },
  "streak": {
    "current": 0,
    "longest": 0
  },
  "completions": {
    "total": 0,
    "thisWeek": 0,
    "thisMonth": 0
  },
  "isActive": true,
  "createdAt": "2025-01-02T15:00:00Z"
}
```

#### Complete Habit

```http
POST /habits/{habitId}/complete
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "completedAt": "2025-01-02T07:30:00Z",
  "value": 12,
  "notes": "Felt very centered today"
}
```

## Error Handling

### Standard Error Response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ],
    "requestId": "req_abc123",
    "timestamp": "2025-01-02T10:30:00Z"
  }
}
```

### Common Error Codes

| Code                      | HTTP Status | Description                  |
| ------------------------- | ----------- | ---------------------------- |
| `AUTHENTICATION_REQUIRED` | 401         | JWT token missing or invalid |
| `FORBIDDEN`               | 403         | Insufficient permissions     |
| `NOT_FOUND`               | 404         | Resource not found           |
| `VALIDATION_ERROR`        | 400         | Invalid request data         |
| `RATE_LIMIT_EXCEEDED`     | 429         | Too many requests            |
| `INTERNAL_ERROR`          | 500         | Server error                 |

### Error Handling in Client Code

```typescript
interface ApiError {
  code: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
  requestId: string;
  timestamp: string;
}

export async function handleApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData: { error: ApiError } = await response.json();

    switch (errorData.error.code) {
      case "AUTHENTICATION_REQUIRED":
        // Redirect to login
        throw new AuthenticationError(errorData.error.message);

      case "RATE_LIMIT_EXCEEDED":
        // Show rate limit message
        throw new RateLimitError(errorData.error.message);

      case "VALIDATION_ERROR":
        // Show field-specific errors
        throw new ValidationError(errorData.error.details);

      default:
        throw new ApiError(errorData.error.message);
    }
  }

  return response.json();
}
```

## Rate Limiting

### Limits by Endpoint Category

| Category        | Limit          | Window     |
| --------------- | -------------- | ---------- |
| General API     | 1000 requests  | 1 hour     |
| File Upload     | 100 uploads    | 1 hour     |
| AI Features     | 100 requests   | 1 hour     |
| Sync Operations | 500 operations | 1 hour     |
| Auth Endpoints  | 50 requests    | 15 minutes |

### Rate Limit Headers

```http
HTTP/1.1 200 OK
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1735689600
X-RateLimit-Window: 3600
```

### Handling Rate Limits

```typescript
export class ApiClient {
  private async makeRequest(url: string, options: RequestInit) {
    const response = await fetch(url, options);

    if (response.status === 429) {
      const resetTime = response.headers.get("X-RateLimit-Reset");
      const waitTime = resetTime
        ? parseInt(resetTime) * 1000 - Date.now()
        : 60000;

      throw new RateLimitError(
        `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds`,
        waitTime,
      );
    }

    return response;
  }
}
```

## Examples

### Complete Sleep Session Workflow

```typescript
// 1. Create sleep profile
const profile = await api.post("/sleep/profiles", {
  userId: "user_123",
  bedtimePreference: "23:00",
  wakeTimePreference: "07:00",
  sleepGoal: 480, // 8 hours
});

// 2. Create smart alarm
const alarm = await api.post("/sleep/smart-alarms", {
  userId: "user_123",
  targetWakeTime: "07:00",
  smartMode: { enabled: true, windowMinutes: 30 },
});

// 3. Record sleep session
const session = await api.post("/sleep/sessions", {
  userId: "user_123",
  bedtime: "2025-01-02T23:15:00Z",
  wakeTime: "2025-01-03T06:45:00Z",
  quality: 8,
  notes: "Woke up feeling refreshed",
});

// 4. Get analytics
const analytics = await api.get(`/sleep/analytics/user_123/weekly`);
```

### Sports Club Discovery Flow

```typescript
// 1. Search nearby clubs
const clubs = await api.get("/sports/clubs/nearby", {
  params: {
    lat: 37.7749,
    lng: -122.4194,
    radius: 10,
    sport: "tennis",
  },
});

// 2. Get club details
const clubDetails = await api.get(`/sports/clubs/${clubs[0].id}`);

// 3. Join club
await api.post(`/sports/clubs/${clubs[0].id}/join`, {
  introduction: "Looking forward to playing!",
  skillLevel: "intermediate",
});

// 4. Create activity
const activity = await api.post("/sports/activities", {
  clubId: clubs[0].id,
  title: "Weekend Practice",
  datetime: "2025-01-05T10:00:00Z",
  maxParticipants: 8,
});
```

### Habit Tracking Flow

```typescript
// 1. Create habit
const habit = await api.post("/habits", {
  userId: "user_123",
  title: "Daily Reading",
  frequency: { type: "daily" },
  target: { value: 30, unit: "minutes" },
});

// 2. Complete habit
await api.post(`/habits/${habit.id}/complete`, {
  completedAt: new Date().toISOString(),
  value: 35,
  notes: "Read chapter 3",
});

// 3. Get habit analytics
const analytics = await api.get(`/habits/${habit.id}/analytics`);
```

## WebSocket Events

### Real-time Activity Updates

```typescript
const ws = new WebSocket("wss://api.daydii.com/realtime/activities/act_123");

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  switch (data.type) {
    case "member_joined":
      console.log(`${data.user.name} joined the activity`);
      break;
    case "activity_updated":
      console.log("Activity details updated:", data.activity);
      break;
    case "activity_cancelled":
      console.log("Activity was cancelled");
      break;
  }
};
```

### Live Notifications

```typescript
const ws = new WebSocket(
  "wss://api.daydii.com/realtime/users/user_123/notifications",
);

ws.onmessage = (event) => {
  const notification = JSON.parse(event.data);

  // Show in-app notification
  showNotification({
    title: notification.title,
    message: notification.message,
    type: notification.type,
  });
};
```

## Testing

### Using curl

```bash
# Test authentication
curl -H "Authorization: Bearer $TOKEN" \
     "$API_URL/users/me"

# Test with invalid token
curl -H "Authorization: Bearer invalid_token" \
     "$API_URL/users/me"
# Should return 401 Unauthorized

# Test rate limiting
for i in {1..1010}; do
  curl -H "Authorization: Bearer $TOKEN" \
       "$API_URL/users/me" &
done
wait
# Should return 429 after 1000 requests
```

### Integration Tests

```typescript
describe("Sleep API", () => {
  let authToken: string;

  beforeAll(async () => {
    authToken = await getTestAuthToken();
  });

  test("should create smart alarm", async () => {
    const response = await fetch(`${API_URL}/sleep/smart-alarms`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: "test_user",
        targetWakeTime: "07:00",
        smartMode: { enabled: true },
      }),
    });

    expect(response.status).toBe(201);
    const alarm = await response.json();
    expect(alarm.id).toBeDefined();
    expect(alarm.calculatedWakeTime).toBeDefined();
  });
});
```

## SDK Examples

### TypeScript SDK

```typescript
import { DaydiiAPI } from "@daydii/api-client";

const api = new DaydiiAPI({
  baseUrl: "https://api.daydii.com/api/v1",
  getToken: () => clerk.session.getToken(),
});

// Type-safe API calls
const user = await api.users.get("user_123");
const alarm = await api.sleep.smartAlarms.create({
  userId: user.id,
  targetWakeTime: "07:00",
});
```

### React Native Integration

```typescript
import { DaydiiProvider, useDaydiiAPI } from '@daydii/react-native';

function App() {
  return (
    <ClerkProvider>
      <DaydiiProvider>
        <SleepScreen />
      </DaydiiProvider>
    </ClerkProvider>
  );
}

function SleepScreen() {
  const api = useDaydiiAPI();
  const { data: alarms, isLoading } = api.sleep.smartAlarms.useList();

  if (isLoading) return <Loading />;

  return (
    <View>
      {alarms.map(alarm => (
        <AlarmCard key={alarm.id} alarm={alarm} />
      ))}
    </View>
  );
}
```

---

**Next Steps:**

- [Service Architecture](./service-architecture.md)
- [Authentication Guide](./authentication.md)
- [Rate Limiting Details](./rate-limiting.md)
- [WebSocket Events](./websocket-events.md)
- [Error Codes Reference](./error-codes.md)
