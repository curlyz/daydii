import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ViewStyle,
  TextStyle,
  ScrollView,
} from 'react-native';
import {
  PanGestureHandler,
  PanGestureHandlerGestureEvent,
} from 'react-native-gesture-handler';
import { BlurView } from 'expo-blur';
import { State, GestureHandlerRootView } from 'react-native-gesture-handler';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

export interface DrawerItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  badge?: number;
  disabled?: boolean;
  separator?: boolean;
  children?: DrawerItem[];
}

export interface DrawerSection {
  title?: string;
  items: DrawerItem[];
}

export interface GlassDrawerProps {
  isVisible: boolean;
  onClose: () => void;
  sections: DrawerSection[];
  position?: 'left' | 'right';
  width?: number;
  headerComponent?: React.ReactNode;
  footerComponent?: React.ReactNode;
  style?: ViewStyle;
  itemStyle?: ViewStyle;
  textStyle?: TextStyle;
  backdropOpacity?: number;
  swipeToClose?: boolean;
  variant?: 'default' | 'prominent' | 'minimal';
}

const { width: screenWidth } = Dimensions.get('window');

const GlassDrawer: React.FC<GlassDrawerProps> = ({
  isVisible,
  onClose,
  sections,
  position = 'left',
  width = screenWidth * 0.8,
  headerComponent,
  footerComponent,
  style,
  itemStyle,
  textStyle,
  backdropOpacity = 0.5,
  swipeToClose = true,
  variant = 'default',
}) => {
  const translateX = React.useRef(
    new Animated.Value(position === 'left' ? -width : width)
  ).current;
  const backdropOpacity_ = React.useRef(new Animated.Value(0)).current;
  const scaleValue = React.useRef(new Animated.Value(0.95)).current;
  const gestureRef = React.useRef<PanGestureHandler>(null);

  const [expandedItems, setExpandedItems] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity_, {
          toValue: backdropOpacity,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleValue, {
          toValue: 1,
          tension: 65,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: position === 'left' ? -width : width,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity_, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(scaleValue, {
          toValue: 0.95,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [
    isVisible,
    translateX,
    backdropOpacity_,
    scaleValue,
    position,
    width,
    backdropOpacity,
  ]);

  const handleGesture = (event: PanGestureHandlerGestureEvent) => {
    if (!swipeToClose) return;

    const { translationX, velocityX, state } = event.nativeEvent;

    if (state === State.ACTIVE) {
      const newTranslateX =
        position === 'left'
          ? Math.min(0, translationX)
          : Math.max(0, translationX);

      translateX.setValue(newTranslateX);

      const progress = Math.abs(newTranslateX) / width;
      backdropOpacity_.setValue(backdropOpacity * (1 - progress));
    } else if (state === State.END) {
      const shouldClose =
        position === 'left'
          ? translationX < -width * 0.3 || velocityX < -500
          : translationX > width * 0.3 || velocityX > 500;

      if (shouldClose) {
        onClose();
      } else {
        Animated.parallel([
          Animated.spring(translateX, {
            toValue: 0,
            tension: 65,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.timing(backdropOpacity_, {
            toValue: backdropOpacity,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  };

  const toggleExpandedItem = (itemId: string) => {
    setExpandedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const getContainerStyle = (): ViewStyle => {
    const baseStyle = styles.drawerContainer;
    const positionStyle =
      position === 'right' ? styles.drawerRight : styles.drawerLeft;
    const variantStyleKey =
      `drawer${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof styles;
    const variantStyle = styles[variantStyleKey];

    return [baseStyle, positionStyle, variantStyle, { width }, style]
      .filter((s): s is ViewStyle => Boolean(s))
      .reduce((acc, curr) => ({ ...acc, ...curr }), {} as ViewStyle);
  };

  const renderBadge = (count: number) => (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>
        {count > 99 ? '99+' : count.toString()}
      </Text>
    </View>
  );

  const renderDrawerItem = (item: DrawerItem, level = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const indentStyle = { paddingLeft: 16 + level * 20 };

    return (
      <View key={item.id}>
        {item.separator && <View style={styles.separator} />}

        <TouchableOpacity
          style={[
            styles.drawerItem,
            item.disabled && styles.drawerItemDisabled,
            indentStyle,
            itemStyle,
          ]}
          onPress={() => {
            if (item.disabled) return;

            if (hasChildren) {
              toggleExpandedItem(item.id);
            } else {
              item.onPress?.();
              onClose();
            }
          }}
          disabled={item.disabled}
          activeOpacity={0.7}
        >
          <View style={styles.itemBackground}>
            <BlurView intensity={15} tint="dark" style={styles.itemBlur} />
            <View style={styles.itemGlass} />
          </View>

          <View style={styles.itemContent}>
            {item.icon && <View style={styles.itemIcon}>{item.icon}</View>}

            <Text
              style={[
                styles.itemText,
                item.disabled && styles.itemTextDisabled,
                textStyle,
              ]}
            >
              {item.label}
            </Text>

            <View style={styles.itemRight}>
              {item.badge && item.badge > 0 && renderBadge(item.badge)}

              {hasChildren && (
                <AnimatedView
                  style={[
                    styles.expandIcon,
                    {
                      transform: [
                        {
                          rotate: isExpanded ? '90deg' : '0deg',
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.chevron} />
                </AnimatedView>
              )}
            </View>
          </View>
        </TouchableOpacity>

        {hasChildren && isExpanded && (
          <AnimatedView
            style={[
              styles.childrenContainer,
              isExpanded ? styles.expandedOpacity : styles.collapsedOpacity,
            ]}
          >
            {item.children!.map(child => renderDrawerItem(child, level + 1))}
          </AnimatedView>
        )}
      </View>
    );
  };

  const renderSection = (section: DrawerSection, index: number) => (
    <View key={index} style={styles.section}>
      {section.title && (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.sectionDivider} />
        </View>
      )}
      <View style={styles.sectionItems}>
        {section.items.map(item => renderDrawerItem(item))}
      </View>
    </View>
  );

  if (!isVisible) return null;

  return (
    <GestureHandlerRootView>
      <View style={styles.overlay}>
        <AnimatedView
          style={[
            styles.backdrop,
            {
              opacity: backdropOpacity_,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.backdropTouchable}
            onPress={onClose}
            activeOpacity={1}
          />
        </AnimatedView>

        <PanGestureHandler
          ref={gestureRef}
          onGestureEvent={handleGesture}
          enabled={swipeToClose}
        >
          <AnimatedView
            style={[
              getContainerStyle(),
              {
                transform: [{ translateX }, { scale: scaleValue }],
              },
            ]}
          >
            <View style={styles.drawerBackground}>
              <BlurView intensity={40} tint="dark" style={styles.drawerBlur} />
              <View style={styles.drawerGlass} />
            </View>

            {headerComponent && (
              <View style={styles.header}>
                {headerComponent}
                <View style={styles.headerDivider} />
              </View>
            )}

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              {sections.map((section, index) => renderSection(section, index))}
            </ScrollView>

            {footerComponent && (
              <View style={styles.footer}>
                <View style={styles.footerDivider} />
                {footerComponent}
              </View>
            )}
          </AnimatedView>
        </PanGestureHandler>
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  backdropTouchable: {
    flex: 1,
  },
  drawerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    maxWidth: screenWidth * 0.9,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderLeftWidth: 0,
  },
  drawerLeft: {
    left: 0,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    borderLeftWidth: 0,
  },
  drawerRight: {
    right: 0,
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
    borderLeftWidth: 1,
  },
  drawerBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  drawerBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  drawerGlass: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    zIndex: 1,
  },
  headerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginTop: 16,
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    zIndex: 1,
  },
  footerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  section: {
    marginVertical: 8,
  },
  sectionHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: 8,
  },
  sectionItems: {
    paddingVertical: 4,
  },
  drawerItem: {
    marginHorizontal: 12,
    marginVertical: 2,
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 48,
    justifyContent: 'center',
  },
  drawerItemDisabled: {
    opacity: 0.5,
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
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 1,
  },
  itemIcon: {
    marginRight: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  itemTextDisabled: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandIcon: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 6,
    height: 6,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    transform: [{ rotate: '45deg' }],
  },
  childrenContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    marginHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 8,
    marginHorizontal: 20,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  expandedOpacity: {
    opacity: 1,
  },
  collapsedOpacity: {
    opacity: 0,
  },
});

export default GlassDrawer;
