import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { GlassSearchInputProps, getGlassFormStyles } from './GlassFormTypes';
import GlassTextInput from './GlassTextInput';

// Search Icon Component
const SearchIcon: React.FC<{ color?: string; size?: number }> = ({
  color = 'rgba(255, 255, 255, 0.6)',
  size = 20,
}) => (
  <View style={[styles.searchIcon, { width: size, height: size }]}>
    <Text style={[styles.searchIconText, { color, fontSize: size * 0.8 }]}>
      🔍
    </Text>
  </View>
);

// Cancel/Clear Icon Component
const CancelIcon: React.FC<{ color?: string; size?: number }> = ({
  color = 'rgba(255, 255, 255, 0.8)',
  size = 16,
}) => (
  <Text style={[styles.cancelIcon, { color, fontSize: size }]}>×</Text>
);

const GlassSearchInput: React.FC<GlassSearchInputProps> = ({
  onSearch,
  showCancelButton = true,
  cancelButtonText = 'Cancel',
  searchIconColor = 'rgba(255, 255, 255, 0.6)',
  placeholder = 'Search...',
  value = '',
  onChangeText,
  style,
  containerStyle,
  disabled = false,
  variant = 'default',
  testID,
  ...props
}) => {
  const [searchValue, setSearchValue] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const cancelButtonAnimation = useRef(new Animated.Value(0)).current;
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Animate cancel button visibility
  React.useEffect(() => {
    const shouldShow = isFocused && searchValue.length > 0 && showCancelButton;
    Animated.timing(cancelButtonAnimation, {
      toValue: shouldShow ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [isFocused, searchValue, showCancelButton, cancelButtonAnimation]);

  const handleChangeText = (text: string) => {
    setSearchValue(text);
    onChangeText?.(text);

    // Debounced search
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      onSearch?.(text);
    }, 300);
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleCancel = () => {
    setSearchValue('');
    onChangeText?.('');
    onSearch?.('');
    // Clear the input focus
    setIsFocused(false);
  };

  const handleSubmitEditing = () => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    onSearch?.(searchValue);
  };

  // Search icon with proper styling
  const searchIcon = useMemo(
    () => <SearchIcon color={searchIconColor} size={20} />,
    [searchIconColor]
  );

  // Dynamic styles based on focus state
  const currentStyles = getGlassFormStyles(isFocused, false, disabled, variant);

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      <View style={styles.searchContainer}>
        {/* Main Search Input */}
        <View style={[styles.inputWrapper, style]}>
          <GlassTextInput
            {...props}
            value={searchValue}
            onChangeText={handleChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onSubmitEditing={handleSubmitEditing}
            placeholder={placeholder}
            leftIcon={searchIcon}
            showClearButton={false} // We handle clear functionality ourselves
            floatingLabel={false} // Search inputs typically don't use floating labels
            returnKeyType="search"
            clearButtonMode="never"
            autoCapitalize="none"
            autoCorrect={false}
            blurOnSubmit={false}
            disabled={disabled}
            variant={variant}
            style={[
              {
                backgroundColor: currentStyles.baseBackground,
                borderColor: currentStyles.baseBorder,
              },
              isFocused && styles.focusedInput,
            ]}
            containerStyle={styles.textInputContainer}
            testID={`${testID}-input`}
          />
        </View>

        {/* Animated Cancel Button */}
        <Animated.View
          style={[
            styles.cancelButtonContainer,
            {
              opacity: cancelButtonAnimation,
              transform: [
                {
                  translateX: cancelButtonAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                },
              ],
            },
          ]}
          pointerEvents={isFocused && searchValue.length > 0 ? 'auto' : 'none'}
        >
          <TouchableOpacity
            onPress={handleCancel}
            style={styles.cancelButton}
            testID={`${testID}-cancel`}
          >
            <Text style={styles.cancelButtonText}>{cancelButtonText}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Search Suggestions or Recent Searches could go here */}
      {isFocused && searchValue.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Start typing to search...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWrapper: {
    flex: 1,
  },
  textInputContainer: {
    marginVertical: 0,
  },
  focusedInput: {
    shadowColor: '#59A3F7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  searchIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIconText: {
    fontWeight: '500',
  },
  cancelIcon: {
    fontWeight: 'bold',
  },
  cancelButtonContainer: {
    marginLeft: 12,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  emptyStateText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default GlassSearchInput;