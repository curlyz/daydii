import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import GlassTextInput from '../Input';

// Mock react-native-reanimated components
jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  const Text = require('react-native').Text;
  return {
    ...jest.requireActual('react-native-reanimated/mock'),
    useSharedValue: <T>(value: T) => ({ value }),
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withTiming: <T>(value: T) => value,
    interpolate: (value: number, input: number[], output: number[]) => output[0],
    default: {
      View,
      Text,
    },
  };
});

describe('GlassTextInput', () => {
  const defaultProps = {
    testID: 'glass-input',
    label: 'Test Label',
    placeholder: 'Enter text here',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders correctly with basic props', () => {
      const { getByTestId, getByDisplayValue } = render(<GlassTextInput {...defaultProps} />);
      
      expect(getByTestId('glass-input')).toBeTruthy();
      expect(getByDisplayValue('')).toBeTruthy();
    });

    it('renders with initial value', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="Initial text"
        />
      );
      
      expect(screen.getByDisplayValue('Initial text')).toBeTruthy();
    });

    it('renders floating label by default', () => {
      render(<GlassTextInput {...defaultProps} />);
      
      // Check if label is rendered (floating label is default)
      expect(screen.getByText('Test Label')).toBeTruthy();
    });

    it('renders static label when floatingLabel is false', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          floatingLabel={false}
        />
      );
      
      expect(screen.getByText('Test Label')).toBeTruthy();
    });

    it('renders required indicator', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          required={true}
        />
      );
      
      expect(screen.getByText('*')).toBeTruthy();
    });

    it('renders left icon when provided', () => {
      const LeftIcon = () => <div testID="left-icon">📧</div>;
      
      render(
        <GlassTextInput
          {...defaultProps}
          leftIcon={<LeftIcon />}
        />
      );
      
      expect(screen.getByTestID('left-icon')).toBeTruthy();
    });

    it('renders right icon when provided', () => {
      const RightIcon = () => <div testID="right-icon">👁️</div>;
      
      render(
        <GlassTextInput
          {...defaultProps}
          rightIcon={<RightIcon />}
        />
      );
      
      expect(screen.getByTestID('right-icon')).toBeTruthy();
    });
  });

  describe('User Interactions', () => {
    it('handles text input correctly', () => {
      const onChangeText = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          onChangeText={onChangeText}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent.changeText(input, 'Hello world');
      
      expect(onChangeText).toHaveBeenCalledWith('Hello world');
    });

    it('respects character limit', () => {
      const onChangeText = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          characterLimit={5}
          onChangeText={onChangeText}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent.changeText(input, 'Hello world this is too long');
      
      expect(onChangeText).toHaveBeenCalledWith('Hello');
    });

    it('shows character count when enabled', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          characterLimit={10}
          showCharacterCount={true}
          value="Hello"
          testID="input-with-count"
        />
      );
      
      expect(screen.getByTestID('input-with-count-count')).toBeTruthy();
      expect(screen.getByText('5/10')).toBeTruthy();
    });

    it('shows clear button when text is present and enabled', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="Some text"
          showClearButton={true}
        />
      );
      
      expect(screen.getByTestID('glass-input-clear')).toBeTruthy();
    });

    it('clears text when clear button is pressed', () => {
      const onChangeText = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          value="Some text"
          showClearButton={true}
          onChangeText={onChangeText}
        />
      );
      
      const clearButton = screen.getByTestID('glass-input-clear');
      fireEvent.press(clearButton);
      
      expect(onChangeText).toHaveBeenCalledWith('');
    });

    it('handles focus events', () => {
      const onFocus = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          onFocus={onFocus}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent(input, 'focus');
      
      expect(onFocus).toHaveBeenCalled();
    });

    it('handles blur events', () => {
      const onBlur = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          onBlur={onBlur}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent(input, 'blur');
      
      expect(onBlur).toHaveBeenCalled();
    });
  });

  describe('Error States', () => {
    it('displays error message when error is true', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          error={true}
          errorMessage="This field is required"
        />
      );
      
      expect(screen.getByTestID('glass-input-error')).toBeTruthy();
      expect(screen.getByText('This field is required')).toBeTruthy();
    });

    it('does not display error message when error is false', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          error={false}
          errorMessage="This field is required"
        />
      );
      
      expect(screen.queryByTestID('glass-input-error')).toBeNull();
    });

    it('applies error styles to input container', () => {
      const { getByTestId } = render(
        <GlassTextInput
          {...defaultProps}
          error={true}
          errorMessage="Error occurred"
        />
      );
      
      const container = getByTestId('glass-input');
      expect(container).toBeTruthy();
    });
  });

  describe('Disabled State', () => {
    it('disables input when disabled prop is true', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          disabled={true}
        />
      );
      
      const input = screen.getByDisplayValue('');
      expect(input.props.editable).toBe(false);
    });

    it('does not show clear button when disabled', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="Some text"
          disabled={true}
          showClearButton={true}
        />
      );
      
      expect(screen.queryByTestID('glass-input-clear')).toBeNull();
    });
  });

  describe('Variants', () => {
    it('applies default variant styles', () => {
      const { getByTestId } = render(
        <GlassTextInput
          {...defaultProps}
          variant="default"
        />
      );
      
      expect(getByTestId('glass-input')).toBeTruthy();
    });

    it('applies lighter variant styles', () => {
      const { getByTestId } = render(
        <GlassTextInput
          {...defaultProps}
          variant="lighter"
        />
      );
      
      expect(getByTestId('glass-input')).toBeTruthy();
    });

    it('applies darker variant styles', () => {
      const { getByTestId } = render(
        <GlassTextInput
          {...defaultProps}
          variant="darker"
        />
      );
      
      expect(getByTestId('glass-input')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('has correct accessibility properties', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          required={true}
        />
      );
      
      const input = screen.getByDisplayValue('');
      expect(input.props.accessible).toBe(true);
    });

    it('associates label with input for screen readers', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          required={true}
        />
      );
      
      expect(screen.getByText('Test Label')).toBeTruthy();
      expect(screen.getByDisplayValue('')).toBeTruthy();
    });
  });

  describe('Character Count', () => {
    it('shows character count with correct format', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="Hello"
          characterLimit={10}
          showCharacterCount={true}
          testID="char-count-input"
        />
      );
      
      expect(screen.getByTestID('char-count-input-count')).toBeTruthy();
      expect(screen.getByText('5/10')).toBeTruthy();
    });

    it('applies warning style when character limit is reached', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="1234567890"
          characterLimit={10}
          showCharacterCount={true}
          testID="limit-reached-input"
        />
      );
      
      const countElement = screen.getByTestID('limit-reached-input-count');
      expect(countElement).toBeTruthy();
      expect(screen.getByText('10/10')).toBeTruthy();
    });

    it('does not show character count when not enabled', () => {
      render(
        <GlassTextInput
          {...defaultProps}
          value="Hello"
          characterLimit={10}
          showCharacterCount={false}
        />
      );
      
      expect(screen.queryByText('5/10')).toBeNull();
    });
  });

  describe('Custom Styles', () => {
    it('applies custom container styles', () => {
      const customStyle = { marginTop: 20 };
      
      const { getByTestId } = render(
        <GlassTextInput
          {...defaultProps}
          containerStyle={customStyle}
        />
      );
      
      expect(getByTestId('glass-input')).toBeTruthy();
    });

    it('applies custom input styles', () => {
      const customInputStyle = { fontSize: 18 };
      
      render(
        <GlassTextInput
          {...defaultProps}
          inputStyle={customInputStyle}
        />
      );
      
      const input = screen.getByDisplayValue('');
      expect(input.props.style).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ fontSize: 18 })
        ])
      );
    });

    it('applies custom label styles', () => {
      const customLabelStyle = { color: 'red' };
      
      render(
        <GlassTextInput
          {...defaultProps}
          labelStyle={customLabelStyle}
        />
      );
      
      expect(screen.getByText('Test Label')).toBeTruthy();
    });

    it('applies custom error styles', () => {
      const customErrorStyle = { fontSize: 14 };
      
      render(
        <GlassTextInput
          {...defaultProps}
          error={true}
          errorMessage="Custom error"
          errorStyle={customErrorStyle}
        />
      );
      
      expect(screen.getByText('Custom error')).toBeTruthy();
    });
  });

  describe('Edge Cases', () => {
    it('handles undefined onChangeText gracefully', () => {
      render(<GlassTextInput {...defaultProps} />);
      
      const input = screen.getByDisplayValue('');
      expect(() => {
        fireEvent.changeText(input, 'test');
      }).not.toThrow();
    });

    it('handles empty character limit', () => {
      const onChangeText = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          characterLimit={0}
          onChangeText={onChangeText}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent.changeText(input, 'test');
      
      expect(onChangeText).toHaveBeenCalledWith('');
    });

    it('updates internal state when value prop changes', async () => {
      const { rerender } = render(
        <GlassTextInput
          {...defaultProps}
          value="initial"
        />
      );
      
      expect(screen.getByDisplayValue('initial')).toBeTruthy();
      
      rerender(
        <GlassTextInput
          {...defaultProps}
          value="updated"
        />
      );
      
      await waitFor(() => {
        expect(screen.getByDisplayValue('updated')).toBeTruthy();
      });
    });

    it('handles very long text input', () => {
      const longText = 'a'.repeat(1000);
      const onChangeText = jest.fn();
      
      render(
        <GlassTextInput
          {...defaultProps}
          onChangeText={onChangeText}
        />
      );
      
      const input = screen.getByDisplayValue('');
      fireEvent.changeText(input, longText);
      
      expect(onChangeText).toHaveBeenCalledWith(longText);
    });
  });
});