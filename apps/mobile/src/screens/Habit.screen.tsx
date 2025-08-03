import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import GlassCard, { GlassProgressBar } from '../components/ui/layout/Card';
import {
  useHabits,
  useCreateHabit,
  useCompleteHabit,
} from '../hooks/useTRPC.hook';

const HabitScreen: React.FC = () => {
  // tRPC hooks for real data
  const { data: habitsData, isLoading, error, refetch } = useHabits();
  const createHabit = useCreateHabit();
  const completeHabit = useCompleteHabit();

  // 🔥 SHAKE FOR HABIT PROGRESS COLORS! - DISABLED DUE TO BACKGROUND CRASHES
  // useShakeDetection({
  //   threshold: 1.4,
  //   debounce: 900,
  //   onShake: () => {
  //     if (__DEV__)
  //       console.log('📈 SHAKE in HabitScreen! New progress colors...');
  //     setBackground('habit');
  //   },
  // });

  // Helper function to check if habit was completed today
  const isHabitCompletedToday = (habit: {
    currentStreak?: number;
    completionsThisMonth?: number;
  }): boolean => {
    // Check if habit has completions for today - this would need to be computed from completion data
    // For now, using a placeholder logic based on streak and other available data
    return (
      (habit.currentStreak || 0) > 0 && (habit.completionsThisMonth || 0) > 0
    );
  };

  const habits = habitsData?.data?.habits || [];
  const completedCount = habits.filter(habit =>
    isHabitCompletedToday(habit)
  ).length;
  const totalCount = habits.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  const handleCompleteHabit = (habitId: string) => {
    completeHabit.mutate({
      habitId,
      completion: {
        count: 1,
        completedAt: new Date(),
        notes: '',
      },
    });
  };

  const handleCreateHabit = () => {
    // For demo - in real app this would open a modal
    createHabit.mutate({
      name: 'New Habit',
      description: 'A new habit to build better routines',
      category: 'custom',
      targetFrequency: 'daily',
      targetCount: 1,
    });
  };

  if (error) {
    return (
      <View style={styles.screenContent}>
        <StatusBar style="light" />
        <View style={styles.errorContainer}>
          <GlassCard variant="lighter" depth={3} style={styles.card}>
            <Text style={styles.errorTitle}>Unable to load habits</Text>
            <Text style={styles.errorText}>
              {error.message || 'Please check your connection and try again'}
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => refetch()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </GlassCard>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screenContent}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={refetch}
          tintColor="rgba(255, 255, 255, 0.8)"
          colors={['#6366F1']}
        />
      }
    >
      <StatusBar style="light" />
      <View style={styles.content}>
        {/* Progress Overview */}
        <GlassCard variant="lighter" depth={3} style={styles.card}>
          <Text style={styles.cardTitle}>Today's Progress</Text>
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>
              {completedCount} of {totalCount} habits completed
            </Text>
            <GlassProgressBar progress={progress} style={styles.progressBar} />
          </View>
        </GlassCard>

        {/* Active Habits */}
        {habits.length > 0 ? (
          <GlassCard variant="default" depth={2} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Your Habits</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={handleCreateHabit}
                disabled={createHabit.isLoading}
              >
                <Ionicons
                  name="add"
                  size={24}
                  color="rgba(255, 255, 255, 0.8)"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.habitList}>
              {habits.map(habit => (
                <TouchableOpacity
                  key={habit.id}
                  style={styles.habitItem}
                  onPress={() => handleCompleteHabit(habit.id)}
                  disabled={completeHabit.isLoading}
                >
                  <View
                    style={[
                      styles.habitDot,
                      isHabitCompletedToday(habit) && styles.completed,
                      { backgroundColor: habit.color || '#6366F1' },
                    ]}
                  />
                  <View style={styles.habitContent}>
                    <Text style={styles.habitText}>{habit.name}</Text>
                    {habit.description && (
                      <Text style={styles.habitDescription}>
                        {habit.description}
                      </Text>
                    )}
                    <View style={styles.habitStats}>
                      <Text style={styles.habitStreak}>
                        🔥 {habit.currentStreak || 0} day streak
                      </Text>
                      <Text style={styles.habitCategory}>{habit.category}</Text>
                    </View>
                  </View>
                  {isHabitCompletedToday(habit) && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color="#30D158"
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </GlassCard>
        ) : (
          /* Empty State */
          <GlassCard variant="default" depth={2} style={styles.card}>
            <View style={styles.emptyState}>
              <Ionicons
                name="add-circle-outline"
                size={64}
                color="rgba(255, 255, 255, 0.5)"
              />
              <Text style={styles.emptyTitle}>No habits yet</Text>
              <Text style={styles.emptyDescription}>
                Create your first habit to start building better routines
              </Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateHabit}
                disabled={createHabit.isLoading}
              >
                <Text style={styles.createButtonText}>
                  {createHabit.isLoading ? 'Creating...' : 'Create Habit'}
                </Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        )}

        {/* Insights Card */}
        {habits.length > 0 && (
          <GlassCard variant="darker" depth={1} style={styles.card}>
            <Text style={styles.cardTitle}>Weekly Insights</Text>
            <View style={styles.insightsList}>
              <View style={styles.insightItem}>
                <Ionicons name="trending-up" size={20} color="#30D158" />
                <Text style={styles.insightText}>
                  You're on track with {Math.round(progress * 100)}% completion
                  rate
                </Text>
              </View>
              {completedCount > 0 && (
                <View style={styles.insightItem}>
                  <Ionicons name="flame" size={20} color="#FF9500" />
                  <Text style={styles.insightText}>
                    Keep going! You've completed {completedCount} habits today
                  </Text>
                </View>
              )}
            </View>
          </GlassCard>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 100,
  },
  card: {
    padding: 24,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  progressBar: {
    marginTop: 8,
  },
  habitList: {
    gap: 16,
  },
  habitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  habitDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  completed: {
    backgroundColor: '#30D158',
  },
  habitContent: {
    flex: 1,
  },
  habitText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  habitDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  habitStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  habitStreak: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  habitCategory: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'capitalize',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  createButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  insightsList: {
    gap: 12,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  insightText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
    lineHeight: 18,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    alignSelf: 'center',
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default HabitScreen;
