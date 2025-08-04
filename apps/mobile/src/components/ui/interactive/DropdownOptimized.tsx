import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  FlatList,
  ViewStyle,
  Keyboard,
  ListRenderItem,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import GlassCard, { GlassVariant } from '../layout/Card';

export interface DropdownOption {
  label: string;
  value: string | number | boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  description?: string;
}

export interface GlassDropdownProps {
  options: DropdownOption[];
  value?: string | number | boolean | (string | number | boolean)[];
  onChange: (option: DropdownOption) => void;
  placeholder?: string;
  searchable?: boolean;
  multiSelect?: boolean;
  maxSelections?: number;
  style?: ViewStyle;
  disabled?: boolean;
  variant?: 'lighter' | 'default' | 'darker' | 'primary';
  searchPlaceholder?: string;
  noResultsText?: string;
  renderOption?: (
    option: DropdownOption,
    isSelected: boolean
  ) => React.ReactNode;
  keyExtractor?: (option: DropdownOption, index: number) => string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

// Optimized search logic
const useFilteredOptions = (options: DropdownOption[], searchQuery: string) => {
  return useMemo(() => {
    if (!searchQuery.trim()) {
      return options;
    }

    const query = searchQuery.toLowerCase().trim();
    return options.filter(
      option =>
        option.label.toLowerCase().includes(query) ||
        (option.description && option.description.toLowerCase().includes(query))
    );
  }, [options, searchQuery]);
};

// Optimized selected values management
const useSelectedValues = (
  value: string | number | boolean | (string | number | boolean)[] | undefined,
  multiSelect: boolean
) => {
  return useMemo(() => {
    if (multiSelect) {
      if (Array.isArray(value)) {
        return value.filter(
          (v): v is string | number | boolean =>
            typeof v === 'string' ||
            typeof v === 'number' ||
            typeof v === 'boolean'
        );
      } else if (value !== undefined) {
        return [value];
      } else {
        return [];
      }
    }

    // For single select
    if (Array.isArray(value)) {
      const firstValue = value[0];
      return firstValue !== undefined ? [firstValue] : [];
    }
    return value !== undefined ? [value] : [];
  }, [value, multiSelect]);
};

// Memoized option item component
const DropdownOptionItem = React.memo<{
  option: DropdownOption;
  isSelected: boolean;
  onPress: (option: DropdownOption) => void;
  renderOption?: (
    option: DropdownOption,
    isSelected: boolean
  ) => React.ReactNode;
}>(function DropdownOptionItem({ option, isSelected, onPress, renderOption }) {
  const handlePress = useCallback(() => {
    if (!option.disabled) {
      onPress(option);
    }
  }, [option, onPress]);

  if (renderOption) {
    return (
      <TouchableOpacity onPress={handlePress} disabled={option.disabled}>
        {renderOption(option, isSelected)}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        styles.optionItem,
        option.disabled && styles.optionItemDisabled,
        isSelected && styles.optionItemSelected,
      ]}
      onPress={handlePress}
      disabled={option.disabled}
    >
      {option.icon && <View style={styles.optionIcon}>{option.icon}</View>}
      <View style={styles.optionTextContainer}>
        <Text
          style={[
            styles.optionLabel,
            option.disabled && styles.optionLabelDisabled,
            isSelected && styles.optionLabelSelected,
          ]}
        >
          {option.label}
        </Text>
        {option.description && (
          <Text
            style={[
              styles.optionDescription,
              option.disabled && styles.optionDescriptionDisabled,
            ]}
          >
            {option.description}
          </Text>
        )}
      </View>
      {isSelected && <Text style={styles.checkmark}>✓</Text>}
    </TouchableOpacity>
  );
});

const GlassDropdownOptimized = React.memo<GlassDropdownProps>(
  ({
    options,
    value,
    onChange,
    placeholder = 'Select option',
    searchable = false,
    multiSelect = false,
    maxSelections,
    style,
    disabled = false,
    variant = 'default',
    searchPlaceholder = 'Search...',
    noResultsText = 'No results found',
    renderOption,
    keyExtractor,
    accessibilityLabel,
    accessibilityHint,
  }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef<TextInput>(null);

    const selectedValues = useSelectedValues(value, multiSelect);
    const filteredOptions = useFilteredOptions(options, searchQuery);

    const fadeAnim = useSharedValue(0);
    const slideAnim = useSharedValue(-50);

    const selectedLabels = useMemo(() => {
      return selectedValues
        .map(val => options.find(opt => opt.value === val)?.label)
        .filter(Boolean)
        .join(', ');
    }, [selectedValues, options]);

    const handleOptionSelect = useCallback(
      (option: DropdownOption) => {
        if (multiSelect) {
          const isSelected = selectedValues.includes(option.value);
          let newSelectedValues: (string | number | boolean)[];

          if (isSelected) {
            newSelectedValues = selectedValues.filter(
              val => val !== option.value
            );
          } else {
            if (maxSelections && selectedValues.length >= maxSelections) {
              return; // Don't select if max reached
            }
            newSelectedValues = [...selectedValues, option.value];
          }

          // For multi-select, we need to find the corresponding options
          const selectedOptions = newSelectedValues
            .map(val => options.find(opt => opt.value === val))
            .filter((opt): opt is DropdownOption => opt !== undefined);

          // Call onChange for each selected option (or the main one)
          if (selectedOptions.length > 0) {
            onChange(selectedOptions[selectedOptions.length - 1]); // Pass the last selected
          }
        } else {
          onChange(option);
          setIsVisible(false);
        }
      },
      [multiSelect, selectedValues, maxSelections, options, onChange]
    );

    const handleToggleModal = useCallback(() => {
      if (disabled) {
        return;
      }

      const newVisibility = !isVisible;
      setIsVisible(newVisibility);

      if (newVisibility) {
        fadeAnim.value = withTiming(1, { duration: 200 });
        slideAnim.value = withTiming(0, { duration: 200 });
        if (searchable) {
          setTimeout(() => searchInputRef.current?.focus(), 100);
        }
      } else {
        fadeAnim.value = withTiming(0, { duration: 200 });
        slideAnim.value = withTiming(-50, { duration: 200 });
        setSearchQuery('');
        Keyboard.dismiss();
      }
    }, [disabled, isVisible, fadeAnim, slideAnim, searchable]);

    const animatedModalStyle = useAnimatedStyle(() => ({
      opacity: fadeAnim.value,
    }));

    const animatedContentStyle = useAnimatedStyle(() => ({
      transform: [{ translateY: slideAnim.value }],
    }));

    const renderItem: ListRenderItem<DropdownOption> = useCallback(
      ({ item, index }) => {
        const isSelected = selectedValues.includes(item.value);
        return (
          <DropdownOptionItem
            option={item}
            isSelected={isSelected}
            onPress={handleOptionSelect}
            renderOption={renderOption}
          />
        );
      },
      [selectedValues, handleOptionSelect, renderOption]
    );

    const getItemKey = useCallback(
      (item: DropdownOption, index: number) => {
        return keyExtractor
          ? keyExtractor(item, index)
          : `${item.value}-${index}`;
      },
      [keyExtractor]
    );

    return (
      <View style={[styles.container, style]}>
        <TouchableOpacity
          onPress={handleToggleModal}
          disabled={disabled}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          accessibilityRole="button"
        >
          <GlassCard
            variant={variant as GlassVariant}
            style={[
              styles.selector,
              disabled && styles.selectorDisabled,
            ] as ViewStyle}
          >
            <Text
              style={[
                styles.selectorText,
                !selectedLabels && styles.placeholder,
                disabled && styles.selectorTextDisabled,
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {selectedLabels || placeholder}
            </Text>
            <Text style={[styles.arrow, disabled && styles.arrowDisabled]}>
              {isVisible ? '▲' : '▼'}
            </Text>
          </GlassCard>
        </TouchableOpacity>

        <Modal
          visible={isVisible}
          transparent
          animationType="none"
          onRequestClose={handleToggleModal}
        >
          <Pressable style={styles.overlay} onPress={handleToggleModal}>
            <Animated.View style={[styles.modalContainer, animatedModalStyle]}>
              <BlurView intensity={80} style={styles.blurView}>
                <Animated.View
                  style={[styles.modalContent, animatedContentStyle]}
                >
                  {searchable && (
                    <View style={styles.searchContainer}>
                      <TextInput
                        ref={searchInputRef}
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder={searchPlaceholder}
                        placeholderTextColor="rgba(255, 255, 255, 0.5)"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    </View>
                  )}

                  <View style={styles.optionsList}>
                    <FlatList
                      data={filteredOptions}
                      renderItem={renderItem}
                      keyExtractor={getItemKey}
                      showsVerticalScrollIndicator={false}
                      ListEmptyComponent={
                        <Text style={styles.noResults}>{noResultsText}</Text>
                      }
                      removeClippedSubviews
                      windowSize={10}
                      initialNumToRender={10}
                      maxToRenderPerBatch={5}
                      updateCellsBatchingPeriod={30}
                      getItemLayout={(data, index) => ({
                        length: 50,
                        offset: 50 * index,
                        index,
                      })}
                    />
                  </View>
                </Animated.View>
              </BlurView>
            </Animated.View>
          </Pressable>
        </Modal>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 50,
  },
  selectorDisabled: {
    opacity: 0.5,
  },
  selectorText: {
    flex: 1,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  selectorTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  placeholder: {
    color: 'rgba(255, 255, 255, 0.6)',
  },
  arrow: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginLeft: 8,
  },
  arrowDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '70%',
  },
  blurView: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalContent: {
    padding: 16,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: 'white',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  optionsList: {
    maxHeight: 300,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginVertical: 2,
  },
  optionItemSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  optionItemDisabled: {
    opacity: 0.5,
  },
  optionIcon: {
    marginRight: 12,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  optionLabelSelected: {
    fontWeight: '600',
    color: 'white',
  },
  optionLabelDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  optionDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
  },
  optionDescriptionDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  checkmark: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 8,
  },
  noResults: {
    textAlign: 'center',
    color: 'rgba(255, 255, 255, 0.6)',
    paddingVertical: 20,
    fontSize: 16,
  },
});

GlassDropdownOptimized.displayName = 'GlassDropdownOptimized';

export default GlassDropdownOptimized;
