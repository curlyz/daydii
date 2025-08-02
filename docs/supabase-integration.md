# 🚀 Supabase Integration Guide - Daydii

## Overview

This guide shows how to integrate the **completed Supabase database** into your Daydii React Native screens. The database is live and ready with sample data for immediate testing.

## ✅ What's Already Done

### **Database Setup (100% Complete)**
- ✅ **5 tables** created with proper schema and relationships
- ✅ **104 Vietnam locations** inserted (cities, provinces, wards)  
- ✅ **5 sample sport clubs** with realistic data
- ✅ **3 sample users** with cross-memberships
- ✅ **Real-time functions** and triggers working
- ✅ **TypeScript types** generated and ready to use

### **Service Layer (100% Complete)**
- ✅ **`SupabaseService.ts`** - All CRUD operations
- ✅ **Real-time subscriptions** for live updates
- ✅ **`useSupabase.ts`** - React hooks for easy integration

## 🔧 Integration Steps

### **1. Test Database Connection**

First, verify everything works:

```typescript
// src/screens/TestScreen.tsx
import React, { useEffect } from 'react';
import { View, Text, Button, ScrollView } from 'react-native';
import { useSupabaseTest } from '../hooks/useSupabase';

export default function TestScreen() {
  const { isConnected, testData, loading, testConnection } = useSupabaseTest();

  useEffect(() => {
    testConnection(); // Test on mount
  }, []);

  return (
    <ScrollView style={{ padding: 20 }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>🧪 Supabase Test</Text>
      
      <Button title="Test Connection" onPress={testConnection} />
      
      {loading && <Text>Testing connection...</Text>}
      
      {isConnected === true && (
        <View style={{ marginTop: 20, padding: 15, backgroundColor: '#d4edda' }}>
          <Text style={{ color: '#155724', fontWeight: 'bold' }}>
            ✅ Connected Successfully!
          </Text>
          <Text>Found {testData?.clubs} clubs</Text>
          <Text>Sample club: {testData?.sampleClub}</Text>
          <Text>Sample user: {testData?.sampleUser}</Text>
        </View>
      )}
      
      {isConnected === false && (
        <View style={{ marginTop: 20, padding: 15, backgroundColor: '#f8d7da' }}>
          <Text style={{ color: '#721c24', fontWeight: 'bold' }}>
            ❌ Connection Failed
          </Text>
          <Text>{testData?.error}</Text>
        </View>
      )}
    </ScrollView>
  );
}
```

### **2. Update Sport Screen with Real Data**

Replace the existing sport screen with live Supabase data:

```typescript
// src/screens/SportScreen.tsx
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useNearbyClubs } from '../hooks/useSupabase';
import { SportType } from '../types/supabase';

export default function SportScreen() {
  const [selectedSports, setSelectedSports] = useState<SportType[]>([]);
  const [userLocation] = useState('Thành phố Hồ Chí Minh'); // TODO: Get from user preferences
  
  const { clubs, loading, error, refetch } = useNearbyClubs(
    userLocation,
    undefined, // ward
    selectedSports.length > 0 ? selectedSports : undefined
  );

  const toggleSportFilter = (sport: SportType) => {
    setSelectedSports(prev => 
      prev.includes(sport) 
        ? prev.filter(s => s !== sport)
        : [...prev, sport]
    );
  };

  const sportTypes: SportType[] = ['running', 'cycling', 'tennis', 'yoga', 'swimming'];

  return (
    <ScrollView style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 20 }}>
        🏃‍♂️ Find Your Pack
      </Text>
      
      <Text style={{ fontSize: 16, marginBottom: 15 }}>
        {clubs.length} clubs near {userLocation}
      </Text>

      {/* Sport Type Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
        {sportTypes.map(sport => (
          <TouchableOpacity
            key={sport}
            onPress={() => toggleSportFilter(sport)}
            style={{
              paddingHorizontal: 15,
              paddingVertical: 8,
              marginRight: 10,
              borderRadius: 20,
              backgroundColor: selectedSports.includes(sport) ? '#007AFF' : '#f0f0f0'
            }}
          >
            <Text style={{ 
              color: selectedSports.includes(sport) ? 'white' : 'black',
              textTransform: 'capitalize'
            }}>
              {sport}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Loading State */}
      {loading && <Text>Loading clubs...</Text>}
      
      {/* Error State */}
      {error && (
        <View style={{ padding: 15, backgroundColor: '#ffe6e6', borderRadius: 8 }}>
          <Text style={{ color: '#d00' }}>Error: {error}</Text>
          <TouchableOpacity onPress={refetch} style={{ marginTop: 10 }}>
            <Text style={{ color: '#007AFF' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Clubs List */}
      {clubs.map(club => (
        <ClubCard key={club.id} club={club} />
      ))}
    </ScrollView>
  );
}

// Club Card Component
function ClubCard({ club }: { club: any }) {
  return (
    <View style={{
      padding: 20,
      marginBottom: 15,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 15,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.2)'
    }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white', marginBottom: 5 }}>
            {club.name}
          </Text>
          <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginBottom: 8 }}>
            📍 {club.location_description}
          </Text>
          <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)', marginBottom: 10 }}>
            {club.description}
          </Text>
        </View>
      </View>
      
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 15 }}>
          <Text style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
            🏃 {club.sport_type}
          </Text>
          <Text style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
            👥 {club.member_count} members
          </Text>
          <Text style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
            📍 Distance: {club.distance_score === 1 ? 'Same area' : 
                        club.distance_score === 2 ? 'Same city' : 'Nearby'}
          </Text>
        </View>
        
        <TouchableOpacity
          style={{
            paddingHorizontal: 15,
            paddingVertical: 8,
            backgroundColor: club.requires_approval ? '#FF9500' : '#30D158',
            borderRadius: 8
          }}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>
            {club.requires_approval ? 'Request' : 'Join'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
```

### **3. Add Real-Time Club Details**

Create a detailed club view with live updates:

```typescript
// src/components/ClubDetailsModal.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useClub, useClubManagement } from '../hooks/useSupabase';

interface ClubDetailsModalProps {
  clubId: string;
  visible: boolean;
  onClose: () => void;
  currentUserId?: string;
}

export default function ClubDetailsModal({ 
  clubId, 
  visible, 
  onClose, 
  currentUserId = '11111111-1111-1111-1111-111111111111' // Sample user for testing
}: ClubDetailsModalProps) {
  const { club, members, loading, error } = useClub(clubId);
  const { joinClub, leaveClub, loading: actionLoading } = useClubManagement();

  const handleJoinClub = async () => {
    if (!club || !currentUserId) return;
    
    const membership = {
      club_id: club.id,
      user_id: currentUserId,
      role: 'member' as const,
      status: club.requires_approval ? 'pending' as const : 'active' as const,
      join_message: 'Excited to join this group!'
    };
    
    const result = await joinClub(membership);
    if (result) {
      console.log('Successfully joined club!');
    }
  };

  const handleLeaveClub = async () => {
    if (!club || !currentUserId) return;
    
    const success = await leaveClub(club.id, currentUserId);
    if (success) {
      console.log('Successfully left club!');
    }
  };

  if (loading) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
          <Text style={{ color: 'white' }}>Loading club details...</Text>
        </View>
      </Modal>
    );
  }

  if (!club) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }}>
          <Text style={{ color: 'white' }}>Club not found</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: '#007AFF', marginTop: 20 }}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  const isUserMember = members.some(m => 
    m.user_id === currentUserId && m.status === 'active'
  );

  return (
    <Modal visible={visible} animationType="slide">
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView style={{ flex: 1, padding: 20 }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'white', flex: 1 }}>
              {club.name}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: '#007AFF', fontSize: 16 }}>Close</Text>
            </TouchableOpacity>
          </View>

          {/* Club Info */}
          <View style={{ marginBottom: 30 }}>
            <Text style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16, marginBottom: 10 }}>
              📍 {club.location_description}
            </Text>
            <Text style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 16, marginBottom: 10 }}>
              🏃 {club.sport_type} • 👥 {club.member_count} members
            </Text>
            <Text style={{ color: 'white', fontSize: 16, lineHeight: 24 }}>
              {club.description}
            </Text>
          </View>

          {/* Members */}
          <View style={{ marginBottom: 30 }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: 'white', marginBottom: 15 }}>
              Members ({members.length})
            </Text>
            {members.map(member => (
              <View key={member.id} style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: 'rgba(255, 255, 255, 0.1)'
              }}>
                <View>
                  <Text style={{ color: 'white', fontSize: 16 }}>
                    {(member as any).users?.username || 'Unknown User'}
                  </Text>
                  <Text style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: 14 }}>
                    {member.role} • {member.status}
                  </Text>
                </View>
                {member.role === 'creator' && (
                  <Text style={{ color: '#FFD700', fontSize: 12 }}>👑 Creator</Text>
                )}
              </View>
            ))}
          </View>

          {/* Actions */}
          <View style={{ marginTop: 20, marginBottom: 40 }}>
            {isUserMember ? (
              <TouchableOpacity
                onPress={handleLeaveClub}
                disabled={actionLoading}
                style={{
                  backgroundColor: '#FF3B30',
                  padding: 15,
                  borderRadius: 10,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                  {actionLoading ? 'Leaving...' : 'Leave Club'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={handleJoinClub}
                disabled={actionLoading}
                style={{
                  backgroundColor: club.requires_approval ? '#FF9500' : '#30D158',
                  padding: 15,
                  borderRadius: 10,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                  {actionLoading 
                    ? 'Joining...' 
                    : club.requires_approval 
                      ? 'Request to Join' 
                      : 'Join Club'
                  }
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
```

### **4. Add Location Selection**

Create a location picker using the Vietnam locations data:

```typescript
// src/components/LocationPicker.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { useLocationHierarchy } from '../hooks/useSupabase';

interface LocationPickerProps {
  visible: boolean;
  onClose: () => void;
  onLocationSelect: (city: string, ward?: string) => void;
}

export default function LocationPicker({ visible, onClose, onLocationSelect }: LocationPickerProps) {
  const { countries, cities, wards, loading, loadCountries, loadCities, loadWards } = useLocationHierarchy();
  const [selectedCity, setSelectedCity] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      loadCountries();
    }
  }, [visible]);

  useEffect(() => {
    if (countries.length > 0) {
      // Auto-load Vietnam cities
      const vietnam = countries.find(c => c.id === 'VN');
      if (vietnam) {
        loadCities(vietnam.id);
      }
    }
  }, [countries]);

  const handleCitySelect = (city: any) => {
    setSelectedCity(city.name);
    loadWards(city.id);
  };

  const handleLocationConfirm = (city: string, ward?: string) => {
    onLocationSelect(city, ward);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View style={{ flex: 1, backgroundColor: '#000', padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'white' }}>
            Choose Location
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: '#007AFF', fontSize: 16 }}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {loading && <Text style={{ color: 'white' }}>Loading locations...</Text>}

        <ScrollView>
          {/* Cities */}
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white', marginBottom: 15 }}>
            Major Cities
          </Text>
          {cities.map(city => (
            <TouchableOpacity
              key={city.id}
              onPress={() => handleCitySelect(city)}
              style={{
                padding: 15,
                marginBottom: 10,
                backgroundColor: selectedCity === city.name ? '#007AFF' : 'rgba(255, 255, 255, 0.1)',
                borderRadius: 10
              }}
            >
              <Text style={{ color: 'white', fontSize: 16 }}>{city.name}</Text>
            </TouchableOpacity>
          ))}

          {/* Wards (if city selected) */}
          {selectedCity && wards.length > 0 && (
            <>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white', marginTop: 30, marginBottom: 15 }}>
                Areas in {selectedCity}
              </Text>
              {wards.map(ward => (
                <TouchableOpacity
                  key={ward.id}
                  onPress={() => handleLocationConfirm(selectedCity, ward.name)}
                  style={{
                    padding: 15,
                    marginBottom: 10,
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: 10
                  }}
                >
                  <Text style={{ color: 'white', fontSize: 16 }}>{ward.name}</Text>
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity
                onPress={() => handleLocationConfirm(selectedCity)}
                style={{
                  padding: 15,
                  marginTop: 10,
                  backgroundColor: '#30D158',
                  borderRadius: 10,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                  Use {selectedCity} (All Areas)
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
```

## 🧪 Testing Guide

### **Sample Data Available**

**Users:**
- `alice_runner` (HCMC) - Creator of "HCMC Early Runners" and "Saigon Yoga Collective"
- `bob_cyclist` (Hanoi) - Creator of "Hanoi Cycling Club" and "Hanoi Swimming Squad"  
- `carol_tennis` (Da Nang) - Creator of "Da Nang Tennis Enthusiasts"

**Clubs:**
- **HCMC Early Runners** - Running club, 2 members, weekday 6 AM
- **Hanoi Cycling Club** - Cycling, requires approval, weekend rides
- **Da Nang Tennis Enthusiasts** - Tennis, Tue/Thu/Sat sessions
- **Saigon Yoga Collective** - Yoga, Mon/Wed/Fri morning flow
- **Hanoi Swimming Squad** - Swimming, daily early sessions

### **Test Scenarios**

1. **Connection Test**: Run `TestScreen` to verify database connectivity
2. **Club Discovery**: Search clubs by location and sport type
3. **Real-time Updates**: Join/leave clubs and see live member count updates
4. **Location Search**: Test Vietnam city/ward selection
5. **Cross-city Memberships**: Test users joining clubs in different cities

## 🚀 Ready to Use!

Your Supabase integration is **100% complete** and ready for immediate use. All the heavy lifting is done - you just need to connect the UI components to the provided hooks and services.

The database is live with realistic sample data, so you can start building your Sport Screen UI right away!