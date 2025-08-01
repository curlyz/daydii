import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanGestureHandler,
  PanGestureHandlerGestureEvent,
  TouchableOpacity,
  Animated,
  ViewStyle,
  TextStyle,
  GestureResponderEvent,
} from 'react-native';
import { PanGestureHandlerStateChangeEvent, State } from 'react-native-gesture-handler';
import GlassCard, { GlassVariant, GlassDepth } from './GlassCard';

export type GlassListItemSize = 'sm' | 'md' | 'lg' | 'xl';

export interface SwipeAction {
  id: string;
  label: string;
  color: string;
  backgroundColor: string;
  onPress: () => void;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  destructive?: boolean;
}

export interface GlassListItemProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  depth?: GlassDepth;
  size?: GlassListItemSize;
  style?: ViewStyle;
  
  // Interaction
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  
  // Swipe actions
  leftActions?: SwipeAction[];
  rightActions?: SwipeAction[];
  swipeThreshold?: number;
  
  // Visual states
  selected?: boolean;
  highlighted?: boolean;
  
  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: string;
}

export interface GlassListItemContentProps {
  title?: string;
  subtitle?: string;
  description?: string;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
  descriptionStyle?: TextStyle;
  titleNumberOfLines?: number;
  subtitleNumberOfLines?: number;
  descriptionNumberOfLines?: number;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  imageSource?: { uri: string } | number;
  imageStyle?: ViewStyle;
}

const SizeStyles = {
  sm: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  md: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lg: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  xl: {
    minHeight: 88,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
};

const TextSizes = {
  sm: {
    title: 14,
    subtitle: 12,
    description: 11,
  },
  md: {
    title: 16,
    subtitle: 14,
    description: 12,
  },
  lg: {
    title: 18,
    subtitle: 16,
    description: 14,
  },
  xl: {
    title: 20,
    subtitle: 18,
    description: 16,
  },
};

const SwipeActionComponent: React.FC<{
  action: SwipeAction;
  onPress: () => void;
}> = ({ action, onPress }) => {
  const IconComponent = action.icon;
  
  return (
    <TouchableOpacity
      style={[
        styles.swipeAction,
        { backgroundColor: action.backgroundColor },
        action.destructive && styles.destructiveAction,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {IconComponent && (
        <IconComponent size={20} color={action.color} />
      )}
      <Text
        style={[
          styles.swipeActionText,
          { color: action.color },
        ]}
        numberOfLines={1}
      >
        {action.label}
      </Text>
    </TouchableOpacity>
  );
};

export const GlassListItem: React.FC<GlassListItemProps> = ({
  children,
  variant = 'default',
  depth = 1,
  size = 'md',
  style,
  onPress,
  onLongPress,
  disabled = false,
  leftActions = [],
  rightActions = [],
  swipeThreshold = 80,
  selected = false,
  highlighted = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [isSwipeActive, setIsSwipeActive] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);

  const resetSwipe = useCallback(() => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      tension: 150,
      friction: 8,
    }).start();
    setIsSwipeActive(false);
    setSwipeDirection(null);
  }, [translateX]);

  const handleGestureEvent = useCallback(
    (event: PanGestureHandlerGestureEvent) => {
      const { translationX } = event.nativeEvent;
      
      // Determine swipe direction and available actions
      const hasLeftActions = leftActions.length > 0;
      const hasRightActions = rightActions.length > 0;
      
      let clampedTranslationX = translationX;
      
      // Clamp translation based on available actions
      if (translationX > 0 && hasLeftActions) {
        clampedTranslationX = Math.min(translationX, swipeThreshold * leftActions.length);
      } else if (translationX < 0 && hasRightActions) {
        clampedTranslationX = Math.max(translationX, -swipeThreshold * rightActions.length);
      } else {
        clampedTranslationX = 0;
      }
      
      translateX.setValue(clampedTranslationX);
    },
    [translateX, leftActions, rightActions, swipeThreshold]
  );

  const handleStateChange = useCallback(
    (event: PanGestureHandlerStateChangeEvent) => {
      const { state, translationX, velocityX } = event.nativeEvent;
      
      if (state === State.END) {
        const hasLeftActions = leftActions.length > 0;
        const hasRightActions = rightActions.length > 0;
        
        const shouldSnapToAction = Math.abs(translationX) > swipeThreshold / 2 || 
                                  Math.abs(velocityX) > 500;
        
        if (shouldSnapToAction) {
          if (translationX > 0 && hasLeftActions) {
            // Snap to left actions
            setIsSwipeActive(true);
            setSwipeDirection('left');
            Animated.spring(translateX, {
              toValue: swipeThreshold * leftActions.length,
              useNativeDriver: true,
              tension: 150,
              friction: 8,
            }).start();
          } else if (translationX < 0 && hasRightActions) {
            // Snap to right actions
            setIsSwipeActive(true);
            setSwipeDirection('right');
            Animated.spring(translateX, {
              toValue: -swipeThreshold * rightActions.length,
              useNativeDriver: true,
              tension: 150,
              friction: 8,
            }).start();
          } else {
            resetSwipe();
          }
        } else {
          resetSwipe();
        }
      }
    },
    [translateX, leftActions, rightActions, swipeThreshold, resetSwipe]
  );

  const handleActionPress = useCallback(
    (action: SwipeAction) => {
      resetSwipe();
      setTimeout(() => {
        action.onPress();
      }, 200);
    },
    [resetSwipe]
  );

  const sizeStyle = SizeStyles[size];
  
  const itemVariant = selected ? 'primary' : highlighted ? 'lighter' : variant;
  const itemDepth = selected ? 3 : depth;

  const renderSwipeActions = (actions: SwipeAction[], direction: 'left' | 'right') => (
    <View style={[styles.swipeActionsContainer, styles[`${direction}Actions`]]}>
      {actions.map((action) => (
        <SwipeActionComponent
          key={action.id}
          action={action}
          onPress={() => handleActionPress(action)}
        />
      ))}
    </View>
  );

  const hasSwipeActions = leftActions.length > 0 || rightActions.length > 0;

  const content = (
    <View style={styles.itemContainer}>
      {/* Left swipe actions */}
      {leftActions.length > 0 && renderSwipeActions(leftActions, 'left')}
      
      {/* Main content */}
      <Animated.View
        style={[
          styles.contentWrapper,
          { transform: [{ translateX }] },
        ]}
      >
        <GlassCard
          variant={itemVariant}
          depth={itemDepth}
          style={[
            styles.itemContent,
            sizeStyle,
            disabled && styles.disabled,
            style,
          ]}
        >
          {children}
        </GlassCard>
      </Animated.View>
      
      {/* Right swipe actions */}
      {rightActions.length > 0 && renderSwipeActions(rightActions, 'right')}
    </View>
  );

  if (!hasSwipeActions) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        activeOpacity={0.7}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityRole={accessibilityRole}
      >
        <GlassCard
          variant={itemVariant}
          depth={itemDepth}
          style={[
            styles.itemContent,
            sizeStyle,
            disabled && styles.disabled,
            style,
          ]}
        >
          {children}
        </GlassCard>
      </TouchableOpacity>
    );
  }

  return (
    <PanGestureHandler
      onGestureEvent={handleGestureEvent}
      onHandlerStateChange={handleStateChange}
      activeOffsetX={[-10, 10]}
      shouldCancelWhenOutside
    >
      <Animated.View>
        <TouchableOpacity
          onPress={isSwipeActive ? resetSwipe : onPress}
          onLongPress={onLongPress}
          disabled={disabled}
          activeOpacity={0.7}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          accessibilityRole={accessibilityRole}
        >
          {content}
        </TouchableOpacity>
      </Animated.View>
    </PanGestureHandler>
  );
};

// Content component for common list item layouts
export const GlassListItemContent: React.FC<GlassListItemContentProps & {
  size?: GlassListItemSize;
}> = ({
  title,
  subtitle,
  description,
  titleStyle,
  subtitleStyle,
  descriptionStyle,
  titleNumberOfLines = 1,
  subtitleNumberOfLines = 1,
  descriptionNumberOfLines = 2,
  leftElement,
  rightElement,
  size = 'md',
}) => {
  const textSizes = TextSizes[size];
  
  return (
    <View style={styles.contentLayout}>
      {leftElement && (
        <View style={styles.leftElement}>
          {leftElement}
        </View>
      )}
      
      <View style={styles.textContent}>
        {title && (
          <Text
            style={[
              styles.title,
              { fontSize: textSizes.title },
              titleStyle,
            ]}
            numberOfLines={titleNumberOfLines}
          >
            {title}
          </Text>
        )}
        
        {subtitle && (
          <Text
            style={[
              styles.subtitle,
              { fontSize: textSizes.subtitle },
              subtitleStyle,
            ]}
            numberOfLines={subtitleNumberOfLines}
          >
            {subtitle}
          </Text>
        )}
        
        {description && (
          <Text
            style={[
              styles.description,
              { fontSize: textSizes.description },
              descriptionStyle,
            ]}
            numberOfLines={descriptionNumberOfLines}
          >
            {description}
          </Text>
        )}
      </View>
      
      {rightElement && (
        <View style={styles.rightElement}>
          {rightElement}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  itemContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  contentWrapper: {
    zIndex: 1,
  },
  itemContent: {
    marginVertical: 2,
  },
  disabled: {
    opacity: 0.5,
  },
  swipeActionsContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 0,
  },
  leftActions: {
    left: 0,
  },
  rightActions: {
    right: 0,
  },
  swipeAction: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    minWidth: 80,
  },
  destructiveAction: {
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
  },
  swipeActionText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  contentLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  leftElement: {
    marginRight: 12,
  },
  rightElement: {
    marginLeft: 12,
  },
  textContent: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  subtitle: {
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
    lineHeight: 18,
  },
  description: {
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 4,
    lineHeight: 16,
  },
});

export default GlassListItem;