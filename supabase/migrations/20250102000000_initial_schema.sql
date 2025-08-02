-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (synced with Clerk)
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_user_id TEXT UNIQUE NOT NULL, -- Links to Clerk
  revenuecat_user_id TEXT,             -- Links to RevenueCat
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  
  -- Subscription data (synced from RevenueCat)
  subscription_status TEXT DEFAULT 'free' CHECK (
    subscription_status IN ('free', 'trial', 'premium', 'pro', 'cancelled', 'expired')
  ),
  subscription_tier TEXT DEFAULT 'free' CHECK (
    subscription_tier IN ('free', 'premium', 'pro')
  ),
  subscription_expires_at TIMESTAMP WITH TIME ZONE,
  subscription_will_renew BOOLEAN DEFAULT FALSE,
  subscription_original_purchase_date TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User preferences and app data
CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- App preferences
  sleep_goal_hours INTEGER DEFAULT 8 CHECK (sleep_goal_hours >= 4 AND sleep_goal_hours <= 12),
  focus_session_duration INTEGER DEFAULT 25 CHECK (focus_session_duration >= 5 AND focus_session_duration <= 120),
  notification_enabled BOOLEAN DEFAULT TRUE,
  theme_preference TEXT DEFAULT 'auto' CHECK (theme_preference IN ('auto', 'light', 'dark')),
  
  -- Location data
  location_lat DECIMAL,
  location_lng DECIMAL,
  location_city TEXT,
  location_country TEXT,
  location_display_name TEXT,
  
  -- Sports preferences
  preferred_sports TEXT[],
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- Sleep tracking data (premium feature)
CREATE TABLE sleep_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  quality_score INTEGER CHECK (quality_score >= 1 AND quality_score <= 10),
  notes TEXT,
  
  -- Premium analytics fields
  deep_sleep_minutes INTEGER,
  light_sleep_minutes INTEGER,
  rem_sleep_minutes INTEGER,
  awake_minutes INTEGER,
  sleep_efficiency DECIMAL CHECK (sleep_efficiency >= 0 AND sleep_efficiency <= 100),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Focus sessions (freemium model)
CREATE TABLE focus_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  task_description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  session_type TEXT DEFAULT 'focus' CHECK (session_type IN ('focus', 'break', 'long_break')),
  
  -- Premium features
  interruptions_count INTEGER DEFAULT 0,
  productivity_score INTEGER CHECK (productivity_score >= 1 AND productivity_score <= 10),
  tags TEXT[],
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habit tracking
CREATE TABLE habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  target_frequency INTEGER DEFAULT 1, -- times per day
  target_days_per_week INTEGER DEFAULT 7 CHECK (target_days_per_week >= 1 AND target_days_per_week <= 7),
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Premium features
  reminder_times TIME[],
  reward_points INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habit completion tracking
CREATE TABLE habit_completions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habit_id UUID REFERENCES habits(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completion_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  
  UNIQUE(habit_id, completion_date)
);

-- Sports clubs (location-based)
CREATE TABLE sport_clubs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  sport_type TEXT NOT NULL CHECK (
    sport_type IN ('running', 'cycling', 'tennis', 'basketball', 'volleyball', 
                   'swimming', 'hiking', 'yoga', 'soccer', 'badminton', 'table_tennis', 'other')
  ),
  
  -- Location data
  location_lat DECIMAL NOT NULL,
  location_lng DECIMAL NOT NULL,
  location_description TEXT,
  location_city TEXT,
  location_country TEXT,
  
  -- Club metadata
  member_count INTEGER DEFAULT 0 CHECK (member_count >= 0),
  max_members INTEGER,
  is_public BOOLEAN DEFAULT TRUE,
  requires_approval BOOLEAN DEFAULT FALSE,
  premium_only BOOLEAN DEFAULT FALSE, -- Premium feature
  
  -- Contact info
  contact_email TEXT,
  contact_phone TEXT,
  website_url TEXT,
  
  -- Meeting schedule
  meeting_times JSONB, -- Flexible schedule storage
  
  -- Moderation
  is_verified BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES profiles(id),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User club memberships
CREATE TABLE club_memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  club_id UUID REFERENCES sport_clubs(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'member' CHECK (status IN ('pending', 'member', 'admin', 'banned')),
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'moderator', 'admin')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, club_id)
);

-- Subscription history (audit trail)
CREATE TABLE subscription_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('purchase', 'renewal', 'cancellation', 'expiration', 'trial_start', 'trial_end', 'refund')
  ),
  old_status TEXT,
  new_status TEXT,
  product_id TEXT,
  price_amount DECIMAL,
  currency TEXT,
  revenuecat_transaction_id TEXT,
  revenuecat_original_transaction_id TEXT,
  event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Feature usage tracking
CREATE TABLE feature_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  feature_name TEXT NOT NULL,
  usage_count INTEGER DEFAULT 1,
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB, -- Store additional context
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id, feature_name)
);

-- App analytics and metrics
CREATE TABLE app_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_end TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER,
  screens_visited TEXT[],
  features_used TEXT[],
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_profiles_clerk_user_id ON profiles(clerk_user_id);
CREATE INDEX idx_profiles_subscription_status ON profiles(subscription_status);
CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX idx_sleep_sessions_user_id ON sleep_sessions(user_id);
CREATE INDEX idx_sleep_sessions_start_time ON sleep_sessions(start_time);
CREATE INDEX idx_focus_sessions_user_id ON focus_sessions(user_id);
CREATE INDEX idx_focus_sessions_created_at ON focus_sessions(created_at);
CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_habit_completions_habit_id ON habit_completions(habit_id);
CREATE INDEX idx_habit_completions_date ON habit_completions(completion_date);
CREATE INDEX idx_sport_clubs_location ON sport_clubs(location_lat, location_lng);
CREATE INDEX idx_sport_clubs_sport_type ON sport_clubs(sport_type);
CREATE INDEX idx_sport_clubs_city ON sport_clubs(location_city);
CREATE INDEX idx_club_memberships_user_id ON club_memberships(user_id);
CREATE INDEX idx_club_memberships_club_id ON club_memberships(club_id);
CREATE INDEX idx_subscription_events_user_id ON subscription_events(user_id);
CREATE INDEX idx_feature_usage_user_id ON feature_usage(user_id);
CREATE INDEX idx_app_sessions_user_id ON app_sessions(user_id);

-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sport_clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_sessions ENABLE ROW LEVEL SECURITY;

-- Row Level Security Policies

-- Profiles: Users can view/update their own profile, service role can manage all
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.jwt() ->> 'sub' = clerk_user_id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.jwt() ->> 'sub' = clerk_user_id);

CREATE POLICY "Service role can manage all profiles" ON profiles
  FOR ALL USING (auth.role() = 'service_role');

-- User preferences: Users can manage their own preferences
CREATE POLICY "Users can access own preferences" ON user_preferences
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Sleep sessions: Users can access their own sleep data
CREATE POLICY "Users can access own sleep data" ON sleep_sessions
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Focus sessions: Users can access their own focus data
CREATE POLICY "Users can access own focus sessions" ON focus_sessions
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Habits: Users can manage their own habits
CREATE POLICY "Users can access own habits" ON habits
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Habit completions: Users can manage their own completions
CREATE POLICY "Users can access own habit completions" ON habit_completions
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Sport clubs: Public clubs viewable by all, premium clubs require subscription
CREATE POLICY "Public clubs are viewable" ON sport_clubs
  FOR SELECT USING (
    is_public = TRUE AND (
      premium_only = FALSE OR
      EXISTS (
        SELECT 1 FROM profiles 
        WHERE clerk_user_id = auth.jwt() ->> 'sub' 
        AND subscription_tier IN ('premium', 'pro')
      )
    )
  );

CREATE POLICY "Users can create clubs" ON sport_clubs
  FOR INSERT WITH CHECK (
    created_by IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

CREATE POLICY "Club creators can update their clubs" ON sport_clubs
  FOR UPDATE USING (
    created_by IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Club memberships: Users can view memberships for clubs they're in
CREATE POLICY "Users can view club memberships" ON club_memberships
  FOR SELECT USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    ) OR
    club_id IN (
      SELECT club_id FROM club_memberships 
      WHERE user_id IN (
        SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
      )
    )
  );

CREATE POLICY "Users can manage own memberships" ON club_memberships
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Subscription events: Users can view their own subscription history
CREATE POLICY "Users can view own subscription events" ON subscription_events
  FOR SELECT USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Feature usage: Users can view their own usage data
CREATE POLICY "Users can access own feature usage" ON feature_usage
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- App sessions: Users can view their own session data
CREATE POLICY "Users can access own sessions" ON app_sessions
  FOR ALL USING (
    user_id IN (
      SELECT id FROM profiles WHERE clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- Functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at columns
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sleep_sessions_updated_at BEFORE UPDATE ON sleep_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_habits_updated_at BEFORE UPDATE ON habits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sport_clubs_updated_at BEFORE UPDATE ON sport_clubs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample data for testing
INSERT INTO sport_clubs (name, description, sport_type, location_lat, location_lng, location_description, location_city, is_public, premium_only) VALUES
('Morning Runners Club', 'Join us for energizing morning runs through the city parks', 'running', 37.7749, -122.4194, 'Golden Gate Park, San Francisco', 'San Francisco', true, false),
('Cycling Enthusiasts SF', 'Weekend cycling adventures around the Bay Area', 'cycling', 37.7849, -122.4094, 'Marina District, San Francisco', 'San Francisco', true, false),
('Tennis Club Elite', 'Premium tennis club with professional coaching', 'tennis', 37.7949, -122.3994, 'Pacific Heights, San Francisco', 'San Francisco', true, true),
('Basketball Warriors', 'Street basketball games every evening', 'basketball', 37.7649, -122.4294, 'Mission District, San Francisco', 'San Francisco', true, false),
('Yoga & Mindfulness', 'Daily yoga sessions for all skill levels', 'yoga', 37.7549, -122.4394, 'Castro District, San Francisco', 'San Francisco', true, false);