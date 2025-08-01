# Development Setup for Hardware Device

## Prerequisites

1. Install Expo Go app on your phone from App Store/Play Store
2. Ensure your phone and computer are on the same WiFi network
3. Have an Expo account (create at expo.dev)

## Development Build Setup

### 1. Login to Expo

```bash
npx expo login
```

### 2. Build Development Client

For iOS (requires Apple Developer account):

```bash
npm run build:dev:ios
```

For Android:

```bash
npm run build:dev:android
```

### 3. Install Development Build

- iOS: Install via TestFlight (link provided after build)
- Android: Download APK from build completion email/dashboard

## Running on Device

### Option 1: Local Network (Recommended)

```bash
npm run dev
```

Scan QR code with your development build app

### Option 2: Tunnel (for different networks)

```bash
npm run dev:tunnel
```

Scan QR code with your development build app

## Troubleshooting

### Can't Connect to Development Server

1. Ensure both devices are on same WiFi
2. Try tunnel mode: `npm run dev:tunnel`
3. Check firewall settings on your computer

### Build Issues

1. Make sure you're logged into Expo: `npx expo whoami`
2. Check build status: `eas build:list`
3. For iOS builds, ensure Apple Developer account is configured

### Development Build vs Expo Go

- Use Expo Go for simple apps without custom native code
- Use Development Build (this setup) for apps with custom native dependencies
- Development builds give you more control and better performance
