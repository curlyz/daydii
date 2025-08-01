import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';

export interface BreadcrumbItem {
  label: string;
  id?: string;
  path?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface GlassBreadcrumbProps {
  items: BreadcrumbItem[];
  onItemPress?: (item: BreadcrumbItem, index: number) => void;
  separator?: React.ReactNode;
  maxItems?: number;
  style?: ViewStyle;
  itemStyle?: ViewStyle;
  textStyle?: TextStyle;
  separatorStyle?: ViewStyle;
  showHomeIcon?: boolean;
  homeIcon?: React.ReactNode;
  variant?: 'default' | 'compact' | 'prominent';
}

const DefaultSeparator: React.FC<{ style?: ViewStyle }> = ({ style }) => (
  <View style={[styles.defaultSeparator, style]}>
    <View style={styles.separatorLine} />
  </View>
);

const DefaultHomeIcon: React.FC = () => (
  <View style={styles.homeIcon}>
    <View style={styles.homeIconBase} />
    <View style={styles.homeIconRoof} />
  </View>
);

const GlassBreadcrumb: React.FC<GlassBreadcrumbProps> = ({
  items,
  onItemPress,
  separator,
  maxItems = 5,
  style,
  itemStyle,
  textStyle,
  separatorStyle,
  showHomeIcon = true,
  homeIcon,
  variant = 'default',
}) => {
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(-20)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const processedItems = React.useMemo(() => {
    if (items.length <= maxItems) return items;

    return [
      items[0],
      { label: '...', disabled: true, id: 'ellipsis' },
      ...items.slice(-(maxItems - 2)),
    ];
  }, [items, maxItems]);

  const handleItemPress = (item: BreadcrumbItem, index: number) => {
    if (item.disabled || item.id === 'ellipsis') return;
    onItemPress?.(item, index);
  };

  const getContainerStyle = (): ViewStyle => {
    const baseStyle = styles.container;
    const variantStyle =
      styles[
        `container${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof styles
      ];
    return [baseStyle, variantStyle, style].reduce(
      (acc, curr) => ({ ...acc, ...curr }),
      {}
    );
  };

  const renderSeparator = (index: number) => {
    if (separator) {
      return (
        <View
          key={`separator-${index}`}
          style={[styles.separatorContainer, separatorStyle]}
        >
          {separator}
        </View>
      );
    }

    return (
      <DefaultSeparator key={`separator-${index}`} style={separatorStyle} />
    );
  };

  const renderHomeItem = () => {
    if (!showHomeIcon) return null;

    return (
      <TouchableOpacity
        key="home"
        style={[styles.homeItemContainer, itemStyle]}
        onPress={() => handleItemPress({ label: 'Home', id: 'home' }, -1)}
        activeOpacity={0.7}
      >
        <View style={styles.itemBackground}>
          <BlurView intensity={20} tint="dark" style={styles.itemBlur} />
          <View style={styles.itemGlass} />
        </View>
        <View style={styles.itemContent}>
          {homeIcon || <DefaultHomeIcon />}
        </View>
      </TouchableOpacity>
    );
  };

  const renderItem = (item: BreadcrumbItem, index: number) => {
    const isLast = index === processedItems.length - 1;
    const isEllipsis = item.id === 'ellipsis';
    const isDisabled = item.disabled || isEllipsis;

    const itemOpacity = isDisabled ? 0.5 : 1;
    const textColor = isLast ? '#FFFFFF' : 'rgba(255, 255, 255, 0.8)';

    return (
      <View key={item.id || index} style={styles.itemWrapper}>
        <TouchableOpacity
          style={[
            styles.itemContainer,
            isLast && styles.lastItemContainer,
            isDisabled && styles.disabledItemContainer,
            itemStyle,
          ]}
          onPress={() => handleItemPress(item, index)}
          disabled={isDisabled}
          activeOpacity={0.7}
        >
          <View style={[styles.itemBackground, { opacity: itemOpacity }]}>
            <BlurView
              intensity={isLast ? 30 : 20}
              tint="dark"
              style={styles.itemBlur}
            />
            <View style={[styles.itemGlass, isLast && styles.lastItemGlass]} />
            {isLast && <View style={styles.itemGlow} />}
          </View>

          <View style={styles.itemContent}>
            {item.icon && (
              <View style={[styles.itemIcon, isLast && styles.lastItemIcon]}>
                {item.icon}
              </View>
            )}
            <Text
              style={[
                styles.itemText,
                variant === 'compact' && styles.itemTextCompact,
                variant === 'prominent' && styles.itemTextProminent,
                { color: textColor },
                isDisabled && styles.disabledText,
                textStyle,
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </View>
        </TouchableOpacity>

        {!isLast && renderSeparator(index)}
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        getContainerStyle(),
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      <View style={styles.background}>
        <BlurView intensity={25} tint="dark" style={styles.backgroundBlur} />
        <View style={styles.backgroundGlass} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {renderHomeItem()}
        {showHomeIcon && processedItems.length > 0 && renderSeparator(-1)}
        {processedItems.map((item, index) => renderItem(item, index))}
      </ScrollView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    maxHeight: 60,
  },
  containerDefault: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
  },
  containerCompact: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    maxHeight: 48,
  },
  containerProminent: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    maxHeight: 72,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backgroundBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backgroundGlass: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  itemWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  lastItemContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  disabledItemContainer: {
    opacity: 0.5,
  },
  homeItemContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    padding: 8,
    minHeight: 32,
    minWidth: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  itemBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  itemBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  itemGlass: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  lastItemGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  itemGlow: {
    position: 'absolute',
    left: -1,
    right: -1,
    top: -1,
    bottom: -1,
    backgroundColor: '#FF6B35',
    borderRadius: 9,
    opacity: 0.2,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 6,
    zIndex: -1,
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    zIndex: 1,
  },
  itemIcon: {
    padding: 2,
  },
  lastItemIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
  },
  itemText: {
    fontSize: 14,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  itemTextCompact: {
    fontSize: 12,
    fontWeight: '500',
  },
  itemTextProminent: {
    fontSize: 16,
    fontWeight: '700',
  },
  disabledText: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  separatorContainer: {
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultSeparator: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separatorLine: {
    width: 6,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 0.5,
  },
  homeIcon: {
    width: 16,
    height: 14,
    position: 'relative',
  },
  homeIconBase: {
    position: 'absolute',
    bottom: 0,
    left: 2,
    right: 2,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 2,
  },
  homeIconRoof: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'rgba(255, 255, 255, 0.8)',
  },
});

export default GlassBreadcrumb;
