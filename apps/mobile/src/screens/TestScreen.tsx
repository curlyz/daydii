import React, { useEffect } from 'react';
import { View, Text, Button, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSupabaseTest } from '../hooks/useSupabase';
import { useUIColors } from '../hooks/useUIColors';

export default function TestScreen() {
  const uiColors = useUIColors();
  const { isConnected, testData, loading, testConnection } = useSupabaseTest();

  useEffect(() => {
    testConnection(); // Test on mount
  }, []);

  const showDetailedInfo = () => {
    if (testData && isConnected) {
      Alert.alert(
        'Database Test Results',
        `✅ Connected Successfully!\n\n` +
        `Clubs found: ${testData.clubs}\n` +
        `Sample club: ${testData.sampleClub}\n` +
        `Sample user: ${testData.sampleUser}\n` +
        `Test time: ${testData.timestamp}`,
        [{ text: 'OK' }]
      );
    } else if (testData?.error) {
      Alert.alert('Connection Error', testData.error);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: uiColors.backgroundPrimary }]}>
      <View style={styles.content}>
        <Text style={styles.title}>🧪 Supabase Integration Test</Text>
        
        <View style={styles.testCard}>
          <Text style={styles.cardTitle}>Database Connection</Text>
          
          {loading && (
            <View style={styles.statusContainer}>
              <Ionicons name="refresh" size={24} color={uiColors.primary} />
              <Text style={styles.loadingText}>Testing connection...</Text>
            </View>
          )}
          
          {isConnected === true && (
            <View style={styles.statusContainer}>
              <View style={[styles.statusIndicator, { backgroundColor: '#30D158' }]} />
              <View style={styles.statusInfo}>
                <Text style={styles.successText}>✅ Connected Successfully!</Text>
                <Text style={styles.dataText}>Found {testData?.clubs} clubs</Text>
                <Text style={styles.dataText}>Sample club: {testData?.sampleClub}</Text>
                <Text style={styles.dataText}>Sample user: {testData?.sampleUser}</Text>
              </View>
            </View>
          )}
          
          {isConnected === false && (
            <View style={styles.statusContainer}>
              <View style={[styles.statusIndicator, { backgroundColor: '#FF3B30' }]} />
              <View style={styles.statusInfo}>
                <Text style={styles.errorText}>❌ Connection Failed</Text>
                <Text style={styles.errorDetails}>{testData?.error}</Text>
              </View>
            </View>
          )}
          
          <View style={styles.buttonContainer}>
            <Button 
              title="Test Connection" 
              onPress={testConnection}
              color={uiColors.primary}
            />
            {testData && (
              <Button 
                title="Show Details" 
                onPress={showDetailedInfo}
                color="rgba(255, 255, 255, 0.3)"
              />
            )}
          </View>
        </View>

        {/* Feature Status */}
        <View style={styles.testCard}>
          <Text style={styles.cardTitle}>Integration Status</Text>
          
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>Supabase client configured</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>TypeScript types generated</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>React hooks implemented</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>Service layer complete</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>Real-time subscriptions ready</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>Vietnam locations data (104 entries)</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#30D158" />
              <Text style={styles.featureText}>Sample clubs and users ready</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.testCard}>
          <Text style={styles.cardTitle}>Quick Tests</Text>
          
          <View style={styles.actionButtons}>
            <Button 
              title="Test Club Search" 
              onPress={() => Alert.alert('Info', 'Go to Sport Screen to test club search with live data')}
              color={uiColors.primary}
            />
            <Button 
              title="Test Location Picker" 
              onPress={() => Alert.alert('Info', 'Open location dropdown in Sport Screen to test Vietnam locations')}
              color={uiColors.primary}
            />
            <Button 
              title="Test Club Details" 
              onPress={() => Alert.alert('Info', 'Tap any club in Sport Screen to test ClubDetailsModal')}
              color={uiColors.primary}
            />
          </View>
        </View>

        {/* Database Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Database Information</Text>
          <Text style={styles.infoText}>
            🗄️ **Database URL**: https://cqezfuuwkomoqqnjsobg.supabase.co{'\n'}
            🔑 **Auth**: Anonymous key configured{'\n'}
            📊 **Tables**: 6 tables with sample data{'\n'}
            🇻🇳 **Locations**: 104 Vietnam cities, provinces, and wards{'\n'}
            👥 **Sample Users**: 3 users with cross-memberships{'\n'}
            🏃‍♂️ **Sample Clubs**: 5 sport clubs across Vietnam cities{'\n'}
            ⚡ **Real-time**: Enabled for live updates{'\n'}
            🔓 **RLS**: Temporarily disabled for development
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 30,
  },
  testCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusInfo: {
    flex: 1,
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    marginLeft: 8,
  },
  successText: {
    color: '#30D158',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  dataText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 2,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  errorDetails: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  featureList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    flex: 1,
  },
  actionButtons: {
    gap: 10,
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  infoText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 13,
    lineHeight: 20,
  },
});