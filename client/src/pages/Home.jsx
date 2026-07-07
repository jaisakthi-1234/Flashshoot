import React, { useState } from 'react';
import { Container, Box, Typography, TextField, Button, Card, CardContent, Grid, useTheme, Alert } from '@mui/material';
import { CameraAlt, ArrowForward, LockOpen } from '@mui/icons-material';
import { useNavigate, Link } from 'react-router-dom';

const Home = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!slug.trim()) {
      setError('Please enter a valid event code or slug');
      return;
    }
    // Clean up input (e.g. if they copy-pasted a full URL)
    let cleanSlug = slug.trim();
    if (cleanSlug.includes('/event/')) {
      cleanSlug = cleanSlug.split('/event/')[1].split('?')[0];
    }
    navigate(`/event/${cleanSlug}`);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Hero Section */}
      <Box sx={{ textAlign: 'center', mb: 8, mt: 4 }}>
        <CameraAlt sx={{ fontSize: 80, color: 'primary.main', mb: 2, filter: `drop-shadow(0 0 15px ${theme.palette.primary.main}44)` }} />
        <Typography
          variant="h2"
          fontWeight={900}
          gutterBottom
          sx={{
            background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-1.5px',
            fontSize: { xs: '2.5rem', sm: '4rem' }
          }}
        >
          Event Photography Portal
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ maxWidth: '600px', mx: 'auto', mt: 2, fontWeight: 400 }}>
          High-quality visual memories from weddings, birthdays, and corporate events. Scan your QR code or enter your event slug below to access your custom gallery.
        </Typography>
      </Box>

      {/* Code Input Card */}
      <Card sx={{ maxWidth: 500, width: '100%', mb: 6, backdropFilter: 'blur(10px)', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom sx={{ mb: 1 }}>
            Access Your Gallery
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Enter the unique event slug or copy-paste the URL provided by the photographer to view and download photos.
          </Typography>

          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Event Slug / URL"
                placeholder="e.g. john-doe-wedding"
                variant="outlined"
                fullWidth
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setError('');
                }}
                error={!!error}
                helperText={error}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                endIcon={<ArrowForward />}
                fullWidth
                sx={{
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  color: 'white',
                  py: 1.5,
                  fontWeight: 700,
                  '&:hover': {
                    background: `linear-gradient(45deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
                  }
                }}
              >
                Open Gallery
              </Button>
            </Box>
          </form>
        </CardContent>
      </Card>

      {/* Info Sections */}
      <Grid container spacing={4} sx={{ maxWidth: 900, mb: 8 }}>
        <Grid item xs={12} sm={4}>
          <Box sx={{ textAlign: 'center', p: 2 }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Instant QR Scans
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Guests scan printed QR codes at the venue to open their custom mobile galleries instantly.
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Box sx={{ textAlign: 'center', p: 2 }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              High-Quality Downloads
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Download individual photos in high resolution or grab the entire event as a ZIP file.
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Box sx={{ textAlign: 'center', p: 2 }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              No Registration Required
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Public users enjoy friction-free sharing. Access galleries and view files immediately.
            </Typography>
          </Box>
        </Grid>
      </Grid>

      {/* Admin Quick-Access */}
      <Box sx={{ mt: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
        <LockOpen sx={{ fontSize: 16, color: 'text.secondary' }} />
        <Link to="/login" style={{ textDecoration: 'none' }}>
          <Typography variant="body2" color="text.secondary" sx={{ '&:hover': { color: 'primary.main', textDecoration: 'underline' } }}>
            Photographer Admin Access
          </Typography>
        </Link>
      </Box>
    </Container>
  );
};

export default Home;
