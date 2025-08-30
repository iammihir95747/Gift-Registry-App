# Header Production Fix

## Issue
Headers were overlapping with content in production builds on Android devices.

## Root Cause
- Translucent status bar causing header positioning issues
- Incorrect paddingTop calculations in header styles
- Safe area handling conflicts in production environment

## Fixes Applied

### 1. Status Bar Configuration
- Set `translucent: false` in all StatusBar components
- Updated app.config.js Android status bar settings
- Removed conflicting paddingTop from header styles

### 2. Header Style Updates
- Simplified header height to standard values (56px Android, 44px iOS)
- Removed dynamic paddingTop calculations
- Fixed CustomHeader and TabLayout headers

### 3. Screen Wrapper Component
- Created `ScreenWrapper.tsx` for proper content positioning
- Handles status bar height automatically
- Use in screens with custom headers

## Usage

### For screens with custom headers:
```tsx
import { ScreenWrapper } from '@/components/ScreenWrapper';

export default function MyScreen() {
  return (
    <ScreenWrapper>
      <ScrollView>
        {/* Your content */}
      </ScrollView>
    </ScreenWrapper>
  );
}
```

### Files Modified:
1. `components/CustomHeader.tsx` - Fixed header styles
2. `app/(tabs)/_layout.tsx` - Fixed tab header
3. `app/_layout.tsx` - Updated status bar config
4. `app.config.js` - Android status bar settings
5. `components/ScreenWrapper.tsx` - New wrapper component
6. `app/event/[id].tsx` - Example implementation

## Build Commands
```bash
# Development
npx eas build -p android --profile development

# Production
eas build --platform android --profile production
```

## Testing
Test on various Android devices to ensure headers display correctly without overlapping content.