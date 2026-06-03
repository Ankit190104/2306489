import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Box, CssBaseline, Toolbar } from '@mui/material';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CustomThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Sidebar, { drawerWidth } from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';

// Page imports
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import CreateNotification from './pages/CreateNotification';
import History from './pages/History';
import Profile from './pages/Profile';

const AppLayout = () => {
  const { token } = useAuth();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar />
      {token && <Sidebar />}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 4,
          width: token ? `calc(100% - ${drawerWidth}px)` : '100%',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar /> {/* Standard MUI toolbar offset so content starts below navbar */}
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          {/* Protected Area */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/create-notification" element={<CreateNotification />} />
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Box>
    </Box>
  );
};

function App() {
  return (
    <Router>
      <CustomThemeProvider>
        <AuthProvider>
          <CssBaseline />
          <Routes>
            {/* Auth Area */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Application Area */}
            <Route path="/*" element={<AppLayout />} />
          </Routes>
        </AuthProvider>
      </CustomThemeProvider>
    </Router>
  );
}

export default App;
