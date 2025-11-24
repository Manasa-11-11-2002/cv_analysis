import base64
import shutil
import traceback
from fastapi import FastAPI, HTTPException, Depends, UploadFile, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt # type: ignore
from passlib.context import CryptContext # type: ignore
from datetime import datetime, timedelta
from typing import Optional,List
import mysql.connector
from pydantic import BaseModel, EmailStr
import os
from io import BytesIO
from dotenv import load_dotenv
import uvicorn
from fastapi import UploadFile,File
from groq import Groq
import pytesseract # type: ignore
from PIL import Image
import pdfplumber # type: ignore
import re
import json

app = FastAPI()
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in environment variables")

client = Groq(api_key=GROQ_API_KEY)
 
 
pytesseract.pytesseract.tesseract_cmd = r"C:\Users\019481\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"
 
app = FastAPI(
    title="HR Resume Screening System",
    version="1.0.0",
    description="HR Resume Screening System API"
)
 
UPLOAD_DIRECTORY = "uploads/resumes"
os.makedirs(UPLOAD_DIRECTORY, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIRECTORY), name="uploads")
 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
 
# Database Configuration
def get_db():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", "Akkarao$08bujji"),
        database=os.getenv("DB_NAME", "hr_screening")
    )
 
# Security Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "san")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
 
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/login")
 
# Models
class UserBase(BaseModel):
    email: EmailStr
 
class UserCreate(UserBase):
    password: str
 
class User(UserBase):
    id: int
    createdDate: datetime
 
    class Config:
        from_attributes = True
 
class Token(BaseModel):
    access_token: str
    token_type: str
 
# Security Functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)
 
def get_password_hash(password):
    return pwd_context.hash(password)
 
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt
 
# Authentication Endpoints
@app.post("/api/v1/auth/register", response_model=User)
async def register(user: UserCreate):
    db = get_db()
    cursor = db.cursor(dictionary=True)
   
    # Check if user exists
    cursor.execute("SELECT * FROM users WHERE email = %s", (user.email,))
    if cursor.fetchone():
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )
   
    # Create new user
    hashed_password = get_password_hash(user.password)
    cursor.execute(
        "INSERT INTO users (email, password) VALUES (%s, %s)",
        (user.email, hashed_password)
    )
    db.commit()
   
    # Return created user
    cursor.execute(
        "SELECT id, email, createdDate FROM users WHERE email = %s",
        (user.email,)
    )
    new_user = cursor.fetchone()
   
    cursor.close()
    db.close()
    return new_user

# @app.post("/api/v1/generate-pdf")
# async def generate_pdf(data: dict):
#     try:
#         pdf = generate_pdf_from_data(data)  # type: ignore # Your PDF generation logic
#         pdf_buffer = BytesIO()
#         pdf_buffer.write(pdf)
#         pdf_buffer.seek(0)
#         return StreamingResponse(
#             pdf_buffer,
#             media_type="application/pdf",
#             headers={"Content-Disposition": "attachment; filename=report.pdf"}
#         )
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))
 
@app.post("/api/v1/auth/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    print(f"Login attempt for user: {form_data.username}")  # Debug log
   
    db = get_db()
    cursor = db.cursor(dictionary=True)
   
    cursor.execute(
        "SELECT * FROM users WHERE email = %s",
        (form_data.username,)
    )
    user = cursor.fetchone()
   
    if not user:
        print(f"User not found: {form_data.username}")  # Debug log
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password"
        )
   
    if not verify_password(form_data.password, user["password"]):
        print(f"Invalid password for user: {form_data.username}")  # Debug log
        raise HTTPException(
            status_code=400,
            detail="Incorrect email or password"
        )
   
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user["id"])},
        expires_delta=access_token_expires
    )
   
    print(f"Login successful for user: {form_data.username}")  # Debug log
   
    cursor.close()
    db.close()
   
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
 
async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
   
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
   
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT id, email, createdDate FROM users WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    cursor.close()
    db.close()
   
    if user is None:
        raise credentials_exception
    return user
 
@app.get("/api/v1/auth/me", response_model=User)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    return current_user
 
 
 
async def extract_text_from_scanned_pdf(pdf_path):
    print("pdf:",pdf_path)
    """Extract text from a scanned PDF using OCR."""
    extracted_text = ""
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            image = page.to_image(resolution=300)
            pil_image = image.original
            text = pytesseract.image_to_string(pil_image)
            extracted_text += text + "\n\n"
            # text+=page.extract_text()+"\n"
        # print("extracted text:",extracted_text)
    pdf.close()
    return extracted_text.strip()
 
 
def clean_text(text):
    """Removes unwanted spaces and symbols from extracted text."""
    text = re.sub(r'\n+', '\n', text)  # Remove excessive new lines
    text = re.sub(r'\s{2,}', ' ', text)  # Replace multiple spaces with one
    return text.strip()
 
 
def extract_json(text):
    """Extracts JSON data from the LLM response using regex."""
    match = re.search(r"\{.*\}", text, re.DOTALL)  # Extract JSON from response
    return match.group(0) if match else None
 
 
def structure_resume(text):
    """Uses LLM to structure the extracted text into resume fields."""
    response = client.chat.completions.create(
        messages=[
            {
                "role": "system",
                "content": "Extract and structure the following resume text. "
                           "Return a valid JSON with these fields: "
                           "Name, Email, Phone Number, Skills, Experience, Certifications "
                           "Ensure the response is correct JSON format without extra text."
            },
            {
                "role": "user",
                "content": f"Resume Text:\n{text}\n\nPlease return structured JSON format."
            },
        ],
        model="llama3-70b-8192",
    )
 
    raw_response = response.choices[0].message.content
    print("LLM Response:", raw_response)  # Debugging output
 
    json_text = extract_json(raw_response)
    if json_text:
        try:
            return json.loads(json_text)
        except json.JSONDecodeError as e:
            print(f"JSON Parsing Error: {e}")
            return None
    else:
        print("Invalid JSON response:", raw_response)
        return None
 
 
def store_in_database(filename, file_data, user, phone, email, skills, experience, certifications, ocr_data):
    """Stores extracted resume data in MySQL database."""
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="Akkarao$08bujji",
            database="hr_screening"
        )
        cursor = conn.cursor()
 
         # Create table if not exists
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS resumes_ocr_data (
            id INT AUTO_INCREMENT PRIMARY KEY,
            filename VARCHAR(255) NOT NULL,
            file_data LONGBLOB NOT NULL,
            user VARCHAR(255) NOT NULL,
            phone_number VARCHAR(20) NOT NULL,
            email VARCHAR(255) NOT NULL,
            skills TEXT,
            experience TEXT,
            certifications TEXT,
            ocr_data LONGTEXT,
            createdDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            # UNIQUE KEY (email)
        )
        """)
 
               
        sql = """
        INSERT INTO resumes_ocr_data
            (filename, file_data, user, phone_number, email, skills, experience, certifications, ocr_data)
        VALUES
            (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            filename = VALUES(filename),
            file_data = VALUES(file_data),
            user = VALUES(user),
            phone_number = VALUES(phone_number),
            skills = VALUES(skills),
            experience = VALUES(experience),
            certifications = VALUES(certifications),
            ocr_data = VALUES(ocr_data),
            createdDate = CURRENT_TIMESTAMP
        """
 
        values = (filename, file_data, user, phone, email, skills, experience, certifications, ocr_data)
        cursor.execute(sql, values)
        conn.commit()
 
        print("Resume data stored successfully!")
       
 
    except mysql.connector.Error as err:
        print(f"Error: {err}")
 
    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()
 
 
@app.post("/api/v1/resumes/process-resume")
async def process_resume(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        print(f"Received resume: {file.filename}, Size: {len(contents)} bytes")
 
        pdf_path = f"./uploads/{file.filename}"
        with open(pdf_path, "wb") as f:
            f.write(contents)
 
        raw_text = await extract_text_from_scanned_pdf(pdf_path)
        # print("raw text:",raw_text)
 
        cleaned_text = clean_text(raw_text)
 
        structured_resume = structure_resume(cleaned_text)
        with open(pdf_path, "rb") as f:
                file_data = f.read()
        if structured_resume:
            file_data_base64 = base64.b64encode(file_data).decode('utf-8')
 
            store_in_database(
                filename=file.filename,
                file_data=f"data:application/pdf;base64,{file_data_base64}",
                user=structured_resume.get("Name", "Unknown"),
                phone=structured_resume.get("Phone Number", "Unknown"),
                email=structured_resume.get("Email", "Unknown"),
                skills=json.dumps(structured_resume.get("Skills", [])),  
                experience=json.dumps(structured_resume.get("Experience", [])),  
                certifications=json.dumps(structured_resume.get("Certifications", [])),
                ocr_data=raw_text,
            )
 
           
 
            shutil.rmtree(pdf_path, ignore_errors=True)
 
 
 
            return JSONResponse(
                content={
                    "status": "success",
                    "message": "Resume processed successfully!",
                    "data": raw_text,
                }
            )
        else:
            print("Failed to extract structured resume data.")
            raise HTTPException(status_code=400, detail="Failed to extract structured resume data.")
 
    except Exception as e:
       
 
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    finally:
        await file.close()
 
@app.get("/api/v1/resumes", response_model=list)
async def get_resumes():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
 
        cursor.execute("SELECT id, filename, file_data, user, phone_number, email, skills, experience, certifications,ocr_data, createdDate FROM resumes_ocr_data")
        resumes = cursor.fetchall()
 
        cursor.close()
        db.close()
       
        return resumes
 
    except mysql.connector.Error as err:
        raise HTTPException(status_code=500, detail=f"Database error: {str(err)}")
 
# @app.get("/api/v1/stats")
# async def get_stats():
#     db = get_db()
#     cursor = db.cursor(dictionary=True)
   
#     # Fetch total users
#     cursor.execute("SELECT COUNT(*) AS total_users FROM users")
#     total_users = cursor.fetchone()["total_users"]
 
#     # Fetch total resumes
#     cursor.execute("SELECT COUNT(*) AS total_resumes FROM resume_ocr_data")  # Adjust table name
#     total_resumes = cursor.fetchone()["total_resumes"]
 
#     # Fetch unique skills
#     cursor.execute("SELECT COUNT(DISTINCT skills) AS unique_skills FROM resume_ocr_data")  # Adjust table name
#     unique_skills = cursor.fetchone()["unique_skills"]
 
#     cursor.close()
#     db.close()
 
#     return {
#         "total_users": total_users,
#         "total_resumes": total_resumes,
#         "unique_skills": unique_skills
#     }
 
 
@app.get("/api/v1/experience")
async def get_experience():
    """API Endpoint: Returns individual experience calculations."""
    print("Fetching experience data...")
    db = get_db()
    cursor = db.cursor(dictionary=True)
 
    cursor.execute("SELECT experience FROM resumes_ocr_data")
    experiences = cursor.fetchall()
    cursor.close()
    db.close()
 
    experience_results = []  # Store each processed experience
 
    for exp in experiences:
        text = exp["experience"]
       
        response = client.chat.completions.create(
                messages=[
                    {
                    "role": "system",
                    "content": (
                        "You are given a JSON object containing work experience details. "
                        "Each entry consists of a company name, job title, and duration in the format 'MM/YYYY - MM/YYYY' or 'MM/YYYY - Present'. "
                        "Assume the current date is March 2025 for ongoing roles. "
                        "Calculate the total duration in months by summing all entries. "
                        "If the start and end date are the same, count it as one month. "
                        "Return only the total duration as a **single integer**. "
                        "Do not generate code, explanations, or any other text—only a number."
                    )
                    },
                    {
                    "role": "user",
                    "content": f"Resume Text:\n{text}\n\nReturn only the total months as a number."
                    }
 
                ],
                model="llama3-70b-8192",
            )
 
 
        ai_response_content = response.choices[0].message.content.strip()
        # print(f"Raw AI Response: {ai_response_content}")
 
        # Append the result for each entry
        experience_results.append({"months": ai_response_content})
        print("list of experiences:",experience_results)
 
    return {"experiences": experience_results}
 
class ResumeData(BaseModel):
    user: str
    ocr_data: str
 
class ResumeMatchRequest(BaseModel):
    job_description: str
    resumes: List[ResumeData]  
 
 
@app.post("/api/v1/resumes/match")
async def match_resume(request: ResumeMatchRequest):
    if not request.resumes:
        raise HTTPException(status_code=400, detail="No resumes provided")

    match_results = []
    for resume in request.resumes:
        try:
            # Get the raw JSON response from LLM
            match_data = match_resume_with_job(resume.ocr_data, request.job_description)
            match_json = json.loads(match_data)
            
            # Create the result object with all required fields
            result = {
                "user": resume.user,
                "Experience_Score": float(match_json.get("Experience_Score", 0)),
                "Skills_Score": float(match_json.get("Skills_Score", 0)),
                "Qualifications_Score": float(match_json.get("Qualifications_Score", 0)),
                "Roles_Score": float(match_json.get("Roles_Score", 0)),
                "Overall_Score": float(match_json.get("Overall_Score", 0)),
                "Metrics": (
                    f"Experience: {float(match_json.get('Experience_Score', 0)):.1f}%, "
                    f"Skills: {float(match_json.get('Skills_Score', 0)):.1f}%, "
                    f"Qualifications: {float(match_json.get('Qualifications_Score', 0)):.1f}%,"
                    f"Roles: {float(match_json.get('Roles_Score', 0)):.1f}%, "

                )
            }
            match_results.append(result)
            
        except Exception as e:
            print(f"Error processing resume for {resume.user}: {str(e)}")
            match_results.append({
                "user": resume.user,
                "Experience_Score": 0.0,
                "Skills_Score": 0.0,
                "Qualifications_Score": 0.0,
                "Roles_Score": 0.0,
                "Overall_Score": 0.0,
                "Metrics": "Error in processing"
            })

    # Sort by overall score descending
    match_results.sort(key=lambda x: x['Overall_Score'], reverse=True)
    
    return {"matches": match_results}


def match_resume_with_job(ocr_data: str, job_description: str):
    """Uses LLM to calculate match score between a resume and job description."""
    response = client.chat.completions.create(
        messages=[
            {
                "role": "system",
                "content": """
                Evaluate a resume against a job description (JD) and provide:
                1. Individual scores (0-100%) for Experience, Skills, Roles and Qualifications.
                2. Weighted overall score (0-100%) using predefined weights.
                3. A final verdict (Qualified/Over-Qualified/Under-Qualified/Reject).
 
                Step 1: Define Weights
                Criterion   Weight  Scoring Range
                Experience  40% 0-100%
                Skills  20% 0-100%
                Qualifications  20% 0-100%
                Roles  20% 0-100%
 
                Step 2: Scoring Rules
                2.1: Experience (0-100%)
                100%: Resume meets or exceeds JD’s required years.
                50%: Resume has 50-99% of required years (e.g., JD needs 4 years, resume has 2 → 50%).
                0%: Below 50% of required years.
                Note: Over-qualification (e.g., 8 years for a 5-year requirement) still scores 100%.
 
                2.2: Skills (0-100%)
                List JD’s required skills. Count matches in the resume.
                Score = (Number of matched skills / Total required skills) × 100.
                Example: JD lists 6 skills; resume has 4 → 67%.
 
                2.3: Qualifications (0-100%)
                100%: Exact match (e.g., JD requires "PhD," resume has "PhD").
                50%: Partial match (e.g., "Master’s" for "PhD" or related field).
                0%: No match.

                2.4: Roles (0-100%)
                100%: Exact role match (title & seniority).
                50%: Related role (similar skills/level).
                0%: No match.
 
                Step 3: Calculate Overall Score
                Overall Score = (Experience × 0.40) + (Skills × 0.20) + (Qualifications × 0.20) + (Roles × 0.20) 
 
                Step 4: Assign Verdict
                Overall Score   Verdict Explanation
                ≥80%    Qualified   Meets or exceeds all key criteria.
                60-79%  Over-Qualified  Experience exceeds JD; skills/qualifications partially match.
                40-59%  Under-Qualified Lacks experience/skills but has some alignment.
                <40%    Reject  Significant mismatches.
               
                Output Format:
                {  
                "Verdict": "",  
                "Overall_Score": 0,  
                "Experience_Score": 0,  
                "Skills_Score": 0,
                "Roles_Score": 0,    
                "Qualifications_Score": 0  
                }
 
                Return ONLY a JSON object with no additional details or no explanantion or no reasoning.
                
                """
            },
            {
                "role": "user",
                "content": f"""
                RESUME:
                {ocr_data}
                
                JOB DESCRIPTION: 
                {job_description}
                
                Provide matching scores in JSON format.
                """
            }
        ],
        model="llama3-70b-8192",
        response_format={"type": "json_object"}
    )
    
    return response.choices[0].message.content

 
if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )