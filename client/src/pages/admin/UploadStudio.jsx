import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  TextField,
  Grid,
  LinearProgress,
  IconButton,
  CircularProgress,
  Snackbar,
  Alert,
  List,
  ListItem,
  ListItemText,
  useTheme
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Delete as DeleteIcon,
  CheckCircle,
  Error as ErrorIcon,
  PhotoCamera,
  PlayArrow
} from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import { getAdminEvents, uploadPhotos } from '../../services/api';

const UploadStudio = () => {
  const theme = useTheme();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState('');
  
  // Watermark Settings
  const [applyWatermark, setApplyWatermark] = useState(true);
  const [watermarkText, setWatermarkText] = useState('© EVENT PHOTOGRAPHY');

  // File Queue State
  const [fileQueue, setFileQueue] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [overallProgress, setOverallProgress] = useState(0);

  // Drag and Drop Ref
  const fileInputRef = useRef(null);

  // Snackbar notifications
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    const fetchEventsList = async () => {
      try {
        const response = await getAdminEvents();
        setEvents(response.data.data);
        
        // If an event ID was passed through navigation state (e.g. from Dashboard click)
        if (location.state?.selectedEventId) {
          setSelectedEventId(location.state.selectedEventId);
        } else if (response.data.data.length > 0) {
          setSelectedEventId(response.data.data[0]._id);
        }
      } catch (err) {
        console.error(err);
        setSnackbar({ open: true, message: 'Failed to load events list', severity: 'error' });
      } finally {
        setLoadingEvents(false);
      }
    };

    fetchEventsList();
  }, [location.state]);

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (uploading) return;
    const files = Array.from(e.dataTransfer.files);
    addFilesToQueue(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    addFilesToQueue(files);
  };

  const addFilesToQueue = (files) => {
    // Filter to only include allowed image types
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const validFiles = files.filter(file => allowedTypes.includes(file.type));

    if (validFiles.length < files.length) {
      setSnackbar({ open: true, message: 'Some files were skipped. Only JPG, PNG, and WEBP images are supported.', severity: 'warning' });
    }

    const newQueueItems = validFiles.map(file => ({
      id: Math.random().toString(36).substring(2, 9),
      file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
      status: 'pending', // 'pending' | 'uploading' | 'success' | 'error'
      progress: 0,
      previewUrl: URL.createObjectURL(file)
    }));

    setFileQueue(prev => [...prev, ...newQueueItems]);
  };

  const removeFileFromQueue = (id) => {
    if (uploading) return;
    setFileQueue(prev => {
      const item = prev.find(i => i.id === id);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const clearQueue = () => {
    if (uploading) return;
    fileQueue.forEach(item => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setFileQueue([]);
    setOverallProgress(0);
  };

  // Launch simple custom floating CSS confetti
  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const interval = setInterval(() => {
      if (Date.now() > end) {
        return clearInterval(interval);
      }

      const confettiEl = document.createElement('div');
      confettiEl.innerText = ['🎉', '✨', '📸', '💖', '🌈'][Math.floor(Math.random() * 5)];
      confettiEl.style.position = 'fixed';
      confettiEl.style.left = Math.random() * 100 + 'vw';
      confettiEl.style.top = '-20px';
      confettiEl.style.zIndex = '9999';
      confettiEl.style.fontSize = Math.random() * 20 + 15 + 'px';
      confettiEl.style.pointerEvents = 'none';
      confettiEl.style.transition = 'transform 3s linear, opacity 3s ease-out';
      
      document.body.appendChild(confettiEl);

      setTimeout(() => {
        confettiEl.style.transform = `translateY(105vh) rotate(${Math.random() * 360}deg)`;
        confettiEl.style.opacity = '0';
      }, 50);

      setTimeout(() => {
        document.body.removeChild(confettiEl);
      }, 3100);
    }, 150);
  };

  const handleStartUpload = async () => {
    if (!selectedEventId) {
      setSnackbar({ open: true, message: 'Please select an event first', severity: 'error' });
      return;
    }
    if (fileQueue.length === 0) {
      setSnackbar({ open: true, message: 'Upload queue is empty', severity: 'warning' });
      return;
    }

    setUploading(true);
    setOverallProgress(0);

    const pendingItems = fileQueue.filter(item => item.status === 'pending');
    let completedCount = fileQueue.filter(item => item.status === 'success').length;
    const totalPending = pendingItems.length;

    for (let i = 0; i < pendingItems.length; i++) {
      const item = pendingItems[i];
      
      // Update item status to 'uploading'
      setFileQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'uploading' } : q));

      const formData = new FormData();
      formData.append('photos', item.file);
      formData.append('eventId', selectedEventId);
      formData.append('applyWatermark', applyWatermark);
      formData.append('watermarkText', watermarkText);

      try {
        await uploadPhotos(formData, (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setFileQueue(prev => prev.map(q => q.id === item.id ? { ...q, progress: percentCompleted } : q));
        });

        // Set item status to 'success'
        setFileQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'success', progress: 100 } : q));
        completedCount++;
        setOverallProgress(Math.round((completedCount / fileQueue.length) * 100));

      } catch (err) {
        console.error(`Upload failed for ${item.name}:`, err);
        setFileQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'error' } : q));
      }
    }

    setUploading(false);

    // Calculate final status
    const failedItems = fileQueue.filter(item => item.status === 'error').length;
    if (failedItems === 0) {
      setSnackbar({ open: true, message: 'All photos uploaded successfully!', severity: 'success' });
      triggerConfetti();
    } else {
      setSnackbar({ open: true, message: `Upload completed. ${failedItems} file(s) failed.`, severity: 'warning' });
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Upload Photos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Upload event photos. Thumbnails are generated, watermark settings are integrated, and file resizing is handled.
        </Typography>
      </Box>

      {loadingEvents ? (
        <CircularProgress />
      ) : events.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">Please create an event before uploading photos.</Typography>
        </Card>
      ) : (
        <Grid container spacing={4}>
          {/* Settings and Drop Area */}
          <Grid item xs={12} md={7}>
            <Card sx={{ mb: 3 }}>
              <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <Typography variant="h6" fontWeight={700}>Upload Setup</Typography>

                <FormControl fullWidth>
                  <InputLabel id="event-select-label">Select Target Event</InputLabel>
                  <Select
                    labelId="event-select-label"
                    value={selectedEventId}
                    label="Select Target Event"
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    disabled={uploading}
                  >
                    {events.map((e) => (
                      <MenuItem key={e._id} value={e._id}>
                        {e.eventName} ({e.eventLocation})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, bgcolor: 'background.default' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={applyWatermark}
                        onChange={(e) => setApplyWatermark(e.target.checked)}
                        disabled={uploading}
                      />
                    }
                    label="Apply Protective Watermark to Previews"
                  />
                  {applyWatermark && (
                    <TextField
                      label="Watermark Text"
                      variant="outlined"
                      size="small"
                      fullWidth
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      disabled={uploading}
                      sx={{ mt: 2 }}
                    />
                  )}
                </Box>
              </CardContent>
            </Card>

            {/* Drag & Drop Area */}
            <Box
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current.click()}
              sx={{
                border: '2px dashed',
                borderColor: uploading ? 'action.disabled' : 'primary.main',
                borderRadius: 4,
                p: 6,
                textAlign: 'center',
                cursor: uploading ? 'not-allowed' : 'pointer',
                bgcolor: 'background.paper',
                transition: 'background-color 0.2s ease',
                '&:hover': {
                  bgcolor: uploading ? 'background.paper' : 'action.hover'
                }
              }}
            >
              <input
                type="file"
                multiple
                accept="image/*"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileSelect}
                disabled={uploading}
              />
              <UploadIcon sx={{ fontSize: 50, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Drag & Drop Images Here
              </Typography>
              <Typography variant="body2" color="text.secondary">
                or click to browse from files (JPG, PNG, WEBP. Max 20MB per file)
              </Typography>
            </Box>
          </Grid>

          {/* Queue & Progress */}
          <Grid item xs={12} md={5}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '600px' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" fontWeight={700}>
                    Upload Queue ({fileQueue.length} files)
                  </Typography>
                  {fileQueue.length > 0 && (
                    <Button color="error" size="small" onClick={clearQueue} disabled={uploading}>
                      Clear
                    </Button>
                  )}
                </Box>

                {fileQueue.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">Overall Status</Typography>
                      <Typography variant="caption" fontWeight={700}>{overallProgress}%</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={overallProgress} sx={{ height: 6, borderRadius: 3 }} />
                  </Box>
                )}

                {/* Queue List */}
                <Box sx={{ flexGrow: 1, overflowY: 'auto', mb: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.default', minHeight: '200px' }}>
                  {fileQueue.length === 0 ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', p: 4, color: 'text.secondary' }}>
                      <PhotoCamera sx={{ fontSize: 40, mb: 1, color: 'action.disabled' }} />
                      <Typography variant="body2">No files queued for uploading</Typography>
                    </Box>
                  ) : (
                    <List dense>
                      {fileQueue.map((item) => (
                        <ListItem
                          key={item.id}
                          secondaryAction={
                            <IconButton
                              edge="end"
                              aria-label="delete"
                              onClick={() => removeFileFromQueue(item.id)}
                              disabled={uploading}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          }
                          sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
                        >
                          <Box
                            component="img"
                            src={item.previewUrl}
                            alt="preview"
                            sx={{ width: 40, height: 40, borderRadius: 1, objectFit: 'cover', mr: 2 }}
                          />
                          <ListItemText
                            primary={item.name}
                            primaryTypographyProps={{ noWrap: true, variant: 'subtitle2', fontWeight: 600, sx: { maxWidth: '180px' } }}
                            secondary={
                              item.status === 'uploading' ? (
                                <Box sx={{ width: '100%', mt: 0.5 }}>
                                  <LinearProgress variant="determinate" value={item.progress} sx={{ height: 4, borderRadius: 2 }} />
                                </Box>
                              ) : item.status === 'success' ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'success.main' }}>
                                  <CheckCircle sx={{ fontSize: 14 }} />
                                  <Typography variant="caption">Uploaded</Typography>
                                </Box>
                              ) : item.status === 'error' ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'error.main' }}>
                                  <ErrorIcon sx={{ fontSize: 14 }} />
                                  <Typography variant="caption">Failed</Typography>
                                </Box>
                              ) : (
                                <Typography variant="caption" color="text.secondary">{item.size}</Typography>
                              )
                            }
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Box>

                <Button
                  variant="contained"
                  fullWidth
                  disabled={uploading || fileQueue.length === 0}
                  onClick={handleStartUpload}
                  startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
                  sx={{ mt: 'auto', py: 1.5, fontWeight: 700 }}
                >
                  {uploading ? `Uploading Queue...` : 'Start Uploading Photos'}
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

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

export default UploadStudio;
