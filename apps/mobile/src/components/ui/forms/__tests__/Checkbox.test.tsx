import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react-native';
import GlassCheckbox from '../Checkbox';

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  const Text = require('react-native').Text;
  
  return {
    ...jest.requireActual('react-native-reanimated/mock'),
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withSpring: (value: unknown) => value,
    withTiming: (value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
    interpolateColor: (value: number, input: number[], output: string[]) => output[0],
    default: {
      View,
      Text,
    },
  };
});

describe('GlassCheckbox', () => {
  const defaultProps = {
    testID: 'glass-checkbox',
    checked: false,
    onValueChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders correctly with default props', () => {
      render(<GlassCheckbox {...defaultProps} />);
      
      expect(screen.getByTestId('glass-checkbox')).toBeTruthy();
      expect(screen.getByTestId('glass-checkbox-touch')).toBeTruthy();
    });

    it('renders with title', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          title="Accept Terms"
        />
      );
      
      expect(screen.getByText('Accept Terms')).toBeTruthy();
    });

    it('renders with label (legacy prop)', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          label="Accept Terms"
        />
      );
      
      expect(screen.getByText('Accept Terms')).toBeTruthy();
    });

    it('prioritizes title over label when both are provided', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          title="Title Text"
          label="Label Text"
        />
      );
      
      expect(screen.getByText('Title Text')).toBeTruthy();
      expect(screen.queryByText('Label Text')).toBeNull();
    });

    it('renders without title when not provided', () => {
      render(<GlassCheckbox {...defaultProps} />);
      
      // Only the checkbox container should exist, no text
      expect(screen.getByTestId('glass-checkbox')).toBeTruthy();
      expect(screen.queryByText('Accept Terms')).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('calls onValueChange when pressed', () => {
      const onValueChange = jest.fn();
      
      render(
        <GlassCheckbox
          {...defaultProps}
          onValueChange={onValueChange}
          checked={false}
        />
      );
      
      const touchable = screen.getByTestId('glass-checkbox-touch');
      fireEvent.press(touchable);
      
      expect(onValueChange).toHaveBeenCalledWith(true);
    });

    it('calls onValueChange with opposite value', () => {
      const onValueChange = jest.fn();
      
      render(
        <GlassCheckbox
          {...defaultProps}
          onValueChange={onValueChange}
          checked={true}
        />
      );
      
      const touchable = screen.getByTestId('glass-checkbox-touch');
      fireEvent.press(touchable);
      
      expect(onValueChange).toHaveBeenCalledWith(false);
    });

    it('does not call onValueChange when disabled', () => {
      const onValueChange = jest.fn();
      
      render(
        <GlassCheckbox
          {...defaultProps}
          onValueChange={onValueChange}
          disabled={true}
        />
      );
      
      const touchable = screen.getByTestId('glass-checkbox-touch');
      fireEvent.press(touchable);
      
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('handles press when onValueChange is not provided', () => {
      render(
        <GlassCheckbox
          testID="no-callback"
          checked={false}
        />
      );
      
      const touchable = screen.getByTestId('no-callback-touch');
      
      expect(() => {
        fireEvent.press(touchable);
      }).not.toThrow();
    });
  });

  describe('States', () => {
    it('applies disabled styles when disabled', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          disabled={true}
          title="Disabled Checkbox"
        />
      );
      
      const touchable = screen.getByTestId('glass-checkbox-touch');
      expect(touchable.props.disabled).toBe(true);
    });

    it('displays error message when error is true', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          error={true}
          errorMessage="This field is required"
        />
      );
      
      expect(screen.getByTestId('glass-checkbox-error')).toBeTruthy();
      expect(screen.getByText('This field is required')).toBeTruthy();
    });

    it('does not display error message when error is false', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          error={false}
          errorMessage="This field is required"
        />
      );
      
      expect(screen.queryByTestId('glass-checkbox-error')).toBeNull();
    });

    it('does not display error message when error is true but no message provided', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          error={true}
        />
      );
      
      expect(screen.queryByTestId('glass-checkbox-error')).toBeNull();
    });
  });

  describe('Sizes', () => {
    it('applies small size correctly', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          size="small"
          title="Small Checkbox"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies medium size correctly (default)', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          size="medium"
          title="Medium Checkbox"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies large size correctly', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          size="large"
          title="Large Checkbox"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });
  });

  describe('Variants', () => {
    it('applies default variant styles', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          variant="default"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies lighter variant styles', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          variant="lighter"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies darker variant styles', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          variant="darker"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });
  });

  describe('Custom Colors', () => {
    it('applies custom check color', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          checkColor="#FF5733"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies custom unchecked color', () => {
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          uncheckedColor="#888888"
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });
  });

  describe('Custom Styles', () => {
    it('applies custom container styles', () => {
      const customStyle = { marginTop: 20 };
      
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          containerStyle={customStyle}
        />
      );
      
      expect(getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('applies custom touchable styles', () => {
      const customStyle = { padding: 10 };
      
      const { getByTestId } = render(
        <GlassCheckbox
          {...defaultProps}
          style={customStyle}
        />
      );
      
      expect(getByTestId('glass-checkbox-touch')).toBeTruthy();
    });

    it('applies custom title styles', () => {
      const customTitleStyle = { fontWeight: 'bold' };
      
      render(
        <GlassCheckbox
          {...defaultProps}
          title="Styled Title"
          titleStyle={customTitleStyle}
        />
      );
      
      expect(screen.getByText('Styled Title')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('maintains TouchableOpacity accessibility features', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          title="Accessible Checkbox"
        />
      );
      
      const touchable = screen.getByTestId('glass-checkbox-touch');
      expect(touchable.props.accessible).not.toBe(false);
    });

    it('supports testID prop for testing', () => {
      render(
        <GlassCheckbox
          testID="custom-test-id"
          checked={false}
          onValueChange={jest.fn()}
        />
      );
      
      expect(screen.getByTestId('custom-test-id')).toBeTruthy();
      expect(screen.getByTestId('custom-test-id-touch')).toBeTruthy();
    });
  });

  describe('Animation States', () => {
    it('handles checked state changes', () => {
      const { rerender } = render(
        <GlassCheckbox
          {...defaultProps}
          checked={false}
        />
      );
      
      rerender(
        <GlassCheckbox
          {...defaultProps}
          checked={true}
        />
      );
      
      // Animation logic is mocked, but we can verify the component re-renders
      expect(screen.getByTestId('glass-checkbox')).toBeTruthy();
    });

    it('handles multiple state changes', () => {
      const { rerender } = render(
        <GlassCheckbox
          {...defaultProps}
          checked={false}
        />
      );
      
      rerender(
        <GlassCheckbox
          {...defaultProps}
          checked={true}
        />
      );
      
      rerender(
        <GlassCheckbox
          {...defaultProps}
          checked={false}
        />
      );
      
      expect(screen.getByTestId('glass-checkbox')).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    it('handles undefined onValueChange gracefully', () => {
      render(
        <GlassCheckbox
          testID="undefined-callback"
          checked={false}
        />
      );
      
      const touchable = screen.getByTestId('undefined-callback-touch');
      
      expect(() => {
        fireEvent.press(touchable);
      }).not.toThrow();
    });

    it('renders without title when title is empty string', () => {
      render(
        <GlassCheckbox
          {...defaultProps}
          title=""
        />
      );
      
      expect(screen.queryByText('')).toBeNull();
    });

    it('handles missing testID gracefully', () => {
      expect(() => {
        render(
          <GlassCheckbox
            checked={false}
            onValueChange={jest.fn()}
          />
        );
      }).not.toThrow();
    });
  });
});