import React from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
} from '@mui/material';
import {
  Description as DescriptionIcon,
  Person as PersonIcon,
  Code as CodeIcon,
} from '@mui/icons-material';

const StatCard = ({ title, value, icon }) => (
  <Paper
    sx={{
      p: 3,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      height: '100%',
    }}
    elevation={2}
  >
    <Box sx={{ color: 'primary.main', mb: 2 }}>
      {icon}
    </Box>
    <Typography variant="h5" component="div" gutterBottom>
      {value}
    </Typography>
    <Typography color="text.secondary">
      {title}
    </Typography>
  </Paper>
);

const Dashboard = () => {
  // TODO: Replace with actual data from backend
  const stats = [
    {
      title: 'Total Resumes',
      value: '0',
      icon: <DescriptionIcon sx={{ fontSize: 40 }} />,
    },
    {
      title: 'Unique Skills',
      value: '0',
      icon: <CodeIcon sx={{ fontSize: 40 }} />,
    },
    {
      title: 'Total Users',
      value: '1',
      icon: <PersonIcon sx={{ fontSize: 40 }} />,
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      
      <Grid container spacing={3}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={4} key={index}>
            <StatCard {...stat} />
          </Grid>
        ))}
      </Grid>

      {/* TODO: Add charts and additional metrics here */}
    </Box>
  );
};

export default Dashboard;
