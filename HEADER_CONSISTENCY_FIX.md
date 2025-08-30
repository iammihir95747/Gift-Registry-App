# Header Consistency Fix for Android Phones

## Problem
The previous header implementation had inconsistent sizing and positioning across different Android devices, causing display issues on various screen sizes and Android versions.

## Solution
Implemented a consistent header system with fixed dimensions that works properly on all Android phones.

## Changes Made

### 1. Updated CustomHeader.tsx
- Removed responsive sizing that caused inconsistencies
- Fixed header height to 56px (Android standard)
- Fixed font size to 18px for consistency
- Fixed icon size to 24px
- Simplified styling for better cross-device compatibility
- Added proper TypeScript typing for headerTitleAlign

### 2. Updated Tabs Layout
- Fixed header height to 56px for all platforms
- Ensures consistent header sizing in tab navigation

### 3. Created UniversalHeader.tsx
- New component for screens that need custom header implementation
- Handles safe area insets properly
- Consistent 56px header height
- Proper status bar handling for Android
- Centered title with back button and optional right component

### 4. Updated AndroidSafeWrapper.tsx
- Added hasCustomHeader prop to prevent double padding
- Better status bar height handling with fallback to 24px
- Improved safe area calculations

## Key Features

### Fixed Dimensions
- Header Height: 56px (consistent across all devices)
- Font Size: 18px (readable on all screen sizes)
- Icon Size: 24px (proper touch targets)
- Back Button: 40x40px with 20px border radius

### Android Optimizations
- Proper elevation (4px) for Material Design
- Correct status bar height handling
- Safe area inset support
- Consistent padding and margins

### Cross-Device Compatibility
- Works on all Android versions
- Handles different screen densities
- Proper touch targets (15px hit slop)
- Accessibility support

## Usage

### For Stack Screens with Back Button
```tsx
<Stack.Screen
  options={{
    ...CustomHeader({ 
      title: "Screen Title", 
      onBack: () => router.back() 
    }),
    headerShown: true
  }}
/>
```

### For Custom Header Implementation
```tsx
<UniversalHeader
  title="Screen Title"
  onBack={() => router.back()}
  rightComponent={<SomeComponent />}
/>
```

## Benefits
- Consistent header appearance across all Android devices
- Proper safe area handling
- Better touch targets and accessibility
- Material Design compliance
- Reduced layout issues and overlaps