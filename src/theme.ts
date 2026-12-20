// Comprehensive Design System Tokens for TradeHub B2B Mobile
import { Platform } from 'react-native';

export const C = {
  // Base background & surfaces
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  surfaceDark: '#0B132B',
  dark: '#0F172A',
  darkSecondary: '#1E293B',
  
  // Brand & Accents
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#EFF6FF',
  primaryBorder: '#BFDBFE',
  accent: '#0EA5E9',
  accentSoft: '#E0F2FE',
  accentGlow: 'rgba(14, 165, 233, 0.15)',

  // Typography colors
  ink: '#0F172A',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  muted: '#64748B',
  textMuted: '#94A3B8',
  textLight: '#F8FAFC',

  // Dividers & borders
  line: '#E2E8F0',
  lineSubtle: '#F1F5F9',
  lineStrong: '#CBD5E1',

  // Semantic statuses
  ok: '#16A34A',
  okBg: '#DCFCE7',
  okText: '#15803D',
  okBorder: '#86EFAC',

  warn: '#D97706',
  warnBg: '#FEF3C7',
  warnText: '#92400E',
  warnBorder: '#FDE68A',

  bad: '#DC2626',
  badBg: '#FEE2E2',
  badText: '#B91C1C',
  badBorder: '#FECACA',

  info: '#2563EB',
  infoBg: '#EFF6FF',
  infoText: '#1D4ED8',
  infoBorder: '#BFDBFE',

  purple: '#7C3AED',
  purpleBg: '#F3E8FF',
  purpleText: '#6D28D9',
  purpleBorder: '#DDD6FE',
};

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 16,
    elevation: 4,
  },
  glow: {
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
};
