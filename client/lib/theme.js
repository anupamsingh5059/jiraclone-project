/**
 * Theme Configuration
 * 
 * This file provides a centralized way to manage your theme colors.
 * To change the theme, update the CSS variables in app/globals.css
 * 
 * Available Color Tokens:
 * 
 * Base Colors:
 * - background, foreground
 * - card, card-foreground
 * - popover, popover-foreground
 * - primary, primary-foreground
 * - secondary, secondary-foreground
 * - muted, muted-foreground
 * - accent, accent-foreground
 * - destructive, destructive-foreground
 * - border, input, ring
 * 
 * Semantic Colors (with variants: DEFAULT, foreground, light, dark, bg, border):
 * - success: Green colors for success states
 * - warning: Yellow/Orange colors for warnings
 * - error: Red colors for errors
 * - info: Blue colors for informational content
 * 
 * Progress Colors:
 * - progress-high: High progress (75%+)
 * - progress-medium: Medium progress (50-74%)
 * - progress-low: Low progress (25-49%)
 * - progress-empty: Empty/No progress (0-24%)
 * 
 * Usage Examples:
 * 
 * In Tailwind classes:
 * - bg-success, text-success-foreground
 * - bg-warning-bg, border-warning-border
 * - bg-progress-high, bg-progress-medium
 * 
 * In CSS:
 * - background-color: hsl(var(--success));
 * - border-color: hsl(var(--warning-border));
 */

export const themeColors = {
  // Base colors
  base: {
    background: "hsl(var(--background))",
    foreground: "hsl(var(--foreground))",
    card: "hsl(var(--card))",
    cardForeground: "hsl(var(--card-foreground))",
    border: "hsl(var(--border))",
    input: "hsl(var(--input))",
    ring: "hsl(var(--ring))",
  },
  
  // Primary colors
  primary: {
    DEFAULT: "hsl(var(--primary))",
    foreground: "hsl(var(--primary-foreground))",
  },
  
  // Secondary colors
  secondary: {
    DEFAULT: "hsl(var(--secondary))",
    foreground: "hsl(var(--secondary-foreground))",
  },
  
  // Semantic colors
  success: {
    DEFAULT: "hsl(var(--success))",
    foreground: "hsl(var(--success-foreground))",
    light: "hsl(var(--success-light))",
    dark: "hsl(var(--success-dark))",
    bg: "hsl(var(--success-bg))",
    border: "hsl(var(--success-border))",
  },
  
  warning: {
    DEFAULT: "hsl(var(--warning))",
    foreground: "hsl(var(--warning-foreground))",
    light: "hsl(var(--warning-light))",
    dark: "hsl(var(--warning-dark))",
    bg: "hsl(var(--warning-bg))",
    border: "hsl(var(--warning-border))",
  },
  
  error: {
    DEFAULT: "hsl(var(--error))",
    foreground: "hsl(var(--error-foreground))",
    light: "hsl(var(--error-light))",
    dark: "hsl(var(--error-dark))",
    bg: "hsl(var(--error-bg))",
    border: "hsl(var(--error-border))",
  },
  
  info: {
    DEFAULT: "hsl(var(--info))",
    foreground: "hsl(var(--info-foreground))",
    light: "hsl(var(--info-light))",
    dark: "hsl(var(--info-dark))",
    bg: "hsl(var(--info-bg))",
    border: "hsl(var(--info-border))",
  },
  
  // Progress colors
  progress: {
    high: "hsl(var(--progress-high))",
    medium: "hsl(var(--progress-medium))",
    low: "hsl(var(--progress-low))",
    empty: "hsl(var(--progress-empty))",
  },
};

/**
 * Helper function to get progress color based on percentage
 * @param {number} progress - Progress percentage (0-100)
 * @returns {string} Tailwind class name for the progress color
 */
export const getProgressColor = (progress) => {
  if (progress >= 75) return "bg-progress-high";
  if (progress >= 50) return "bg-progress-medium";
  if (progress >= 25) return "bg-progress-low";
  return "bg-progress-empty";
};

/**
 * Helper function to get status color variant
 * @param {string} status - Status type: 'success', 'warning', 'error', 'info'
 * @returns {string} Status color variant name
 */
export const getStatusColor = (status) => {
  const statusMap = {
    success: "success",
    warning: "warning",
    error: "error",
    info: "info",
    active: "success",
    completed: "info",
    "on hold": "warning",
    pending: "warning",
    cancelled: "error",
  };
  
  return statusMap[status?.toLowerCase()] || "secondary";
};

