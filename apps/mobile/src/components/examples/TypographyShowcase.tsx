import React from 'react';
import { View, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  GlassText,
  GlassHeading,
  GlassLabel,
  GlassTitle,
  CustomGlassText,
  glassTextStyles,
  GlassCard,
} from '../index';
import { useBackground } from '../../contexts/BackgroundContext';
import AnimatedLinearGradient from '../AnimatedLinearGradient';

// Typography Showcase Component
const TypographyShowcase: React.FC = () => {
  const { currentGradient } = useBackground();

  return (
    <View style={styles.container}>
      <AnimatedLinearGradient
        gradient={currentGradient}
        style={styles.background}
      />
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Page Title */}
          <GlassTitle variant="hero" glow centered>
            Typography System
          </GlassTitle>

          {/* GlassHeading Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Headings
            </GlassHeading>
            
            <GlassHeading variant="hero">
              Hero Heading
            </GlassHeading>
            
            <GlassHeading variant="title1">
              Title 1 Heading
            </GlassHeading>
            
            <GlassHeading variant="title2">
              Title 2 Heading
            </GlassHeading>
            
            <GlassHeading variant="title3">
              Title 3 Heading
            </GlassHeading>
          </GlassCard>

          {/* GlassText Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Body Text
            </GlassHeading>
            
            <GlassText variant="body">
              This is body text with proper glassmorphism styling. It includes text shadows for depth and readability against gradient backgrounds.
            </GlassText>
            
            <GlassText variant="callout">
              This is callout text - slightly smaller but still prominent for important information.
            </GlassText>
            
            <GlassText variant="caption">
              This is caption text for smaller details and metadata.
            </GlassText>
            
            <GlassText variant="body" weight={600}>
              This is bold body text for emphasis.
            </GlassText>
          </GlassCard>

          {/* GlassLabel Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Form Labels
            </GlassHeading>
            
            <View style={styles.formGroup}>
              <GlassLabel>Normal Label</GlassLabel>
              <View style={styles.mockInput} />
            </View>
            
            <View style={styles.formGroup}>
              <GlassLabel required>Required Label</GlassLabel>
              <View style={styles.mockInput} />
            </View>
            
            <View style={styles.formGroup}>
              <GlassLabel error>Error Label</GlassLabel>
              <View style={[styles.mockInput, styles.mockInputError]} />
            </View>
            
            <View style={styles.formGroup}>
              <GlassLabel disabled>Disabled Label</GlassLabel>
              <View style={[styles.mockInput, styles.mockInputDisabled]} />
            </View>
          </GlassCard>

          {/* GlassTitle Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Dramatic Titles
            </GlassHeading>
            
            <GlassTitle variant="hero" glow>
              Hero Title with Glow
            </GlassTitle>
            
            <GlassTitle variant="title1" centered={false}>
              Left Aligned Title
            </GlassTitle>
          </GlassCard>

          {/* CustomGlassText Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Custom Typography
            </GlassHeading>
            
            <CustomGlassText 
              fontSize={24}
              fontWeight={500}
              shadowIntensity="strong"
            >
              Custom Text with Strong Shadow
            </CustomGlassText>
            
            <CustomGlassText 
              fontSize={14}
              fontWeight={300}
              shadowIntensity="light"
              color="#E0E0E0"
            >
              Light custom text with different color
            </CustomGlassText>
          </GlassCard>

          {/* Predefined Styles Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Predefined Styles
            </GlassHeading>
            
            <GlassText style={glassTextStyles.bodyEmphasis}>
              Emphasized Body Text
            </GlassText>
            
            <GlassText style={glassTextStyles.calloutText}>
              Callout Style Text
            </GlassText>
            
            <GlassText style={glassTextStyles.errorText}>
              Error Text Style
            </GlassText>
            
            <GlassText style={glassTextStyles.successText}>
              Success Text Style
            </GlassText>
            
            <GlassText style={glassTextStyles.warningText}>
              Warning Text Style
            </GlassText>
          </GlassCard>

          {/* Accessibility Examples */}
          <GlassCard variant="lighter" depth={2} style={styles.section}>
            <GlassHeading variant="title2" style={styles.sectionTitle}>
              Accessibility Features
            </GlassHeading>
            
            <GlassText 
              variant="body"
              accessibilityLabel="This text supports screen readers"
              accessibilityHint="Example of accessible typography"
            >
              This text includes accessibility labels for screen readers.
            </GlassText>
            
            <GlassText 
              variant="body"
              adjustsFontSizeToFit
              numberOfLines={2}
            >
              This text adjusts to fit available space and respects Dynamic Type scaling for users with vision impairments.
            </GlassText>
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
    padding: 20,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  mockInput: {
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginTop: 8,
  },
  mockInputError: {
    borderColor: 'rgba(255, 69, 58, 0.5)',
    backgroundColor: 'rgba(255, 69, 58, 0.1)',
  },
  mockInputDisabled: {
    opacity: 0.5,
  },
});

export default TypographyShowcase;