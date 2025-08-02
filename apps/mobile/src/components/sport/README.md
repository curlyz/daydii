# Sport-Themed Glassmorphism Components

A collection of specialized glassmorphism components designed for the sport club features, providing consistent styling and enhanced functionality.

## Components

### 🏃 GlassSportCard

A comprehensive card component for displaying sport club information with glassmorphism styling.

**Features:**

- Sport-specific icons and styling
- Distance and member count display
- Privacy indicators (private, approval required)
- Activity status and meeting times
- Haptic feedback integration
- Long press support

**Usage:**

```tsx
import { GlassSportCard } from './sport';

<GlassSportCard
  club={clubData}
  onPress={club => console.log('Club pressed:', club.name)}
  onLongPress={club => console.log('Club long pressed:', club.name)}
  showDistance={true}
  showLastActive={false}
/>;
```

### 🏅 GlassSportBadge

A versatile badge component for sport type indicators with color-coded categories.

**Features:**

- Sport-specific colors and icons
- Multiple sizes (small, medium, large)
- Three variants (default, solid, outline)
- Automatic sport name formatting

**Usage:**

```tsx
import { GlassSportBadge } from './sport';

<GlassSportBadge
  sportType="running"
  size="medium"
  variant="solid"
  showIcon={true}
/>;
```

### 👥 GlassClubMemberCounter

An animated counter component for displaying club membership with visual feedback.

**Features:**

- Smooth count animations
- Progress indicators for capacity
- Color-coded status (low/medium/high/full)
- Pulse animation on count changes
- Capacity management support

**Usage:**

```tsx
import { GlassClubMemberCounter } from './sport';

<GlassClubMemberCounter
  count={42}
  maxCount={50}
  size="medium"
  showProgress={true}
  animated={true}
/>;
```

### 🔍 GlassSportFilter

A comprehensive filtering component with category-based organization.

**Features:**

- Categorized sport selection
- Expandable categories
- Selection limits with warnings
- Visual selection counters
- Clear all functionality
- Horizontal scrolling for categories

**Usage:**

```tsx
import { GlassSportFilter } from './sport';

<GlassSportFilter
  selectedSports={['running', 'cycling']}
  onSportToggle={sport => handleSportToggle(sport)}
  onClearAll={() => clearAllSports()}
  maxSelections={5}
  showCategories={true}
/>;
```

## Design System

### Colors

Each sport type has its own color coding:

- 🏃 Running: `#FF6B35` (Energetic orange)
- 🚴 Cycling: `#4ECDC4` (Turquoise)
- 🎾 Tennis: `#FFE66D` (Yellow)
- 🏀 Basketball: `#FF8B94` (Coral)
- 🏐 Volleyball: `#95E1D3` (Mint)
- 🏊 Swimming: `#3CBCCF` (Ocean blue)
- 🥾 Hiking: `#8FBC8F` (Forest green)
- 🧘 Yoga: `#DDA0DD` (Lavender)
- ⚽ Soccer: `#90EE90` (Light green)
- 🏸 Badminton: `#FFB347` (Peach)
- 🏓 Table Tennis: `#87CEEB` (Sky blue)
- ⚡ Other: `#C0C0C0` (Silver)

### Sizes

All components support three consistent sizes:

- **Small**: Compact for lists and tight spaces
- **Medium**: Standard for main UI elements
- **Large**: Prominent for feature highlights

### Glassmorphism Effects

- Semi-transparent backgrounds with blur
- Subtle border highlights
- Consistent shadow patterns
- Smooth animations and transitions

## Integration

These components are designed to work seamlessly with:

- `useUIColors` hook for theme consistency
- Haptic feedback for enhanced UX
- Sport club data structures
- Modal navigation patterns

## Performance

- Optimized with proper memoization
- Efficient animation handling
- Minimal re-renders
- Smooth 60fps animations
