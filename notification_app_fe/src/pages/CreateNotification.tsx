import React, { useState } from 'react';
import { Box, Card, CardContent, Typography, TextField, Button, Grid, MenuItem, Alert, CircularProgress, Snackbar } from '@mui/material';
import { Send } from '@mui/icons-material';
import { createNotification } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CreateNotification = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    receiver: '',
    type: 'In-App',
    notification_type: 'Placement',
    message: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const channels = ['Email', 'SMS', 'Push', 'In-App'];
  const categories = ['Placement', 'Result', 'Event'];

  const validate = () => {
    if (!formData.receiver.trim()) return 'Receiver email is required.';
    if (!/\S+@\S+\.\S+/.test(formData.receiver)) return 'Receiver must be a valid email.';
    if (!formData.message.trim()) return 'Message content cannot be empty.';
    return null;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valError = validate();
    if (valError) {
      setError(valError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await createNotification(formData);
      if (res.success) {
        setSuccess(true);
        // Clear message body but keep metadata for easy repeat operations
        setFormData({ ...formData, message: '' });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to dispatch notification.');
    } finally {
      setLoading(false);
    }
  };

  const fillSelfEmail = () => {
    if (user) {
      setFormData({ ...formData, receiver: user.email });
    }
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4, letterSpacing: '-0.7px' }}>
        Send New Alert
      </Typography>

      <Card sx={{ borderRadius: 4 }}>
        <CardContent sx={{ p: 4 }}>
          {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

          <form onSubmit={handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <TextField
                    fullWidth
                    label="Receiver Student Email"
                    name="receiver"
                    value={formData.receiver}
                    onChange={handleChange}
                    placeholder="student@abc.edu"
                    required
                  />
                  <Button 
                    variant="outlined" 
                    onClick={fillSelfEmail}
                    sx={{ height: 56, px: 2, flexShrink: 0 }}
                  >
                    To Self
                  </Button>
                </Box>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Category Type"
                  name="notification_type"
                  value={formData.notification_type}
                  onChange={handleChange}
                >
                  {categories.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Delivery Medium"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                >
                  {channels.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Notification Message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Enter details here..."
                  required
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  startIcon={<Send />}
                  disabled={loading}
                  sx={{ py: 1.5, fontSize: '1rem' }}
                >
                  {loading ? <CircularProgress size={24} /> : 'Dispatch Notification'}
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      <Snackbar
        open={success}
        autoHideDuration={4000}
        onClose={() => setSuccess(false)}
        message="Notification sent successfully!"
      />
    </Box>
  );
};

export default CreateNotification;
