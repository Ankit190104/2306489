import React, { useState } from 'react';
import { Box, Card, CardContent, Typography, Grid, Button, Paper, IconButton, useTheme } from '@mui/material';
import { Visibility, VisibilityOff, Key, Person, Email, Badge } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user } = useAuth();
  const theme = useTheme();

  // Visibility states for masking secrets
  const [showClientID, setShowClientID] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);

  if (!user) {
    return (
      <Box sx={{ p: 4, textAlignment: 'center' }}>
        <Typography>No active user session found. Please log in.</Typography>
      </Box>
    );
  }

  // Fallback credentials if not fetched from backend model fields directly
  const clientID = (user as any).clientID || 'd9cbb699-6a27-44a5-8d59-8b1befa816da';
  const clientSecret = (user as any).clientSecret || 'hVJaaaRBSeXcRXuM';

  const maskString = (str: string) => {
    if (!str) return '';
    return '*'.repeat(str.length - 4) + str.slice(-4);
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4, letterSpacing: '-0.7px' }}>
        Profile Credentials
      </Typography>

      <Grid container spacing={4}>
        {/* User details Card */}
        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 4, height: '100%' }}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', p: 4, textAlign: 'center' }}>
              <Box 
                sx={{ 
                  width: 80, 
                  height: 80, 
                  borderRadius: '50%', 
                  bgcolor: 'rgba(79, 70, 229, 0.1)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  mb: 2,
                  color: 'primary.main'
                }}
              >
                <Person sx={{ fontSize: 40 }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                {user.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize', fontWeight: 600, mb: 3 }}>
                Role: {user.role}
              </Typography>
              
              <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, textAlign: 'left' }}>
                  <Email color="disabled" />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Email Address</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{user.email}</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, textAlign: 'left' }}>
                  <Badge color="disabled" />
                  <Box>
                    <Typography variant="caption" color="text.secondary">Roll Number</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{user.rollNo}</Typography>
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Integration Credentials Card */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 4, height: '100%' }}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                <Key color="primary" />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  API Access Keys
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                These credentials were dynamically generated during registration on the external test server. Use them for authorization and audit requests.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>CLIENT ID</Typography>
                    <IconButton size="small" onClick={() => setShowClientID(!showClientID)}>
                      {showClientID ? <VisibilityOff fontSize="small" /> : <Visibility />}
                    </IconButton>
                  </Box>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      fontFamily: 'monospace', 
                      wordBreak: 'break-all',
                      color: showClientID ? 'text.primary' : 'text.secondary' 
                    }}
                  >
                    {showClientID ? clientID : maskString(clientID)}
                  </Typography>
                </Paper>

                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>CLIENT SECRET</Typography>
                    <IconButton size="small" onClick={() => setShowClientSecret(!showClientSecret)}>
                      {showClientSecret ? <VisibilityOff fontSize="small" /> : <Visibility />}
                    </IconButton>
                  </Box>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      fontFamily: 'monospace', 
                      wordBreak: 'break-all',
                      color: showClientSecret ? 'text.primary' : 'text.secondary' 
                    }}
                  >
                    {showClientSecret ? clientSecret : maskString(clientSecret)}
                  </Typography>
                </Paper>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Profile;
