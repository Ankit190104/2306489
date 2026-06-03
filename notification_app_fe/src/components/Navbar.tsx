import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Button, useTheme } from '@mui/material';
import { LightMode, DarkMode, Logout, Campaign } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeContext } from '../context/ThemeContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useThemeContext();
  const theme = useTheme();

  return (
    <AppBar 
      position="fixed" 
      sx={{ 
        zIndex: theme.zIndex.drawer + 1, 
        background: darkMode ? '#1e293b' : '#ffffff', 
        color: darkMode ? '#f1f5f9' : '#0f172a',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
        borderBottom: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`
      }}
    >
      <Toolbar>
        <Campaign sx={{ mr: 1.5, color: '#4f46e5', fontSize: 28 }} />
        <Typography 
          variant="h6" 
          noWrap 
          component="div" 
          sx={{ 
            flexGrow: 1, 
            fontWeight: 700, 
            letterSpacing: '-0.5px',
            background: 'linear-gradient(45deg, #4f46e5, #f43f5e)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          CampusNotify
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {user && (
            <Typography variant="body2" sx={{ mr: 1, fontWeight: 500 }}>
              Hi, {user.name} ({user.rollNo})
            </Typography>
          )}

          <IconButton onClick={toggleDarkMode} color="inherit">
            {darkMode ? <LightMode /> : <DarkMode />}
          </IconButton>

          {user && (
            <Button 
              variant="outlined" 
              color="secondary" 
              size="small" 
              startIcon={<Logout />}
              onClick={logout}
              sx={{ borderRadius: '8px' }}
            >
              Logout
            </Button>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
