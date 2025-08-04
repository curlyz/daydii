import React, {
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  ViewStyle,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import GlassCard from '../layout/Card';
import {
  formatTime,
  getGlassStyle,
  GLASS_ANIMATIONS,
} from '../../utils/glassUtils';
import { GlassVariant } from './FormTypes';

// Use Animated components from react-native-reanimated

export interface GlassTimePickerProps {
  value?: Date;
  onChange: (time: Date) => void;
  format?: '12h' | '24h';
  minuteInterval?: 1 | 5 | 10 | 15 | 30;
  placeholder?: string;
  style?: ViewStyle;
  disabled?: boolean;
  variant?: GlassVariant;
  minTime?: { hour: number; minute: number };
  maxTime?: { hour: number; minute: number };
  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  // Enhanced features
  showSeconds?: boolean;
  allowClear?: boolean;
  onClear?: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const WHEEL_HEIGHT = Math.min(200, SCREEN_HEIGHT * 0.3);
const ITEM_HEIGHT = 40;

const GlassTimePicker: React.FC<GlassTimePickerProps> = ({
  value,
  onChange,
  format = '12h',
  minuteInterval = 1,
  placeholder = 'Select time',
  style,
  disabled = false,
  variant = 'default' as GlassVariant,
  minTime,
  maxTime,
  accessibilityLabel,
  accessibilityHint,
  showSeconds = false,
  allowClear = false,
  onClear,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [selectedHour] = useState(() => {
    if (!value) {
      return format === '12h' ? 12 : 0;
    }
    const hour = value.getHours();
    return format === '12h'
      ? hour === 0
        ? 12
        : hour > 12
          ? hour - 12
          : hour
      : hour;
  });
  const [selectedMinute] = useState(() => {
    if (!value) {
      return 0;
    }
    return Math.floor(value.getMinutes() / minuteInterval) * minuteInterval;
  });
  const [selectedSecond] = useState(() => {
    if (!value) {
      return 0;
    }
    return value.getSeconds();
  });
  const [selectedPeriod] = useState<'AM' | 'PM'>(() => {
    if (!value || format === '24h') {
      return 'AM';
    }
    return value.getHours() >= 12 ? 'PM' : 'AM';
  });

  const fadeAnim = useSharedValue(0);
  const hourScrollRef = useRef<ScrollView | null>(null);
  const minuteScrollRef = useRef<ScrollView | null>(null);
  const secondScrollRef = useRef<ScrollView | null>(null);
  const periodScrollRef = useRef<ScrollView | null>(null);

  const hours = useMemo(() => {
    if (format === '12h') {
      return Array.from({ length: 12 }, (_, i) => i + 1);
    } else {
      return Array.from({ length: 24 }, (_, i) => i);
    }
  }, [format]);

  const minutes = useMemo(() => {
    const mins = [];
    for (let i = 0; i < 60; i += minuteInterval) {
      mins.push(i);
    }
    return mins;
  }, [minuteInterval]);

  const seconds = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => i);
  }, []);

  const clearSelection = useCallback(() => {
    if (allowClear && onClear) {
      onClear();
    }
  }, [allowClear, onClear]);

  const periods = useMemo(
    () => (format === '12h' ? ['AM', 'PM'] : []),
    [format]
  );

  const openModal = useCallback(() => {
    if (disabled) {
      return;
    }
    setIsVisible(true);
    fadeAnim.value = withTiming(1, {
      duration: GLASS_ANIMATIONS.fadeIn.duration,
    });
  }, [disabled, fadeAnim]);

  const closeModal = useCallback(() => {
    fadeAnim.value = withTiming(
      0,
      {
        duration: GLASS_ANIMATIONS.fadeOut.duration,
      },
      finished => {
        if (finished) {
          setIsVisible(false);
        }
      }
    );
  }, [fadeAnim]);

  const isTimeDisabled = useCallback(
    (hour: number, minute: number, period: 'AM' | 'PM') => {
      if (!minTime && !maxTime) {
        return false;
      }

      let actualHour = hour;
      if (format === '12h') {
        if (period === 'AM' && hour === 12) {
          actualHour = 0;
        } else if (period === 'PM' && hour !== 12) {
          actualHour = hour + 12;
        }
      }

      if (minTime) {
        const minTotalMinutes = minTime.hour * 60 + minTime.minute;
        const currentTotalMinutes = actualHour * 60 + minute;
        if (currentTotalMinutes < minTotalMinutes) {
          return true;
        }
      }

      if (maxTime) {
        const maxTotalMinutes = maxTime.hour * 60 + maxTime.minute;
        const currentTotalMinutes = actualHour * 60 + minute;
        if (currentTotalMinutes > maxTotalMinutes) {
          return true;
        }
      }

      return false;
    },
    [format, minTime, maxTime]
  );

  const confirmSelection = useCallback(() => {
    const now = new Date();
    let actualHour = selectedHour;

    if (format === '12h') {
      if (selectedPeriod === 'AM' && selectedHour === 12) {
        actualHour = 0;
      } else if (selectedPeriod === 'PM' && selectedHour !== 12) {
        actualHour = selectedHour + 12;
      }
    }

    if (isTimeDisabled(selectedHour, selectedMinute, selectedPeriod)) {
      return;
    }

    const newTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      actualHour,
      selectedMinute
    );
    onChange(newTime);
    closeModal();
  }, [
    selectedHour,
    selectedMinute,
    selectedPeriod,
    format,
    onChange,
    closeModal,
    isTimeDisabled,
  ]);

  const displayValue = useMemo(() => {
    if (value) {
      return formatTime(value, (format ?? '24h') as '12h' | '24h');
    }
    return placeholder;
  }, [value, format, placeholder]);

  const scrollToValue = useCallback(
    (scrollRef: React.RefObject<ScrollView | null>, index: number) => {
      if (scrollRef.current) {
        scrollRef.current.scrollTo({
          y: index * ITEM_HEIGHT,
          animated: true,
        });
      }
    },
    []
  );

  useEffect(() => {
    if (isVisible) {
      // Auto-scroll to current values when modal opens
      setTimeout(() => {
        const hourIndex = hours.findIndex(h => h === selectedHour);
        const minuteIndex = minutes.findIndex(m => m === selectedMinute);
        const periodIndex = periods.findIndex(p => p === selectedPeriod);

        if (hourIndex !== -1) {
          scrollToValue(hourScrollRef, hourIndex);
        }
        if (minuteIndex !== -1) {
          scrollToValue(minuteScrollRef, minuteIndex);
        }
        if (periodIndex !== -1) {
          scrollToValue(periodScrollRef, periodIndex);
        }
      }, 100);
    }
  }, [
    isVisible,
    selectedHour,
    selectedMinute,
    selectedPeriod,
    hours,
    minutes,
    periods,
    scrollToValue,
  ]);

  const renderWheel = useCallback(
    (
      items: (number | string)[],
      selectedValue: number | string,
      scrollRef: React.RefObject<ScrollView | null>,
      formatter?: (value: number | string) => string
    ) => {
      const handleScrollEnd = (event: {
        nativeEvent: { contentOffset: { y: number } };
      }) => {
        const y = event.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(items.length - 1, index));

        // Snap to exact position
        if (scrollRef.current) {
          scrollRef.current.scrollTo({
            y: clampedIndex * ITEM_HEIGHT,
            animated: true,
          });
        }
      };

      return (
        <View style={styles.wheelContainer}>
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0.1)',
              'transparent',
              'rgba(255, 255, 255, 0.1)',
            ]}
            style={styles.wheelGradient}
            pointerEvents="none"
          />
          <View style={styles.wheelSelector} pointerEvents="none" />

          <ScrollView
            ref={scrollRef}
            style={styles.wheel}
            contentContainerStyle={[
              styles.wheelContent,
              { paddingVertical: WHEEL_HEIGHT / 2 - ITEM_HEIGHT / 2 },
            ]}
            showsVerticalScrollIndicator={false}
            snapToInterval={ITEM_HEIGHT}
            decelerationRate="fast"
            onMomentumScrollEnd={handleScrollEnd}
            onScrollEndDrag={handleScrollEnd}
            scrollEventThrottle={16}
          >
            {items.map((item, index) => {
              const isSelected = item === selectedValue;
              const isDisabled =
                typeof item === 'number' &&
                isTimeDisabled(
                  scrollRef === hourScrollRef ? (item as number) : selectedHour,
                  scrollRef === minuteScrollRef
                    ? (item as number)
                    : selectedMinute,
                  selectedPeriod
                );

              return (
                <View key={index} style={styles.wheelItem}>
                  <Text
                    style={[
                      styles.wheelItemText,
                      isSelected && styles.selectedWheelItemText,
                      isDisabled && styles.disabledWheelItemText,
                    ]}
                  >
                    {formatter ? formatter(item) : item.toString()}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      );
    },
    [selectedHour, selectedMinute, selectedPeriod, isTimeDisabled]
  );

  const formatHour = useCallback((hour: number | string): string => {
    return hour.toString().padStart(2, '0');
  }, []);

  const formatMinute = useCallback((minute: number | string): string => {
    return minute.toString().padStart(2, '0');
  }, []);

  return (
    <>
      <TouchableOpacity
        style={[getGlassStyle({ variant }), styles.trigger, style]}
        onPress={openModal}
        disabled={disabled}
        accessible
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel || `Time picker, ${displayValue}`
        }
        accessibilityHint={
          accessibilityHint || 'Double tap to open time picker'
        }
        accessibilityState={{ disabled }}
      >
        <View style={styles.triggerContent}>
          <Text style={[styles.triggerText, disabled && styles.disabledText]}>
            {displayValue}
          </Text>
          {allowClear && value && !disabled && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={e => {
                e.stopPropagation();
                clearSelection();
              }}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Clear selection"
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.chevron}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={isVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeModal}>
          <BlurView intensity={20} style={styles.modalOverlay}>
            <Animated.View
              style={[
                styles.modalContainer,
                useAnimatedStyle(() => ({ opacity: fadeAnim.value })),
              ]}
            >
              <Pressable onPress={e => e.stopPropagation()}>
                <GlassCard
                  variant={variant}
                  depth={4}
                  style={styles.timePicker}
                >
                  <Text style={styles.titleText}>Select Time</Text>

                  <View style={styles.wheelsContainer}>
                    {/* Hour wheel */}
                    {renderWheel(
                      hours,
                      selectedHour,
                      hourScrollRef,
                      formatHour
                    )}

                    <Text style={styles.separator}>:</Text>

                    {/* Minute wheel */}
                    {renderWheel(
                      minutes,
                      selectedMinute,
                      minuteScrollRef,
                      formatMinute
                    )}

                    {/* Seconds wheel (if enabled) */}
                    {showSeconds && (
                      <>
                        <Text style={styles.separator}>:</Text>
                        {renderWheel(
                          seconds,
                          selectedSecond,
                          secondScrollRef,
                          formatMinute
                        )}
                      </>
                    )}

                    {/* Period wheel (12h format only) */}
                    {format === '12h' && (
                      <>
                        <View style={styles.periodSeparator} />
                        {renderWheel(periods, selectedPeriod, periodScrollRef)}
                      </>
                    )}
                  </View>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={closeModal}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.confirmButton,
                        isTimeDisabled(
                          selectedHour,
                          selectedMinute,
                          selectedPeriod
                        ) && styles.disabledButton,
                      ]}
                      onPress={confirmSelection}
                      disabled={isTimeDisabled(
                        selectedHour,
                        selectedMinute,
                        selectedPeriod
                      )}
                    >
                      <LinearGradient
                        colors={['#59D2FE', '#4A90E2']}
                        style={styles.confirmButtonGradient}
                      >
                        <Text style={styles.confirmButtonText}>Confirm</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              </Pressable>
            </Animated.View>
          </BlurView>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  triggerText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  disabledText: {
    opacity: 0.5,
  },
  chevron: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 320,
  },
  timePicker: {
    padding: 24,
  },
  titleText: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 24,
  },
  wheelsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  wheelContainer: {
    width: 60,
    height: WHEEL_HEIGHT,
    position: 'relative',
  },
  wheelGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
    pointerEvents: 'none',
  },
  wheelSelector: {
    position: 'absolute',
    top: WHEEL_HEIGHT / 2 - ITEM_HEIGHT / 2,
    left: -8,
    right: -8,
    height: ITEM_HEIGHT,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    zIndex: 1,
  },
  wheel: {
    flex: 1,
  },
  wheelContent: {
    alignItems: 'center',
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wheelItemText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '400',
  },
  selectedWheelItemText: {
    color: 'rgba(255, 255, 255, 1)',
    fontWeight: '600',
  },
  disabledWheelItemText: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  separator: {
    fontSize: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    marginHorizontal: 12,
  },
  periodSeparator: {
    width: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  cancelButtonText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    fontWeight: '500',
  },
  confirmButton: {
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
  triggerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  clearButtonText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: 'bold',
  },
});

export default GlassTimePicker;
