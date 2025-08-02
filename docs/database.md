# 🗄️ Database Architecture - Daydii Wellness App

## Overview

Daydii uses a **hybrid database architecture** combining local SQLite for offline functionality with Supabase PostgreSQL for real-time community features. This approach prioritizes **privacy, performance, and seamless offline experience** while enabling social connectivity.

## 🏗️ Architecture Strategy

### **Local-First Philosophy**
- **Private data stays local**: Sleep, habits, focus sessions stored in SQLite
- **Community data syncs**: Sport clubs, public activities stored in Supabase
- **Offline capability**: Core app functions work without internet
- **Privacy by design**: Sensitive wellness data never leaves device

### **Data Classification**

| Data Type | Storage | Sync Strategy | Access Pattern |
|-----------|---------|---------------|----------------|
| Sleep Sessions | Local SQLite | Never synced | Private only |
| Habit Data | Local SQLite | Never synced | Private only |
| Focus Sessions | Local SQLite | Optional anonymized stats | Private only |
| User Profile | Supabase | Real-time sync | Public/Private |
| Sport Clubs | Supabase | Real-time sync | Community |
| Club Memberships | Supabase | Real-time sync | Community |
| Locations | Supabase (Read-only) | Cache locally | Public reference |

---

## 📱 Local Database (SQLite)

**Location**: Device storage via `expo-sqlite`  
**Purpose**: Private wellness data, offline functionality, visual preferences  
**Encryption**: AES-256 for sensitive data fields

### **Core Tables**

#### **sleep_sessions**
```sql
CREATE TABLE sleep_sessions (
  id TEXT PRIMARY KEY,
  user_local_id TEXT NOT NULL, -- Local user identifier
  date TEXT NOT NULL UNIQUE, -- ISO date string
  bedtime TEXT, -- ISO datetime string
  wake_time TEXT, -- ISO datetime string
  duration_minutes INTEGER,
  quality_score INTEGER CHECK (quality_score BETWEEN 1 AND 5),
  wake_method TEXT CHECK (wake_method IN ('music', 'podcast', 'rain', 'natural')),
  mood_rating INTEGER CHECK (mood_rating BETWEEN 1 AND 5),
  notes TEXT,
  visualization_data TEXT, -- JSON string for sleep river, mandala, etc.
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_sleep_sessions_date ON sleep_sessions(date);
CREATE INDEX idx_sleep_sessions_user ON sleep_sessions(user_local_id);
```

#### **habits**
```sql
CREATE TABLE habits (
  id TEXT PRIMARY KEY,
  user_local_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT CHECK (category IN ('morning', 'evening', 'wellness', 'productivity', 'custom')),
  target_frequency INTEGER DEFAULT 7, -- times per week
  is_active BOOLEAN DEFAULT 1,
  color_theme TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_habits_user ON habits(user_local_id);
CREATE INDEX idx_habits_active ON habits(is_active);
```

#### **habit_completions**
```sql
CREATE TABLE habit_completions (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  user_local_id TEXT NOT NULL,
  date TEXT NOT NULL, -- ISO date string
  completed_at TEXT DEFAULT (datetime('now')),
  notes TEXT,
  UNIQUE(habit_id, date)
);

CREATE INDEX idx_habit_completions_date ON habit_completions(date);
CREATE INDEX idx_habit_completions_habit ON habit_completions(habit_id);
```

#### **focus_sessions**
```sql
CREATE TABLE focus_sessions (
  id TEXT PRIMARY KEY,
  user_local_id TEXT NOT NULL,
  started_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT,
  duration_minutes INTEGER NOT NULL,
  session_type TEXT NOT NULL CHECK (session_type IN ('focus', 'short_break', 'long_break')),
  background_sound TEXT CHECK (background_sound IN ('music', 'rain', 'silent')),
  was_completed BOOLEAN DEFAULT 0,
  interruption_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_focus_sessions_date ON focus_sessions(date(started_at));
CREATE INDEX idx_focus_sessions_user ON focus_sessions(user_local_id);
```

#### **user_preferences**
```sql
CREATE TABLE user_preferences (
  id TEXT PRIMARY KEY,
  user_local_id TEXT NOT NULL UNIQUE,
  -- Sleep preferences
  sleep_target_hours INTEGER DEFAULT 8,
  sleep_target_bedtime TEXT DEFAULT '22:00',
  sleep_wake_method TEXT DEFAULT 'gentle' CHECK (sleep_wake_method IN ('gentle', 'balanced', 'strict')),
  -- Focus preferences
  focus_default_duration INTEGER DEFAULT 25,
  focus_break_duration INTEGER DEFAULT 5,
  focus_sound_preference TEXT DEFAULT 'rain' CHECK (focus_sound_preference IN ('music', 'rain', 'silent')),
  -- Visual preferences
  preferred_visualizations TEXT, -- JSON array of favorite visualization types
  color_scheme_preference TEXT DEFAULT 'auto',
  -- Notifications
  notifications_enabled BOOLEAN DEFAULT 1,
  haptic_feedback_enabled BOOLEAN DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

#### **sleep_visualizations**
```sql
CREATE TABLE sleep_visualizations (
  id TEXT PRIMARY KEY,
  user_local_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('river', 'mandala', 'landscape', 'wave', 'architecture', 'garden')),
  is_favorite BOOLEAN DEFAULT 0,
  color_scheme TEXT, -- JSON color configuration
  last_used TEXT DEFAULT (datetime('now')),
  usage_count INTEGER DEFAULT 0,
  UNIQUE(user_local_id, type)
);
```

### **Local Database Operations**

#### **Connection Setup**
```typescript
// src/services/LocalDatabase.ts
import * as SQLite from 'expo-sqlite';

class LocalDatabase {
  private db: SQLite.SQLiteDatabase;

  async initialize() {
    this.db = await SQLite.openDatabaseAsync('daydii.db');
    await this.runMigrations();
  }

  async runMigrations() {
    // Create tables and indices
    await this.db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
    `);
    // ... table creation statements
  }
}
```

#### **Data Access Patterns**
```typescript
// Sleep data operations
async addSleepSession(session: SleepSession): Promise<void> {
  const stmt = await this.db.prepareAsync(`
    INSERT INTO sleep_sessions (id, user_local_id, date, bedtime, wake_time, duration_minutes, quality_score, visualization_data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  await stmt.executeAsync([
    session.id,
    session.userLocalId,
    session.date,
    session.bedtime?.toISOString(),
    session.wakeTime?.toISOString(),
    session.durationMinutes,
    session.qualityScore,
    JSON.stringify(session.visualizationData)
  ]);
  
  await stmt.finalizeAsync();
}

// Habit tracking operations
async getHabitsForDate(date: string): Promise<HabitWithCompletion[]> {
  return await this.db.getAllAsync(`
    SELECT h.*, hc.completed_at, hc.notes as completion_notes
    FROM habits h
    LEFT JOIN habit_completions hc ON h.id = hc.habit_id AND hc.date = ?
    WHERE h.is_active = 1
    ORDER BY h.sort_order, h.created_at
  `, [date]);
}
```

---

## 🌐 Supabase Database (PostgreSQL)

**Purpose**: Community features, user profiles, sport clubs, real-time synchronization  
**Security**: Row Level Security (RLS) policies for all tables

### **Authentication & User Management**

#### **users** (Extends Supabase auth.users)
```sql
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  -- Location (privacy-focused, no GPS coordinates)
  location_country TEXT DEFAULT 'Vietnam',
  location_city TEXT,
  location_ward TEXT,
  -- Privacy settings
  privacy_settings JSONB DEFAULT '{
    "profile_visible": true,
    "location_visible": false,
    "activity_visible": false,
    "stats_visible": false
  }'::jsonb,
  -- Preferences
  sport_preferences JSONB DEFAULT '{
    "max_distance": 10,
    "preferred_sports": [],
    "preferred_times": {"earliest": "05:00", "latest": "08:00"},
    "notifications_enabled": true
  }'::jsonb,
  -- Metadata
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view public profiles" ON users
  FOR SELECT USING (
    privacy_settings->>'profile_visible' = 'true'
    OR auth.uid() = id
  );

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
```

### **Sport Community System**

#### **sport_clubs**
```sql
CREATE TABLE sport_clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sport_type TEXT NOT NULL CHECK (sport_type IN (
    'running', 'cycling', 'tennis', 'basketball', 'volleyball', 
    'swimming', 'hiking', 'yoga', 'soccer', 'badminton', 
    'table_tennis', 'other'
  )),
  -- Location (no GPS coordinates for privacy)
  location_description TEXT NOT NULL,
  location_country TEXT DEFAULT 'Vietnam',
  location_city TEXT,
  location_ward TEXT,
  -- Settings
  is_public BOOLEAN DEFAULT true,
  requires_approval BOOLEAN DEFAULT false,
  max_members INTEGER,
  -- Media
  image_url TEXT,
  -- Metadata
  member_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE sport_clubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view public clubs" ON sport_clubs
  FOR SELECT USING (is_public = true);

CREATE POLICY "Members can view their clubs" ON sport_clubs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM club_members 
      WHERE club_id = sport_clubs.id 
      AND user_id = auth.uid() 
      AND status = 'active'
    )
  );

CREATE POLICY "Creators can update their clubs" ON sport_clubs
  FOR UPDATE USING (created_by = auth.uid());
```

#### **club_members**
```sql
CREATE TABLE club_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES sport_clubs(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('creator', 'admin', 'member')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('active', 'pending', 'inactive')),
  join_message TEXT,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(club_id, user_id)
);

-- Auto-update club member count
CREATE OR REPLACE FUNCTION update_club_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'active' THEN
    UPDATE sport_clubs 
    SET member_count = member_count + 1 
    WHERE id = NEW.club_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'active' AND NEW.status = 'active' THEN
      UPDATE sport_clubs 
      SET member_count = member_count + 1 
      WHERE id = NEW.club_id;
    ELSIF OLD.status = 'active' AND NEW.status != 'active' THEN
      UPDATE sport_clubs 
      SET member_count = member_count - 1 
      WHERE id = NEW.club_id;
    END IF;
  ELSIF TG_OP = 'DELETE' AND OLD.status = 'active' THEN
    UPDATE sport_clubs 
    SET member_count = member_count - 1 
    WHERE id = OLD.club_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER club_member_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON club_members
  FOR EACH ROW EXECUTE FUNCTION update_club_member_count();
```

#### **club_meeting_times**
```sql
CREATE TABLE club_meeting_times (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES sport_clubs(id) ON DELETE CASCADE,
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL,
  is_regular BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### **Location Reference System**

#### **locations** (Read-only reference data)
```sql
CREATE TABLE locations (
  id TEXT PRIMARY KEY, -- VN-HN, VN-HCM, etc.
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES locations(id),
  type TEXT NOT NULL CHECK (type IN ('country', 'city', 'province', 'ward')),
  search_terms TEXT[], -- For fuzzy matching
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pre-populate with Vietnam locations
INSERT INTO locations VALUES 
  ('VN', 'Vietnam', NULL, 'country', '{"vietnam", "viet nam"}', 1, true, NOW()),
  ('VN-HN', 'Hà Nội', 'VN', 'city', '{"hanoi", "ha noi", "capital"}', 1, true, NOW()),
  ('VN-HCM', 'TP. Hồ Chí Minh', 'VN', 'city', '{"ho chi minh", "hcmc", "saigon"}', 2, true, NOW());
  -- ... (full dataset from vietnamLocations.ts)
```

### **Real-time Features**

#### **activity_feed** (Optional future feature)
```sql
CREATE TABLE activity_feed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (activity_type IN (
    'club_created', 'club_joined', 'new_member_joined'
  )),
  entity_id UUID, -- club_id, etc.
  data JSONB,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Only show public activities or user's own activities
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View public activities or own" ON activity_feed
  FOR SELECT USING (
    is_public = true 
    OR user_id = auth.uid()
  );
```

---

## ✅ **IMPLEMENTATION STATUS**

### **Completed Features**

**🗄️ Database Setup:**
- ✅ All Supabase tables created with proper schema
- ✅ Vietnam locations data inserted (104 locations: 6 cities + 28 provinces + 70 wards)
- ✅ Database functions and triggers implemented
- ✅ TypeScript types generated and exported
- ✅ Sample data created for testing

**🔧 Service Layer:**
- ✅ Complete `SupabaseService.ts` with all CRUD operations
- ✅ Real-time subscriptions for club updates
- ✅ Location search and hierarchy support
- ✅ Type-safe methods using generated types

**⚡ React Integration:**
- ✅ Custom hooks for all major operations (`useSupabase.ts`)
- ✅ Real-time club updates with subscriptions
- ✅ Location search with debouncing
- ✅ Club management (create, join, leave)
- ✅ Test utilities for development

**🧪 Sample Data:**
- ✅ 3 sample users with realistic profiles
- ✅ 5 sport clubs across Vietnam cities
- ✅ Cross-memberships and pending approvals
- ✅ Meeting schedules and activity feed entries

### **Development Status**

**Current State**: 
- RLS (Row Level Security) **temporarily disabled** for easier development
- All tables are **publicly accessible** for testing
- Sample data ready for immediate testing

**Production Readiness**: 
- Re-enable RLS policies before production deployment
- Add authentication integration
- Implement proper user session management

---

## 🔄 Data Synchronization Strategy

### **Sync Architecture**

```typescript
// src/services/DataSyncService.ts
class DataSyncService {
  // User profile sync (bi-directional)
  async syncUserProfile(): Promise<void> {
    const localUser = await this.getLocalUserProfile();
    const remoteUser = await supabase.auth.getUser();
    
    if (localUser?.updated_at < remoteUser?.updated_at) {
      await this.updateLocalUserProfile(remoteUser);
    } else if (localUser?.updated_at > remoteUser?.updated_at) {
      await this.updateRemoteUserProfile(localUser);
    }
  }

  // Club data sync (download only)
  async syncNearbyClubs(userLocation: UserLocation): Promise<void> {
    const { data: clubs } = await supabase
      .from('sport_clubs')
      .select(`
        *,
        club_members(count),
        club_meeting_times(*)
      `)
      .eq('location_city', userLocation.city)
      .eq('is_public', true);
    
    await this.cacheClubsLocally(clubs);
  }

  // Anonymous wellness statistics (opt-in)
  async syncAnonymousStats(): Promise<void> {
    const user = await this.getLocalUserProfile();
    if (!user.allowAnonymousStats) return;

    const monthlyStats = await this.generateAnonymousStats();
    await supabase.from('anonymous_wellness_stats').upsert(monthlyStats);
  }
}
```

### **Conflict Resolution**
- **User Profile**: Last-write-wins with conflict UI
- **Club Memberships**: Server authoritative
- **Local Wellness Data**: Never synced, always local

### **Offline Behavior**
- **Club Discovery**: Show cached clubs with "last updated" indicator
- **Join Requests**: Queue locally, sync when online
- **Core Features**: Full functionality (sleep, habits, focus) work offline

---

## 🛡️ Security & Privacy

### **Row Level Security (RLS)**

All Supabase tables use RLS policies to ensure:
- Users can only access their own data
- Public club information is accessible to all
- Private user data requires explicit permission

### **Data Encryption**

```typescript
// Local SQLite encryption for sensitive fields
class EncryptionService {
  private key: string;

  async encryptSensitiveData(data: any): Promise<string> {
    // Encrypt notes, personal reflections
    return AES.encrypt(JSON.stringify(data), this.key).toString();
  }

  async decryptSensitiveData(encryptedData: string): Promise<any> {
    const bytes = AES.decrypt(encryptedData, this.key);
    return JSON.parse(bytes.toString(enc.Utf8));
  }
}
```

### **Privacy Controls**

```sql
-- User privacy settings structure
"privacy_settings": {
  "profile_visible": true,        -- Can others see basic profile
  "location_visible": false,      -- Show city/ward in club searches
  "activity_visible": false,      -- Show in activity feeds
  "stats_visible": false,         -- Share anonymous wellness stats
  "allow_club_invites": true      -- Receive club invitations
}
```

---

## 🚀 Setup & Migration

### **Supabase Database (Completed)**

**✅ Live Database**: `https://cqezfuuwkomoqqnjsobg.supabase.co`

**Tables Created:**
- `users` - User profiles and preferences
- `sport_clubs` - Sport community clubs  
- `club_members` - Membership relationships
- `club_meeting_times` - Meeting schedules
- `locations` - Vietnam administrative locations
- `activity_feed` - Community activity tracking

**Functions & Triggers:**
- `search_nearby_clubs()` - Location-based club discovery
- `create_activity_entry()` - Activity feed management
- `update_club_member_count()` - Auto-update member counts
- `add_creator_as_member()` - Auto-add creators as members

**Sample Data Ready:**
```sql
-- 3 Users across Vietnam
SELECT username, location_city FROM users;
-- alice_runner    | Thành phố Hồ Chí Minh
-- bob_cyclist     | Hà Nội  
-- carol_tennis    | Đà Nẵng

-- 5 Active Sport Clubs
SELECT name, sport_type, member_count FROM sport_clubs;
-- HCMC Early Runners        | running    | 2
-- Hanoi Cycling Club        | cycling    | 1  
-- Da Nang Tennis Enthusiasts| tennis     | 1
-- Saigon Yoga Collective    | yoga       | 1
-- Hanoi Swimming Squad      | swimming   | 1
```

### **Local Database Setup**

```typescript
// src/services/DatabaseSetup.ts
export async function initializeLocalDatabase(): Promise<void> {
  const db = await SQLite.openDatabaseAsync('daydii.db');
  
  // Enable WAL mode for better performance
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  
  // Run migrations
  const migrations = await import('./migrations');
  await migrations.runAllMigrations(db);
}
```

### **Integration Testing**

```typescript
// Test database connectivity
import { useSupabaseTest } from './hooks/useSupabase';

function TestComponent() {
  const { isConnected, testData, loading, testConnection } = useSupabaseTest();
  
  useEffect(() => {
    testConnection(); // Test on component mount
  }, []);
  
  return (
    <View>
      {isConnected ? (
        <Text>✅ Connected! Found {testData.clubs} clubs</Text>
      ) : (
        <Text>❌ Connection failed</Text>
      )}
    </View>
  );
}
```

### **Migration Strategy**

```typescript
// Migration versioning for local SQLite
interface Migration {
  version: number;
  name: string;
  up: (db: SQLite.SQLiteDatabase) => Promise<void>;
  down: (db: SQLite.SQLiteDatabase) => Promise<void>;
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_local_schema',
    up: async (db) => {
      // Create sleep_sessions, habits, focus_sessions tables
    },
    down: async (db) => {
      // Rollback local tables
    }
  }
];
```

---

## 📊 Data Flow Examples

### **Club Discovery Flow**
1. User opens Sport screen
2. App queries local cached clubs
3. Background sync fetches latest clubs from Supabase
4. Real-time subscription updates club member counts
5. User interactions (join/leave) sync immediately

### **Habit Tracking Flow**
1. User marks habit complete
2. Data saved to local SQLite immediately
3. Visual updates reflect in UI instantly
4. No remote sync (privacy-first)
5. Optional anonymous aggregated stats sync monthly

### **Sleep Data Flow**
1. User logs sleep session
2. Data encrypted and stored locally
3. Visualization metadata calculated and cached
4. Sleep history rendered from local data only
5. Never synced to remote servers

---

## 🔧 Development Commands

### **Supabase Operations (Completed)**
```bash
# Database already set up and ready!
✅ Tables created with schema
✅ Sample data inserted  
✅ Functions and triggers active
✅ TypeScript types generated
```

### **Local Database Operations**
```bash
# Local database operations (TODO: implement)
npm run db:reset          # Reset local SQLite database
npm run db:migrate        # Run pending migrations  
npm run db:seed           # Add sample data for development
```

### **API Usage Examples**

**Test Connection:**
```typescript
import { SupabaseService } from './services/SupabaseService';

// Test basic connectivity
const clubs = await SupabaseService.getPublicClubs(5);
console.log(`Found ${clubs.length} clubs`);
```

**Search Clubs:**
```typescript
// Search for running clubs in HCMC
const nearbyClubs = await SupabaseService.searchNearbyClubs(
  'Thành phố Hồ Chí Minh',  // user city
  'Bến Thành',               // user ward  
  ['running', 'yoga']        // sport types
);
```

**Real-time Updates:**
```typescript
// Subscribe to club updates
const subscription = SupabaseService.subscribeToClubUpdates(clubId, (payload) => {
  console.log('Club updated:', payload);
});

// Don't forget to unsubscribe
subscription.unsubscribe();
```

---

## 📈 **Next Steps**

### **Immediate Integration**
1. **Test in React Native app** - Use the provided hooks in your screens
2. **Create Sport Screen UI** - Build the club discovery interface  
3. **Add authentication** - Integrate with Supabase Auth
4. **Implement local SQLite** - Set up private wellness data storage

### **Production Readiness**
1. **Re-enable RLS policies** - Secure data access
2. **Add user authentication** - Proper session management
3. **Implement data caching** - Offline club discovery
4. **Add error handling** - Robust error management

This hybrid architecture ensures **privacy-first wellness tracking** while enabling **vibrant community features** through real-time synchronization. The local SQLite database keeps personal data secure while Supabase powers the social sport club discovery platform.