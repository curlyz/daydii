import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  ViewStyle,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import GlassCard from './GlassCard';
import {
  formatDate,
  getDaysInMonth,
  getFirstDayOfMonth,
  isSameDay,
  isDateInRange,
  addDays,
  getGlassStyle,
  GLASS_ANIMATIONS,
} from './utils/glassUtils';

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
  variant?: 'light' | 'medium' | 'dark' | 'primary';
}

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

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
  variant = 'medium',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [currentDate, setCurrentDate] = useState(() => value || new Date());
  const [selectedRange, setSelectedRange] = useState<DateRange>({ start: null, end: null });
  const [fadeAnim] = useState(new Animated.Value(0));

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const openModal = useCallback(() => {
    if (disabled) return;
    setIsVisible(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: GLASS_ANIMATIONS.fadeIn.duration,
      useNativeDriver: true,
    }).start();
  }, [disabled, fadeAnim]);

  const closeModal = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: GLASS_ANIMATIONS.fadeOut.duration,
      useNativeDriver: true,
    }).start(() => {
      setIsVisible(false);
    });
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

  const selectDate = useCallback((date: Date) => {
    if (minDate && date < minDate) return;
    if (maxDate && date > maxDate) return;

    if (mode === 'single') {
      onChange(date);
      closeModal();
    } else {
      // Range selection logic
      if (!selectedRange.start || (selectedRange.start && selectedRange.end)) {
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
  }, [mode, onChange, closeModal, minDate, maxDate, selectedRange]);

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

  const isDateSelected = useCallback((date: Date): boolean => {
    if (mode === 'single') {
      return value ? isSameDay(date, value) : false;
    } else {
      if (!selectedRange.start) return false;
      if (!selectedRange.end) return isSameDay(date, selectedRange.start);
      return isDateInRange(date, selectedRange.start, selectedRange.end);
    }
  }, [mode, value, selectedRange]);

  const isDateDisabled = useCallback((date: Date): boolean => {
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    return false;
  }, [minDate, maxDate]);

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

  const renderDay = useCallback((date: Date | null, index: number) => {
    if (!date) {
      return <View key={`empty-${index}`} style={styles.dayCell} />;
    }

    const isSelected = isDateSelected(date);
    const isDisabled = isDateDisabled(date);
    const isToday = isSameDay(date, new Date());

    return (
      <TouchableOpacity
        key={date.toISOString()}
        style={[
          styles.dayCell,
          isSelected && styles.selectedDay,
          isDisabled && styles.disabledDay,
          isToday && styles.todayDay,
        ]}
        onPress={() => selectDate(date)}
        disabled={isDisabled}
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
          ]}
        >
          {date.getDate()}
        </Text>
      </TouchableOpacity>
    );
  }, [isDateSelected, isDateDisabled, selectDate]);

  return (
    <>
      <TouchableOpacity
        style={[getGlassStyle(variant), styles.trigger, style]}
        onPress={openModal}
        disabled={disabled}
      >
        <Text style={[styles.triggerText, disabled && styles.disabledText]}>
          {displayValue}
        </Text>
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
            <Animated.View style={[styles.modalContainer, { opacity: fadeAnim }]}>
              <Pressable onPress={(e) => e.stopPropagation()}>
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
                      {MONTHS[currentMonth]} {currentYear}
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
                    {WEEKDAYS.map(day => (
                      <Text key={day} style={styles.weekdayText}>
                        {day}
                      </Text>
                    ))}
                  </View>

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
});

export default GlassDatePicker;