# ResumeLens – Smart Resume Analyzer

ResumeLens is a web-based resume analysis and interview preparation platform designed to help job seekers improve their resumes, evaluate job compatibility, and prepare for interviews.

## Features

### 1. ATS Resume Checker
- Upload a PDF resume.
- Evaluate resume quality using ATS-style checks.
- Calculate an overall ATS score.
- Identify missing sections and suggest improvements.
- View previous analysis history.

### 2. Job Description-Based Resume Analyzer
- Upload a resume in PDF format.
- Enter a job description.
- Analyze resume relevance against the job requirements.
- Identify matching and missing skills.
- Get suggestions to improve job compatibility.
- Download analysis reports.

### 3. InterviewReady
- Generate interview questions based on resume content.
- Choose question categories and difficulty levels.
- View suggested answers.
- Download interview questions and answers as a PDF.
- Access previous practice sessions.

### 4. Mock Interview
- Practice interview questions one at a time.
- Choose technical, project, HR, scenario-based, or mixed questions.
- Select difficulty and number of questions.
- Review suggested answers after completing the session.

### 5. Resume Improvement Tracker
- Compare an original resume with an improved resume.
- Calculate and compare resume scores.
- Identify added and removed skills.
- Compare resume sections, action verbs, and measurable evidence.
- View improvement suggestions.
- Download improvement reports.
- Access comparison history.

## Project Screenshots

### 1. ATS Resume Checker
![ATS Resume Checker](screenshots/ats-checker.png)

### 2. JD-Based Resume Analyzer
![JD Resume Analyzer](screenshots/jd-analyzer.png)

### 3. InterviewReady
![InterviewReady](screenshots/interview-ready.png)

### 4. Mock Interview
![Mock Interview](screenshots/mock-interview.png)

### 5. Resume Improvement Tracker
![Resume Improvement Tracker](screenshots/improvement-tracker.png)

## Technologies Used

- HTML5
- CSS3
- JavaScript
- PDF.js
- jsPDF
- Browser Local Storage

## Project Structure

```text
ResumeLens/
│
├── index.html
├── analyzer.html
├── ats-checker.html
├── interview.html
├── mock-interview.html
├── improvement-tracker.html
│
├── style.css
│
├── ats-checker.js
├── script.js
├── interview.js
├── mock-interview.js
├── improvement-tracker.js
│
└── README.md
```

## How to Run the Project

1. Download or clone this repository.
2. Open the project folder in VS Code.
3. Open the terminal in the project folder.
4. Run the following command:

```bash
python -m http.server 5500
```

5. Open your browser and visit:

```text
http://127.0.0.1:5500/
```

## Project Objective

The objective of ResumeLens is to provide job seekers with a single platform for resume evaluation, job description matching, interview preparation, and resume improvement.

## Future Enhancements

- Advanced AI-powered resume suggestions.
- More personalized interview preparation.
- Improved job-role-based recommendations.
- Additional resume evaluation metrics.

---

**Developed as a portfolio project.**