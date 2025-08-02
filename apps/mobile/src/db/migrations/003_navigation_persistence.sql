-- Navigation persistence tables
-- This migration adds tables for storing navigation state and preferences

-- User navigation preferences
CREATE TABLE IF NOT EXISTS navigation_preferences (
    id INTEGER PRIMARY KEY CHECK (id = 1), -- Singleton pattern - only one row
    start_screen INTEGER NOT NULL DEFAULT 2, -- Default to Habit screen
    haptic_enabled BOOLEAN NOT NULL DEFAULT 1,
    swipe_sensitivity REAL NOT NULL DEFAULT 1.0 CHECK (swipe_sensitivity >= 0.5 AND swipe_sensitivity <= 2.0),
    auto_save_scroll_position BOOLEAN NOT NULL DEFAULT 1,
    remember_last_screen BOOLEAN NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Screen scroll positions
CREATE TABLE IF NOT EXISTS screen_scroll_positions (
    screen_index INTEGER PRIMARY KEY CHECK (screen_index >= 0 AND screen_index <= 3),
    scroll_y REAL NOT NULL DEFAULT 0,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Navigation sessions for analytics
CREATE TABLE IF NOT EXISTS navigation_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_start DATETIME DEFAULT CURRENT_TIMESTAMP,
    session_end DATETIME,
    last_screen INTEGER,
    total_swipes INTEGER DEFAULT 0,
    total_screens_visited INTEGER DEFAULT 0
);

-- Screen visit tracking
CREATE TABLE IF NOT EXISTS screen_visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER,
    screen_index INTEGER NOT NULL CHECK (screen_index >= 0 AND screen_index <= 3),
    visit_start DATETIME DEFAULT CURRENT_TIMESTAMP,
    visit_end DATETIME,
    time_spent_seconds INTEGER DEFAULT 0,
    swipes_from_screen INTEGER DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES navigation_sessions(id) ON DELETE CASCADE
);

-- Last screen state (singleton)
CREATE TABLE IF NOT EXISTS last_screen_state (
    id INTEGER PRIMARY KEY CHECK (id = 1), -- Singleton pattern
    screen_index INTEGER NOT NULL CHECK (screen_index >= 0 AND screen_index <= 3),
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_screen_visits_session ON screen_visits(session_id);
CREATE INDEX IF NOT EXISTS idx_screen_visits_screen ON screen_visits(screen_index);
CREATE INDEX IF NOT EXISTS idx_screen_visits_start ON screen_visits(visit_start);
CREATE INDEX IF NOT EXISTS idx_screen_scroll_updated ON screen_scroll_positions(last_updated);

-- Insert default preferences if none exist
INSERT OR IGNORE INTO navigation_preferences (id) VALUES (1);

-- Insert default last screen if none exists  
INSERT OR IGNORE INTO last_screen_state (id, screen_index) VALUES (1, 2);

-- Trigger to update updated_at timestamp on preferences
CREATE TRIGGER IF NOT EXISTS update_navigation_preferences_timestamp 
    AFTER UPDATE ON navigation_preferences
BEGIN
    UPDATE navigation_preferences SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger to update last_updated on scroll positions
CREATE TRIGGER IF NOT EXISTS update_scroll_position_timestamp 
    AFTER UPDATE ON screen_scroll_positions
BEGIN
    UPDATE screen_scroll_positions SET last_updated = CURRENT_TIMESTAMP WHERE screen_index = NEW.screen_index;
END;

-- Cleanup old scroll positions (older than 7 days)
-- This can be run periodically
DELETE FROM screen_scroll_positions 
WHERE last_updated < datetime('now', '-7 days');

-- Cleanup old sessions (older than 30 days)
DELETE FROM navigation_sessions 
WHERE session_start < datetime('now', '-30 days');