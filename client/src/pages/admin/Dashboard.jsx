import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  IconButton,
  Tooltip,
  Chip,
  CircularProgress,
  Alert,
  Snackbar,
  Avatar,
  Divider,
  List,
  useTheme
} from '@mui/material';
import {
  Event as EventIcon,
  PhotoLibrary,
  GetApp,
  Storage,
  QrCode,
  ContentCopy,
  Edit,
  Delete,
  Launch,
  Add as AddIcon
} from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { getDashboardStats, getQrCodeDownloadUrl, deleteEvent } from '../../services/api';

const Dashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Snackbar notifications
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await getDashboardStats();
      setStats(response.data.data);
      setError('');
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setError('Failed to load dashboard statistics. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleCopyLink = (slug) => {
    const publicUrl = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(publicUrl);
    setSnackbar({ open: true, message: 'Public gallery URL copied to clipboard!', severity: 'success' });
  };

  const handleDownloadQR = (qrDataUrl, eventName) => {
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-${eventName.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSnackbar({ open: true, message: 'QR Code download initiated!', severity: 'success' });
  };

  const handleDeleteClick = async (eventId, eventName) => {
    if (window.confirm(`Are you absolutely sure you want to delete the event "${eventName}"? All associated photo files will be permanently deleted from server storage.`)) {
      try {
        await deleteEvent(eventId);
        setSnackbar({ open: true, message: 'Event and files deleted successfully', severity: 'info' });
        fetchStats(); // Refresh stats
      } catch (err) {
        console.error('Failed to delete event:', err);
        setSnackbar({ open: true, message: 'Failed to delete event.', severity: 'error' });
      }
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress size={50} />
      </Box>
    );
  }

  if (error) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  const { summary, recentEvents, recentPhotos, eventBreakdown } = stats;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Overview of your events, uploads, and visual downloads statistics.
          </Typography>
        </Box>
        <Button
          component={Link}
          to="/admin/events"
          variant="contained"
          startIcon={<AddIcon />}
          sx={{
            fontWeight: 700,
            background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            color: 'white',
            '&:hover': {
              background: `linear-gradient(45deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
            }
          }}
        >
          Create New Event
        </Button>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: `4px solid ${theme.palette.primary.main}` }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: `${theme.palette.primary.main}1a`, color: 'primary.main' }}>
                <EventIcon />
              </Avatar>
              <Box>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Total Events</Typography>
                <Typography variant="h4" fontWeight={800}>{summary.totalEvents}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: `4px solid ${theme.palette.secondary.main}` }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: `${theme.palette.secondary.main}1a`, color: 'secondary.main' }}>
                <PhotoLibrary />
              </Avatar>
              <Box>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Total Photos</Typography>
                <Typography variant="h4" fontWeight={800}>{summary.totalPhotos}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '4px solid #10b981' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#10b9811a', color: '#10b981' }}>
                <GetApp />
              </Avatar>
              <Box>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Total Downloads</Typography>
                <Typography variant="h4" fontWeight={800}>{summary.totalDownloads}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderLeft: '4px solid #f59e0b' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: '#f59e0b1a', color: '#f59e0b' }}>
                <Storage />
              </Avatar>
              <Box>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Storage Used</Typography>
                <Typography variant="h4" fontWeight={800} sx={{ textTransform: 'uppercase' }}>{summary.totalStorage}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content Area */}
      <Grid container spacing={4} sx={{ mb: 4 }}>
        {/* Events Table List */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                Event Galleries Breakdown
              </Typography>
              
              {eventBreakdown.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography color="text.secondary">No events created yet. Click "Create New Event" to get started.</Typography>
                </Box>
              ) : (
                <TableContainer component={Paper} variant="outlined" sx={{ boxShadow: 'none' }}>
                  <Table sx={{ minWidth: 650 }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Event Name</TableCell>
                        <TableCell>Event Date</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell align="center">Photos</TableCell>
                        <TableCell align="center">Downloads</TableCell>
                        <TableCell align="center">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {eventBreakdown.map((row) => {
                        const isExpired = row.expiresAt ? new Date(row.expiresAt) < new Date() : false;
                        return (
                          <TableRow key={row._id} hover>
                            <TableCell fontWeight={600}>
                              <Typography variant="subtitle2" fontWeight={700}>
                                {row.eventName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                slug: {row.uniqueSlug}
                              </Typography>
                            </TableCell>
                            <TableCell>{new Date(row.eventDate).toLocaleDateString()}</TableCell>
                            <TableCell>
                              {isExpired ? (
                                <Chip label="Expired" color="error" size="small" variant="outlined" />
                              ) : (
                                <Chip
                                  label={row.expiresAt ? `Expires ${new Date(row.expiresAt).toLocaleDateString()}` : 'Active'}
                                  color="success"
                                  size="small"
                                  variant="outlined"
                                />
                              )}
                            </TableCell>
                            <TableCell align="center">{row.photosCount}</TableCell>
                            <TableCell align="center">{row.downloadsCount}</TableCell>
                            <TableCell align="center">
                              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                                <Tooltip title="Upload Photos">
                                  <IconButton
                                    onClick={() => navigate('/admin/upload', { state: { selectedEventId: row._id } })}
                                    color="primary"
                                    size="small"
                                  >
                                    <PhotoLibrary fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                
                                <Tooltip title="Download QR Code">
                                  <IconButton
                                    onClick={() => handleDownloadQR(row.qrCode, row.eventName)}
                                    color="secondary"
                                    size="small"
                                  >
                                    <QrCode fontSize="small" />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="Copy Gallery Link">
                                  <IconButton
                                    onClick={() => handleCopyLink(row.uniqueSlug)}
                                    color="info"
                                    size="small"
                                  >
                                    <ContentCopy fontSize="small" />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="View Live Gallery">
                                  <IconButton
                                    component={Link}
                                    to={`/event/${row.uniqueSlug}`}
                                    target="_blank"
                                    color="success"
                                    size="small"
                                  >
                                    <Launch fontSize="small" />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="Delete Event">
                                  <IconButton
                                    onClick={() => handleDeleteClick(row._id, row.eventName)}
                                    color="error"
                                    size="small"
                                  >
                                    <Delete fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Photo Uploads */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                Recent Upload Activity
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {recentPhotos.length === 0 ? (
                <Typography color="text.secondary">No upload activity recorded.</Typography>
              ) : (
                <List sx={{ p: 0 }}>
                  {recentPhotos.map((photo, index) => (
                    <Box key={photo._id} sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Box
                        component="img"
                        src={`${(import.meta.env.VITE_API_URL || 'https://flashshoot.onrender.com').replace(/\/$/, '')}${photo.thumbnailUrl}`}
                        alt={photo.originalName}
                        sx={{ width: 50, height: 50, borderRadius: 2, objectFit: 'cover', mr: 2, border: '1px solid', borderColor: 'divider' }}
                      />
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={700} noWrap>
                          {photo.originalName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          Event: {photo.eventId?.eventName || 'Deleted Event'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(photo.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Events Created */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                Newly Created Events
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {recentEvents.length === 0 ? (
                <Typography color="text.secondary">No events created recently.</Typography>
              ) : (
                <List sx={{ p: 0 }}>
                  {recentEvents.map((event) => (
                    <Box key={event._id} sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar sx={{ bgcolor: 'secondary.main', mr: 2 }}>
                        <EventIcon fontSize="small" />
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" fontWeight={700}>
                          {event.eventName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {event.eventLocation} • {new Date(event.eventDate).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Button
                        component={Link}
                        to={`/event/${event.uniqueSlug}`}
                        target="_blank"
                        size="small"
                        endIcon={<Launch />}
                      >
                        Preview
                      </Button>
                    </Box>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Toast Notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%', borderRadius: 2 }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Dashboard;
