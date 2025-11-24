import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  Button,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
  TextField,
  InputAdornment,
  Tooltip, Dialog, DialogActions, DialogTitle, DialogContent,
  Chip,
  Stack
} from "@mui/material";
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Search as SearchIcon } from "@mui/icons-material";
import IconButton from '@mui/material/IconButton';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import axios from "axios";
import Checkbox from '@mui/material/Checkbox';
import Screening from "./screening";

const ResumeList = ({ open }) => {
  const [resumes, setResumes] = useState([]);
  const [selectedResumes, setSelectedResumes] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [experienceData, setExperienceData] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [DialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const response = await axios.get("http://localhost:8000/api/v1/resumes");
        setResumes(response.data || []);
      } catch (error) {
        console.error("Error fetching resumes:", error);
        setResumes([]);
      } finally {
        setLoading(false);
      }
    };

    const fetchExperience = async () => {
      try {
        const response = await axios.get("http://localhost:8000/api/v1/experience");
        const experienceMap = {};
        response.data.experiences.forEach((exp, index) => {
          experienceMap[index] = exp.months;
        });
        setExperienceData(experienceMap);
      } catch (error) {
        console.error("Error fetching experience:", error);
      }
    };

    fetchResumes();
    fetchExperience();
  }, []);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
    setPage(0);
  };

  const handleSkillClick = (skill) => {
    setSelectedSkills(prev => {
      if (prev.includes(skill)) {
        return prev.filter(s => s !== skill);
      } else {
        return [...prev, skill];
      }
    });
    setPage(0);
  };

  const clearAllFilters = () => {
    setSearchTerm("");
    setSelectedSkills([]);
  };
  
  const handleCheckboxChange = (resume) => {
    setSelectedResumes((prevSelected) =>
      prevSelected.some((r) => r.id === resume.id)
        ? prevSelected.filter((r) => r.id !== resume.id)
        : [...prevSelected, resume]
    );
  };

  const handleScreenResumes = () => {
    if (selectedResumes.length === 0) {
      setDialogOpen(true);
      return;
    }
    setModalOpen(true);
  };

  const filteredResumes = resumes.filter((resume) => {
    let matchesSearchTerm = true;
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      matchesSearchTerm = 
        resume.user.toLowerCase().includes(lowerSearchTerm) || 
        (Array.isArray(JSON.parse(resume.skills)) && 
         JSON.parse(resume.skills).some(skill => 
           skill.toLowerCase().includes(lowerSearchTerm)
         ));
    }

    let matchesSelectedSkills = true;
    if (selectedSkills.length > 0) {
      try {
        const resumeSkills = JSON.parse(resume.skills);
        matchesSelectedSkills = selectedSkills.every(skill => 
          resumeSkills.includes(skill)
        );
      } catch (e) {
        matchesSelectedSkills = false;
      }
    }

    return matchesSearchTerm && matchesSelectedSkills;
  });

  const handleViewPdf = (pdfData) => {
    const newWindow = window.open();
    newWindow.document.write(`
      <html>
        <head>
          <title>PDF Viewer</title>
          <style>
            body { margin: 0; }
            iframe { width: 100%; height: 100vh; border: none; }
          </style>
        </head>
        <body>
          <iframe src="${pdfData}"></iframe>
        </body>
      </html>
    `);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Resume List</Typography>
        <div>
          {selectedResumes.length > 0 && (
            <span style={{ marginRight: '16px', fontSize: '14px', color: 'rgba(0, 0, 0, 0.6)' }}>
              Selected: {selectedResumes.length}
            </span>
          )}
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleScreenResumes}
            sx={{ minWidth: 120 }}
          >
            Screening
          </Button>
        </div>
      </Box>

      {/* Search and Filter Section */}
      <Box sx={{ mb: 2 }}>
        <TextField
          size="small"
          fullWidth
          variant="outlined"
          placeholder="Search by name or skill"
          value={searchTerm}
          onChange={handleSearch}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
            endAdornment: (searchTerm || selectedSkills.length > 0) && (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  onClick={clearAllFilters}
                >
                  <CancelRoundedIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            )
          }}
        />
      </Box>

      {/* Selected Skills Display */}
      {selectedSkills.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Selected Skills:</Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            {selectedSkills.map((skill, index) => (
              <Chip
                key={index}
                label={skill}
                onDelete={() => handleSkillClick(skill)}
                color="primary"
                variant="outlined"
              />
            ))}
          </Stack>
        </Box>
      )}

      {/* Resume Table */}
      <Box sx={{ width: "100%", overflowX: "auto" }}>
        <TableContainer
          component={Paper}
          sx={{
            overflowY: "auto",
            maxHeight: open ? "360px" : "360px",
            scrollbarWidth: "thin",
            borderRadius: 2,
            boxShadow: 3,
            transition: "max-height 0.3s ease-in-out",
          }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow style={{ height: 35 }}>
                <TableCell width="5%" sx={{ padding: "5px", textAlign: "center" }}></TableCell>
                <TableCell width="5%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "center", fontSize: "13px" }}>
                  Id
                </TableCell>
                <TableCell width="20%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "left", fontSize: "13px" }}>
                  Name
                </TableCell>
                <TableCell width="10%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "left", fontSize: "13px" }}>
                  Phone
                </TableCell>
                <TableCell width="15%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "left", fontSize: "13px" }}>
                  Email
                </TableCell>
                <TableCell width="35%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "left", fontSize: "13px" }}>
                  Skills
                </TableCell>
                <TableCell width="10%" sx={{ padding: "5px", fontWeight: "bold", color: "#7C0A00", textAlign: "center", fontSize: "13px" }}>
                  Exp (months)
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">Loading...</TableCell>
                </TableRow>
              ) : filteredResumes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    {searchTerm || selectedSkills.length > 0 
                      ? "No matching resumes found" 
                      : "No resumes found"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredResumes
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((resume, index) => (
                    <TableRow key={index} style={{ height: 35 }}>
                      <TableCell width="5%" sx={{ padding: "0px", textAlign: "center", verticalAlign: "top" }}>
                        <Checkbox
                          checked={selectedResumes.some((r) => r.id === resume.id)}
                          onChange={() => handleCheckboxChange(resume)}
                        />
                      </TableCell>
                      <TableCell width="5%" sx={{ padding: "5px", textAlign: "center", verticalAlign: "top" }}>
                        {index + 1}
                      </TableCell>
                      <Tooltip title={resume.user}>
                        <TableCell width="20%" sx={{ padding: "5px", textAlign: "left", verticalAlign: "top" }}>
                          {resume.user}
                        </TableCell>
                      </Tooltip>
                      <Tooltip title={resume.phone_number}>
                        <TableCell width="10%" sx={{ padding: "5px", textAlign: "left", verticalAlign: "top" }}>
                          {resume.phone_number}
                        </TableCell>
                      </Tooltip>
                      <Tooltip title={resume.email}>
                        <TableCell width="15%" sx={{ padding: "5px", textAlign: "left", verticalAlign: "top" }}>
                          {resume.email}
                        </TableCell>
                      </Tooltip>
                      {/* <TableCell width="35%" sx={{ padding: "5px", textAlign: "left", verticalAlign: "top" }}>
                        {Array.isArray(JSON.parse(resume.skills)) &&
                          JSON.parse(resume.skills).map((skill, skillIndex) => (
                            <Chip
                              key={skillIndex}
                              label={skill}
                              onClick={() => handleSkillClick(skill)}
                              sx={{
                                "& .MuiChip-label": { padding: "8px", fontSize: "12px" },
                                padding: "0px",
                                margin: "2px",
                                backgroundColor: selectedSkills.includes(skill)
                                  ? "#1976d2" 
                                  : "#f0f0f0",
                                color: selectedSkills.includes(skill)
                                  ? "#fff"
                                  : "#333",
                                height: "20px",
                                cursor: "pointer",
                                '&:hover': {
                                  backgroundColor: selectedSkills.includes(skill)
                                    ? "#1565c0"
                                    : "#e0e0e0"
                                }
                              }}
                            />
                          ))}
                      </TableCell> */}
                      <TableCell width="35%" sx={{ padding: "5px", textAlign: "left", verticalAlign: "top" }}>
  {(() => {
    let flatSkills = [];
    try {
      const parsedSkills = JSON.parse(resume.skills);
      if (Array.isArray(parsedSkills)) {
        flatSkills = parsedSkills;
      } else {
        flatSkills = Object.values(parsedSkills).flat();
      }
    } catch (e) {
      console.error("Failed to parse skills:", e);
    }

    return flatSkills.map((skill, skillIndex) => (
      <Chip
        key={skillIndex}
        label={skill}
        onClick={() => handleSkillClick(skill)}
        sx={{
          "& .MuiChip-label": { padding: "8px", fontSize: "12px" },
          padding: "0px",
          margin: "2px",
          backgroundColor: selectedSkills.includes(skill) ? "#1976d2" : "#f0f0f0",
          color: selectedSkills.includes(skill) ? "#fff" : "#333",
          height: "20px",
          cursor: "pointer",
          '&:hover': {
            backgroundColor: selectedSkills.includes(skill) ? "#1565c0" : "#e0e0e0"
          }
        }}
      />
    ));
  })()}
</TableCell>

                      <TableCell width="10%" sx={{ padding: "5px", textAlign: "center", verticalAlign: "top" }}>
                        {loading
                          ? "Loading..."
                          : experienceData[index] !== undefined
                          ? `${experienceData[index]} months`
                          : "No experience data"}
                      </TableCell>
                      <Tooltip title="View">
                        <TableCell width="5%" sx={{ padding: "5px", textAlign: "center", color: "gray", verticalAlign: "top" }}>
                          <VisibilityIcon
                            sx={{ cursor: "pointer", fontSize: "20px" }}
                            onClick={() => handleViewPdf(resume.file_data)}
                          />
                        </TableCell>
                      </Tooltip>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <TablePagination
        component="div"
        count={filteredResumes.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[5, 10, 25]}
      />

      <Screening 
        open={modalOpen} 
        onClose={() => setModalOpen(false)} 
        selectedResumes={selectedResumes} 
        setSelectedResumes={setSelectedResumes} 
      />

      <Dialog open={DialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle>Selection Required</DialogTitle>
        <DialogContent>
          <Typography>Please select at least one resume before screening.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} color="primary">
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ResumeList;