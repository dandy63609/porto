import { createContext, useContext } from 'react';

export const Theme = createContext('dark');
export const useTheme = () => useContext(Theme);

// Colors for everything drawn on a canvas or in small cells. The rest is in styles.css and light.css.
const COLORS = {
  dark: {
    shades: ['#2c2c2c', '#5f5f5f', '#8e8e8e', '#c4c4c4', '#ffffff'],
    trace: '#f2f2f2', rest: '#3d3d3d', step: '#ffffff', tick: '#7d7d7d', limit: '#6a6a6a',
    court: '#5b5b5b', net: '#a8a8a8', ball: '#f4f4f4', seam: '#777777', shadow: '#000000',
    you: '#ffffff', idle: '#cfcfcf', them: '#8c8c8c', light: '#ffffff'
  },
  light: {
    shades: ['#e2ece0', '#b4d8b8', '#79b98a', '#3c8d5b', '#14532d'],
    trace: '#14532d', rest: '#c3d6c4', step: '#1f7a45', tick: '#7f9a86', limit: '#9bb5a0',
    court: '#ffffffd9', net: '#ffffff', ball: '#f6fbb4', seam: '#8fa04a', shadow: '#0f3a20',
    you: '#ffffff', idle: '#ffffff', them: '#ffffffcc', light: '#3fae6e'
  }
};
export const useColors = () => COLORS[useTheme()];

// Your last choice wins, then the device's own light or dark setting.
export const startTheme = () => {
  const now = document.documentElement.dataset.theme;
  return now === 'light' || now === 'dark' ? now : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};
