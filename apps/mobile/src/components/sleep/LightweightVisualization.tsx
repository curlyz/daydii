/* eslint-disable react-native/no-inline-styles */
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';

const { width: screenWidth } = Dimensions.get('window');

interface LightweightVisualizationProps {
  chapterColor?: string;
  title: string;
  type: 'landscape' | 'mandala' | 'waves' | 'architecture' | 'garden';
}

const LightweightVisualization = React.memo<LightweightVisualizationProps>(
  ({ chapterColor = '#3B82F6', title, type }) => {
    const canvasWidth = useMemo(() => screenWidth - 40, []);
    const canvasHeight = useMemo(() => 180, []);

    // Generate type-specific simple visualization
    const visualization = useMemo(() => {
      const elements = [];

      switch (type) {
        case 'landscape':
          // Simple mountain peaks using triangular shapes
          for (let i = 0; i < 5; i++) {
            const width = 60 + i * 20;
            const height = 40 + Math.sin(i) * 20;
            const left = i * 50;

            elements.push(
              <View
                key={i}
                style={[
                  styles.mountain,
                  {
                    left,
                    width,
                    height,
                    backgroundColor: chapterColor,
                    opacity: 0.6 - i * 0.1,
                  },
                ]}
              />
            );
          }
          break;

        case 'mandala':
          // Simple circular pattern
          for (let i = 0; i < 6; i++) {
            const angle = (i * 60 * Math.PI) / 180;
            const radius = 60;
            const x = canvasWidth / 2 + Math.cos(angle) * radius - 15;
            const y = canvasHeight / 2 + Math.sin(angle) * radius - 15;

            elements.push(
              <View
                key={i}
                style={[
                  styles.mandalaCircle,
                  {
                    left: x,
                    top: y,
                    backgroundColor: chapterColor,
                    opacity: 0.7,
                  },
                ]}
              />
            );
          }
          break;

        case 'waves':
          // Simple wave pattern using rectangles
          for (let i = 0; i < 8; i++) {
            const height = 20 + Math.sin(i * 0.8) * 15;
            const left = i * 30;

            elements.push(
              <View
                key={i}
                style={[
                  styles.waveBar,
                  {
                    left,
                    height,
                    backgroundColor: chapterColor,
                    opacity: 0.5 + (height / 35) * 0.4,
                  },
                ]}
              />
            );
          }
          break;

        case 'architecture':
          // Simple building blocks
          for (let i = 0; i < 4; i++) {
            const height = 30 + i * 15;
            const width = 40;
            const left = i * 60;

            elements.push(
              <View
                key={i}
                style={[
                  styles.building,
                  {
                    left,
                    width,
                    height,
                    backgroundColor: chapterColor,
                    opacity: 0.6,
                  },
                ]}
              />
            );
          }
          break;

        case 'garden':
          // Simple flower/plant shapes
          for (let i = 0; i < 6; i++) {
            const stemHeight = 40 + i * 5;
            const left = i * 35;

            elements.push(
              <View key={`stem-${i}`} style={styles.gardenContainer}>
                <View
                  style={[
                    styles.stem,
                    {
                      left,
                      height: stemHeight,
                      backgroundColor: `${chapterColor}80`,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.flower,
                    {
                      left: left - 6,
                      top: canvasHeight - stemHeight - 12,
                      backgroundColor: chapterColor,
                    },
                  ]}
                />
              </View>
            );
          }
          break;
      }

      return elements;
    }, [type, chapterColor, canvasWidth, canvasHeight]);

    return (
      <GlassChartContainer chapterColor={chapterColor} pulseEffect={false}>
        <View style={styles.containerContent}>
          <Text style={styles.title}>{title}</Text>

          <View
            style={[
              styles.canvasContainer,
              { width: canvasWidth, height: canvasHeight },
            ]}
          >
            {visualization}
          </View>

          {/* Simple metrics */}
          <View style={styles.metrics}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>85%</Text>
              <Text style={styles.metricLabel}>Quality</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>7.5h</Text>
              <Text style={styles.metricLabel}>Duration</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>Good</Text>
              <Text style={styles.metricLabel}>Trend</Text>
            </View>
          </View>
        </View>
      </GlassChartContainer>
    );
  }
);

LightweightVisualization.displayName = 'LightweightVisualization';

const styles = StyleSheet.create({
  containerContent: {
    minHeight: 280,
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
  mountain: {
    position: 'absolute',
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  mandalaCircle: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  waveBar: {
    position: 'absolute',
    bottom: 0,
    width: 20,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  building: {
    position: 'absolute',
    bottom: 0,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  gardenContainer: {
    position: 'relative',
  },
  stem: {
    position: 'absolute',
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  flower: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  metricLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
});

export default LightweightVisualization;
