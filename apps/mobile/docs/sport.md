# Sport Feature Documentation

## Overview

The Sport feature enables users to discover and create sports clubs in their local area. It integrates with Supabase for real-time data management and includes comprehensive club creation capabilities with image upload functionality.

## Core Components

### SportScreen (`src/screens/SportScreen.tsx`)

Main interface for sports club discovery and management.

**Key Features:**

- Location-based club discovery
- Sport type filtering
- Club creation with image upload
- Real-time data synchronization with Supabase
- Modal navigation integration

**User Flow:**

1. User selects location using GlassLocationModal
2. Nearby clubs are loaded and displayed
3. User can filter by sport types
4. User can toggle between "Nearby Clubs" and "My Clubs"
5. User can create new clubs with comprehensive details

### CreateClubModal (`src/components/CreateClubModal.tsx`)

Comprehensive modal for creating new sports clubs.

**Features:**

- **Basic Information**: Club name, description, sport type selection
- **Location Details**: Meeting location description, city/ward selection
- **Photo Upload**: Up to 5 photos per club using Supabase Storage
- **Privacy Settings**: Public/private toggle, approval requirements, member limits
- **Form Validation**: Required fields and character limits
- **Real-time Creation**: Integrates with Supabase for immediate persistence

**Technical Integration:**

- Uses `useClubManagement` hook for Supabase operations
- Uses `useImageUpload` hook for photo management
- Integrates with modal navigation system
- Pre-fills location data from user's current selection

## Data Architecture

### Supabase Integration

- **Database**: PostgreSQL with real-time subscriptions
- **Storage**: Supabase Storage for club images
- **Types**: TypeScript types from `src/types/supabase.ts`

### Key Hooks

- `useClubManagement`: Club CRUD operations
- `useImageUpload`: Photo upload/delete functionality
- `useNearbyClubs`: Location-based club discovery
- `useUIColors`: Dynamic theming

## Sport Types Supported

- Running
- Cycling
- Tennis
- Basketball
- Volleyball
- Swimming
- Hiking
- Yoga
- Soccer
- Badminton
- Table Tennis
- Other

## Image Upload System

- **Limit**: 5 photos per club
- **Storage**: Supabase Storage buckets
- **Format**: Supports common image formats
- **UI**: Horizontal scrollable preview with delete functionality
- **Permissions**: Automatic permission handling for camera/gallery access

## Privacy Features

- **Public Clubs**: Discoverable by all users
- **Private Clubs**: Invitation-only visibility
- **Approval System**: Optional member approval workflow
- **Member Limits**: Configurable maximum member count

## Location System

- **Hierarchy**: Country → City → Ward/Area
- **Vietnam Support**: Pre-configured for Vietnamese locations
- **Search**: Integrated location search and selection
- **Defaults**: Smart defaults based on user's current location

## Modal Navigation Integration

Uses the app's modal navigation system for consistent UX:

- Presents via `useModalNavigation().presentModal()`
- Maintains navigation stack integrity
- Supports full-screen modal presentation
- Handles dismissal and callbacks properly

## Error Handling

- **Network Errors**: Graceful fallbacks and retry mechanisms
- **Validation**: Client-side form validation with user feedback
- **Storage Errors**: Image upload error handling with user notifications
- **Database Errors**: Supabase error handling with meaningful messages

## Performance Considerations

- **Real-time Updates**: Efficient Supabase subscriptions
- **Image Optimization**: Proper image loading and caching
- **List Virtualization**: Optimized for large club lists
- **Network Efficiency**: Minimal data transfer with targeted queries

## Testing

- Mock data controllers available for development
- Supabase integration testable with live backend
- Image upload testable with device camera/gallery
- Form validation comprehensive for edge cases

## Future Enhancements

- Club member management
- Meeting scheduling integration
- Push notifications for club activities
- Advanced search and filtering
- Social features (comments, ratings)
- Integration with mapping services
