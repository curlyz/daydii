import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import GlassTextInput from '../Input';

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
    interpolate: (value: number, input: number[], output: number[]) => output[0],
    default: {
      View,
      Text,
    },
  };
});

describe('GlassTextInput (Simple Tests)', () => {
  const defaultProps = {
    testID: 'glass-input',
    label: 'Test Label',
    placeholder: 'Enter text here',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    const { getByTestId } = render(<GlassTextInput {...defaultProps} />);
    expect(getByTestId('glass-input')).toBeTruthy();
  });

  it('handles text input', () => {
    const onChangeText = jest.fn();
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        onChangeText={onChangeText}
      />
    );
    
    const input = getByDisplayValue('');
    fireEvent.changeText(input, 'Hello world');
    
    expect(onChangeText).toHaveBeenCalledWith('Hello world');
  });

  it('renders with initial value', () => {
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        value="Initial text"
      />
    );
    
    expect(getByDisplayValue('Initial text')).toBeTruthy();
  });

  it('shows error message when error is true', () => {
    const { getByTestId, getByText } = render(
      <GlassTextInput
        {...defaultProps}
        error={true}
        errorMessage="This field is required"
      />
    );
    
    expect(getByTestId('glass-input-error')).toBeTruthy();
    expect(getByText('This field is required')).toBeTruthy();
  });

  it('calls onValueChange when not disabled', () => {
    const onChangeText = jest.fn();
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        onChangeText={onChangeText}
        disabled={false}
      />
    );
    
    const input = getByDisplayValue('');
    fireEvent.changeText(input, 'test');
    
    expect(onChangeText).toHaveBeenCalledWith('test');
  });

  it('respects character limit', () => {
    const onChangeText = jest.fn();
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        characterLimit={5}
        onChangeText={onChangeText}
      />
    );
    
    const input = getByDisplayValue('');
    fireEvent.changeText(input, 'Hello world this is too long');
    
    expect(onChangeText).toHaveBeenCalledWith('Hello');
  });

  it('handles focus and blur events', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    );
    
    const input = getByDisplayValue('');
    fireEvent(input, 'focus');
    fireEvent(input, 'blur');
    
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });

  it('handles undefined onChangeText gracefully', () => {
    const { getByDisplayValue } = render(<GlassTextInput {...defaultProps} />);
    
    const input = getByDisplayValue('');
    expect(() => {
      fireEvent.changeText(input, 'test');
    }).not.toThrow();
  });

  it('disables input when disabled prop is true', () => {
    const { getByDisplayValue } = render(
      <GlassTextInput
        {...defaultProps}
        disabled={true}
      />
    );
    
    const input = getByDisplayValue('');
    expect(input.props.editable).toBe(false);
  });

  it('renders label when provided', () => {
    const { getByText } = render(
      <GlassTextInput
        testID="glass-input"
        label="Custom Label"
        placeholder="Enter text here"
      />
    );
    
    expect(getByText('Custom Label')).toBeTruthy();
  });
});