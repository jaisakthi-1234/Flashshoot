import React, { useState, useEffect, useRef } from 'react';
import {
  Container,
  Box,
  Typography,
  Grid,
  TextField,
  Button,
  IconButton,
  Switch,
  FormControlLabel,
  Card,
  CardMedia,
  CardContent,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Snackbar,
  Alert,
  Tooltip,
  Paper,
  Backdrop,
  useTheme,
  useMediaQuery
} from '@mui/material';
import Masonry from '@mui/lab/Masonry';
import {
  Search as SearchIcon,
  GetApp as DownloadIcon,
  Share as ShareIcon,
  ContentCopy as CopyIcon,
  Close as CloseIcon,
  ArrowBackIos,
  ArrowForwardIos,
  ZoomIn,
  ZoomOut,
  Fullscreen,
  FullscreenExit,
  LocationOn,
  CalendarToday,
  WhatsApp,
  Facebook,
  Twitter,
  MailOutlined
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getEventDetailsBySlug,
  getPhotos,
  getSinglePhotoDownloadUrl,
  getZipPhotosDownloadUrl
} from '../services/api';

const EventGallery = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { slug } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);

  // Search & Pagination States
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPhotos, setTotalPhotos] = useState(0);

  // Watermark Options
  const [visualWatermark, setVisualWatermark] = useState(true);

  // ZIP Download State
  const [zipping, setZipping] = useState(false);

  // Lightbox State
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Share Dialog State
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedPhotoForShare, setSelectedPhotoForShare] = useState(null);

  // Snackbar notifications
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Infinite Scroll Trigger
  const loaderRef = useRef(null);

  // Fetch Event Details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await getEventDetailsBySlug(slug);
        setEvent(response.data.data);
      } catch (err) {
        console.error(err);
        if (err.response?.status === 410) {
          setExpired(true);
          setEvent(err.response.data.data);
        } else {
          setError('Event gallery not found. Check the URL slug.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [slug]);

  // Fetch Photos based on Event ID, Page, and Search
  const fetchEventPhotos = async (pageNumber, searchVal, isAppend = false) => {
    if (!event?._id) return;
    try {
      setLoadingPhotos(true);
      const response = await getPhotos(event._id, pageNumber, 24, searchVal);
      const { data, pagination } = response.data;
      
      if (isAppend) {
        setPhotos(prev => [...prev, ...data]);
      } else {
        setPhotos(data);
      }
      setTotalPages(pagination.pages);
      setTotalPhotos(pagination.total);
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: 'Failed to load images', severity: 'error' });
    } finally {
      setLoadingPhotos(false);
    }
  };

  // Initial photos load when event details are fetched
  useEffect(() => {
    if (event?._id) {
      fetchEventPhotos(1, search, false);
      setPage(1);
    }
  }, [event?._id]);

  // Handle Search Input Change
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    fetchEventPhotos(1, val, false);
  };

  // Infinite scroll observer setup
  useEffect(() => {
    if (!loaderRef.current || page >= totalPages || loadingPhotos) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !loadingPhotos) {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchEventPhotos(nextPage, search, true);
      }
    }, { threshold: 1.0 });

    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [page, totalPages, loadingPhotos, event?._id]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setSnackbar({ open: true, message: 'Gallery link copied to clipboard!', severity: 'success' });
  };

  const handleShareClick = (photo = null) => {
    setSelectedPhotoForShare(photo);
    setShareOpen(true);
  };

  const getShareUrl = () => {
    if (selectedPhotoForShare) {
      return `${window.location.origin}${selectedPhotoForShare.imageUrl}`;
    }
    return window.location.href;
  };

  const handleDownloadAllZip = () => {
    if (!event?._id) return;
    setZipping(true);
    setSnackbar({ open: true, message: 'Packaging high-quality ZIP file. Download will begin shortly.', severity: 'info' });
    
    // Redirect window to zip download endpoint
    window.location.href = getZipPhotosDownloadUrl(event._id);
    
    setTimeout(() => {
      setZipping(false);
    }, 5000);
  };

  // Lightbox Handlers
  const openLightbox = (index) => {
    setLightboxIndex(index);
    setZoomLevel(1);
    setIsFullscreen(false);
  };

  const closeLightbox = () => {
    setLightboxIndex(-1);
    setZoomLevel(1);
    setIsFullscreen(false);
  };

  const navigateLightbox = (direction) => {
    setZoomLevel(1);
    let nextIndex = lightboxIndex + direction;
    if (nextIndex < 0) nextIndex = photos.length - 1;
    if (nextIndex >= photos.length) nextIndex = 0;
    setLightboxIndex(nextIndex);
  };

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxIndex === -1) return;
      if (e.key === 'ArrowRight') navigateLightbox(1);
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'Escape') closeLightbox();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, photos]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setIsFullscreen(!isFullscreen);
  };

  // Force clean fullscreen exit state if escaping
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (expired) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <Typography variant="h3" fontWeight={900} color="error" gutterBottom>
          Gallery Expired
        </Typography>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
          {event?.eventName}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          This event photography gallery was set to expire after its configurable availability window. Contact your photographer to request renewal or access.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')}>
          Return Home
        </Button>
      </Container>
    );
  }

  if (error || !event) {
    return (
      <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 4 }}>{error || 'Event gallery is not available.'}</Alert>
        <Button variant="contained" onClick={() => navigate('/')}>
          Back to Home
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ position: 'relative' }}>
      {/* Event Header Card */}
      <Card
        sx={{
          mb: 4,
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          border: '1px solid',
          borderColor: 'divider',
          background: `linear-gradient(135deg, ${theme.palette.background.paper} 0%, ${theme.palette.background.default} 100%)`
        }}
      >
        <CardContent sx={{ p: { xs: 3, md: 5 } }}>
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={8}>
              <Typography variant="h3" fontWeight={900} gutterBottom sx={{ letterSpacing: '-1px', fontSize: { xs: '2rem', md: '3rem' } }}>
                {event.eventName}
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 700 }}>
                {event.description || 'Welcome to your custom digital event gallery. Browse, share, and download photos.'}
              </Typography>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LocationOn sx={{ color: 'primary.main' }} />
                  <Typography variant="subtitle2" fontWeight={600}>{event.eventLocation}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CalendarToday sx={{ color: 'primary.main' }} />
                  <Typography variant="subtitle2" fontWeight={600}>
                    {new Date(event.eventDate).toLocaleDateString(undefined, { dateStyle: 'long' })}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<DownloadIcon />}
                  disabled={photos.length === 0 || zipping}
                  onClick={handleDownloadAllZip}
                  sx={{ fontWeight: 700 }}
                >
                  {zipping ? 'Compressing ZIP...' : 'Download All (ZIP)'}
                </Button>
                <Button variant="outlined" startIcon={<ShareIcon />} onClick={() => handleShareClick(null)}>
                  Share Gallery
                </Button>
                <Button variant="outlined" startIcon={<CopyIcon />} onClick={handleCopyLink}>
                  Copy Link
                </Button>
              </Box>
            </Grid>

            {/* Quick QR code side preview */}
            <Grid item xs={12} md={4} sx={{ display: 'flex', justifyContent: { xs: 'center', md: 'flex-end' } }}>
              <Box
                sx={{
                  p: 1.5,
                  bgcolor: 'white',
                  borderRadius: 3,
                  boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1
                }}
              >
                <Box
                  component="img"
                  src={event.qrCode}
                  alt="QR Code"
                  sx={{ width: 140, height: 140 }}
                />
                <Typography variant="caption" color="grey.800" fontWeight={700}>
                  Scan to Share Gallery
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Toolbar / Filters */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: { xs: '100%', sm: 'auto' } }}>
          <TextField
            placeholder="Search by photo name..."
            variant="outlined"
            size="small"
            value={search}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />
            }}
            sx={{ minWidth: 260, bgcolor: 'background.paper', borderRadius: 2 }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
            {totalPhotos} photos found
          </Typography>
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={visualWatermark}
              onChange={(e) => setVisualWatermark(e.target.checked)}
              color="primary"
            />
          }
          label="Visual Protection (Grid Watermark Overlay)"
          sx={{ color: 'text.secondary', ml: 'auto' }}
        />
      </Box>

      {/* Photos Masonry Grid */}
      {photos.length === 0 ? (
        <Paper sx={{ p: 8, textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
          <Typography color="text.secondary">No photos have been uploaded or matched your query.</Typography>
        </Paper>
      ) : (
        <Box>
          <Masonry columns={{ xs: 1, sm: 2, md: 3, lg: 4 }} spacing={2}>
            {photos.map((photo, index) => (
              <Card
                key={photo._id}
                onClick={() => openLightbox(index)}
                sx={{
                  position: 'relative',
                  cursor: 'pointer',
                  borderRadius: 3,
                  overflow: 'hidden',
                  '&:hover .grid-photo-actions': { opacity: 1 }
                }}
              >
                <Box sx={{ position: 'relative' }}>
                  <CardMedia
                    component="img"
                    image={`${(import.meta.env.VITE_API_URL || 'https://flashshoot.onrender.com').replace(/\/$/, '')}${photo.thumbnailUrl}`}
                    alt={photo.originalName}
                    sx={{ width: '100%', display: 'block', transition: 'transform 0.3s ease', '&:hover': { transform: 'scale(1.03)' } }}
                  />
                  
                  {/* Realtime visual watermark overlay simulation */}
                  {visualWatermark && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                        zIndex: 1
                      }}
                    >
                      <Typography
                        variant="caption"
                        fontWeight={900}
                        sx={{
                          fontSize: '1rem',
                          color: 'rgba(255,255,255,0.25)',
                          transform: 'rotate(-30deg)',
                          border: '2px solid rgba(255,255,255,0.15)',
                          p: 0.5,
                          borderRadius: 1,
                          textTransform: 'uppercase',
                          letterSpacing: 2
                        }}
                      >
                        Protected View
                      </Typography>
                    </Box>
                  )}

                  {/* Actions Drawer Overlay */}
                  <Box
                    className="grid-photo-actions"
                    sx={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      p: 1.5,
                      background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      opacity: 0,
                      transition: 'opacity 0.2s ease-in-out',
                      zIndex: 2
                    }}
                    onClick={(e) => e.stopPropagation()} // Prevent opening lightbox when clicking buttons
                  >
                    <Typography variant="caption" sx={{ color: 'white', fontWeight: 600, noWrap: true, maxWidth: '60%' }}>
                      {photo.originalName}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton
                        size="small"
                        sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
                        onClick={() => handleShareClick(photo)}
                      >
                        <ShareIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        sx={{ color: 'white', bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}
                        href={getSinglePhotoDownloadUrl(photo._id, false)}
                        download
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                </Box>
              </Card>
            ))}
          </Masonry>

          {/* Loader Element for Infinite Scroll */}
          {page < totalPages && (
            <Box ref={loaderRef} sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          )}
        </Box>
      )}

      {/* Lightbox / Preview Backdrop Dialog */}
      <Backdrop
        open={lightboxIndex !== -1}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 2, color: '#fff', display: 'flex', flexDirection: 'column', bgcolor: 'rgba(5, 7, 13, 0.95)' }}
      >
        {lightboxIndex !== -1 && (
          <>
            {/* Top Toolbar */}
            <Box
              sx={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                p: 2,
                position: 'absolute',
                top: 0,
                left: 0,
                zIndex: 3,
                background: 'linear-gradient(rgba(0,0,0,0.6), transparent)'
              }}
            >
              <Typography variant="subtitle1" fontWeight={700} sx={{ display: { xs: 'none', sm: 'block' } }}>
                {photos[lightboxIndex].originalName} ({lightboxIndex + 1} / {photos.length})
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                <IconButton color="inherit" onClick={() => setZoomLevel(z => Math.max(z - 0.25, 0.5))}>
                  <ZoomOut />
                </IconButton>
                <IconButton color="inherit" onClick={() => setZoomLevel(z => Math.min(z + 0.25, 3))}>
                  <ZoomIn />
                </IconButton>
                <IconButton color="inherit" onClick={toggleFullscreen}>
                  {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
                </IconButton>
                <IconButton color="inherit" onClick={() => handleShareClick(photos[lightboxIndex])}>
                  <ShareIcon />
                </IconButton>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<DownloadIcon />}
                  href={getSinglePhotoDownloadUrl(photos[lightboxIndex]._id, false)}
                  download
                  sx={{ fontWeight: 700 }}
                >
                  Download Original
                </Button>
                <IconButton color="inherit" onClick={closeLightbox} sx={{ ml: 1 }}>
                  <CloseIcon />
                </IconButton>
              </Box>
            </Box>

            {/* Left Navigate Arrow */}
            <IconButton
              color="inherit"
              onClick={() => navigateLightbox(-1)}
              sx={{ position: 'absolute', left: 16, zIndex: 3, bgcolor: 'rgba(255,255,255,0.05)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}
            >
              <ArrowBackIos sx={{ ml: 0.5 }} />
            </IconButton>

            {/* Main Lightbox Content Area */}
            <Box
              sx={{
                flexGrow: 1,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                p: 4,
                overflow: 'hidden',
                width: '100%',
                height: '100%'
              }}
              onClick={closeLightbox}
            >
              <Box
                component="img"
                src={`${(import.meta.env.VITE_API_URL || 'https://flashshoot.onrender.com').replace(/\/$/, '')}${photos[lightboxIndex].imageUrl}`}
                alt={photos[lightboxIndex].originalName}
                onClick={(e) => e.stopPropagation()} // Prevent closing lightbox when clicking image
                sx={{
                  maxWidth: '90%',
                  maxHeight: '80vh',
                  objectFit: 'contain',
                  borderRadius: 2,
                  boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
                  transform: `scale(${zoomLevel})`,
                  transition: 'transform 0.1s ease',
                  userSelect: 'none',
                  pointerEvents: 'auto'
                }}
              />
            </Box>

            {/* Right Navigate Arrow */}
            <IconButton
              color="inherit"
              onClick={() => navigateLightbox(1)}
              sx={{ position: 'absolute', right: 16, zIndex: 3, bgcolor: 'rgba(255,255,255,0.05)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}
            >
              <ArrowForwardIos />
            </IconButton>
          </>
        )}
      </Backdrop>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onClose={() => setShareOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={800}>Share {selectedPhotoForShare ? 'Photo' : 'Gallery'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Typography variant="body2" color="text.secondary">
            Share this link with your friends and family or send it across social channels directly:
          </Typography>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              variant="outlined"
              size="small"
              fullWidth
              value={getShareUrl()}
              InputProps={{ readOnly: true }}
            />
            <Button
              variant="contained"
              onClick={() => {
                navigator.clipboard.writeText(getShareUrl());
                setSnackbar({ open: true, message: 'Link copied!', severity: 'success' });
              }}
            >
              Copy
            </Button>
          </Box>

          <Divider />

          {/* Social Icons grid */}
          <Box sx={{ display: 'flex', justifyContent: 'space-around', py: 1 }}>
            <Tooltip title="Share on WhatsApp">
              <IconButton
                sx={{ color: '#25D366', bgcolor: 'rgba(37,211,102,0.1)', p: 1.5 }}
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(getShareUrl())}`}
                target="_blank"
              >
                <WhatsApp />
              </IconButton>
            </Tooltip>

            <Tooltip title="Share on Facebook">
              <IconButton
                sx={{ color: '#1877F2', bgcolor: 'rgba(24,119,242,0.1)', p: 1.5 }}
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getShareUrl())}`}
                target="_blank"
              >
                <Facebook />
              </IconButton>
            </Tooltip>

            <Tooltip title="Share on Twitter">
              <IconButton
                sx={{ color: '#1DA1F2', bgcolor: 'rgba(29,161,242,0.1)', p: 1.5 }}
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(getShareUrl())}`}
                target="_blank"
              >
                <Twitter />
              </IconButton>
            </Tooltip>

            <Tooltip title="Share by Email">
              <IconButton
                sx={{ color: '#ea4335', bgcolor: 'rgba(234,67,53,0.1)', p: 1.5 }}
                href={`mailto:?subject=Event Photos&body=${encodeURIComponent(getShareUrl())}`}
              >
                <MailOutlined />
              </IconButton>
            </Tooltip>
          </Box>
        </DialogContent>
        <DialogActions sx={{ pb: 3, pr: 3 }}>
          <Button onClick={() => setShareOpen(false)} color="inherit">Close</Button>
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
    </Container>
  );
};

export default EventGallery;
