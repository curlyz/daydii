import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import GlassCard, { GlassVariant } from '../layout/Card';
import {
  formatDate,
  getDaysInMonth,
  getFirstDayOfMonth,
  isSameDay,
  isDateInRange,
  getGlassStyle,
  GLASS_ANIMATIONS,
} from '../../utils/glassUtils';

export interface GlassDatePickerProps {
  value?: Date;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  mode?: 'single' | 'range';
  placeholder?: string;
  format?: 'full' | 'short' | 'minimal';
  style?: ViewStyle;
  disabled?: boolean;
  variant?: 'lighter' | 'default' | 'darker' | 'subtle';
  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  // Localization
  locale?: string;
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday, 1 = Monday, etc.
  // Enhanced features
  showToday?: boolean;
  highlightWeekends?: boolean;
  disabledDates?: Date[];
  allowClear?: boolean;
  onClear?: () => void;
}

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

const getLocalizedWeekdays = (locale?: string, firstDayOfWeek = 0) => {
  const baseWeekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (locale) {
    try {
      const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' });
      const localizedDays = [];
      for (let i = 0; i < 7; i++) {
        const date = new Date(2023, 0, i + 1); // Sunday = 1st Jan 2023
        localizedDays.push(formatter.format(date));
      }
      // Reorder based on firstDayOfWeek
      return [
        ...localizedDays.slice(firstDayOfWeek),
        ...localizedDays.slice(0, firstDayOfWeek),
      ];
    } catch {
      // Fallback to English
    }
  }
  return [
    ...baseWeekdays.slice(firstDayOfWeek),
    ...baseWeekdays.slice(0, firstDayOfWeek),
  ];
};

const getLocalizedMonths = (locale?: string) => {
  if (locale) {
    try {
      const formatter = new Intl.DateTimeFormat(locale, { month: 'long' });
      const months = [];
      for (let i = 0; i < 12; i++) {
        const date = new Date(2023, i, 1);
        months.push(formatter.format(date));
      }
      return months;
    } catch {
      // Fallback to English
    }
  }
  return [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
};

const GlassDatePicker: React.FC<GlassDatePickerProps> = ({
  value,
  onChange,
  minDate,
  maxDate,
  mode = 'single',
  placeholder = 'Select date',
  format = 'short',
  style,
  disabled = false,
  variant = 'default',
  accessibilityLabel,
  accessibilityHint,
  locale,
  firstDayOfWeek = 0,
  showToday = true,
  highlightWeekends = false,
  disabledDates = [],
  allowClear = false,
  onClear,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => value || new Date());
  const [selectedRange, setSelectedRange] = useState<DateRange>({
    start: null,
    end: null,
  });
  const fadeAnim = useSharedValue(0);
  const [weekdays] = useState(() =>
    getLocalizedWeekdays(locale, firstDayOfWeek)
  );
  const [months] = useState(() => getLocalizedMonths(locale));

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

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
          runOnJS(setIsVisible)(false);
        }
      }
    );
  }, [fadeAnim]);

  const navigateMonth = useCallback((direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  }, []);

  const selectDate = useCallback(
    (date: Date) => {
      if (minDate && date < minDate) {
        return;
      }
      if (maxDate && date > maxDate) {
        return;
      }

      if (mode === 'single') {
        onChange(date);
        closeModal();
      } else {
        // Range selection logic
        if (
          !selectedRange.start ||
          (selectedRange.start && selectedRange.end)
        ) {
          setSelectedRange({ start: date, end: null });
        } else {
          const start = selectedRange.start;
          const end = date;
          if (end < start) {
            setSelectedRange({ start: end, end: start });
          } else {
            setSelectedRange({ start, end });
          }
        }
      }
    },
    [mode, onChange, closeModal, minDate, maxDate, selectedRange]
  );

  const confirmRangeSelection = useCallback(() => {
    if (selectedRange.start) {
      onChange(selectedRange.start);
      closeModal();
    }
  }, [selectedRange.start, onChange, closeModal]);

  const calendarDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const days: (Date | null)[] = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(currentYear, currentMonth, day));
    }

    return days;
  }, [currentYear, currentMonth]);

  const isDateSelected = useCallback(
    (date: Date): boolean => {
      if (mode === 'single') {
        return value ? isSameDay(date, value) : false;
      } else {
        if (!selectedRange.start) {
          return false;
        }
        if (!selectedRange.end) {
          return isSameDay(date, selectedRange.start);
        }
        return isDateInRange(date, selectedRange.start, selectedRange.end);
      }
    },
    [mode, value, selectedRange]
  );

  const isDateDisabled = useCallback(
    (date: Date): boolean => {
      if (minDate && date < minDate) {
        return true;
      }
      if (maxDate && date > maxDate) {
        return true;
      }
      if (disabledDates.some(disabledDate => isSameDay(date, disabledDate))) {
        return true;
      }
      return false;
    },
    [minDate, maxDate, disabledDates]
  );

  const isWeekend = useCallback((date: Date): boolean => {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }, []);

  const clearSelection = useCallback(() => {
    if (allowClear && onClear) {
      onClear();
    }
  }, [allowClear, onClear]);

  const displayValue = useMemo(() => {
    if (mode === 'single' && value) {
      return formatDate(value, format);
    }
    if (mode === 'range' && selectedRange.start) {
      if (selectedRange.end) {
        return `${formatDate(selectedRange.start, 'minimal')} - ${formatDate(selectedRange.end, 'minimal')}`;
      }
      return formatDate(selectedRange.start, format);
    }
    return placeholder;
  }, [mode, value, selectedRange, format, placeholder]);

  const renderDay = useCallback(
    (date: Date | null, index: number) => {
      if (!date) {
        return <View key={`empty-${index}`} style={styles.dayCell} />;
      }

      const isSelected = isDateSelected(date);
      const isDisabled = isDateDisabled(date);
      const isToday = isSameDay(date, new Date());
      const isWeekendDay = highlightWeekends && isWeekend(date);

      return (
        <TouchableOpacity
          key={date.toISOString()}
          style={[
            styles.dayCell,
            isSelected && styles.selectedDay,
            isDisabled && styles.disabledDay,
            isToday && styles.todayDay,
            isWeekendDay && styles.weekendDay,
          ]}
          onPress={() => selectDate(date)}
          disabled={isDisabled}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${formatDate(date, 'full')}${isToday ? ', Today' : ''}${isSelected ? ', Selected' : ''}`}
          accessibilityState={{ selected: isSelected, disabled: isDisabled }}
        >
          {isSelected && (
            <LinearGradient
              colors={['rgba(59, 130, 246, 0.3)', 'rgba(96, 165, 250, 0.2)']}
              style={styles.selectedDayBackground}
            />
          )}
          <Text
            style={[
              styles.dayText,
              isSelected && styles.selectedDayText,
              isDisabled && styles.disabledDayText,
              isToday && styles.todayDayText,
              isWeekendDay && styles.weekendDayText,
            ]}
          >
            {date.getDate()}
          </Text>
        </TouchableOpacity>
      );
    },
    [isDateSelected, isDateDisabled, selectDate, highlightWeekends, isWeekend]
  );

  return (
    <>
      <TouchableOpacity
        style={[
          getGlassStyle({ variant: variant as GlassVariant }),
          styles.trigger,
          style,
        ]}
        onPress={openModal}
        disabled={disabled}
        accessible
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel || `Date picker, ${displayValue}`
        }
        accessibilityHint={
          accessibilityHint || 'Double tap to open date picker'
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
                useAnimatedStyle(() => ({
                  opacity: fadeAnim.value,
                })),
              ]}
            >
              <Pressable onPress={e => e.stopPropagation()}>
                <GlassCard variant={variant} depth={4} style={styles.calendar}>
                  {/* Header */}
                  <View style={styles.calendarHeader}>
                    <TouchableOpacity
                      style={styles.navButton}
                      onPress={() => navigateMonth('prev')}
                    >
                      <Text style={styles.navButtonText}>‹</Text>
                    </TouchableOpacity>

                    <Text style={styles.monthYearText}>
                      {months[currentMonth]} {currentYear}
                    </Text>

                    <TouchableOpacity
                      style={styles.navButton}
                      onPress={() => navigateMonth('next')}
                    >
                      <Text style={styles.navButtonText}>›</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Weekday headers */}
                  <View style={styles.weekdaysContainer}>
                    {weekdays.map(day => (
                      <Text key={day} style={styles.weekdayText}>
                        {day}
                      </Text>
                    ))}
                  </View>

                  {/* Today shortcut */}
                  {showToday && (
                    <View style={styles.todayContainer}>
                      <TouchableOpacity
                        style={styles.todayButton}
                        onPress={() => selectDate(new Date())}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel="Select today"
                      >
                        <Text style={styles.todayButtonText}>Today</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Calendar grid */}
                  <View style={styles.calendarGrid}>
                    {calendarDays.map((date, index) => renderDay(date, index))}
                  </View>

                  {/* Action buttons for range mode */}
                  {mode === 'range' && (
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
                          !selectedRange.start && styles.disabledButton,
                        ]}
                        onPress={confirmRangeSelection}
                        disabled={!selectedRange.start}
                      >
                        <LinearGradient
                          colors={['#59D2FE', '#4A90E2']}
                          style={styles.confirmButtonGradient}
                        >
                          <Text style={styles.confirmButtonText}>Confirm</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}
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
    maxWidth: 350,
  },
  calendar: {
    padding: 20,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  navButtonText: {
    fontSize: 24,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: 'bold',
  },
  monthYearText: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  weekdaysContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%', // 7 days per week
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  selectedDay: {
    borderRadius: 8,
  },
  selectedDayBackground: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 6,
  },
  disabledDay: {
    opacity: 0.3,
  },
  todayDay: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 8,
  },
  dayText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    zIndex: 1,
  },
  selectedDayText: {
    color: 'rgba(255, 255, 255, 1)',
    fontWeight: '600',
  },
  disabledDayText: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  todayDayText: {
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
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
  weekendDay: {
    backgroundColor: 'rgba(255, 165, 0, 0.1)',
  },
  weekendDayText: {
    color: 'rgba(255, 165, 0, 0.8)',
  },
  todayContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  todayButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
  },
  todayButtonText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
});

export default GlassDatePicker;
