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
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import GlassCard, { GlassVariant } from '../layout/Card';
import { getGlassStyle, GLASS_ANIMATIONS } from '../../utils/glassUtils';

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
  // Enhanced features
  accessibilityLabel?: string;
  accessibilityHint?: string;
  enableFuzzySearch?: boolean;
  groupBy?: (option: DropdownOption) => string;
  sortBy?:
    | 'label'
    | 'value'
    | ((a: DropdownOption, b: DropdownOption) => number);
  allowCustomValue?: boolean;
  onCustomValue?: (value: string) => void;
  showSelectAll?: boolean;
  selectAllText?: string;
  clearAllText?: string;
}

const GlassDropdown: React.FC<GlassDropdownProps> = ({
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
  enableFuzzySearch = false,
  groupBy,
  sortBy,
  allowCustomValue = false,
  onCustomValue,
  showSelectAll = false,
  selectAllText = 'Select All',
  clearAllText = 'Clear All',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const initializeSelectedValues = (): (string | number | boolean)[] => {
    if (multiSelect) {
      if (Array.isArray(value)) {
        // Filter to ensure all elements are primitive types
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
    // For single select, handle the case where value might be an array
    if (Array.isArray(value)) {
      const firstValue = value[0];
      return firstValue !== undefined ? [firstValue] : [];
    }
    return value !== undefined ? [value] : [];
  };

  const [selectedValues, setSelectedValues] = useState<
    (string | number | boolean)[]
  >(initializeSelectedValues);

  const fadeAnim = useSharedValue(0);
  const slideAnim = useSharedValue(-50);
  const searchInputRef = useRef<TextInput>(null);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) {
      const sortedOptions = [...options];

      // Apply sorting
      if (sortBy) {
        if (typeof sortBy === 'function') {
          sortedOptions.sort(sortBy);
        } else if (sortBy === 'label') {
          sortedOptions.sort((a, b) => a.label.localeCompare(b.label));
        } else if (sortBy === 'value') {
          sortedOptions.sort((a, b) =>
            String(a.value).localeCompare(String(b.value))
          );
        }
      }

      return sortedOptions;
    }

    const query = searchQuery.toLowerCase().trim();
    let filtered;

    if (enableFuzzySearch) {
      // Simple fuzzy search implementation
      filtered = options.filter(option => {
        const label = option.label.toLowerCase();
        const description = option.description?.toLowerCase() || '';

        // Check if all characters in query exist in label in order
        let queryIndex = 0;
        for (let i = 0; i < label.length && queryIndex < query.length; i++) {
          if (label[i] === query[queryIndex]) {
            queryIndex++;
          }
        }

        return (
          queryIndex === query.length ||
          label.includes(query) ||
          description.includes(query)
        );
      });
    } else {
      filtered = options.filter(
        option =>
          option.label.toLowerCase().includes(query) ||
          (option.description &&
            option.description.toLowerCase().includes(query))
      );
    }

    // Apply sorting to filtered results
    if (sortBy) {
      if (typeof sortBy === 'function') {
        filtered.sort(sortBy);
      } else if (sortBy === 'label') {
        filtered.sort((a, b) => a.label.localeCompare(b.label));
      } else if (sortBy === 'value') {
        filtered.sort((a, b) => String(a.value).localeCompare(String(b.value)));
      }
    }

    return filtered;
  }, [options, searchQuery, enableFuzzySearch, sortBy]);

  const groupedOptions = useMemo(() => {
    if (!groupBy) {
      return { '': filteredOptions };
    }

    const groups: Record<string, DropdownOption[]> = {};
    filteredOptions.forEach(option => {
      const group = groupBy(option);
      if (!groups[group]) {
        groups[group] = [];
      }
      groups[group].push(option);
    });

    return groups;
  }, [filteredOptions, groupBy]);

  const displayValue = useMemo(() => {
    if (selectedValues.length === 0) {
      return placeholder;
    }

    if (multiSelect) {
      if (selectedValues.length === 1) {
        const option = options.find(opt => opt.value === selectedValues[0]);
        return option?.label || placeholder;
      }
      return `${selectedValues.length} items selected`;
    } else {
      const option = options.find(opt => opt.value === selectedValues[0]);
      return option?.label || placeholder;
    }
  }, [selectedValues, multiSelect, options, placeholder]);

  const openModal = useCallback(() => {
    if (disabled) {
      return;
    }
    setIsVisible(true);
    setSearchQuery('');

    fadeAnim.value = withTiming(1, {
      duration: GLASS_ANIMATIONS.fadeIn.duration,
    });
    slideAnim.value = withTiming(0, {
      duration: GLASS_ANIMATIONS.slideIn.duration,
    });

    if (searchable) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [disabled, fadeAnim, slideAnim, searchable]);

  const closeModal = useCallback(() => {
    Keyboard.dismiss();

    fadeAnim.value = withTiming(
      0,
      {
        duration: GLASS_ANIMATIONS.fadeOut.duration,
      },
      finished => {
        if (finished) {
          setIsVisible(false);
        }
      }
    );
    slideAnim.value = withTiming(-50, {
      duration: GLASS_ANIMATIONS.slideOut.duration,
    });
  }, [fadeAnim, slideAnim]);

  const selectOption = useCallback(
    (option: DropdownOption) => {
      if (option.disabled) {
        return;
      }

      if (multiSelect) {
        const isSelected = selectedValues.includes(option.value);
        let newSelection: (string | number | boolean)[];

        if (isSelected) {
          newSelection = selectedValues.filter(val => val !== option.value);
        } else {
          if (maxSelections && selectedValues.length >= maxSelections) {
            return; // Don't allow more selections
          }
          newSelection = [...selectedValues, option.value];
        }

        setSelectedValues(newSelection);

        // Don't close modal in multi-select mode
        onChange(option);
      } else {
        setSelectedValues([option.value]);
        onChange(option);
        closeModal();
      }
    },
    [multiSelect, selectedValues, maxSelections, onChange, closeModal]
  );

  const selectAll = useCallback(() => {
    if (!multiSelect) {
      return;
    }

    const availableOptions = filteredOptions.filter(opt => !opt.disabled);
    const limitedOptions = maxSelections
      ? availableOptions.slice(0, maxSelections)
      : availableOptions;

    const newSelection = limitedOptions.map(opt => opt.value);
    setSelectedValues(newSelection);

    // Trigger onChange for first option as representative
    if (limitedOptions.length > 0) {
      const firstOption = limitedOptions[0];
      if (firstOption) {
        onChange(firstOption);
      }
    }
  }, [multiSelect, filteredOptions, maxSelections, onChange]);

  const clearAll = useCallback(() => {
    if (!multiSelect) {
      return;
    }

    setSelectedValues([]);
    onChange({ label: '', value: '' });
  }, [multiSelect, onChange]);

  const handleCustomValue = useCallback(() => {
    if (allowCustomValue && onCustomValue && searchQuery.trim()) {
      onCustomValue(searchQuery.trim());
      closeModal();
    }
  }, [allowCustomValue, onCustomValue, searchQuery, closeModal]);

  const clearSelection = useCallback(() => {
    setSelectedValues([]);
    if (multiSelect) {
      // For multi-select, we need to trigger onChange with empty selection
      onChange({ label: '', value: '' });
    }
  }, [multiSelect, onChange]);

  const isOptionSelected = useCallback(
    (option: DropdownOption): boolean => {
      return selectedValues.includes(option.value);
    },
    [selectedValues]
  );

  const defaultKeyExtractor = useCallback(
    (option: DropdownOption, index: number): string => {
      return `${option.value}-${index}`;
    },
    []
  );

  const defaultRenderOption = useCallback(
    (option: DropdownOption, isSelected: boolean) => {
      return (
        <View style={styles.optionContent}>
          {option.icon && <View style={styles.optionIcon}>{option.icon}</View>}
          <View style={styles.optionTextContainer}>
            <Text
              style={[
                styles.optionLabel,
                isSelected && styles.selectedOptionLabel,
                option.disabled && styles.disabledOptionLabel,
              ]}
            >
              {option.label}
            </Text>
            {option.description && (
              <Text
                style={[
                  styles.optionDescription,
                  option.disabled && styles.disabledOptionDescription,
                ]}
              >
                {option.description}
              </Text>
            )}
          </View>
          {multiSelect && (
            <View
              style={[styles.checkbox, isSelected && styles.checkedCheckbox]}
            >
              {isSelected && <Text style={styles.checkmark}>✓</Text>}
            </View>
          )}
        </View>
      );
    },
    [multiSelect]
  );

  const renderOptionItem: ListRenderItem<DropdownOption> = useCallback(
    ({ item }) => {
      const isSelected = isOptionSelected(item);

      return (
        <TouchableOpacity
          style={[
            styles.option,
            isSelected && styles.selectedOption,
            item.disabled && styles.disabledOption,
          ]}
          onPress={() => selectOption(item)}
          disabled={item.disabled}
          activeOpacity={0.7}
        >
          {isSelected && (
            <LinearGradient
              colors={['rgba(59, 130, 246, 0.2)', 'rgba(96, 165, 250, 0.1)']}
              style={styles.selectedOptionBackground}
            />
          )}
          {renderOption
            ? renderOption(item, isSelected)
            : defaultRenderOption(item, isSelected)}
        </TouchableOpacity>
      );
    },
    [isOptionSelected, selectOption, renderOption, defaultRenderOption]
  );

  const renderEmptyState = useCallback(
    () => (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateText}>{noResultsText}</Text>
      </View>
    ),
    [noResultsText]
  );

  return (
    <>
      <TouchableOpacity
        style={[
          getGlassStyle({ variant: variant as GlassVariant }),
          styles.trigger,
          style,
        ]}
        onPress={openModal}
        disabled={disabled}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || `Dropdown, ${displayValue}`}
        accessibilityHint={
          accessibilityHint || 'Double tap to open dropdown menu'
        }
        accessibilityState={{ disabled, expanded: isVisible }}
      >
        <View style={styles.triggerContent}>
          <Text
            style={[
              styles.triggerText,
              disabled && styles.disabledText,
              selectedValues.length === 0 && styles.placeholderText,
            ]}
          >
            {displayValue}
          </Text>
          {selectedValues.length > 0 && !disabled && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={e => {
                e.stopPropagation();
                clearSelection();
              }}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.chevron}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={isVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <Pressable style={styles.modalOverlay} onPress={closeModal}>
          <BlurView intensity={20} style={styles.modalOverlay}>
            <Animated.View
              style={[
                styles.modalContainer,
                useAnimatedStyle(() => ({
                  opacity: fadeAnim.value,
                  transform: [{ translateY: slideAnim.value }],
                })),
              ]}
            >
              <Pressable onPress={e => e.stopPropagation()}>
                <GlassCard variant={variant} depth={4} style={styles.dropdown}>
                  {searchable && (
                    <View style={styles.searchContainer}>
                      <GlassCard
                        variant="lighter"
                        depth={1}
                        style={styles.searchInputContainer}
                      >
                        <Text style={styles.searchIcon}>🔍</Text>
                        <TextInput
                          ref={searchInputRef}
                          style={styles.searchInput}
                          placeholder={searchPlaceholder}
                          placeholderTextColor="rgba(255, 255, 255, 0.5)"
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          autoCapitalize="none"
                          autoCorrect={false}
                        />
                        {searchQuery.length > 0 && (
                          <TouchableOpacity
                            style={styles.clearSearchButton}
                            onPress={() => setSearchQuery('')}
                          >
                            <Text style={styles.clearSearchText}>×</Text>
                          </TouchableOpacity>
                        )}
                      </GlassCard>
                    </View>
                  )}

                  {/* Multi-select controls */}
                  {multiSelect &&
                    showSelectAll &&
                    filteredOptions.length > 0 && (
                      <View style={styles.multiSelectControls}>
                        <TouchableOpacity
                          style={styles.selectAllButton}
                          onPress={selectAll}
                          accessible
                          accessibilityRole="button"
                          accessibilityLabel={selectAllText}
                        >
                          <Text style={styles.selectAllText}>
                            {selectAllText}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.clearAllButton}
                          onPress={clearAll}
                          accessible
                          accessibilityRole="button"
                          accessibilityLabel={clearAllText}
                        >
                          <Text style={styles.clearAllText}>
                            {clearAllText}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                  {groupBy ? (
                    <ScrollView
                      style={styles.optionsList}
                      showsVerticalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >
                      {Object.entries(groupedOptions).map(
                        ([groupName, groupOptions]: [
                          string,
                          DropdownOption[],
                        ]) => (
                          <View key={groupName} style={styles.optionGroup}>
                            {groupName && (
                              <Text style={styles.groupHeader}>
                                {groupName}
                              </Text>
                            )}
                            {groupOptions.map((option, index) =>
                              renderOptionItem({
                                item: option,
                                index,
                                separators: {
                                  highlight: () => {
                                    // Dropdown option highlight not implemented
                                  },
                                  unhighlight: () => {
                                    // Dropdown option unhighlight not implemented
                                  },
                                  updateProps: () => {
                                    // Dropdown option props update not implemented
                                  },
                                },
                              })
                            )}
                          </View>
                        )
                      )}

                      {Object.keys(groupedOptions).length === 0 &&
                        renderEmptyState()}

                      {/* Custom value option */}
                      {allowCustomValue &&
                        searchQuery.trim() &&
                        !filteredOptions.some(
                          opt =>
                            opt.label.toLowerCase() ===
                            searchQuery.toLowerCase()
                        ) && (
                          <TouchableOpacity
                            style={styles.customValueOption}
                            onPress={handleCustomValue}
                            accessible
                            accessibilityRole="button"
                            accessibilityLabel={`Add custom value: ${searchQuery}`}
                          >
                            <Text style={styles.customValueText}>
                              Add &quot;{searchQuery}&quot;
                            </Text>
                          </TouchableOpacity>
                        )}
                    </ScrollView>
                  ) : (
                    <FlatList
                      data={filteredOptions}
                      renderItem={renderOptionItem}
                      keyExtractor={keyExtractor || defaultKeyExtractor}
                      style={[styles.optionsList, styles.optionsListMaxHeight]}
                      showsVerticalScrollIndicator={false}
                      ListEmptyComponent={() => (
                        <View>
                          {renderEmptyState()}
                          {/* Custom value option */}
                          {allowCustomValue && searchQuery.trim() && (
                            <TouchableOpacity
                              style={styles.customValueOption}
                              onPress={handleCustomValue}
                              accessible
                              accessibilityRole="button"
                              accessibilityLabel={`Add custom value: ${searchQuery}`}
                            >
                              <Text style={styles.customValueText}>
                                Add &quot;{searchQuery}&quot;
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                      keyboardShouldPersistTaps="handled"
                    />
                  )}

                  {multiSelect && (
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.cancelButton]}
                        onPress={closeModal}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionButton, styles.confirmButton]}
                        onPress={closeModal}
                      >
                        <LinearGradient
                          colors={['#59D2FE', '#4A90E2']}
                          style={styles.confirmButtonGradient}
                        >
                          <Text style={styles.confirmButtonText}>Done</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}
                </GlassCard>
              </Pressable>
            </Animated.View>
          </BlurView>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  triggerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  triggerText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.6)',
  },
  disabledText: {
    opacity: 0.5,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  clearButtonText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: 'bold',
  },
  chevron: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
  },
  dropdown: {
    maxHeight: '80%',
  },
  searchContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 4,
  },
  clearSearchButton: {
    padding: 4,
  },
  clearSearchText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: 'bold',
  },
  optionsList: {
    paddingHorizontal: 8,
  },
  optionsListMaxHeight: {
    maxHeight: 300,
  },
  option: {
    marginHorizontal: 8,
    marginVertical: 2,
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  selectedOption: {
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  selectedOptionBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  disabledOption: {
    opacity: 0.5,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
    fontWeight: '500',
  },
  selectedOptionLabel: {
    color: 'rgba(255, 255, 255, 1)',
    fontWeight: '600',
  },
  disabledOptionLabel: {
    color: 'rgba(255, 255, 255, 0.4)',
  },
  optionDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
  },
  disabledOptionDescription: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  checkedCheckbox: {
    backgroundColor: 'rgba(59, 130, 246, 0.8)',
    borderColor: 'rgba(59, 130, 246, 1)',
  },
  checkmark: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    padding: 24,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 8,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  cancelButtonText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    fontWeight: '500',
  },
  confirmButton: {
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  multiSelectControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  selectAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 6,
  },
  selectAllText: {
    color: 'rgba(59, 130, 246, 1)',
    fontSize: 12,
    fontWeight: '500',
  },
  clearAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
  },
  clearAllText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontWeight: '500',
  },
  optionGroup: {
    marginBottom: 8,
  },
  groupHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  customValueOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  customValueText: {
    color: 'rgba(59, 130, 246, 1)',
    fontSize: 14,
    fontStyle: 'italic',
  },
});

export default GlassDropdown;
