import React, { useState, useEffect } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button,
  CircularProgress, Box, IconButton, Typography, MenuItem, Select, FormControl, InputLabel
} from "@mui/material";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import DownloadIcon from '@mui/icons-material/Download';
import axios from "axios";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
 
const Screening = ({ open, onClose, selectedResumes }) => {
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [filter, setFilter] = useState("All");
  const [filteredResults, setFilteredResults] = useState([]);
 
  useEffect(() => {
    if (filter === "All") {
      setFilteredResults([...results].sort((a, b) => b.overall_score - a.overall_score));
    } else {
      setFilteredResults(
        results
          .filter(item => item.verdict === filter)
          .sort((a, b) => b.overall_score - a.overall_score)
      );
    }
  }, [results, filter]);
 
  const handleScreening = async () => {
    setLoading(true);
    try {
      const resumesData = selectedResumes.map(resume => ({
        user: resume.user,
        ocr_data: resume.ocr_data
      }));
 
      const response = await axios.post("http://localhost:8000/api/v1/resumes/match", {
        job_description: jobDescription,
        resumes: resumesData
      }, { headers: { "Content-Type": "application/json" } });
 
      setResults(response.data.matches);
    } catch (error) {
      console.error("Error screening resumes:", error);
    }
    setLoading(false);
  };
 
  const generatePdfPage = (pageNumber, isFirstPage, pageResults) => {
    const container = document.createElement("div");
    container.style.width = "800px";
    container.style.padding = "20px";
    container.style.fontFamily = "'Roboto', sans-serif";
 
    // Header (same for all pages)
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
    else if (pageResults.length > 0) {
      // Results Table (20 records per page)
      const table = document.createElement("div");
      table.style.display = "grid";
      table.style.gridTemplateColumns = "25% 50% 8% 17%";
      table.style.border = "1px solid #ddd";
      table.style.borderRadius = "4px";
      table.style.overflow = "hidden";
      table.style.marginBottom = "15px";
 
      // Table Header
      const headerRow = document.createElement("div");
      headerRow.style.display = "contents";
     
      ["Candidate", "Metrics", "Score", "Verdict"].forEach(text => {
        const headerCell = document.createElement("div");
        headerCell.textContent = text;
        headerCell.style.padding = "8px";
        headerCell.style.fontWeight = "bold";
        headerCell.style.backgroundColor = "#f5f5f5";
        if (text === "Score" || text === "Verdict") {
          headerCell.style.textAlign = "center";
        }
        table.appendChild(headerCell);
      });
 
      // Table Rows
      pageResults.forEach((result, index) => {
        const row = document.createElement("div");
        row.style.display = "contents";
       
        // Candidate
        const candidateCell = document.createElement("div");
        candidateCell.textContent = result.user;
        candidateCell.style.padding = "8px";
        candidateCell.style.borderBottom = "1px solid #eee";
        candidateCell.style.backgroundColor = index % 2 === 0 ? "#fff" : "#f9f9f9";
        table.appendChild(candidateCell);
       
        // Metrics Bar
        const metricsCell = document.createElement("div");
        metricsCell.style.padding = "8px";
        metricsCell.style.borderBottom = "1px solid #eee";
        metricsCell.style.backgroundColor = index % 2 === 0 ? "#fff" : "#f9f9f9";
       
        const barContainer = document.createElement("div");
        barContainer.style.display = "flex";
        barContainer.style.height = "20px";
        barContainer.style.borderRadius = "4px";
        barContainer.style.overflow = "hidden";
       
        // Add metric bars
        [
          { value: result.experience_score, color: "#FfECB3" },
          { value: result.skills_score, color: "#E85385" },
          { value: result.qualifications_score, color: "#6A1B9A" }
        ].forEach(metric => {
          const bar = document.createElement("div");
          bar.style.width = `35% 45% 20%`;
          bar.style.backgroundColor = metric.color;
          bar.style.display = "flex";
          bar.style.alignItems = "center";
          bar.style.justifyContent = "center";
          bar.style.fontSize = "10px";
          bar.style.color = metric.color === "#FfECB3" ? "#000" : "#fff";
          if (metric.value > 5) {
            bar.textContent = `${metric.value.toFixed(1)}%`;
          }
          barContainer.appendChild(bar);
        });
       
        metricsCell.appendChild(barContainer);
        table.appendChild(metricsCell);
       
        // Score
        const scoreCell = document.createElement("div");
        scoreCell.textContent = `${result.overall_score.toFixed(1)}%`;
        scoreCell.style.padding = "8px";
        scoreCell.style.borderBottom = "1px solid #eee";
        scoreCell.style.backgroundColor = index % 2 === 0 ? "#fff" : "#f9f9f9";
        scoreCell.style.textAlign = "center";
        scoreCell.style.fontWeight = "bold";
        table.appendChild(scoreCell);
       
        // Verdict
        const verdictCell = document.createElement("div");
        verdictCell.textContent = result.verdict;
        verdictCell.style.padding = "8px";
        verdictCell.style.borderBottom = "1px solid #eee";
        verdictCell.style.backgroundColor = index % 2 === 0 ? "#fff" : "#f9f9f9";
        verdictCell.style.textAlign = "center";
        verdictCell.style.fontWeight = "bold";
        verdictCell.style.color =
          result.verdict === "Qualified" ? "green" :
          result.verdict === "UnderQualified" ? "red" : "orange";
        table.appendChild(verdictCell);
      });
     
      container.appendChild(table);
     
      // Legend (only on results pages)
      const legend = document.createElement("div");
      legend.style.display = "flex";
      legend.style.justifyContent = "center";
      legend.style.gap = "20px";
      legend.style.margin = "15px 0";
     
      [
        { color: "#FfECB3", label: "Experience" },
        { color: "#E85385", label: "Skills" },
        { color: "#6A1B9A", label: "Qualifications" }
      ].forEach(item => {
        const itemDiv = document.createElement("div");
        itemDiv.style.display = "flex";
        itemDiv.style.alignItems = "center";
       
        const colorBox = document.createElement("div");
        colorBox.style.width = "12px";
        colorBox.style.height = "12px";
        colorBox.style.backgroundColor = item.color;
        colorBox.style.marginRight = "5px";
       
        itemDiv.appendChild(colorBox);
        itemDiv.appendChild(document.createTextNode(item.label));
        legend.appendChild(itemDiv);
      });
     
      container.appendChild(legend);
    }
 
    // Footer (same for all pages)
    const footer = document.createElement("div");
    footer.style.display = "flex";
    footer.style.justifyContent = "space-between";
    footer.style.marginTop = "15px";
    footer.style.paddingTop = "10px";
    footer.style.borderTop = "1px solid #eee";
    footer.style.fontSize = "12px";
    footer.style.color = "#666";
   
    const dateStamp = document.createElement("div");
    dateStamp.textContent = `Generated: ${new Date().toLocaleString()}`;
   
    const pageStamp = document.createElement("div");
    const totalPages = Math.ceil(filteredResults.length / 20) + 1;
    pageStamp.textContent = `Page ${pageNumber} of ${totalPages}`;
   
    footer.appendChild(dateStamp);
    footer.appendChild(pageStamp);
    container.appendChild(footer);
 
    return container;
  };
 
  const handleDownloadPdf = async () => {
    if (filteredResults.length === 0) return;
 
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 190; // A4 width minus margins
    const recordsPerPage = 20;
 
    // Generate first page (job description only)
    const firstPage = generatePdfPage(1, true, []);
    document.body.appendChild(firstPage);
    const firstCanvas = await html2canvas(firstPage, { scale: 2 });
    pdf.addImage(firstCanvas, 'PNG', 10, 10, pageWidth, firstCanvas.height * pageWidth / firstCanvas.width);
    document.body.removeChild(firstPage);
 
    // Generate results pages (20 records per page)
    for (let i = 0; i < filteredResults.length; i += recordsPerPage) {
      const pageResults = filteredResults.slice(i, i + recordsPerPage);
      const pageNum = (i / recordsPerPage) + 2; // Start from page 2
     
      pdf.addPage();
      const resultsPage = generatePdfPage(pageNum, false, pageResults);
      document.body.appendChild(resultsPage);
      const canvas = await html2canvas(resultsPage, { scale: 2 });
      pdf.addImage(canvas, 'PNG', 10, 10, pageWidth, canvas.height * pageWidth / canvas.width);
      document.body.removeChild(resultsPage);
    }
 
    pdf.save(`resume_screening_${new Date().toISOString().slice(0,10)}.pdf`);
  };
 
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2, py: 1, backgroundColor: "#1976d2" }}>
        <DialogTitle sx={{ flexGrow: 1, p: 0, color: "white", fontSize: "18px"}}>Resume Screening</DialogTitle>
        <IconButton onClick={onClose} size="small">
          <CancelRoundedIcon sx={{ color: "white" }} />
        </IconButton>
      </Box>
 
      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {/* Job Description Input */}
          <TextField
            label="Job Description"
            fullWidth
            multiline
            rows={5}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            sx={{ mb: 1, fontSize: "12px" }}
          />
         
          <DialogActions sx={{ justifyContent: "flex-end" }}>
            <Button variant="contained" onClick={handleScreening} disabled={loading} size="small">
              {loading ? "Screening..." : "Start Screening"}
            </Button>
          </DialogActions>
 
          {/* Results Section with Scroll */}
          <Box id="content" sx={{
            border: "1px solid #ddd",
            borderRadius: "8px",
            height: "200px",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }}>
            {/* Filter and Legend Bar - Only shown after screening starts */}
            {!loading && results.length > 0 && (
              <Box sx={{
                display: "grid",
                gridTemplateColumns: "25% 55% 7% 13%",
                p: 1,
                backgroundColor: "#f5f5f5",
                borderBottom: "1px solid #ddd",
                height:45
              }}>
                {/* Filter dropdown aligned with Candidate */}
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <FormControl size="small" sx={{ minWidth: 100,height:30 }}>
                    <InputLabel>Filter</InputLabel>
                    <Select
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      label="Filter"
                      sx={{ fontSize: '13px', height:30 }}
                    >
                      <MenuItem value="All">All</MenuItem>
                      <MenuItem value="Qualified">Qualified</MenuItem>
                      <MenuItem value="UnderQualified">Under Qualified</MenuItem>
                      <MenuItem value="OverQualified">Over Qualified</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
 
                {/* Legend aligned with Metrics */}
                <Box sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  fontSize: "0.7rem",
                  justifyContent: "center",
                }}>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Box sx={{ width: 12, height: 12, bgcolor: "#FfECB3", mr: 0.5 }} />
                    <span>Experience</span>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Box sx={{ width: 12, height: 12, bgcolor: "#E85385", mr: 0.5 }} />
                    <span>Skills</span>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Box sx={{ width: 12, height: 12, bgcolor: "#6A1B9A", mr: 0.5 }} />
                    <span>Qualifications</span>
                  </Box>
                </Box>
 
                {/* Results count aligned with Score */}
                <Box sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "10px",
                  fontWeight: "bold",
                }}>
                  {
                    filter==='All'?'All':
                    filter==='Qualified'?'Qualified':
                    filter==='UnderQualified'?'UnderQualified':
                    'OverQualified'
                  } Results:{filteredResults.length}
                </Box>
 
                {/* Download button aligned with Verdict */}
                <Box sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}>
                  <IconButton
                    onClick={handleDownloadPdf}
                    color="primary"
                    aria-label="download pdf"
                    size="small"
                  >
                    <DownloadIcon fontSize="small"/>
                  </IconButton>
                </Box>
              </Box>
            )}
 
            {/* Scrollable Results Grid */}
            <Box sx={{
              flex: 1,
              overflowY: "auto",
            }}>
              {loading ? (
                <Box sx={{
                  height: "100%",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center"
                }}>
                  <CircularProgress size={24} />
                </Box>
              ) : (
                <Box sx={{ display: "grid", gridTemplateColumns: "25% 55% 7% 13%" }}>
                  {/* Header Row - Always shown except during loading */}
                  {!loading && (
                    <>
                      <Box sx={{
                        height: 25,
                        display: "flex",
                        alignItems: "center",
                        px: 1,
                        fontWeight: "bold",
                        backgroundColor: "#f5f5f5",
                        position: "sticky",
                        top: 0,
                        zIndex: 1
                      }}>
                        Candidate
                      </Box>
                      <Box sx={{
                        height: 25,
                        display: "flex",
                        alignItems: "center",
                        px: 1,
                        fontWeight: "bold",
                        backgroundColor: "#f5f5f5",
                        position: "sticky",
                        top: 0,
                        zIndex: 1
                      }}>
                        Metrics
                      </Box>
                      <Box sx={{
                        height: 25,
                        display: "flex",
                        alignItems: "center",
                        px: 1,
                        fontWeight: "bold",
                        backgroundColor: "#f5f5f5",
                        position: "sticky",
                        top: 0,
                        zIndex: 1,
                        justifyContent: "center"
                      }}>
                        Score
                      </Box>
                      <Box sx={{
                        height: 25,
                        display: "flex",
                        alignItems: "center",
                        px: 1,
                        fontWeight: "bold",
                        backgroundColor: "#f5f5f5",
                        position: "sticky",
                        top: 0,
                        zIndex: 1,
                        justifyContent: "center"
                      }}>
                        Verdict
                      </Box>
                    </>
                  )}
 
                  {/* Data Rows or Empty Message */}
                  {results.length === 0 ? (
                    <Box sx={{
                      gridColumn: "1 / span 4",
                      height: "100%",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      p: 2
                    }}>
                      <Typography variant="body2">Submit screening to view results</Typography>
                    </Box>
                  ) : filteredResults.length === 0 ? (
                    <Box sx={{
                      gridColumn: "1 / span 4",
                      height: "100%",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      p: 2,
                      backgroundColor: "white"
                    }}>
                      <Typography variant="body2">No {filter.toLowerCase()} candidates found</Typography>
                    </Box>
                  ) : (
                    filteredResults.map((match, index) => (
                      <React.Fragment key={index}>
                        <Box sx={{
                          height: 25,
                          display: "flex",
                          alignItems: "center",
                          px: 1,
                          borderBottom: "1px solid #eee",
                          fontSize: "0.8rem",
                          backgroundColor: "white"
                        }}>
                          {match.user}
                        </Box>
                        <Box sx={{
                          height: 25,
                          display: "flex",
                          alignItems: "center",
                          px: 1,
                          borderBottom: "1px solid #eee",
                          backgroundColor: "white"
                        }}>
                          <Box sx={{
                            width: "100%",
                            height: "60%",
                            display: "flex",
                            borderRadius: "4px",
                            overflow: "hidden"
                          }}>
                            {/* Experience */}
                            <Box sx={{
                              width: `${match.experience_score}%`,
                              backgroundColor: "#FfECB3",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              fontSize: "0.6rem",
                              color: "rgba(0,0,0,0.6)"
                            }}>
                              {match.experience_score > 5 && `${match.experience_score.toFixed(1)}%`}
                            </Box>
                            {/* Skills */}
                            <Box sx={{
                              width: `${match.skills_score}%`,
                              backgroundColor: "#E85385",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              fontSize: "0.6rem",
                              color: "white"
                            }}>
                              {match.skills_score > 5 && `${match.skills_score.toFixed(1)}%`}
                            </Box>
                            {/* Qualifications */}
                            <Box sx={{
                              width: `${match.qualifications_score}%`,
                              backgroundColor: "#6A1B9A",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              fontSize: "0.6rem",
                              color: "white"
                            }}>
                              {match.qualifications_score > 5 && `${match.qualifications_score.toFixed(1)}%`}
                            </Box>
                          </Box>
                        </Box>
                        <Box sx={{
                          height: 25,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          px: 1,
                          borderBottom: "1px solid #eee",
                          fontSize: "0.8rem",
                          fontWeight: "bold",
                          backgroundColor: "white"
                        }}>
                          {match.overall_score.toFixed(1)}%
                        </Box>
                        <Box sx={{
                          height: 25,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          px: 1,
                          borderBottom: "1px solid #eee",
                          fontSize: "0.8rem",
                          color: match.verdict === "Qualified" ? "green" :
                                match.verdict === "UnderQualified" ? "red" : "orange",
                          fontWeight: "bold",
                          backgroundColor: "white"
                        }}>
                          {match.verdict}
                        </Box>
                      </React.Fragment>
                    ))
                  )}
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
 
export default Screening;