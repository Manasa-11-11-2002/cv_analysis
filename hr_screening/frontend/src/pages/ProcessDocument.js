import React, { useState, useEffect } from "react";
import axios from "axios";
import { Box, Button, Typography } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { styled } from "@mui/system";
 
 
const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  height: 1,
  overflow: "hidden",
  position: "absolute",
  bottom: 0,
  left: 0,
  whiteSpace: "nowrap",
  width: 1,
});
 
const ProcessDocument = () => {
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawData, setRawData] = useState();
  const [isdata, setisdata] = useState(false);
 
  const handleFileChange = (event) => {
    const files = event.target.files;
    if (files.length > 0) {
      const file = files[0];
      setFileName(file.name);
      setSelectedFile(file);
    }
  };
 
  useEffect(() => {
    const uploadFile = async () => {
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
 
        try {
          const response = await axios.post(
            "http://localhost:8000/api/v1/resumes/process-resume",
            formData,
            {
              headers: { "Content-Type": "multipart/form-data" },
            }
          );
          console.log("res:", response.data.data)
          setRawData(response.data.data);
 
          // alert(response.data.message);
        } catch (error) {
          console.error(
            "Error uploading file:",
            error.response?.data?.detail || error.message
          );
          // alert("Error uploading file. Please try again.");
        }
      }
    };
 
    if (fileName) {
      uploadFile();
    }
  }, [fileName, selectedFile]);
 
 
  useEffect(() => {
    if (rawData) {
      setisdata(true);
    }
  }, [rawData]);
 
  // const getRawData = () => {
    // try {
    //   const response = await axios.get(
    //     "http://localhost:8000/api/v1/resumes/get-resume"
    //   );
    //   console.log("res:", response.data)
    //   // alert(response.data.message);
    // } catch (error) {
    //   console.error(
    //     "Error uploading file:",
    //     error.response?.data?.detail || error.message
    //   );
    // }
  // }
 
 
  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: "100%",
        }}
      >
        <Typography variant="h5" sx={{ margin: "0px 0px 20px 0px" }}>
          Process Document
        </Typography>
 
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Button
            component="label"
            variant="contained"
            startIcon={<CloudUploadIcon />}
          >
            Upload files
            <VisuallyHiddenInput type="file" onChange={handleFileChange} />
          </Button>
 
          {fileName && (
            <Typography variant="body2" sx={{ fontWeight: "bold" }}>
              {fileName}
            </Typography>
          )}
          {/* <Button onClick={() => { getRawData }}>Get rawdata</Button> */}
        </Box>
        <Box>
          {isdata && (
            <>
              <pre>{rawData}</pre>
            </>
          )}
        </Box>
      </Box>
    </>
  );
};
 
export default ProcessDocument;
