import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';

const CustomThemeContext = createContext();

export const useCustomTheme = () => useContext(CustomThemeContext);

export const CustomThemeProvider = ({ children }) => {
  // Read theme mode from localStorage, defaulting to 'dark' for premium dark-mode-first aesthetic
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem('themeMode');
    return saved ? saved : 'dark';
  });

  useEffect(() => {
    localStorage.setItem('themeMode', mode);
  }, [mode]);

  const toggleThemeMode = () => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Define custom palette and layout choices
  const theme = useMemo(() => {
    return createTheme({
      palette: {
        mode,
        primary: {
          main: mode === 'light' ? '#3b82f6' : '#60a5fa', // Blue
          dark: '#1d4ed8',
          light: '#93c5fd',
        },
        secondary: {
          main: mode === 'light' ? '#8b5cf6' : '#a78bfa', // Purple
          dark: '#6d28d9',
          light: '#c084fc',
        },
        background: {
          default: mode === 'light' ? '#f8fafc' : '#0b0f19', // Sleek off-black/navy dark bg
          paper: mode === 'light' ? '#ffffff' : '#111827',   // Dark gray paper card bg
        },
        text: {
          primary: mode === 'light' ? '#0f172a' : '#f8fafc',
          secondary: mode === 'light' ? '#475569' : '#94a3b8',
        },
      },
      shape: {
        borderRadius: 16, // Beautiful rounded cards
      },
      typography: {
        fontFamily: '"Outfit", "Inter", "Roboto", "Helvetica", "Arial", sans-serif',
        h1: { fontWeight: 800 },
        h2: { fontWeight: 700 },
        h3: { fontWeight: 700 },
        h4: { fontWeight: 600 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 500 },
        button: { textTransform: 'none', fontWeight: 600 },
      },
      components: {
        MuiCard: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              boxShadow: mode === 'light'
                ? '0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.02)'
                : '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
              border: mode === 'light' ? '1px solid #f1f5f9' : '1px solid #1f2937',
              transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: mode === 'light'
                  ? '0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                  : '0 20px 30px -5px rgba(0, 0, 0, 0.5), 0 15px 15px -10px rgba(0, 0, 0, 0.4)',
              },
            },
          },
        },
        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: 12,
              padding: '8px 16px',
            },
          },
        },
        MuiAppBar: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              boxShadow: 'none',
              backdropFilter: 'blur(12px)',
              background: mode === 'light' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(11, 15, 25, 0.8)',
              borderBottom: mode === 'light' ? '1px solid #e2e8f0' : '1px solid #1e293b',
              color: mode === 'light' ? '#0f172a' : '#f8fafc',
            },
          },
        },
      },
    });
  }, [mode]);

  return (
    <CustomThemeContext.Provider value={{ mode, toggleThemeMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CustomThemeContext.Provider>
  );
};
