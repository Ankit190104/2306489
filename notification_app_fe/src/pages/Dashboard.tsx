import React, { useEffect, useState } from 'react';
import { Box, Grid, Typography, Card, CardContent, Tabs, Tab, TextField, InputAdornment, IconButton, Button, Chip, Divider, Pagination, CircularProgress, Alert, Snackbar, Paper } from '@mui/material';
import { Search, Delete, DoneAll, NotificationImportant, Mail, Sms, PhonelinkRing, DesktopWindows, Circle } from '@mui/icons-material';
import { fetchNotifications, markAsRead, deleteNotification } from '../services/api';

const Dashboard = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering & Pagination states
  const [tabValue, setTabValue] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Toast notifications state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Overview metrics
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications(page, 5, tabValue);
      if (data.success) {
        setNotifications(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotalCount(data.pagination.totalItems);
        
        // Recalculate unread count
        const unread = data.data.filter((n: any) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to retrieve notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line
  }, [page, tabValue]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: string) => {
    setTabValue(newValue);
    setPage(1); // Reset page on tab switch
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleMarkRead = async (id: string) => {
    try {
      const res = await markAsRead(id);
      if (res.success) {
        setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
        setToastMessage('Notification marked as read.');
      }
    } catch (err: any) {
      setToastMessage('Error updating status.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteNotification(id);
      if (res.success) {
        setNotifications(notifications.filter(n => n._id !== id));
        setToastMessage('Notification deleted successfully.');
        loadData(); // Reload list to fetch next items in paginated view
      }
    } catch (err: any) {
      setToastMessage('Error deleting notification.');
    }
  };

  // Filter local state by message content search term
  const filteredNotifications = notifications.filter(item =>
    (item.message || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.receiver || '').toLowerCase().includes(search.toLowerCase())
  );

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'Email': return <Mail color="primary" sx={{ fontSize: 20 }} />;
      case 'SMS': return <Sms color="success" sx={{ fontSize: 20 }} />;
      case 'Push': return <PhonelinkRing color="warning" sx={{ fontSize: 20 }} />;
      case 'In-App': return <DesktopWindows color="secondary" sx={{ fontSize: 20 }} />;
      default: return <Circle sx={{ fontSize: 20 }} />;
    }
  };

  const getCategoryChip = (category: string) => {
    let color: 'primary' | 'secondary' | 'warning' | 'default' = 'default';
    if (category === 'Placement') color = 'secondary';
    if (category === 'Result') color = 'warning';
    if (category === 'Event') color = 'primary';
    
    return <Chip label={category} size="small" color={color} sx={{ fontWeight: 600, borderRadius: '6px' }} />;
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4, letterSpacing: '-0.7px' }}>
        Notification Workspace
      </Typography>

      {/* Metrics Banner */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: 'rgba(79, 70, 229, 0.1)', display: 'flex' }}>
                <NotificationImportant color="primary" sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>Unread Alerts</Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{unreadCount}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: 'rgba(244, 63, 94, 0.1)', display: 'flex' }}>
                <Circle color="secondary" sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>Total Handled</Typography>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{totalCount}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Control Filter Bar */}
      <Paper sx={{ mb: 4, p: 2, borderRadius: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <Tabs value={tabValue} onChange={handleTabChange} textColor="primary" indicatorColor="primary">
              <Tab value="All" label="All Alerts" sx={{ fontWeight: 600 }} />
              <Tab value="Placement" label="Placements" sx={{ fontWeight: 600 }} />
              <Tab value="Result" label="Results" sx={{ fontWeight: 600 }} />
              <Tab value="Event" label="Events" sx={{ fontWeight: 600 }} />
            </Tabs>
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search notifications..."
              value={search}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search color="disabled" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Main List */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : filteredNotifications.length === 0 ? (
        <Paper sx={{ p: 6, textAlignment: 'center', borderRadius: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography color="text.secondary" variant="h6">No notifications found.</Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {filteredNotifications.map((item) => (
            <Card 
              key={item._id} 
              sx={{ 
                position: 'relative',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)' },
                borderLeft: item.isRead ? 'none' : '4px solid #4f46e5',
                bgcolor: item.isRead ? 'background.paper' : 'rgba(79, 70, 229, 0.02)'
              }}
            >
              <CardContent sx={{ py: 2, '&:last-child': { pb: 2 } }}>
                <Grid container alignItems="center" spacing={2}>
                  <Grid item xs={12} sm={8}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1, flexWrap: 'wrap' }}>
                      {getCategoryChip(item.notification_type)}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}>
                        {getChannelIcon(item.type)}
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>{item.type}</Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {item.timestamp}
                      </Typography>
                      <Chip label={item.deliveryStatus} size="small" variant="outlined" color={item.deliveryStatus === 'Sent' ? 'success' : 'default'} sx={{ height: 20, fontSize: '0.65rem' }} />
                    </Box>
                    <Typography 
                      variant="body1" 
                      sx={{ 
                        fontWeight: item.isRead ? 400 : 600,
                        color: item.isRead ? 'text.secondary' : 'text.primary'
                      }}
                    >
                      {item.message}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, gap: 1 }}>
                    {!item.isRead && (
                      <Button 
                        size="small" 
                        variant="outlined" 
                        startIcon={<DoneAll />}
                        onClick={() => handleMarkRead(item._id)}
                        sx={{ borderRadius: '8px' }}
                      >
                        Mark Read
                      </Button>
                    )}
                    <IconButton color="error" onClick={() => handleDelete(item._id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          ))}

          {/* Pagination component */}
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <Pagination 
              count={totalPages} 
              page={page} 
              onChange={(e, v) => setPage(v)} 
              color="primary" 
            />
          </Box>
        </Box>
      )}

      <Snackbar
        open={!!toastMessage}
        autoHideDuration={4000}
        onClose={() => setToastMessage(null)}
        message={toastMessage}
      />
    </Box>
  );
};

export default Dashboard;
