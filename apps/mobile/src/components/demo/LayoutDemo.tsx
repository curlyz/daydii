import React, { useState } from 'react';
import { Text, StyleSheet, SafeAreaView, TextInput, Alert } from 'react-native';
import {
  Grid as GlassGrid,
  Spacing as GlassSpacing,
  ScrollView as GlassScrollView,
  Container as GlassFormContainer,
  Card as GlassCard,
} from '../ui/layout';
import {
  GlassVStack,
  GlassHStack,
  GlassSpaceBetween,
} from '../ui/layout/Stack';
import { GlassPadding, GlassMargin } from '../ui/layout/Spacing';
import { Divider as GlassDivider, GlassGradientDivider } from '../ui/display';
import { GlassButton } from '../ui/layout/Card';
import { useGlassKeyboard } from '../ui/layout/KeyboardAvoidingView';

const LayoutDemo: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [inputText, setInputText] = useState('');
  const { keyboardHeight, isKeyboardVisible } = useGlassKeyboard();

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 2000);
  };

  const demoItems = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    title: `Item ${i + 1}`,
    description: `This is demo item number ${i + 1}`,
  }));

  return (
    <SafeAreaView style={styles.container}>
      <GlassScrollView
        variant="lighter"
        fadeEdges={true}
        showScrollIndicator={true}
        pullToRefresh={true}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header Section */}
        <GlassMargin size="lg">
          <GlassCard variant="primary" depth={3}>
            <GlassPadding size="lg">
              <Text style={styles.headerText}>Glass Layout System Demo</Text>
              <GlassSpacing size="sm" />
              <Text style={styles.subHeaderText}>
                Comprehensive layout components with glassmorphism
              </Text>
            </GlassPadding>
          </GlassCard>
        </GlassMargin>

        <GlassGradientDivider label="Grid Layout" />

        {/* Grid Demo */}
        <GlassMargin horizontal="md">
          <GlassGrid
            columns={2}
            gap={12}
            variant="default"
            responsive={{
              small: 1,
              medium: 2,
              large: 3,
            }}
          >
            {demoItems.slice(0, 6).map(item => (
              <GlassCard key={item.id} variant="lighter" depth={2}>
                <GlassPadding size="md">
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDescription}>{item.description}</Text>
                </GlassPadding>
              </GlassCard>
            ))}
          </GlassGrid>
        </GlassMargin>

        <GlassGradientDivider label="Stack Layouts" />

        {/* Stack Demo */}
        <GlassMargin horizontal="md">
          <GlassVStack spacing={16}>
            <GlassCard variant="darker" depth={2}>
              <GlassPadding size="md">
                <Text style={styles.sectionTitle}>Vertical Stack</Text>
                <GlassSpacing size="xs" />
                <Text style={styles.sectionDescription}>
                  Items arranged vertically with consistent spacing
                </Text>
              </GlassPadding>
            </GlassCard>

            <GlassHStack spacing={12} alignItems="center">
              <GlassCard variant="primary" depth={1} style={styles.flexCard}>
                <GlassPadding size="sm">
                  <Text style={styles.cardText}>Card 1</Text>
                </GlassPadding>
              </GlassCard>
              <GlassCard variant="primary" depth={1} style={styles.flexCard}>
                <GlassPadding size="sm">
                  <Text style={styles.cardText}>Card 2</Text>
                </GlassPadding>
              </GlassCard>
              <GlassCard variant="primary" depth={1} style={styles.flexCard}>
                <GlassPadding size="sm">
                  <Text style={styles.cardText}>Card 3</Text>
                </GlassPadding>
              </GlassCard>
            </GlassHStack>

            <GlassSpaceBetween>
              <Text style={styles.spaceText}>Left Content</Text>
              <Text style={styles.spaceText}>Right Content</Text>
            </GlassSpaceBetween>
          </GlassVStack>
        </GlassMargin>

        <GlassGradientDivider label="Dividers & Spacing" />

        {/* Divider Demo */}
        <GlassMargin horizontal="md">
          <GlassVStack spacing={16}>
            <GlassDivider
              variant="primary"
              thickness="medium"
              gradient={true}
              label="Gradient Divider"
              labelPosition="center"
            />

            <GlassDivider variant="lighter" thickness="thin" pattern="fade" />

            <GlassDivider
              variant="default"
              thickness="thick"
              pattern="dashed"
              label="Dashed Line"
              labelPosition="start"
            />
          </GlassVStack>
        </GlassMargin>

        <GlassGradientDivider label="Interactive Elements" />

        {/* Interactive Demo */}
        <GlassMargin horizontal="md">
          <GlassVStack spacing={16}>
            <GlassCard variant="lighter" depth={3}>
              <GlassPadding size="lg">
                <Text style={styles.sectionTitle}>Button Actions</Text>
                <GlassSpacing size="md" />
                <GlassHStack spacing={12}>
                  <GlassButton
                    variant="primary"
                    onPress={() =>
                      Alert.alert('Primary Button', 'Primary action triggered!')
                    }
                  >
                    <Text style={styles.buttonText}>Primary</Text>
                  </GlassButton>
                  <GlassButton
                    variant="secondary"
                    onPress={() =>
                      Alert.alert(
                        'Secondary Button',
                        'Secondary action triggered!'
                      )
                    }
                  >
                    <Text style={styles.buttonText}>Secondary</Text>
                  </GlassButton>
                </GlassHStack>
              </GlassPadding>
            </GlassCard>

            {/* Form Demo with Keyboard Avoiding */}
            <GlassFormContainer>
              <GlassCard variant="default" depth={2}>
                <GlassPadding size="lg">
                  <Text style={styles.sectionTitle}>Form Input</Text>
                  <GlassSpacing size="md" />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Type something..."
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={inputText}
                    onChangeText={setInputText}
                  />
                  <GlassSpacing size="sm" />
                  {isKeyboardVisible && (
                    <Text style={styles.keyboardInfo}>
                      Keyboard height: {keyboardHeight}px
                    </Text>
                  )}
                </GlassPadding>
              </GlassCard>
            </GlassFormContainer>
          </GlassVStack>
        </GlassMargin>

        <GlassGradientDivider label="Responsive Grid" />

        {/* Responsive Grid Demo */}
        <GlassMargin horizontal="md">
          <GlassGrid
            columns="auto"
            gap={8}
            variant="lighter"
            alignItems="center"
            justifyContent="space-evenly"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <GlassCard key={i} variant="primary" depth={1}>
                <GlassPadding horizontal="md" vertical="sm">
                  <Text style={styles.gridItemText}>{i + 1}</Text>
                </GlassPadding>
              </GlassCard>
            ))}
          </GlassGrid>
        </GlassMargin>

        {/* Footer Spacing */}
        <GlassSpacing size="xxl" />
      </GlassScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingVertical: 16,
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  subHeaderText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  sectionDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  flexCard: {
    flex: 1,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  spaceText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: 'white',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  keyboardInfo: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  gridItemText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default LayoutDemo;
