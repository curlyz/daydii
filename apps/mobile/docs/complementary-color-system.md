# Complementary Color System Documentation

## 🎨 Overview

The Daydii mobile app implements a sophisticated **complementary color system** that creates mathematical harmony between UI elements and background gradients. This system ensures that all interactive elements maintain perfect visual balance while preserving the wellness-focused, non-aggressive aesthetic.

## 🏗️ System Architecture

### **Core Principle**

> **Complementary colors are always white (#FFFFFF) for container backgrounds**  
> **Content (text, icons) uses colors that harmonize with the app's gradient background**

This approach creates clean, elegant interfaces that adapt dynamically to any background while maintaining excellent contrast and readability.

## 📐 Mathematical Foundation

### **Color Harmony Calculations**

The system uses **HSL color space** for precise color relationships:

```typescript
// Core color relationships
Complementary = (hue + 180°) % 360°  // Maximum contrast
Analogous = (hue ± 30°) % 360°       // Harmonic neighbors
Triadic = (hue + 120°) % 360°        // Balanced variety
```

### **Brightness Enforcement**

All generated colors are automatically constrained to **≤40% luminance** to maintain the wellness-focused, calming aesthetic:

```typescript
const enforceBrightnessLimit = (color: string, maxBrightness = 0.4): string => {
  // Ensures colors never become aggressive or overstimulating
};
```

## 🎯 Design Patterns

### **Primary Pattern: White Container + Background Content**

```typescript
// ✅ Correct Implementation
<TouchableOpacity
  style={[styles.button, { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]}
>
  <Text style={{ color: uiColors.backgroundPrimary }}>Button Text</Text>
  <Ionicons name="icon" color={uiColors.backgroundPrimary} />
</TouchableOpacity>
```

### **Secondary Pattern: Primary Color Accents**

```typescript
// ✅ For subtle highlights and secondary elements
<TouchableOpacity
  style={{ backgroundColor: `${uiColors.primary}30`, borderColor: uiColors.primary }}
>
  <Text style={{ color: uiColors.primary }}>Secondary Action</Text>
</TouchableOpacity>
```

## 🛠️ Implementation

### **1. useUIColors Hook**

Central color management system that provides dynamic colors:

```typescript
import { useUIColors } from '../hooks/useUIColors.hook';

const Component = () => {
  const uiColors = useUIColors();

  return (
    <TouchableOpacity
      style={{ backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }}
    >
      <Text style={{ color: uiColors.backgroundPrimary }}>Dynamic Text</Text>
    </TouchableOpacity>
  );
};
```

### **2. Available Color Tokens**

| Token                        | Usage                    | Example                              |
| ---------------------------- | ------------------------ | ------------------------------------ |
| `uiColors.primary`           | Primary actions, accents | Button highlights, active states     |
| `uiColors.backgroundPrimary` | Content colors           | Text, icons on white backgrounds     |
| `uiColors.active`            | Selected/active states   | Selected filter chips, toggle states |
| `uiColors.secondary`         | Secondary actions        | Subtle interactive elements          |
| `uiColors.success`           | Success states           | Confirmation messages                |
| `uiColors.warning`           | Warning states           | Cautionary elements                  |
| `uiColors.error`             | Error states             | Error messages, validation           |

### **3. Background Integration**

The system automatically detects background color changes:

```typescript
// In LivingGradient.tsx - automatically updates the color system
useEffect(() => {
  if (gradient.colors) {
    const colorStrings = gradient.colors.map(color => String(color));
    updateBackgroundColors(colorStrings); // Updates the entire UI color system
  }
}, [gradient.colors]);
```

## 📱 Applied Across All Screens

### **✅ SleepScreen**

- "View Achievements" button: White background + background-colored content
- All option buttons: Dynamic border colors when selected
- Time picker arrows: Standard styling maintained for sleep-specific design

### **✅ FocusScreen**

- "Start Focus" button: White background + background-colored text
- Pause/Reset controls: White backgrounds + background-colored icons
- Time configuration arrows: Primary color accents with transparency
- Sound option buttons: White backgrounds when selected + background-colored text

### **✅ SportScreen**

- "Create New Club" button: White background + background-colored content
- Sport filter chips: White backgrounds when active + background-colored text
- "My Clubs" quick filter: White background when active
- Clear filters link: Primary color text
- Distance text in club cards: Primary color for emphasis

### **✅ SleepHistoryScreen**

- Back button: Primary color accent with transparency
- "Set Tonight's Intention" button: White background + background-colored text

## 🎨 Visual Hierarchy

### **Interaction States**

1. **Primary Actions**: White background + background-colored content
2. **Secondary Actions**: Primary color accent + transparency
3. **Active/Selected**: White background + background-colored content
4. **Hover/Focus**: Subtle opacity changes
5. **Disabled**: Reduced opacity + muted colors

### **Color Relationships**

```
Background Gradient
       ↓
Mathematical Analysis (HSL)
       ↓
Primary Color (Complementary relationship)
       ↓
UI Token Generation
       ↓
Dynamic Component Styling
```

## 🔧 Technical Features

### **Smooth Color Transitions**

- HSL-based distance calculation prevents jarring color jumps
- Transition history tracking avoids immediate repetition
- Maximum 40° color distance for harmonious progressions

### **Performance Optimization**

- Memoized color calculations with `useMemo`
- Efficient color conversion algorithms
- Background color tracking with minimal re-renders

### **Automatic Adaptation**

- Colors update instantly when background gradients change
- No manual configuration required
- Maintains consistency across all screen transitions

## 🧪 Testing & Validation

### **Development Tools**

```typescript
// Test color harmony in development
testColorTransitions(); // Validates smooth color progressions
testComplementaryColors(); // Tests background-based color generation
validateAppColors(); // Ensures brightness compliance
```

### **Quality Assurance**

- All colors automatically validated for ≤40% brightness
- Mathematical verification of color harmony relationships
- Cross-screen consistency testing

## 🎯 Benefits

### **✅ Visual Consistency**

All interactive elements follow the same elegant design pattern

### **✅ Dynamic Harmony**

Colors automatically adapt to any background gradient

### **✅ Wellness-Focused**

Maintains calming, non-aggressive aesthetic through brightness limits

### **✅ Professional Appeal**

Creates sophisticated, polished interfaces

### **✅ Developer Experience**

Simple, predictable API with automatic color management

### **✅ Performance**

Efficient calculations with minimal computational overhead

## 🚀 Usage Guidelines

### **DO:**

- Use white backgrounds for primary interactive elements
- Use `uiColors.backgroundPrimary` for text/icons on white backgrounds
- Use `uiColors.primary` for accents and secondary highlights
- Let the system automatically adapt colors based on background changes

### **DON'T:**

- Hardcode color values in components
- Use aggressive or overly bright colors
- Mix different color relationship patterns inconsistently
- Override the automatic brightness enforcement

## 🔮 Future Enhancements

- **Accessibility**: Enhanced contrast ratio calculations
- **Theme Support**: Dark mode adaptation
- **Color Presets**: User-customizable color schemes
- **Animation**: Smooth color transition animations
- **Analytics**: Color harmony effectiveness tracking

---

This complementary color system represents a significant advancement in mobile app design, combining mathematical precision with aesthetic beauty to create interfaces that are both functional and emotionally resonant. The system ensures that every interaction feels harmonious and intentional, supporting the app's mission of promoting wellness and mindful living.
