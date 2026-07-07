import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Snackbar,
  IconButton,
  Avatar,
  Divider,
  useTheme
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  QrCode as QrIcon,
  ContentCopy as CopyIcon,
  Launch as LaunchIcon,
  LocationOn,
  CalendarToday,
  HourglassEmpty
} from '@mui/icons-material';
import { getAdminEvents, createEvent, updateEvent, deleteEvent } from '../../services/api';

const EventsManager = () => {
  const theme = useTheme();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dialog State
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState('create'); // 'create' | 'edit'
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    eventLocation: '',
    description: '',
    expiryDays: '30' // Defaults to 30 days expiry
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);

  // QR Code preview dialog
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [qrTargetEvent, setQrTargetEvent] = useState(null);

  // Snackbar notifications
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await getAdminEvents();
      setEvents(response.data.data);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch events list. Please verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleOpenCreate = () => {
    setDialogMode('create');
    setFormData({
      eventName: '',
      eventDate: new Date().toISOString().split('T')[0], // Today's date
      eventLocation: '',
      description: '',
      expiryDays: '30'
    });
    setFormErrors({});
    setOpenDialog(true);
  };

  const handleOpenEdit = (event) => {
    setDialogMode('edit');
    setSelectedEvent(event);

    // Calculate expiry days diff if exists
    let expiryDaysValue = '';
    if (event.expiresAt && event.createdAt) {
      const diffTime = Math.abs(new Date(event.expiresAt) - new Date(event.createdAt));
      expiryDaysValue = Math.ceil(diffTime / (1000 * 60 * 60 * 24)).toString();
    } else {
      expiryDaysValue = '0'; // No expiry
    }

    setFormData({
      eventName: event.eventName,
      eventDate: new Date(event.eventDate).toISOString().split('T')[0],
      eventLocation: event.eventLocation,
      description: event.description || '',
      expiryDays: expiryDaysValue
    });
    setFormErrors({});
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedEvent(null);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.eventName.trim()) errors.eventName = 'Event name is required';
    if (!formData.eventDate) errors.eventDate = 'Event date is required';
    if (!formData.eventLocation.trim()) errors.eventLocation = 'Location is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (formErrors[e.target.name]) {
      setFormErrors({ ...formErrors, [e.target.name]: '' });
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitLoading(true);
    try {
      if (dialogMode === 'create') {
        await createEvent(formData);
        setSnackbar({ open: true, message: 'Event gallery created successfully!', severity: 'success' });
      } else {
        await updateEvent(selectedEvent._id, formData);
        setSnackbar({ open: true, message: 'Event details updated successfully!', severity: 'success' });
      }
      handleCloseDialog();
      fetchEvents();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.message || 'Error occurred while saving event.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to permanently delete "${name}" and all uploaded photos? This action is irreversible.`)) {
      try {
        await deleteEvent(id);
        setSnackbar({ open: true, message: 'Event deleted successfully', severity: 'info' });
        fetchEvents();
      } catch (err) {
        console.error(err);
        setSnackbar({ open: true, message: 'Failed to delete event.', severity: 'error' });
      }
    }
  };

  const handleCopyLink = (slug) => {
    const publicUrl = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(publicUrl);
    setSnackbar({ open: true, message: 'Public gallery URL copied!', severity: 'success' });
  };

  const handleQrClick = (event) => {
    setQrTargetEvent(event);
    setQrDialogOpen(true);
  };

  const handleDownloadQR = (qrDataUrl, eventName) => {
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `QR-${eventName.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSnackbar({ open: true, message: 'QR Code PNG downloaded!', severity: 'success' });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Manage Events
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Create galleries, customize expiration rules, and download scanning QR codes.
          </Typography>
        </Box>
        <Button
          variant="contained"
          onClick={handleOpenCreate}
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
          Create Event
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
          <CircularProgress />
        </Box>
      ) : events.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary" gutterBottom>No events created yet.</Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={handleOpenCreate} sx={{ mt: 2 }}>
            Create First Event
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {events.map((event) => {
            const isExpired = event.expiresAt ? new Date(event.expiresAt) < new Date() : false;
            return (
              <Grid item xs={12} sm={6} md={4} key={event._id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', border: isExpired ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Typography variant="h6" fontWeight={700} noWrap sx={{ maxWidth: '70%' }}>
                        {event.eventName}
                      </Typography>
                      {isExpired ? (
                        <Chip label="Expired" color="error" size="small" variant="filled" />
                      ) : (
                        <Chip
                          label={event.expiresAt ? `Expires ${new Date(event.expiresAt).toLocaleDateString()}` : 'Active'}
                          color="success"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>

                    <Typography variant="body2" color="text.secondary" paragraph noWrap={false} sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '60px', mb: 2 }}>
                      {event.description || 'No description provided.'}
                    </Typography>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, borderTop: 1, borderColor: 'divider', pt: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LocationOn sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary" noWrap>{event.eventLocation}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CalendarToday sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary">
                          {new Date(event.eventDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </Typography>
                      </Box>
                      {event.expiresAt && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <HourglassEmpty sx={{ fontSize: 16, color: 'error.main' }} />
                          <Typography variant="body2" color="error.main">
                            Expiry: {new Date(event.expiresAt).toLocaleDateString()}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </CardContent>

                  <CardActions sx={{ borderTop: 1, borderColor: 'divider', px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title="View QR Code">
                        <IconButton size="small" color="primary" onClick={() => handleQrClick(event)}>
                          <QrIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Copy Link">
                        <IconButton size="small" color="info" onClick={() => handleCopyLink(event.uniqueSlug)}>
                          <CopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Open Live Gallery">
                        <IconButton size="small" color="success" href={`/event/${event.uniqueSlug}`} target="_blank">
                          <LaunchIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton size="small" color="secondary" onClick={() => handleOpenEdit(event)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(event._id, event.eventName)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} fullWidth maxWidth="sm">
        <DialogTitle fontWeight={800}>
          {dialogMode === 'create' ? 'Create New Event' : 'Edit Event Details'}
        </DialogTitle>
        <form onSubmit={handleFormSubmit}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
            <TextField
              name="eventName"
              label="Event Name"
              variant="outlined"
              fullWidth
              required
              value={formData.eventName}
              onChange={handleFormChange}
              error={!!formErrors.eventName}
              helperText={formErrors.eventName}
            />

            <TextField
              name="eventDate"
              label="Event Date"
              type="date"
              variant="outlined"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={formData.eventDate}
              onChange={handleFormChange}
              error={!!formErrors.eventDate}
              helperText={formErrors.eventDate}
            />

            <TextField
              name="eventLocation"
              label="Event Location"
              variant="outlined"
              fullWidth
              required
              placeholder="e.g. Grand Plaza Hotel, NY"
              value={formData.eventLocation}
              onChange={handleFormChange}
              error={!!formErrors.eventLocation}
              helperText={formErrors.eventLocation}
            />

            <TextField
              name="description"
              label="Description"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              placeholder="Add event context or instructions for guests..."
              value={formData.description}
              onChange={handleFormChange}
            />

            <FormControl fullWidth>
              <InputLabel id="expiry-label">Event Expiration Policy</InputLabel>
              <Select
                labelId="expiry-label"
                name="expiryDays"
                value={formData.expiryDays}
                label="Event Expiration Policy"
                onChange={handleFormChange}
              >
                <MenuItem value="0">Never Expires</MenuItem>
                <MenuItem value="7">Expires in 7 Days</MenuItem>
                <MenuItem value="15">Expires in 15 Days</MenuItem>
                <MenuItem value="30">Expires in 30 Days (Recommended)</MenuItem>
                <MenuItem value="90">Expires in 90 Days</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 3 }}>
            <Button onClick={handleCloseDialog} color="inherit">Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitLoading}
              sx={{ fontWeight: 700, px: 3 }}
            >
              {submitLoading ? <CircularProgress size={20} color="inherit" /> : 'Save Event'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={qrDialogOpen} onClose={() => setQrDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={800} textAlign="center">Event Access QR Code</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          {qrTargetEvent && (
            <>
              <Box
                component="img"
                src={qrTargetEvent.qrCode}
                alt="QR Code"
                sx={{
                  width: '250px',
                  height: '250px',
                  borderRadius: 3,
                  p: 2,
                  bgcolor: 'white',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.1)'
                }}
              />
              <Typography variant="body2" color="text.secondary" textAlign="center">
                Print this QR code and display it at the venue. Guests can scan it to access the digital photo portal.
              </Typography>
              <Typography variant="subtitle2" fontWeight={700}>
                {qrTargetEvent.eventName}
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button onClick={() => setQrDialogOpen(false)} color="inherit">Close</Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleDownloadQR(qrTargetEvent.qrCode, qrTargetEvent.eventName)}
            sx={{ fontWeight: 700 }}
          >
            Download PNG
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar notification */}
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

export default EventsManager;
