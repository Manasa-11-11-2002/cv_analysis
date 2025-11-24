import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Upload as UploadIcon } from '@mui/icons-material';
import axios from 'axios';

const ProcessDocument = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post('http://localhost:8000/api/v1/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('File uploaded successfully!');
      setFile(null);
      fetchUploadedFiles();
    } catch (error) {
      setError(error.response?.data?.detail || 'Error uploading file');
    } finally {
      setLoading(false);
    }
  };

  const fetchUploadedFiles = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/v1/resumes/files');
      setUploadedFiles(response.data);
    } catch (error) {
      console.error('Error fetching files', error);
    }
  };

  React.useEffect(() => {
    fetchUploadedFiles();
  }, []);

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="h4" gutterBottom>
        Process Document
      </Typography>

      <Paper sx={{ p: 3, width: '100%', maxWidth: '800px', mx: 'auto' }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <input type="file" onChange={handleFileChange} accept=".pdf,.doc,.docx" />
          <Button
            type="submit"
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <UploadIcon />}
            disabled={loading || !file}
            sx={{ mt: 2 }}
          >
            {loading ? 'Uploading...' : 'Upload File'}
          </Button>
        </Box>

        <Typography variant="h6" sx={{ mt: 3 }}>Uploaded Files:</Typography>
        <ul>
          {uploadedFiles.map((file, index) => (
            <li key={index}>{file}</li>
          ))}
        </ul>
      </Paper>
    </Box>
  );
};

export default ProcessDocument;
