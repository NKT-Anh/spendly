// ============================================================
// SPENDLY - Design System Colors (Premium Fintech)
// ============================================================

export const Colors = {
  // Background Layers
  bg: {
    primary: '#FFFFFF',       // Nền chính
    secondary: '#F1F5F9',     // Card nhẹ
    tertiary: '#E2E8F0',      // Input, elevated surface
    surface: '#CBD5E1',       // Border / subtle background
    // SỬA TẠI ĐÂY: Thêm 'as const'
    gradientLight: ['#FFFFFF', '#F1F5F9'] as const, 
  },

  // Brand Gradient - Premium fintech style
  brand: {
    purple: '#8B5CF6',
    blue: '#3B82F6',
    cyan: '#06B6D4',
    gradient: ['#8B5CF6', '#3B82F6', '#06B6D4'] as const, 
    gradientAngle: 45,
    addButtonGradient: ['#10B981', '#34D399'] as const,
  },

  // Semantic
  income: '#10B981',
  expense: '#EF4444',
  neutral: '#64748B',

  // Text
  text: {
    primary: '#0F172A',
    secondary: '#556987',
    disabled: '#94A3B8',
    hint: '#CBD5E1',
    success: '#22C55E',
    error: '#EF4444',
    info: '#3B82F6',
  },

  // Border
  border: {
    default: '#E2E8F0',
    focus: '#8B5CF6',
    card: '#F1F5F9',
  },

  // Status
  success: '#22C55E',
  successLight: '#D1FAE5',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  info: '#3B82F6',
  infoLight: '#DBEAFE',

  // Category colors
  categories: {
    food: '#FFF7ED',           
    transport: '#EFF6FF',      
    shopping: '#FCE7F3',       
    entertainment: '#EDE9FE',  
    health: '#D1FAE5',         
    education: '#CFFAFE',      
    bills: '#FEE2E2',           
    salary: '#DCFCE7',          
    freelance: '#ECFCCB',       
    investment: '#FEF3C7',      
    other: '#E2E8F0',           
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const },
  h2: { fontSize: 22, fontWeight: '700' as const },
  h3: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyBold: { fontSize: 15, fontWeight: '600' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  smallBold: { fontSize: 13, fontWeight: '600' as const },
  xs: { fontSize: 11, fontWeight: '400' as const },
};