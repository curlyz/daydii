import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';

const { width: screenWidth } = Dimensions.get('window');

interface SleepRiverTimelineSkiaProps {
  viewState: unknown;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepRiverTimelineSkia = React.memo<SleepRiverTimelineSkiaProps>(
  ({ onDateSelect, chapterColor = '#3B82F6' }) => {
    const animatedValue = useSharedValue(0);

    // Ultra-simplified entrance animation
    React.useEffect(() => {
      animatedValue.value = withTiming(1, { duration: 200 });
    }, [animatedValue]);

    // Memoized lightweight data generation
    const riverData = useMemo(() => {
      const days = 7;
      const data = [];

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        // Simple deterministic quality calculation
        const quality = 2 + (i % 3);

        data.unshift({
          date,
          quality,
          sleepDuration: 6 + (i % 3),
          wakeUpSuccess: quality > 2.5,
        });
      }

      return data;
    }, []);

    const handleDayPress = useCallback(
      (dayIndex: number) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const dayData = riverData[dayIndex];
        if (dayData) {
          onDateSelect(dayData.date);
        }
      },
      [riverData, onDateSelect]
    );

    const canvasWidth = useMemo(() => screenWidth - 40, []);
    const canvasHeight = useMemo(() => 200, []); // Reduced height for performance

    const animatedContainerStyle = useAnimatedStyle(() => {
      return {
        opacity: animatedValue.value,
      };
    });

    // Generate simplified river points for Canvas
    const riverPoints = useMemo(() => {
      const segmentWidth = canvasWidth / riverData.length;
      const centerY = canvasHeight / 2;

      return riverData.map((day, index) => {
        const x = index * segmentWidth + segmentWidth / 2;
        const y = centerY + (day.quality - 3) * 20; // Simple variation

        return {
          x,
          y,
          quality: day.quality,
          wakeUpSuccess: day.wakeUpSuccess,
        };
      });
    }, [riverData, canvasWidth, canvasHeight]);

    return (
      <GlassChartContainer chapterColor={chapterColor} pulseEffect={false}>
        <Animated.View
          style={[styles.containerContent, animatedContainerStyle]}
        >
          <Text style={styles.title}>Sleep River Flow</Text>

          {/* Canvas Container - Ultra-lightweight visualization */}
          <View
            style={[
              styles.canvasContainer,
              { width: canvasWidth, height: canvasHeight },
            ]}
          >
            {/* Background river bed */}
            <View
              style={[
                styles.riverBed,
                { backgroundColor: `${chapterColor}20` },
              ]}
            />

            {/* River flow line using simple Views - MUCH faster than SVG */}
            <View style={styles.riverFlow}>
              {riverPoints.map((point, index) => {
                if (index === 0) {
                  return null;
                }

                const prevPoint = riverPoints[index - 1];
                const distance = Math.sqrt(
                  Math.pow(point.x - prevPoint.x, 2) +
                    Math.pow(point.y - prevPoint.y, 2)
                );
                const angle = Math.atan2(
                  point.y - prevPoint.y,
                  point.x - prevPoint.x
                );

                return (
                  <View
                    key={index}
                    style={[
                      styles.riverSegment,
                      {
                        left: prevPoint.x,
                        top: prevPoint.y - 2,
                        width: distance,
                        transform: [{ rotate: `${angle}rad` }],
                        backgroundColor: chapterColor,
                        opacity: 0.6 + point.quality * 0.1,
                      },
                    ]}
                  />
                );
              })}
            </View>

            {/* Day markers - Simple circles */}
            {riverPoints.map((point, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.dayMarker,
                  {
                    left: point.x - 8,
                    top: point.y - 8,
                  },
                  point.wakeUpSuccess
                    ? styles.dayMarkerSuccess
                    : styles.dayMarkerMissed,
                ]}
                onPress={() => handleDayPress(index)}
                activeOpacity={0.7}
              />
            ))}
          </View>

          {/* Simplified legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotSuccess]} />
              <Text style={styles.legendText}>Goal achieved</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotMissed]} />
              <Text style={styles.legendText}>Missed target</Text>
            </View>
          </View>
        </Animated.View>
      </GlassChartContainer>
    );
  }
);

SleepRiverTimelineSkia.displayName = 'SleepRiverTimelineSkia';

const styles = StyleSheet.create({
  containerContent: {
    minHeight: 300, // Reduced from 400
    paddingVertical: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
  },
  canvasContainer: {
    position: 'relative',
    alignSelf: 'center',
    marginBottom: 20,
  },
  riverBed: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    height: 40,
    borderRadius: 20,
  },
  riverFlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  riverSegment: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
  },
  dayMarker: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendDotSuccess: {
    backgroundColor: '#4ADE80',
  },
  legendDotMissed: {
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  dayMarkerSuccess: {
    backgroundColor: '#4ADE80',
  },
  dayMarkerMissed: {
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  legendText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
});

export default SleepRiverTimelineSkia;
