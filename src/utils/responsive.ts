import { useWindowDimensions, Platform } from 'react-native';

// Single source of truth for adaptive layout.
// Phone < 768, Tablet 768-1023, Desktop >= 1024. Works on iOS, Android,
// and all browsers via useWindowDimensions (react-native-web backed).
export const Breakpoints = {
  phone: 0,
  tablet: 768,
  desktop: 1024,
  wide: 1440,
} as const;

export const MAX_CONTENT_WIDTH = 1080;

export type DeviceClass = 'phone' | 'tablet' | 'desktop';

export function deviceClassFor(width: number): DeviceClass {
  if (width >= Breakpoints.desktop) return 'desktop';
  if (width >= Breakpoints.tablet) return 'tablet';
  return 'phone';
}

export function useResponsive() {
  const { width } = useWindowDimensions();
  const device = deviceClassFor(width);
  return {
    width,
    device,
    isPhone: device === 'phone',
    isTablet: device === 'tablet',
    isDesktop: device === 'desktop',
    isWide: width >= Breakpoints.wide,
    // Catalog / grid columns scale with real estate.
    columns: device === 'desktop' ? 3 : device === 'tablet' ? 2 : 1,
    isWeb: Platform.OS === 'web',
    contentMaxWidth: MAX_CONTENT_WIDTH,
  };
}

// Web browsers need an explicit centered column; native just fills.
// Returns a style object safe on every platform.
export function centeredColumn(maxWidth = MAX_CONTENT_WIDTH) {
  return Platform.OS === 'web'
    ? ({ width: '100%' as const, maxWidth, alignSelf: 'center' as const })
    : ({ width: '100%' as const, maxWidth, alignSelf: 'center' as const });
}
