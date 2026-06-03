import React, { useEffect, useState } from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, TablePagination, CircularProgress, Alert, InputAdornment, TextField } from '@mui/material';
import { Mail, Sms, PhonelinkRing, DesktopWindows, Circle, Search } from '@mui/icons-material';
import { fetchNotifications } from '../services/api';

const History = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination states matching server API specs
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // Search keyword state
  const [search, setSearch] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      // API page query is 1-indexed, Material-UI pagination page is 0-indexed
      const response = await fetchNotifications(page + 1, rowsPerPage, 'All');
      if (response.success) {
        setNotifications(response.data);
        setTotalItems(response.pagination.totalItems);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Error loading history logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line
  }, [page, rowsPerPage]);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'Email': return <Mail color="primary" sx={{ fontSize: 16, mr: 0.5 }} />;
      case 'SMS': return <Sms color="success" sx={{ fontSize: 16, mr: 0.5 }} />;
      case 'Push': return <PhonelinkRing color="warning" sx={{ fontSize: 16, mr: 0.5 }} />;
      case 'In-App': return <DesktopWindows color="secondary" sx={{ fontSize: 16, mr: 0.5 }} />;
      default: return <Circle sx={{ fontSize: 16, mr: 0.5 }} />;
    }
  };

  const getCategoryColor = (category: string) => {
    if (category === 'Placement') return 'secondary';
    if (category === 'Result') return 'warning';
    if (category === 'Event') return 'primary';
    return 'default';
  };

  const filteredHistory = notifications.filter(item =>
    (item.message || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.receiver || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4, letterSpacing: '-0.7px' }}>
        Notification History Log
      </Typography>

      <TextField
        fullWidth
        size="small"
        placeholder="Filter logs by receiver or message content..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search color="disabled" />
            </InputAdornment>
          ),
        }}
      />

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <TableContainer component={Paper} sx={{ borderRadius: 3, overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Table>
              <TableHead sx={{ bgcolor: 'action.hover' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Receiver</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Medium</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Message</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Delivery</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Read Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredHistory.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>{row.receiver}</TableCell>
                    <TableCell>
                      <Chip label={row.notification_type} size="small" color={getCategoryColor(row.notification_type)} variant="outlined" sx={{ fontWeight: 600 }} />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {getChannelIcon(row.type)}
                        {row.type}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.message}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={row.deliveryStatus} 
                        size="small" 
                        color={row.deliveryStatus === 'Sent' ? 'success' : 'default'} 
                        sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={row.isRead ? 'Read' : 'Unread'} 
                        size="small" 
                        variant="outlined" 
                        color={row.isRead ? 'default' : 'primary'} 
                        sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.timestamp}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              rowsPerPageOptions={[5, 10, 25]}
              component="div"
              count={totalItems}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </>
        )}
      </TableContainer>
    </Box>
  );
};

export default History;
