import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
  FlatList,
  ListRenderItem,
  DimensionValue,
} from 'react-native';
import GlassCard from '../layout/Card';
import { GlassVariant, GlassDepth } from '../forms/FormTypes';

export type GlassTableSortDirection = 'asc' | 'desc' | null;
export type GlassTableCellAlignment = 'left' | 'center' | 'right';
export type GlassTableSize = 'sm' | 'md' | 'lg';

export interface GlassTableColumn<T = Record<string, unknown>> {
  key: string;
  title: string;
  dataIndex?: keyof T;
  render?: (value: unknown, record: T, index: number) => React.ReactNode;
  width?: DimensionValue;
  minWidth?: number;
  maxWidth?: number;
  align?: GlassTableCellAlignment;
  sortable?: boolean;
  fixed?: 'left' | 'right';
  ellipsis?: boolean;
  headerStyle?: TextStyle;
  cellStyle?: TextStyle;
}

export interface GlassTableData {
  id: string | number;
  [key: string]: unknown;
}

export interface GlassTableProps<T extends GlassTableData> {
  columns: GlassTableColumn<T>[];
  data: T[];
  variant?: GlassVariant;
  depth?: GlassDepth;
  size?: GlassTableSize;
  style?: ViewStyle;

  // Loading and pagination
  loading?: boolean;
  loadingMore?: boolean;
  onEndReached?: () => void;
  onEndReachedThreshold?: number;

  // Sorting
  sortBy?: string;
  sortDirection?: GlassTableSortDirection;
  onSort?: (key: string, direction: GlassTableSortDirection) => void;

  // Selection
  selectable?: boolean;
  selectedRowKeys?: (string | number)[];
  onSelectRow?: (key: string | number, selected: boolean) => void;
  onSelectAll?: (selected: boolean) => void;

  // Row interaction
  onRowPress?: (record: T, index: number) => void;

  // Visual options
  showHeader?: boolean;
  striped?: boolean;
  bordered?: boolean;
  sticky?: boolean;

  // Scroll options
  horizontal?: boolean;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export interface GlassTableCellProps {
  children: React.ReactNode;
  align?: GlassTableCellAlignment;
  width?: DimensionValue;
  minWidth?: number;
  maxWidth?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  ellipsis?: boolean;
  size?: GlassTableSize;
}

export interface GlassTableHeaderProps {
  title: string;
  sortable?: boolean;
  sortDirection?: GlassTableSortDirection;
  onSort?: () => void;
  align?: GlassTableCellAlignment;
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: GlassTableSize;
}

const SizeStyles = {
  sm: {
    cellPadding: 8,
    headerPadding: 10,
    fontSize: 12,
    headerFontSize: 13,
    minHeight: 32,
    headerHeight: 36,
  },
  md: {
    cellPadding: 12,
    headerPadding: 14,
    fontSize: 14,
    headerFontSize: 15,
    minHeight: 40,
    headerHeight: 44,
  },
  lg: {
    cellPadding: 16,
    headerPadding: 18,
    fontSize: 16,
    headerFontSize: 17,
    minHeight: 48,
    headerHeight: 52,
  },
};

const AlignmentStyles = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
} as const;

export const GlassTableCell: React.FC<GlassTableCellProps> = ({
  children,
  align = 'left',
  width,
  minWidth,
  maxWidth,
  style,
  textStyle,
  ellipsis = true,
  size = 'md' as GlassTableSize,
}) => {
  const sizeStyle = SizeStyles[size];

  return (
    <View
      style={[
        styles.cell,
        {
          padding: sizeStyle.cellPadding,
          minHeight: sizeStyle.minHeight,
          width,
          minWidth,
          maxWidth,
          justifyContent: AlignmentStyles[align],
        },
        style,
      ]}
    >
      {typeof children === 'string' ? (
        <Text
          style={[
            styles.cellText,
            {
              textAlign: align,
              fontSize: sizeStyle.fontSize,
            },
            textStyle,
          ]}
          numberOfLines={ellipsis ? 2 : undefined}
          ellipsizeMode="tail"
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
};

export const GlassTableHeader: React.FC<GlassTableHeaderProps> = ({
  title,
  sortable = false,
  sortDirection,
  onSort,
  align = 'left',
  style,
  textStyle,
  size = 'md' as GlassTableSize,
}) => {
  const sizeStyle = SizeStyles[size];

  const renderSortIndicator = () => {
    if (!sortable) {
      return null;
    }

    return (
      <Text style={[styles.sortIndicator, { fontSize: sizeStyle.fontSize }]}>
        {sortDirection === 'asc'
          ? ' ▲'
          : sortDirection === 'desc'
            ? ' ▼'
            : ' ↕'}
      </Text>
    );
  };

  const content = (
    <View
      style={[
        styles.headerCell,
        {
          padding: sizeStyle.headerPadding,
          minHeight: sizeStyle.headerHeight,
          justifyContent: AlignmentStyles[align],
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.headerText,
          {
            textAlign: align,
            fontSize: sizeStyle.headerFontSize,
          },
          textStyle,
        ]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {title}
        {renderSortIndicator()}
      </Text>
    </View>
  );

  if (sortable && onSort) {
    return (
      <TouchableOpacity onPress={onSort} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

export function GlassTable<T extends GlassTableData>({
  columns,
  data,
  variant = 'default' as GlassVariant,
  depth = 2 as GlassDepth,
  size = 'md' as GlassTableSize,
  style,
  loading = false,
  loadingMore = false,
  onEndReached,
  onEndReachedThreshold = 0.1,
  sortBy,
  sortDirection,
  onSort,
  selectable = false,
  selectedRowKeys = [],
  onSelectRow,
  onRowPress,
  showHeader = true,
  striped = false,
  bordered = false,
  horizontal = false,
  accessibilityLabel,
  accessibilityHint,
}: GlassTableProps<T>) {
  // Layout calculations and state management would go here if needed

  const handleSort = useCallback(
    (columnKey: string) => {
      if (!onSort) {
        return;
      }

      let newDirection: GlassTableSortDirection = 'asc';
      if (sortBy === columnKey) {
        if (sortDirection === 'asc') {
          newDirection = 'desc';
        } else if (sortDirection === 'desc') {
          newDirection = null;
        } else {
          newDirection = 'asc';
        }
      }

      onSort(columnKey, newDirection);
    },
    [sortBy, sortDirection, onSort]
  );

  const renderHeader = useCallback(() => {
    if (!showHeader) {
      return null;
    }

    return (
      <View style={[styles.headerRow, bordered && styles.bordered]}>
        {selectable && (
          <GlassTableHeader
            title=""
            size={size}
            style={StyleSheet.flatten([styles.checkboxCell, styles.minWidth48])}
          />
        )}
        {columns.map(column => (
          <GlassTableHeader
            key={column.key}
            title={column.title}
            sortable={column.sortable}
            sortDirection={sortBy === column.key ? sortDirection : null}
            onSort={() => handleSort(column.key)}
            align={column.align}
            style={StyleSheet.flatten([
              column.width && { width: column.width },
              column.minWidth && { minWidth: column.minWidth },
              column.maxWidth && { maxWidth: column.maxWidth },
              column.headerStyle,
            ])}
            size={size}
          />
        ))}
      </View>
    );
  }, [
    showHeader,
    columns,
    selectable,
    size,
    bordered,
    sortBy,
    sortDirection,
    handleSort,
  ]);

  const renderRow: ListRenderItem<T> = useCallback(
    ({ item, index }) => {
      const isSelected = selectedRowKeys.includes(item.id);
      const isEven = index % 2 === 0;

      return (
        <TouchableOpacity
          style={[
            styles.row,
            striped && !isEven && styles.stripedRow,
            isSelected && styles.selectedRow,
            bordered && styles.bordered,
          ]}
          onPress={() => onRowPress?.(item, index)}
          disabled={!onRowPress}
          activeOpacity={0.7}
        >
          {selectable && (
            <GlassTableCell
              size={size}
              align="center"
              style={StyleSheet.flatten([
                styles.checkboxCell,
                styles.minWidth48,
              ])}
            >
              <TouchableOpacity
                style={[styles.checkbox, isSelected && styles.checkboxSelected]}
                onPress={() => onSelectRow?.(item.id, !isSelected)}
              >
                {isSelected && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            </GlassTableCell>
          )}
          {columns.map(column => {
            const value = column.dataIndex ? item[column.dataIndex] : item;
            const cellContent = column.render
              ? column.render(value, item, index)
              : String(value || '');

            return (
              <GlassTableCell
                key={column.key}
                align={column.align}
                width={column.width}
                minWidth={column.minWidth}
                maxWidth={column.maxWidth}
                ellipsis={column.ellipsis}
                size={size}
                style={column.cellStyle}
              >
                {cellContent}
              </GlassTableCell>
            );
          })}
        </TouchableOpacity>
      );
    },
    [
      selectedRowKeys,
      striped,
      bordered,
      selectable,
      size,
      onRowPress,
      onSelectRow,
      columns,
    ]
  );

  const renderFooter = useCallback(() => {
    if (loadingMore) {
      return (
        <View style={styles.loadingFooter}>
          <Text style={styles.loadingText}>Loading more...</Text>
        </View>
      );
    }
    return null;
  }, [loadingMore]);

  if (loading && data.length === 0) {
    return (
      <GlassCard
        variant={variant}
        depth={depth}
        style={StyleSheet.flatten([styles.container, style])}
      >
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </GlassCard>
    );
  }

  const tableContent = (
    <>
      {renderHeader()}
      <FlatList
        data={data}
        renderItem={renderRow}
        keyExtractor={item => String(item.id)}
        onEndReached={onEndReached}
        onEndReachedThreshold={onEndReachedThreshold}
        ListFooterComponent={renderFooter}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={20}
        windowSize={10}
        initialNumToRender={15}
      />
    </>
  );

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.container, style])}
    >
      {horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalContent}
          accessibilityLabel={accessibilityLabel || 'Data table'}
          accessibilityHint={
            accessibilityHint || 'Swipe horizontally to see more columns'
          }
        >
          {tableContent}
        </ScrollView>
      ) : (
        <View
          style={styles.verticalContent}
          accessibilityLabel={accessibilityLabel || 'Data table'}
          accessibilityHint={
            accessibilityHint ||
            'Table with sortable columns and selectable rows'
          }
        >
          {tableContent}
        </View>
      )}
    </GlassCard>
  );
}

// Simple table variant for basic data display
export const GlassSimpleTable: React.FC<{
  data: Array<{ [key: string]: unknown }>;
  variant?: GlassVariant;
  depth?: GlassDepth;
  size?: GlassTableSize;
  style?: ViewStyle;
}> = ({
  data,
  variant = 'default' as GlassVariant,
  depth = 2 as GlassDepth,
  size = 'md' as GlassTableSize,
  style,
}) => {
  if (data.length === 0) {
    return null;
  }

  const keys = Object.keys(data[0]);
  const columns: GlassTableColumn[] = keys.map(key => ({
    key,
    title: key.charAt(0).toUpperCase() + key.slice(1),
    dataIndex: key,
  }));

  return (
    <GlassTable
      columns={columns}
      data={data.map((item, index) => ({ ...item, id: index }))}
      variant={variant}
      depth={depth}
      size={size}
      style={style}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  verticalContent: {
    flex: 1,
  },
  horizontalContent: {
    flexGrow: 1,
    minWidth: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  sortIndicator: {
    color: 'rgba(255, 255, 255, 0.7)',
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  stripedRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  selectedRow: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  bordered: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cell: {
    flex: 1,
    justifyContent: 'center',
  },
  cellText: {
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
  },
  checkboxCell: {
    flex: 0,
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: 'rgba(59, 130, 246, 0.8)',
    borderColor: 'rgba(59, 130, 246, 1)',
  },
  checkmark: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingFooter: {
    padding: 16,
    alignItems: 'center',
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  minWidth48: {
    minWidth: 48,
  },
});

export default GlassTable;
