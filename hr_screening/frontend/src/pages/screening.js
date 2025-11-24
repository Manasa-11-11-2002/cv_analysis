import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Button,
  CircularProgress,
  TextField,
  MenuItem,
  Select
} from "@mui/material";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import axios from "axios";
// import DownloadIcon from '@mui/icons-material/Download';
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import Tooltip from "@mui/material/Tooltip";
 
 
const Screening = ({ open, onClose, selectedResumes }) => {
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [filteredResults, setFilteredResults] = useState([]);
  const [filter, setFilter] = useState("all");
 
  useEffect(() => {
    if (!open) {
      setJobDescription("");
      setResults([]);
      setFilteredResults([]);
      setFilter("all");
    }
  }, [open]);
 
  const handleScreening = async () => {
    setLoading(true);
    try {
      const resumesData = selectedResumes.map(resume => ({
        user: resume.user,
        ocr_data: resume.ocr_data
      }));
 
      const response = await axios.post(
        "http://localhost:8000/api/v1/resumes/match",
        { job_description: jobDescription, resumes: resumesData },
        { headers: { "Content-Type": "application/json" } }
      );
      console.log("API Response:", response.data.matches);
      setResults(response.data.matches);
      setFilteredResults(response.data.matches);
    } catch (error) {
      console.error("Error screening resumes:", error);
    } finally {
      setLoading(false);
    }
  };
 
  const getScoreBar = (experience, skills, qualifications, Roles, Overall) => {
    experience = Number(experience) || 0;
    skills = Number(skills) || 0;
    qualifications = Number(qualifications) || 0;
    Roles = Number(Roles) || 0;
    
    const total = experience + skills + qualifications + Roles;
    const scaleFactor = total > 0 ? (100 / total) : 1;
    return (
      <Box sx={{ display: "flex", width: `${Overall}%`, height: "20px", overflow: "hidden", backgroundColor: "#f0f0f0", borderRadius: "4px" }}>
        <Box sx={{ width: `${experience * scaleFactor}%`, backgroundColor: "#FFECB3", textAlign: "center", fontSize: "0.7rem" }}>{experience > 10 && `${experience.toFixed(1)}%`}</Box>
        <Box sx={{ width: `${skills * scaleFactor}%`, backgroundColor: "#E85385", textAlign: "center", fontSize: "0.7rem", color: "white" }}>{skills > 10 && `${skills.toFixed(1)}%`}</Box>
        <Box sx={{ width: `${qualifications * scaleFactor}%`, backgroundColor: "#6A1B9A", textAlign: "center", fontSize: "0.7rem", color: "white" }}>{qualifications > 10 && `${qualifications.toFixed(1)}%`}</Box>
        <Box sx={{ width: `${Roles * scaleFactor}%`, backgroundColor: "#00BCD4", textAlign: "center", fontSize: "0.7rem", color: "white" }}>{Roles > 10 && `${Roles.toFixed(1)}%`}</Box>

      </Box>
    );
  };
 
 
  const getQualificationStatus = (score) => {
    if (score >= 85) return { text: "Overqualified", color: "#6A1B9A" }; // Purple
    if (score >= 60) return { text: "Qualified", color: "#2E7D32" };     // Green
    return { text: "Underqualified", color: "#D32F2F" };                 // Red
  };
 
  const handleFilterChange = (event) => {
    setFilter(event.target.value);
    let filteredData = results;
 
    if (event.target.value === "qualified") {
      filteredData = results.filter(resume => resume.Overall_Score >= 60);
    } else if (event.target.value === "overqualified") {
      filteredData = results.filter(resume => resume.Overall_Score >= 85);
    } else if (event.target.value === "underqualified") {
      filteredData = results.filter(resume => resume.Overall_Score < 60);
    }
 
    setFilteredResults(filteredData);
  };
 
  const generatePdfPage = ({pageNumber,isFirstPage,pageResults, totalPages,recordsPerPage,filteredResults,jobDescription,filter
}) => {
    const container = document.createElement("div");
    container.style.width = "800px";
    container.style.padding = "20px";
    container.style.fontFamily = "'Roboto', sans-serif";
    container.style.visibility = "visible";
    container.style.position = "absolute";
    container.style.left = "-9999px";
    container.style.backgroundColor = "#FFFFFF";
 
    // Header - Clean version without pagination
const header = document.createElement("div");
header.style.display = "flex";
header.style.justifyContent = "space-between";
header.style.alignItems = "center";
header.style.marginBottom = "15px";
 
const title = document.createElement("h2");
title.textContent = `Resume Screening Results - ${filter}`;
title.style.color = "#1976d2";
title.style.margin = "0";
 
header.appendChild(title);
container.appendChild(header);
 
    // First Page Content
    if (isFirstPage) {
      // Job Description Section
      const jdSection = document.createElement("div");
      jdSection.style.marginBottom = "30px";
     
      const jdLabel = document.createElement("h3");
      jdLabel.textContent = "Job Description:";
      jdLabel.style.marginBottom = "10px";
     
      const jdContent = document.createElement("div");
      jdContent.textContent = jobDescription;
      jdContent.style.whiteSpace = "pre-wrap";
      jdContent.style.padding = "10px";
      jdContent.style.border = "1px solid #ddd";
      jdContent.style.borderRadius = "4px";
     
      jdSection.appendChild(jdLabel);
      jdSection.appendChild(jdContent);
      container.appendChild(jdSection);
     
      // Empty space where table would be
      const emptySpace = document.createElement("div");
      emptySpace.style.height = "400px";
      container.appendChild(emptySpace);
    }
    // Results Pages
    else {
      // Create table structure
      let tableHTML = `
        <div style="display: grid; grid-template-columns: 25% 50% 8% 17%;
                    border: 1px solid #ddd; border-radius: 4px; overflow: hidden;
                    margin-bottom: 15px;">
          <div style="padding: 8px; font-weight: bold; background-color: #f5f5f5;">Candidate</div>
          <div style="padding: 8px; font-weight: bold; background-color: #f5f5f5;">Metrics</div>
          <div style="padding: 8px; font-weight: bold; background-color: #f5f5f5; text-align: center;">Score</div>
          <div style="padding: 8px; font-weight: bold; background-color: #f5f5f5; text-align: center;">Verdict</div>
      `;
 
      // Add rows
      pageResults.forEach((result, index) => {
        const bgColor = index % 2 === 0 ? "#fff" : "#f9f9f9";
        const qualification = getQualificationStatus(result.Overall_Score);
 
         // Calculate total percentage for scaling
    const totalPercentage = result.Experience_Score + result.Skills_Score + result.Qualifications_Score + result.Roles_Score;
    const scaleFactor = totalPercentage > 0 ? (100 / totalPercentage) : 1;
        // In your results table generation code, update the metrics bar section:
        const metricsBarHTML = `
  <div style=" display: flex;height: 20px;border-radius: 4px;overflow: hidden; width: ${result.Overall_Score}%;
    justify-content: flex-start;  margin: 0;">
    <div style="width: ${result.Experience_Score * scaleFactor}%;background-color: #FFECB3;display: flex;
      align-items: center;justify-content: center;font-size: 10px; color: #000; ">
      ${result.Experience_Score > 5 ? `${result.Experience_Score.toFixed(1)}%` : ''}
    </div>
    <div style="width: ${result.Skills_Score * scaleFactor}%;background-color: #E85385;display: flex;align-items: center;
       justify-content: center;font-size: 10px; color: #fff;">
      ${result.Skills_Score > 5 ? `${result.Skills_Score.toFixed(1)}%` : ''}
    </div>
    <div style="width: ${result.Qualifications_Score * scaleFactor}%;background-color: #6A1B9A;display: flex;
       align-items: center;justify-content: center;font-size: 10px;color: #fff;">
      ${result.Qualifications_Score > 5 ? `${result.Qualifications_Score.toFixed(1)}%` : ''}
    </div>
    <div style=" width: ${result.Roles_Score * scaleFactor}%; background-color: #00BCD4 ;display: flex;align-items: center;
      justify-content: center;  font-size: 10px;color: #fff; ">
      ${result.Roles_Score > 5 ? `${result.Roles_Score.toFixed(1)}%` : ''}
    </div>
  </div>
`;       
    tableHTML += `
    <div style="padding: 8px; border-bottom: 1px solid #eee; background-color: ${bgColor}">
        ${result.user}
    </div>
    <div style="padding: 8px; border-bottom: 1px solid #eee; background-color: ${bgColor};
                display: flex; justify-content: flex-start;">
        ${metricsBarHTML}
    </div>
    <div style="padding: 8px; border-bottom: 1px solid #eee; background-color: ${bgColor};
                text-align: center; font-weight: bold;">
        ${result.Overall_Score.toFixed(1)}%
    </div>
    <div style="padding: 8px; border-bottom: 1px solid #eee; background-color: ${bgColor};
                text-align: center; font-weight: bold; color: ${qualification.color}">
        ${qualification.text}
    </div>
`;
});
      tableHTML += `</div>`;
      container.innerHTML += tableHTML;
 
      // Add legend
      container.innerHTML += `
        <div style="display: flex; justify-content: center; gap: 20px; margin: 15px 0;">
          <div style="display: flex; align-items: center;">
            <div style="width: 12px; height: 12px; background-color: #FFECB3; margin-right: 5px;"></div>
            Experience
          </div>
          <div style="display: flex; align-items: center;">
            <div style="width: 12px; height: 12px; background-color: #E85385; margin-right: 5px;"></div>
            Skills
          </div>
          <div style="display: flex; align-items: center;">
            <div style="width: 12px; height: 12px; background-color: #6A1B9A; margin-right: 5px;"></div>
            Qualifications
          </div>
          <div style="display: flex; align-items: center;">
            <div style="width: 12px; height: 12px; background-color: #00BCD4 ; margin-right: 5px;"></div>
            Roles
          </div>
        </div>
      `;
    }
 
   // Footer with clean pagination only
const footer = document.createElement("div");footer.style.display = "flex";footer.style.justifyContent = "space-between";
footer.style.marginTop = "15px";footer.style.paddingTop = "10px";footer.style.borderTop = "1px solid #eee";
footer.style.fontSize = "12px";footer.style.color = "#666";
 
const dateStamp = document.createElement("div");
dateStamp.textContent = `Generated: ${new Date().toLocaleString()}`;
 
const pageStamp = document.createElement("div");
pageStamp.textContent = `Page ${pageNumber} of ${totalPages}`;
 
footer.appendChild(dateStamp);footer.appendChild(pageStamp);container.appendChild(footer);
  return container;
};
 
  const handleDownloadPdf = async () => {
   
    if (filteredResults.length === 0) return;
 
    console.log("PDF Data Verification:", {
      jobDescription,
      filteredResults: JSON.parse(JSON.stringify(filteredResults))
    });
 
    // console.log("Debug - Current filteredResults:", filteredResults); // Debug log
 
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 190; // A4 width minus margins
    const recordsPerPage = 20;
    const totalPages = Math.ceil(filteredResults.length / recordsPerPage) + 1;
 
    try {
      // Generate first page (job description only)
      const firstPage = generatePdfPage({pageNumber: 1,isFirstPage: true,pageResults: [],totalPages,recordsPerPage,filteredResults,
        jobDescription,
        filter
    });
      document.body.appendChild(firstPage);
     
      // Add delay to ensure proper rendering
      await new Promise(resolve => setTimeout(resolve, 500));
     
      const firstCanvas = await html2canvas(firstPage, {
        scale: 2,
        logging: true, // Enable debugging
        useCORS: true, // Allow external resources
        backgroundColor: '#FFFFFF' // Ensure white background
      });
     
      pdf.addImage( firstCanvas,'PNG',10,10,pageWidth,
        firstCanvas.height * pageWidth / firstCanvas.width
      );
      document.body.removeChild(firstPage);
 
      // Generate results pages (20 records per page)
      for (let i = 0; i < filteredResults.length; i += recordsPerPage) {
        const pageResults = filteredResults.slice(i, i + recordsPerPage);
        const pageNum = (i / recordsPerPage) + 2; // Start from page 2
       
       
        pdf.addPage();
        const resultsPage = generatePdfPage({pageNumber: pageNum,isFirstPage: false,pageResults, totalPages,recordsPerPage,
            filteredResults,jobDescription, filter });  
              document.body.appendChild(resultsPage);
       
        // Add delay to ensure proper rendering
        await new Promise(resolve => setTimeout(resolve, 500));
       
        const canvas = await html2canvas(resultsPage, {
          scale: 2,
          logging: true,
          useCORS: true,
          backgroundColor: '#FFFFFF'
        });
       
        pdf.addImage(
          canvas,
          'PNG',
          10,
          10,
          pageWidth,
          canvas.height * pageWidth / canvas.width
        );
        document.body.removeChild(resultsPage);
      }
 
      pdf.save(`resume_screening_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (error) {
      console.error("Error generating PDF:", error);
      // Optionally show error to user
      alert("Failed to generate PDF. Please check console for details.");
    }
  };
  console.log("Current result being rendered:", {
    user: results.user,
    Experience_Score: results.Experience_Score,
    Skills_Score: results.Skills_Score,
    Qualifications_Score: results.Qualifications_Score,
    Roles_Score: results.Roles_Score,
    Overall_Score: results.Overall_Score
  });
  
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2, py: 1, backgroundColor: "#1976d2", color: "white" }}>
        <DialogTitle sx={{ flexGrow: 1, p: 0, fontSize: "16px" }}>Resume Screening</DialogTitle>
        <IconButton onClick={onClose} size="small" sx={{ color: "white" }}><CancelRoundedIcon /></IconButton>
      </Box>
 
      <DialogContent>
        <TextField
          label="Job Description"
          fullWidth
          multiline
          rows={5}
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          variant="outlined"
          sx={{ mb: 2 }}
        />
 
        <Button
          variant="contained"
          size="small"
          onClick={handleScreening}
          disabled={loading || !jobDescription.trim()}
          sx={{ mb: 2 }}
        >
          {loading ? <CircularProgress size={18} /> : "Start Screening"}
        </Button>
 
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : results.length === 0 ? (
          <Typography variant="body1" sx={{ textAlign: "center", py: 4, color: "text.secondary" }}>
            {jobDescription ? "No screening results yet" : "Enter a job description to start screening"}
          </Typography>
        ) : (
          <Box sx={{ borderTop: "1px solid #ddd", pt: 2, backgroundColor: "#f9f9f9", borderRadius: "8px" }}>
           
            {/* Scrollable Results */}
            <Box sx={{ maxHeight: "300px", overflowY: "auto" }}>
              {/* Header Section */}
              <Box sx={{ position: "sticky", top: 0, backgroundColor: "#f9f9f9", zIndex: 1, borderBottom: "1px solid #ddd" , p : 1}}>
                {/* Filter, Legend, and Count aligned above respective columns */}
                <Box sx={{
                  display: "grid",
                  gridTemplateColumns: "20% 45% 12% 13%",
                  gap: 1,
                  mb: 1,
                  alignItems: "center"
                }}>
                 
                  {/* Filter above Candidate */}
                  <Box>
                 
                    <Select
                      value={filter}
                      onChange={handleFilterChange}
                      size="small"
                      fullWidth
                    >
                      <MenuItem value="all">All</MenuItem>
                      <MenuItem value="qualified">Qualified</MenuItem>
                      <MenuItem value="overqualified">Overqualified</MenuItem>
                      <MenuItem value="underqualified">Underqualified</MenuItem>
                    </Select>
                  </Box>
                 
                  {/* Legend above Metrics */}
                  <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 14, height: 14, backgroundColor: "#FFECB3", borderRadius: "2px" }} />
                      <Typography variant="caption">Experience</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 14, height: 14, backgroundColor: "#E85385", borderRadius: "2px" }} />
                      <Typography variant="caption">Skills</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 14, height: 14, backgroundColor: "#6A1B9A", borderRadius: "2px" }} />
                      <Typography variant="caption">Qualification</Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box sx={{ width: 14, height: 14, backgroundColor: "#00BCD4", borderRadius: "2px" }} />
                      <Typography variant="caption">Roles</Typography>
                    </Box>
                  </Box>
                 
                  {/* Count above Score */}
                  <Box sx={{ textAlign: "center" }}>
                    <Typography variant="subtitle2">Count: {filteredResults.length}</Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
    <Tooltip title="Download PDF">
      <IconButton
        onClick={handleDownloadPdf}
        disabled={filteredResults.length === 0}
      >
        <DownloadRoundedIcon />
      </IconButton>
    </Tooltip>
  </Box>
                 
                  {/* Empty space for Qualification column */}
                  <Box></Box>
                </Box>
               
                {/* Column Headers */}
                <Box sx={{ display: "grid", gridTemplateColumns: "20% 45% 12% 13%", gap: 1}}>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>Candidate</Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>Metrics</Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", textAlign: "center" }}>Score</Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", textAlign: "center" }}>Verdict</Typography>
                </Box>
              </Box>
 
              {filteredResults.map((result, index) => {
                const qualification = getQualificationStatus(result.Overall_Score);
                return (
                  <Box
                  key={index}
                   sx={{
                    display: "grid",
                    gridTemplateColumns: "20% 45% 12% 13%",
                    gap: 1,
                    p: 1,
                    borderBottom: "1px solid #eee"
                    }}>
                    <Typography variant="body2">{result.user}</Typography>
 
                    {getScoreBar(
                      result.Experience_Score,
                      result.Skills_Score,
                      result.Qualifications_Score,
                      result.Roles_Score,
                      result.Overall_Score
                      
                      )}
<Typography variant="body1" sx={{ textAlign: "center" }}>
      {typeof result.Overall_Score === "number"
        ? `${result.Overall_Score.toFixed(1)}%`
        : "N/A"}
    </Typography>
                        <Typography
                    variant="body1"
                    sx={{
                      textAlign: "center",
                      color: qualification.color,
                      fontWeight: 'bold'
                      }}>
                        {qualification.text}
                        </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
 
export default Screening;