import React from 'react';
import { Container, Box, Typography, Button, useTheme } from '@mui/material';
import { SentimentVeryDissatisfied, Home as HomeIcon } from '@mui/icons-material';
import { Link } from 'react-router-dom';

const NotFound = () => {
  const theme = useTheme();

  return (
    <Container maxWidth="md">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '70vh',
          textAlign: 'center',
          gap: 2
        }}
      >
        <SentimentVeryDissatisfied
          sx={{
            fontSize: 100,
            color: 'text.secondary',
            filter: `drop-shadow(0 0 10px rgba(0,0,0,0.1))`
          }}
        />
        <Typography variant="h1" fontWeight={900} color="primary" sx={{ fontSize: { xs: '5rem', md: '7rem' }, lineHeight: 1 }}>
          404
        </Typography>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Oops! Page Not Found
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 500, mb: 4 }}>
          The gallery you are looking for might have been deleted, had its name changed, or has expired. Please verify your URL or QR code link.
        </Typography>
        <Button
          component={Link}
          to="/"
          variant="contained"
          size="large"
          startIcon={<HomeIcon />}
          sx={{
            px: 4,
            py: 1.5,
            fontWeight: 700,
            borderRadius: 3,
            background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            color: 'white',
            '&:hover': {
              background: `linear-gradient(45deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
            }
          }}
        >
          Return to Portal Home
        </Button>
      </Box>
    </Container>
  );
};

export default NotFound;
