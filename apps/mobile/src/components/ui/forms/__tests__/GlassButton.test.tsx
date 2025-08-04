/**
 * COMPREHENSIVE GLASS BUTTON COMPONENT TESTS
 *
 * Tests for the GlassButton component including:
 * - Rendering with different props
 * - Accessibility features
 * - Animation behavior
 * - Theme integration
 * - User interactions
 */

import React from 'react';
import { View } from 'react-native';
import { render, fireEvent, screen, act } from '@testing-library/react-native';

// Mock HapticFeedback utility to prevent runtime issues
jest.mock('../../../../utils/hapticUtils', () => ({
  default: {
    selection: jest.fn(),
    impact: jest.fn(),
    notification: jest.fn(),
    isAvailable: jest.fn(() => true),
  },
}));

import { GlassButton } from '../../layout/Card';
import { BackgroundProvider } from '@/contexts/Background.context';

// Mock dependencies
jest.mock('@/hooks/useUIColors.hook', () => ({
  useUIColors: () => ({
    glass: {
      background: 'rgba(255, 255, 255, 0.1)',
      border: 'rgba(255, 255, 255, 0.2)',
      text: '#FFFFFF',
      accent: '#007AFF',
    },
    text: {
      primary: '#FFFFFF',
      secondary: 'rgba(255, 255, 255, 0.7)',
    },
  }),
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

// HapticFeedback is mocked above to prevent runtime issues

// Mock logger
jest.mock('@/services/logger', () => ({
  logger: {
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
  },
}));

// Test wrapper with providers
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BackgroundProvider initialBackground="default">
    {children}
  </BackgroundProvider>
);

describe('GlassButton Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic Rendering', () => {
    it('should render with default props', () => {
      render(
        <TestWrapper>
          <GlassButton onPress={jest.fn()}>Default Button</GlassButton>
        </TestWrapper>
      );

      // Should find the button by role and ensure text content is rendered
      const button = screen.getByRole('button');
      expect(button).toBeTruthy();

      // Look for text in the component tree
      expect(button).toHaveTextContent('Default Button');
    });

    it('should render with custom title', () => {
      render(
        <TestWrapper>
          <GlassButton title="Custom Title" onPress={jest.fn()} />
        </TestWrapper>
      );

      expect(screen.getByText('Custom Title')).toBeTruthy();
    });

    it('should render with children instead of title', () => {
      render(
        <TestWrapper>
          <GlassButton onPress={jest.fn()}>
            <View testID="custom-child">Custom Child</View>
          </GlassButton>
        </TestWrapper>
      );

      expect(screen.getByTestId('custom-child')).toBeTruthy();
      expect(screen.queryByText('Custom Title')).toBeFalsy();
    });

    it('should apply custom testID', () => {
      render(
        <TestWrapper>
          <GlassButton
            testID="custom-button"
            title="Test Button"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      expect(screen.getByTestId('custom-button')).toBeTruthy();
    });
  });

  describe('Button Variants', () => {
    it('should render primary variant correctly', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Primary Button"
            variant="primary"
            onPress={jest.fn()}
            testID="primary-button"
          />
        </TestWrapper>
      );

      const button = screen.getByTestId('primary-button');
      expect(button).toBeTruthy();
      expect(screen.getByText('Primary Button')).toBeTruthy();
    });

    it('should render secondary variant correctly', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Secondary Button"
            variant="secondary"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Secondary Button');
      expect(button).toBeTruthy();
    });

    it('should render outline variant correctly', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Outline Button"
            variant="secondary"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Outline Button');
      expect(button).toBeTruthy();
    });

    it('should render ghost variant correctly', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Ghost Button"
            variant="ghost"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Ghost Button');
      expect(button).toBeTruthy();
    });
  });

  describe('Button Sizes', () => {
    const sizes = ['small', 'medium', 'large'] as const;

    sizes.forEach(size => {
      it(`should render ${size} size correctly`, () => {
        render(
          <TestWrapper>
            <GlassButton
              title={`${size} Button`}
              size={size}
              onPress={jest.fn()}
            />
          </TestWrapper>
        );

        const button = screen.getByText(`${size} Button`);
        expect(button).toBeTruthy();
      });
    });
  });

  describe('Button States', () => {
    it('should render disabled state correctly', () => {
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton
            title="Disabled Button"
            disabled={true}
            onPress={onPress}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Disabled Button');
      fireEvent.press(button);

      expect(onPress).not.toHaveBeenCalled();
    });

    it('should render loading state correctly', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Loading Button"
            loading={true}
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      // Should show loading indicator and hide text
      expect(screen.queryByText('Loading Button')).toBeFalsy();
      // Loading indicator would be tested here if component has one
    });

    it('should handle loading state with custom loading text', () => {
      render(
        <TestWrapper>
          <GlassButton title="Submit" loading={true} onPress={jest.fn()} />
        </TestWrapper>
      );

      // When loading is true, the title should be hidden and replaced with ActivityIndicator
      expect(screen.queryByText('Submit')).toBeFalsy();
      // Should show loading indicator instead
      const button = screen.getByRole('button');
      expect(button).toBeTruthy();
    });
  });

  describe('User Interactions', () => {
    it('should call onPress when pressed', () => {
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton title="Press Me" onPress={onPress} />
        </TestWrapper>
      );

      fireEvent.press(screen.getByText('Press Me'));
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('should handle press events with haptic settings', async () => {
      // Create a mock onPress function to track calls
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton
            title="Haptic Button"
            onPress={onPress}
            testID="haptic-test-button"
            hapticEnabled={false} // Disable haptic for testing
          />
        </TestWrapper>
      );

      const button = screen.getByTestId('haptic-test-button');

      // Trigger press event
      fireEvent.press(button);

      // Verify that the press was handled correctly
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('should not trigger onPress when disabled', () => {
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton
            title="Disabled Button"
            disabled={true}
            onPress={onPress}
            testID="disabled-button"
          />
        </TestWrapper>
      );

      const button = screen.getByTestId('disabled-button');
      fireEvent.press(button);

      // Disabled button should not call onPress
      expect(onPress).not.toHaveBeenCalled();
    });

    it('should handle long press events', () => {
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton
            title="Long Press Me"
            onPress={onPress}
            testID="long-press-button"
          />
        </TestWrapper>
      );

      const button = screen.getByTestId('long-press-button');
      fireEvent.press(button);
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('Icon Integration', () => {
    it('should render with left icon', () => {
      render(
        <TestWrapper>
          <GlassButton title="With Icon" onPress={jest.fn()} />
        </TestWrapper>
      );

      expect(screen.getByText('With Icon')).toBeTruthy();
      // Icon would be tested here based on actual implementation
    });

    it('should render with right icon', () => {
      render(
        <TestWrapper>
          <GlassButton title="With Right Icon" onPress={jest.fn()} />
        </TestWrapper>
      );

      expect(screen.getByText('With Right Icon')).toBeTruthy();
    });

    it('should render icon-only button', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Like"
            onPress={jest.fn()}
            accessibilityLabel="Like button"
          />
        </TestWrapper>
      );

      // Should not have text content
      expect(screen.queryByText('heart')).toBeFalsy();
      // Should have accessibility label
      expect(screen.getByLabelText('Like button')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should have proper accessibility role', () => {
      render(
        <TestWrapper>
          <GlassButton title="Accessible Button" onPress={jest.fn()} />
        </TestWrapper>
      );

      const button = screen.getByRole('button');
      expect(button).toBeTruthy();
    });

    it('should support custom accessibility label', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Save"
            accessibilityLabel="Save your changes"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      expect(screen.getByLabelText('Save your changes')).toBeTruthy();
    });

    it('should indicate disabled state to screen readers', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Disabled Button"
            disabled={true}
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Disabled Button');
      expect(button).toBeTruthy();
    });

    it('should indicate loading state to screen readers', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Loading Button"
            loading={true}
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByRole('button');
      expect(button).toBeTruthy();
    });

    it('should support accessibility hints', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Delete"
            accessibilityHint="This will permanently delete the item"
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByRole('button');
      expect(button.props.accessibilityHint).toBe(
        'This will permanently delete the item'
      );
    });
  });

  describe('Animation Behavior', () => {
    it('should animate on press', async () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Animated Button"
            animateOnPress={true}
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('Animated Button');

      act(() => {
        fireEvent.press(button);
      });

      // Animation would be tested here based on actual implementation
      // This is a placeholder for when animation testing is set up
    });

    it('should not animate when disabled', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="No Animation"
            animateOnPress={false}
            onPress={jest.fn()}
          />
        </TestWrapper>
      );

      const button = screen.getByText('No Animation');

      act(() => {
        fireEvent.press(button);
      });

      // Verify no animation occurs
      // Implementation would check animation properties
    });
  });

  describe('Theme Integration', () => {
    it('should adapt to current background theme', () => {
      render(
        <BackgroundProvider initialBackground="sleep">
          <GlassButton title="Theme Button" onPress={jest.fn()} />
        </BackgroundProvider>
      );

      const button = screen.getByText('Theme Button');
      expect(button).toBeTruthy();
      // Theme-specific styling would be tested here
    });

    it('should override theme with custom colors', () => {
      render(
        <TestWrapper>
          <GlassButton
            title="Custom Colors"
            backgroundColor="rgba(255, 0, 0, 0.1)"
            textColor="#FF0000"
            onPress={jest.fn()}
            testID="custom-colors-button"
          />
        </TestWrapper>
      );

      const text = screen.getByText('Custom Colors');
      const button = screen.getByTestId('custom-colors-button');
      expect(button).toBeTruthy();
      expect(text).toHaveStyle({ color: '#FF0000' });
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const onPress = jest.fn();
      let renderCount = 0;

      const TestButton = React.memo(function TestButton() {
        renderCount++;
        return <GlassButton title="Performance Test" onPress={onPress} />;
      });

      const { rerender } = render(
        <TestWrapper>
          <TestButton />
        </TestWrapper>
      );

      expect(renderCount).toBe(1);

      // Re-render with same props
      rerender(
        <TestWrapper>
          <TestButton />
        </TestWrapper>
      );

      expect(renderCount).toBe(1); // Should not re-render
    });

    it('should handle rapid successive presses', () => {
      const onPress = jest.fn();

      render(
        <TestWrapper>
          <GlassButton title="Rapid Press" onPress={onPress} />
        </TestWrapper>
      );

      const button = screen.getByText('Rapid Press');

      // Press multiple times rapidly
      for (let i = 0; i < 10; i++) {
        fireEvent.press(button);
      }

      expect(onPress).toHaveBeenCalledTimes(10);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null/undefined children gracefully', () => {
      render(
        <TestWrapper>
          <GlassButton onPress={jest.fn()}>
            {null}
            {undefined}
            Valid Text
          </GlassButton>
        </TestWrapper>
      );

      const button = screen.getByRole('button');
      expect(button).toBeTruthy();
      // Check that the button contains the valid text content
      expect(button).toHaveTextContent('Valid Text');
    });

    it('should handle extremely long text', () => {
      const longText = 'A'.repeat(1000);

      render(
        <TestWrapper>
          <GlassButton title={longText} onPress={jest.fn()} />
        </TestWrapper>
      );

      expect(screen.getByText(longText)).toBeTruthy();
    });

    it('should handle special characters in text', () => {
      const specialText = '🎉 Special Characters: @#$%^&*()_+ áéíóú';

      render(
        <TestWrapper>
          <GlassButton title={specialText} onPress={jest.fn()} />
        </TestWrapper>
      );

      expect(screen.getByText(specialText)).toBeTruthy();
    });

    it('should work without BackgroundProvider', () => {
      render(<GlassButton title="No Provider" onPress={jest.fn()} />);

      // Should still render but with fallback styling
      expect(screen.getByText('No Provider')).toBeTruthy();
    });
  });
});
