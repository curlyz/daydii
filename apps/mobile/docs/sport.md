# Sport Screen Specification

## 🏃‍♂️ Overview

The Sport Screen replaces the current Healing Screen to become a **community-driven sports club discovery platform** for early morning athletes. This screen enables users to find, create, and join local sports clubs without requiring complex mapping interfaces.

## 🎯 Core Concept

**"Find Your Pack"** - Connect with like-minded early morning sports enthusiasts in your area through a simple, list-based interface that prioritizes community building over geographic complexity.

---

## 🔧 Technical Requirements

### **Geolocation Service**
- **Purpose**: Proximity-based club discovery
- **Implementation**: `expo-location` for device location access
- **Privacy**: Location used only for distance calculation, not stored
- **Fallback**: Manual location input option

### **Data Storage**
- **Local**: SQLite database for club data caching
- **Remote**: Cloud sync for real-time club updates
- **Offline**: Cached club listings available without internet

### **Image Handling**
- **Upload**: Club profile images via `expo-image-picker`
- **Storage**: Cloud storage with local caching
- **Optimization**: Image compression and resizing

---

## 🎨 UI/UX Design

### **Visual Identity**
- **Gradient**: Energetic sport-focused colors
  - Primary: `#FF6B35` → `#FF8E3C` (Orange energy)
  - Secondary: `#4ECDC4` → `#44A08D` (Fresh mint)
- **Icons**: Sport-specific iconography (running, cycling, tennis, etc.)
- **Cards**: Glassmorphism with sport-themed depth

### **Navigation Update**
```typescript
// Updated SwipeNavigator SCREEN_CONFIG
{
  name: 'Sport',
  component: SportScreen,
  gradient: ['#FF6B35', '#FF8E3C'],
  backgroundType: 'sport' as const,
  description: 'Find your pack',
  shortName: 'Sport',
  title: 'Sport',
  subtitle: 'Connect with local athletes',
}
```

---

## 📱 Screen Structure

### **1. Hero Section**
```
┌─────────────────────────────────────┐
│  🏃‍♂️ Find Your Pack                   │
│  Join 23 clubs near you             │
│  📍 Within 5 km • Updated 2 min ago │
└─────────────────────────────────────┘
```

### **2. Quick Actions**
```
┌─────────────────────────────────────┐
│ [➕ Create Club] [🔍 Filter] [📍 Range] │
└─────────────────────────────────────┘
```

### **3. Club List**
```
┌─────────────────────────────────────┐
│ 🏃 Morning Runners Club              │
│ 📍 2.3 km • 👥 12 members • 🌅 6:00 AM │
│ "Early birds who love 5K runs"      │
│ [View Details] [Quick Join]         │
├─────────────────────────────────────┤
│ 🚴 Cycling Enthusiasts              │
│ 📍 1.8 km • 👥 8 members • 🌅 5:30 AM  │
│ "Road cycling through city parks"   │
│ [View Details] [Quick Join]         │
└─────────────────────────────────────┘
```

---

## 🏗️ Core Features

### **1. Club Discovery**
- **List View**: Simple, scrollable club listings
- **Distance Display**: Show proximity in km/miles
- **Member Count**: Active member indicators
- **Meeting Times**: When clubs typically meet
- **Activity Type**: Running, cycling, tennis, etc.

### **2. Club Management**
- **Create New Club**: 
  - Club name and description
  - Sport type selection
  - Meeting location (text-based)
  - Typical meeting times
  - Club image upload
- **Edit Existing**: Update club information
- **Member Management**: View and manage club membership

### **3. Join/Leave System**
- **Quick Join**: One-tap joining for public clubs
- **Join Requests**: For clubs requiring approval
- **Leave Club**: Simple departure process
- **Club Status**: Member, pending, or visitor

### **4. Community Features**
- **Club Profiles**: Detailed club information
- **Member Listings**: See who's in your club
- **Activity Types**: Filter by sport categories
- **Meeting Schedules**: When and where clubs meet

---

## 💾 Data Models

### **Club Interface**
```typescript
interface SportClub {
  id: string;
  name: string;
  description: string;
  sportType: SportType;
  location: {
    description: string; // "Central Park Entrance"
    latitude?: number;
    longitude?: number;
  };
  meetingTimes: MeetingTime[];
  members: ClubMember[];
  isPublic: boolean;
  requiresApproval: boolean;
  image?: string;
  createdBy: string;
  createdAt: Date;
  lastActive: Date;
}

interface MeetingTime {
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string; // "06:00"
  duration: number; // minutes
  isRegular: boolean;
}

interface ClubMember {
  userId: string;
  username: string;
  joinedAt: Date;
  role: 'creator' | 'admin' | 'member';
  status: 'active' | 'pending' | 'inactive';
}

type SportType = 
  | 'running'
  | 'cycling' 
  | 'tennis'
  | 'basketball'
  | 'volleyball'
  | 'swimming'
  | 'hiking'
  | 'yoga'
  | 'other';
```

### **User Preferences**
```typescript
interface SportPreferences {
  preferredSports: SportType[];
  maxDistance: number; // km
  preferredTimes: TimeRange[];
  notificationsEnabled: boolean;
}
```

---

## 🔄 User Flows

### **1. Discover Clubs**
```
Open Sport Screen → 
View nearby clubs → 
Filter by sport/distance → 
Select club → 
View details → 
Join club
```

### **2. Create Club**
```
Tap "Create Club" → 
Fill club details → 
Choose sport type → 
Set meeting times → 
Upload club image → 
Submit for approval → 
Share with friends
```

### **3. Manage Membership**
```
View "My Clubs" → 
Select club → 
View member list → 
Manage joining requests → 
Update club information → 
Schedule meetups
```

---

## 🔧 Implementation Phases

### **Phase 1: Core Discovery** ⭐ (MVP)
- Basic club listing with distance
- Simple club creation form
- Join/leave functionality
- Location-based filtering

### **Phase 2: Enhanced Community** 
- Club image uploads
- Member management system
- Meeting time scheduling
- Push notifications for meetups

### **Phase 3: Advanced Features**
- Club recommendations based on preferences
- Integration with fitness tracking
- Event scheduling within clubs
- Achievement system for participation

---

## 🎯 Success Metrics

### **Engagement Metrics**
- **Club Discovery Rate**: Clubs viewed per session
- **Join Rate**: % of club views that result in joins
- **Retention Rate**: % of users returning to use Sport Screen
- **Club Creation Rate**: New clubs created per week

### **Community Health**
- **Active Clubs**: Clubs with recent activity
- **Member Participation**: Average members per club
- **Geographic Coverage**: Club distribution across areas
- **User Satisfaction**: Ratings and feedback

---

## 🛡️ Privacy & Safety

### **Location Privacy**
- Location used only for distance calculation
- No persistent location storage
- User can manually set general area

### **Community Safety**
- Club reporting system
- Member verification options
- Safe meeting place recommendations
- Emergency contact sharing

### **Data Protection**
- Minimal personal data collection
- Local data encryption
- GDPR/CCPA compliance
- User data deletion options

---

## 🚀 Future Enhancements

### **Advanced Matching**
- AI-powered club recommendations
- Skill level matching
- Schedule compatibility analysis
- Friend network integration

### **Gamification**
- Participation streaks
- Club loyalty rewards
- Achievement badges
- Community challenges

### **Integration Opportunities**
- Calendar app integration
- Fitness tracker sync
- Weather-based recommendations
- Social media sharing

---

## 📝 Technical Notes

### **Geolocation Implementation**
```typescript
// Distance calculation without storing coordinates
const calculateDistance = (userLat: number, userLon: number, clubLat: number, clubLon: number): number => {
  // Haversine formula for distance calculation
  // Returns distance in kilometers
};

// Privacy-first location handling
const getUserProximity = async (): Promise<{latitude: number, longitude: number} | null> => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  
  const location = await Location.getCurrentPositionAsync({});
  // Use coordinates for distance calculation only
  // Do not store in database
  return location.coords;
};
```

### **Database Schema**
```sql
-- Clubs table
CREATE TABLE sport_clubs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  sport_type TEXT NOT NULL,
  location_description TEXT,
  location_lat REAL,
  location_lon REAL,
  is_public BOOLEAN DEFAULT 1,
  requires_approval BOOLEAN DEFAULT 0,
  image_url TEXT,
  created_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_active DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Club members relationship
CREATE TABLE club_members (
  club_id TEXT,
  user_id TEXT,
  username TEXT,
  role TEXT DEFAULT 'member',
  status TEXT DEFAULT 'active',
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (club_id, user_id)
);
```

This Sport Screen transforms the app from individual wellness focus to community-driven fitness engagement, encouraging users to find their local athlete community while maintaining the app's core morning routine and health optimization philosophy.