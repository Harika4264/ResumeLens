
/* =========================================================
   RESUMELENS - JD BASED RESUME ANALYZER
   VERSION 6 - JD HISTORY INTEGRATION

   FEATURES:
   1. PDF Resume Extraction
   2. Skill and Phrase Recognition
   3. Weighted Job Match Score
   4. Matched and Missing Skills
   5. Skill Gap Analysis
   6. Fresher-Friendly Suggestions
   7. Basic Resume Checklist
   8. Smart Resume Improvement
   9. Downloadable Analysis Report
   10. JD Analysis History
   11. View, Delete and Clear History
   12. Restore Previous JD Analysis
========================================================= */

console.log("ResumeLens JD Analyzer - VERSION 6 LOADED");


/* =========================================================
   1. HTML ELEMENTS AND VARIABLES
========================================================= */

const resumeFile = document.getElementById("resumeFile");
const jobDescription = document.getElementById("jobDescription");
const analyzeButton = document.getElementById("analyzeButton");
const results = document.getElementById("results");
const fileName = document.getElementById("fileName");

let resumeText = "";
let currentResumeName = "Resume";

const JD_HISTORY_KEY = "resumelens_jd_history";

const SELECTED_JD_HISTORY_KEY =
    "resumelens_selected_jd_history_id";


/* =========================================================
   2. SKILL DATABASE
========================================================= */

const skillDatabase = [

    { name: "Python", category: "Programming", aliases: ["python", "python programming"], weight: 3 },
    { name: "Java", category: "Programming", aliases: ["java", "java programming"], weight: 3 },
    { name: "C Programming", category: "Programming", aliases: ["c programming", "programming in c", "c language"], weight: 2 },
    { name: "SQL", category: "Programming", aliases: ["sql", "structured query language", "sql queries"], weight: 3 },
    { name: "JavaScript", category: "Programming", aliases: ["javascript", "js programming"], weight: 2 },

    { name: "Cybersecurity", category: "Security Knowledge", aliases: ["cybersecurity", "cyber security", "information security"], weight: 4 },
    { name: "Network Security", category: "Security Knowledge", aliases: ["network security", "secure network", "network protection"], weight: 4 },
    { name: "Vulnerability Assessment", category: "Security Knowledge", aliases: ["vulnerability assessment", "vulnerability assessments", "vulnerability analysis", "security vulnerability assessment"], weight: 4 },
    { name: "Penetration Testing", category: "Security Knowledge", aliases: ["penetration testing", "penetration test", "pentesting", "pen testing"], weight: 4 },
    { name: "Ethical Hacking", category: "Security Knowledge", aliases: ["ethical hacking", "ethical hacker"], weight: 3 },
    { name: "OWASP Top 10", category: "Security Knowledge", aliases: ["owasp top 10", "owasp"], weight: 3 },
    { name: "Malware Analysis", category: "Security Knowledge", aliases: ["malware analysis", "malware investigation", "malware"], weight: 3 },
    { name: "Incident Response", category: "Security Knowledge", aliases: ["incident response", "incident handling", "security incident response"], weight: 4 },
    { name: "Threat Analysis", category: "Security Knowledge", aliases: ["threat analysis", "threat detection", "security threats", "threat identification"], weight: 3 },
    { name: "Log Analysis", category: "Security Knowledge", aliases: ["log analysis", "analyze logs", "analyzing logs", "analysing logs", "security log analysis", "analyze security logs"], weight: 4 },
    { name: "SIEM", category: "Security Knowledge", aliases: ["siem", "security information and event management"], weight: 4 },
    { name: "Risk Assessment", category: "Security Knowledge", aliases: ["risk assessment", "security risk assessment"], weight: 3 },

    { name: "TCP/IP", category: "Networking", aliases: ["tcp ip", "tcp/ip", "transmission control protocol internet protocol"], weight: 3 },
    { name: "DNS", category: "Networking", aliases: ["dns", "domain name system"], weight: 3 },
    { name: "HTTP", category: "Networking", aliases: ["http", "hypertext transfer protocol"], weight: 2 },
    { name: "HTTPS", category: "Networking", aliases: ["https", "hypertext transfer protocol secure"], weight: 2 },
    { name: "Computer Networks", category: "Networking", aliases: ["computer networks", "computer networking", "networking fundamentals"], weight: 3 },
    { name: "Linux", category: "Networking", aliases: ["linux", "kali linux"], weight: 4 },

    { name: "Nmap", category: "Security Tools", aliases: ["nmap", "network mapper"], weight: 4 },
    { name: "Wireshark", category: "Security Tools", aliases: ["wireshark", "packet analysis using wireshark"], weight: 4 },
    { name: "Splunk", category: "Security Tools", aliases: ["splunk"], weight: 4 },
    { name: "Burp Suite", category: "Security Tools", aliases: ["burp suite", "burpsuite"], weight: 3 },
    { name: "Metasploit", category: "Security Tools", aliases: ["metasploit", "metasploit framework"], weight: 3 },

    { name: "Security Monitoring", category: "Job Responsibilities", aliases: ["security monitoring", "monitor security", "monitor security events", "monitor network activity", "monitor network events"], weight: 2 },
    { name: "Incident Investigation", category: "Job Responsibilities", aliases: ["incident investigation", "investigate incidents", "investigating incidents", "investigate security incidents", "security incident investigation"], weight: 2 },
    { name: "Security Reporting", category: "Job Responsibilities", aliases: ["security reports", "prepare reports", "prepare security reports", "security documentation"], weight: 2 },
    { name: "Security Testing", category: "Job Responsibilities", aliases: ["security testing", "testing applications", "application security testing"], weight: 2 },

    { name: "Analytical Skills", category: "Soft Skills", aliases: ["analytical skills", "analytical abilities", "analytical thinking"], weight: 1 },
    { name: "Problem Solving", category: "Soft Skills", aliases: ["problem solving", "problem-solving", "problem solving abilities"], weight: 1 },
    { name: "Communication", category: "Soft Skills", aliases: ["communication skills", "good communication", "communication abilities"], weight: 1 },
    { name: "Teamwork", category: "Soft Skills", aliases: ["teamwork", "team work", "collaboration", "collaborative skills"], weight: 1 }

];


/* =========================================================
   3. TEXT NORMALIZATION
========================================================= */

function normalizeText(text) {

    return String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9+#]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

}


/* =========================================================
   4. PHRASE DETECTION
========================================================= */

function containsPhrase(text, phrase) {

    const normalizedText = " " + normalizeText(text) + " ";
    const normalizedPhrase = " " + normalizeText(phrase) + " ";

    return normalizedText.includes(normalizedPhrase);

}


function hasSkill(text, skill) {

    return skill.aliases.some(alias =>
        containsPhrase(text, alias)
    );

}


/* =========================================================
   5. PDF TEXT EXTRACTION
========================================================= */

async function extractPDFText(file) {

    if (typeof pdfjsLib === "undefined") {
        throw new Error(
            "PDF reader could not be loaded. Check your internet connection."
        );
    }

    const arrayBuffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer
    }).promise;

    let extractedText = "";

    for (let i = 1; i <= pdf.numPages; i++) {

        const page = await pdf.getPage(i);
        const content = await page.getTextContent();

        const pageText = content.items
            .map(item => item.str)
            .join(" ");

        extractedText += pageText + " ";

    }

    return extractedText.trim();

}


/* =========================================================
   6. BASIC RESUME CHECKLIST
========================================================= */

function checkResumeSections(resume) {

    return [

        {
            name: "Email Address",
            passed: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resume)
        },

        {
            name: "Phone Number",
            passed: /(?:\+?\d[\d\s().-]{8,}\d)/.test(resume)
        },

        {
            name: "Professional Summary",
            passed: /professional summary|career objective|profile summary|about me|objective/i.test(resume)
        },

        {
            name: "Education Section",
            passed: /education|academic qualification|educational qualification/i.test(resume)
        },

        {
            name: "Skills Section",
            passed: /skills|technical skills|core competencies|key skills/i.test(resume)
        },

        {
            name: "Projects or Experience",
            passed: /projects|work experience|professional experience|internship/i.test(resume)
        },

        {
            name: "Certifications Section",
            passed: /certifications|certificates|courses|training/i.test(resume)
        }

    ];

}


/* =========================================================
   7. DETECT JOB REQUIREMENTS
========================================================= */

function detectJobRequirements(description) {

    return skillDatabase.filter(skill =>
        hasSkill(description, skill)
    );

}


/* =========================================================
   8. MATCH RESUME SKILLS
========================================================= */

function matchSkills(resume, requirements) {

    const matched = [];
    const missing = [];

    requirements.forEach(skill => {

        if (hasSkill(resume, skill)) {
            matched.push(skill);
        } else {
            missing.push(skill);
        }

    });

    return { matched, missing };

}


/* =========================================================
   9. WEIGHTED MATCH SCORE
========================================================= */

function calculateMatchScore(requirements, matched) {

    if (requirements.length === 0) return 0;

    const totalWeight = requirements.reduce(
        (sum, skill) => sum + skill.weight,
        0
    );

    const matchedWeight = matched.reduce(
        (sum, skill) => sum + skill.weight,
        0
    );

    return Math.round((matchedWeight / totalWeight) * 100);

}


/* =========================================================
   10. GROUP SKILLS BY CATEGORY
========================================================= */

function groupSkills(skills) {

    const groups = {};

    skills.forEach(skill => {

        if (!groups[skill.category]) {
            groups[skill.category] = [];
        }

        groups[skill.category].push(skill.name);

    });

    return groups;

}


/* =========================================================
   11. HTML ESCAPING
========================================================= */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


/* =========================================================
   12. JD ANALYSIS HISTORY STORAGE
========================================================= */

function getJDHistory() {

    try {

        const history = JSON.parse(
            localStorage.getItem(JD_HISTORY_KEY) || "[]"
        );

        return Array.isArray(history) ? history : [];

    } catch (error) {

        console.error("Unable to read JD history:", error);

        return [];

    }

}


function saveJDHistory(
    score,
    matched,
    missing,
    checks,
    suggestions,
    requirements,
    improvements,
    resumeName,
    description
) {

    try {

        const history = getJDHistory();

        const record = {

            id: Date.now().toString() +
                Math.random().toString(36).slice(2, 7),

            type: "JD",

            resumeName: resumeName,

            date: new Date().toISOString(),

            score: score,

            matchScore: score,

            jobTitle: "",

            targetRole: "",

            jobDescription: description,

            resumeText: resumeText,

            matched: matched,

            missing: missing,

            checks: checks,

            suggestions: suggestions,

            requirements: requirements,

            improvements: improvements

        };

        history.unshift(record);

        localStorage.setItem(
            JD_HISTORY_KEY,
            JSON.stringify(history.slice(0, 30))
        );

        return record.id;

    } catch (error) {

        console.error("Unable to save JD history:", error);

        return null;

    }

}


/* =========================================================
   13. RESUME IMPROVEMENT SUGGESTIONS
========================================================= */

function generateSuggestions(
    matched,
    missing,
    requirements,
    checks
) {

    const suggestions = [];

    const technicalMissing = missing.filter(skill =>
        ["Programming", "Security Knowledge", "Networking", "Security Tools"]
            .includes(skill.category)
    );

    const responsibilityMissing = missing.filter(skill =>
        skill.category === "Job Responsibilities"
    );

    const softMissing = missing.filter(skill =>
        skill.category === "Soft Skills"
    );

    if (technicalMissing.length > 0) {

        const prioritySkills = technicalMissing
            .slice()
            .sort((a, b) => b.weight - a.weight)
            .slice(0, 5);

        suggestions.push(
            "Review these technical requirements: " +
            prioritySkills.map(skill => skill.name).join(", ") +
            ". Add them only if you genuinely possess the knowledge or experience."
        );

    }

    if (responsibilityMissing.length > 0) {

        suggestions.push(
            "Show how your academic or personal projects relate to responsibilities such as " +
            responsibilityMissing.map(skill => skill.name).join(", ") +
            ". Use genuine examples from your work."
        );

    }

    if (softMissing.length > 0) {

        suggestions.push(
            "Where accurate, demonstrate " +
            softMissing.map(skill => skill.name).join(", ") +
            " through project work, club activities or academic experiences."
        );

    }

    if (matched.length > 0) {

        suggestions.push(
            "Highlight your matching skills in your professional summary, technical skills and relevant project descriptions."
        );

    }

    const projectCheck = checks.find(
        check => check.name === "Projects or Experience"
    );

    if (projectCheck && !projectCheck.passed) {

        suggestions.push(
            "Include academic or personal projects that demonstrate your practical abilities. Freshers are not expected to have full-time employment experience."
        );

    }

    const summaryCheck = checks.find(
        check => check.name === "Professional Summary"
    );

    if (summaryCheck && !summaryCheck.passed) {

        suggestions.push(
            "Add a short professional summary highlighting your education, career interest and strongest relevant skills."
        );

    }

    const educationCheck = checks.find(
        check => check.name === "Education Section"
    );

    if (educationCheck && !educationCheck.passed) {

        suggestions.push(
            "Make sure your degree, institution and graduation details are clearly included."
        );

    }

    if (requirements.length === 0) {

        suggestions.push(
            "No supported requirements were recognized in this job description. Try including the complete job description."
        );

    }

    if (suggestions.length === 0) {

        suggestions.push(
            "Your resume contains the recognized requirements. Review your project descriptions to ensure they clearly demonstrate your practical skills."
        );

    }

    return suggestions;

}


/* =========================================================
   14. SMART RESUME IMPROVEMENT
========================================================= */

function generateSmartResumeImprovements(
    resume,
    matched,
    missing,
    checks
) {

    const improvements = [];

    const summaryCheck = checks.find(
        check => check.name === "Professional Summary"
    );

    const skillsCheck = checks.find(
        check => check.name === "Skills Section"
    );

    const projectCheck = checks.find(
        check => check.name === "Projects or Experience"
    );

    const achievementPresent =
        /achievements|accomplishments|awards|leadership|positions of responsibility/i
            .test(resume);

    const matchedNames = matched
        .filter(skill =>
            ["Programming", "Security Knowledge", "Networking", "Security Tools"]
                .includes(skill.category)
        )
        .map(skill => skill.name);

    const missingNames = missing
        .filter(skill =>
            ["Programming", "Security Knowledge", "Networking", "Security Tools"]
                .includes(skill.category)
        )
        .slice(0, 4)
        .map(skill => skill.name);

    const relevantSkills = matchedNames.length
        ? matchedNames.slice(0, 5).join(", ")
        : "[your relevant skills]";


    improvements.push({

        title: "Professional Summary",

        status: summaryCheck && summaryCheck.passed
            ? "Section detected"
            : "Section not detected",

        finding: summaryCheck && summaryCheck.passed
            ? "A professional summary was detected. Make sure it highlights your strongest skills and career direction."
            : "A professional summary was not detected in the extracted resume text.",

        action: "Write 2–3 concise sentences covering your education, career interest and relevant technical strengths.",

        example:
            "B.Tech graduate with knowledge of " +
            relevantSkills +
            ". Interested in [target role] and eager to apply technical knowledge through practical projects."

    });


    improvements.push({

        title: "Technical Skills",

        status: skillsCheck && skillsCheck.passed
            ? "Section detected"
            : "Section not detected",

        finding: matchedNames.length
            ? "Your resume contains recognized skills such as " +
              relevantSkills + "."
            : "The analyzer could not identify supported technical skills in your resume.",

        action: missingNames.length
            ? "Review these job requirements: " +
              missingNames.join(", ") +
              ". Include them only if you genuinely know them."
            : "Organize your existing skills into clear categories such as programming, cybersecurity, networking and tools.",

        example:
            "Technical Skills: " + relevantSkills +
            ". Add other skills only when they accurately reflect your knowledge."

    });


    improvements.push({

        title: "Projects and Practical Experience",

        status: projectCheck && projectCheck.passed
            ? "Section detected"
            : "Section not detected",

        finding: projectCheck && projectCheck.passed
            ? "A projects or experience section was detected. Make sure each project explains your actual contribution."
            : "No projects or experience heading was detected.",

        action: "For each relevant project, explain its purpose, technologies used, your contribution and the result. Academic and personal projects count for freshers.",

        example:
            "[Project Name] – Developed a [type of application or system] using " +
            relevantSkills +
            " to [actual problem solved]. My contribution: [your actual work]."

    });


    improvements.push({

        title: "Achievements and Leadership",

        status: achievementPresent
            ? "Section detected"
            : "Section not detected",

        finding: achievementPresent
            ? "An achievements or leadership-related heading was detected. Check that your accomplishments are clearly explained."
            : "An achievements or leadership section was not detected.",

        action: achievementPresent
            ? "Highlight genuine awards, certifications, workshops, club responsibilities and leadership contributions."
            : "If applicable, add genuine achievements such as awards, certifications, workshops, competitions or leadership responsibilities.",

        example:
            "[Achievement or Role] – [Organization/Event], [Year]. Describe your actual contribution or accomplishment."

    });

    return improvements;

}


/* =========================================================
   15. RENDER SMART RESUME IMPROVEMENT
========================================================= */

function renderSmartResumeImprovements(improvements) {

    return `

        <div class="keyword-section smart-improvement-section">

            <h3>Smart Resume Improvement</h3>

            <p>
                Personalized suggestions based on the resume content
                and the requirements identified in the job description.
            </p>

            <div class="smart-improvement-grid">

                ${improvements.map(item => `

                    <div class="smart-improvement-card">

                        <h4>${escapeHTML(item.title)}</h4>

                        <span class="improvement-status">
                            ${escapeHTML(item.status)}
                        </span>

                        <p>
                            <strong>What we found:</strong><br>
                            ${escapeHTML(item.finding)}
                        </p>

                        <p>
                            <strong>How to improve:</strong><br>
                            ${escapeHTML(item.action)}
                        </p>

                        <div class="improvement-example">

                            <strong>Example wording:</strong>

                            <p>${escapeHTML(item.example)}</p>

                        </div>

                    </div>

                `).join("")}

            </div>

            <p class="disclaimer">
                These are suggested templates, not verified resume
                achievements. Replace placeholders with your actual
                experience and information.
            </p>

        </div>

    `;

}


/* =========================================================
   16. DOWNLOAD RESUME ANALYSIS REPORT
========================================================= */

function downloadAnalysisReport(
    score,
    matched,
    missing,
    checks,
    suggestions,
    requirements,
    improvements
) {

    const reportDate = new Date().toLocaleString();

    function createSkillSection(skills) {

        const groups = groupSkills(skills);

        if (Object.keys(groups).length === 0) {
            return "<p>None detected.</p>";
        }

        return Object.entries(groups).map(([category, names]) => `
            <div class="skill-group">
                <h3>${escapeHTML(category)}</h3>
                <p>${names.map(name => escapeHTML(name)).join(", ")}</p>
            </div>
        `).join("");

    }

    const checklistHTML = checks.map(check => `
        <li>
            <span>${escapeHTML(check.name)}</span>
            <strong style="color:${check.passed ? "#15803d" : "#c2413b"}">
                ${check.passed ? "Present" : "Missing"}
            </strong>
        </li>
    `).join("");

    const suggestionsHTML = suggestions.map(item =>
        `<li>${escapeHTML(item)}</li>`
    ).join("");

    const improvementsHTML = improvements.map(item => `
        <article class="improvement-card">
            <h3>${escapeHTML(item.title)}</h3>
            <p><strong>Status:</strong> ${escapeHTML(item.status)}</p>
            <p><strong>What we found:</strong> ${escapeHTML(item.finding)}</p>
            <p><strong>How to improve:</strong> ${escapeHTML(item.action)}</p>
            <p><strong>Example wording:</strong> ${escapeHTML(item.example)}</p>
        </article>
    `).join("");

    const reportHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ResumeLens Analysis Report</title>
<style>
*{box-sizing:border-box}
body{max-width:850px;margin:28px auto;padding:24px;color:#20372d;font:14px/1.55 Arial,sans-serif}
h1{color:#087a50;font-size:29px}
h2{color:#065f46;font-size:19px}
h3{color:#087a50;font-size:14px}
.header{border-bottom:3px solid #087a50;padding-bottom:14px}
.metadata,.report-card,.report-section{border:1px solid #d8dfd3;border-radius:9px;padding:15px;margin:14px 0}
.metadata{background:#f3f1e7}
.score-card{background:#eaf2e9;border-left:5px solid #087a50}
.score{font-size:40px;color:#087a50;font-weight:bold}
.skill-grid,.improvement-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.skill-group,.improvement-card{padding:12px;border:1px solid #dce4d8;border-radius:8px;overflow-wrap:anywhere}
.checklist{list-style:none;padding:0}
.checklist li{display:flex;justify-content:space-between;padding:8px;border-bottom:1px solid #eee}
.print-button{background:#087a50;color:white;border:0;padding:12px 20px;border-radius:6px;cursor:pointer}
@page{size:A4;margin:14mm}
@media print{.print-button{display:none}body{margin:0;padding:0}}
@media(max-width:600px){.skill-grid,.improvement-grid{grid-template-columns:1fr}}
</style>
</head>
<body>

<button class="print-button" onclick="window.print()">Print / Save as PDF</button>

<header class="header">
<h1>ResumeLens</h1>
<p>Job Description Based Resume Analysis Report</p>
</header>

<div class="metadata">
<p><strong>Resume:</strong> ${escapeHTML(currentResumeName)}</p>
<p><strong>Analysis Date:</strong> ${escapeHTML(reportDate)}</p>
</div>

<section class="report-card score-card">
<h2>Job Match Score</h2>
<div class="score">${score}%</div>
<p>${matched.length} of ${requirements.length} requirements matched. ${missing.length} not detected.</p>
</section>

<section class="report-section">
<h2>Matched Skills (${matched.length})</h2>
<div class="skill-grid">${createSkillSection(matched)}</div>
</section>

<section class="report-section">
<h2>Missing Skills (${missing.length})</h2>
<div class="skill-grid">${createSkillSection(missing)}</div>
</section>

<section class="report-section">
<h2>Basic Resume Checklist</h2>
<ul class="checklist">${checklistHTML}</ul>
</section>

<section class="report-section">
<h2>Resume Improvement Suggestions</h2>
<ul>${suggestionsHTML}</ul>
</section>

<section class="report-section">
<h2>Smart Resume Improvement</h2>
<div class="improvement-grid">${improvementsHTML}</div>
</section>

<p>
ResumeLens uses rule-based skill matching. This score is an estimate
based on recognized requirements. It is not an actual employer ATS
score or a guarantee of selection. Include only genuine qualifications
and experience.
</p>

</body>
</html>`;

    const blob = new Blob(
        [reportHTML],
        { type: "text/html;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ResumeLens_Analysis_Report.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}


/* =========================================================
   17. RENDER GROUPED SKILLS
========================================================= */

function renderGroupedSkills(skills, type) {

    const groups = groupSkills(skills);

    if (Object.keys(groups).length === 0) {
        return "<p>No relevant skills detected.</p>";
    }

    return Object.entries(groups).map(
        ([category, names]) => `

            <div class="skill-category">

                <h4>${escapeHTML(category)}</h4>

                <div class="keyword-list">

                    ${names.map(name => `
                        <span class="${type}">
                            ${escapeHTML(name)}
                        </span>
                    `).join("")}

                </div>

            </div>

        `
    ).join("");

}


/* =========================================================
   18. RENDER CHECKLIST
========================================================= */

function renderChecklist(checks) {

    return checks.map(check => `

        <div class="ats-check">

            <span>${escapeHTML(check.name)}</span>

            <strong style="color:${check.passed ? "#16834a" : "#c47725"}">
                ${check.passed ? "✓ Present" : "✗ Missing"}
            </strong>

        </div>

    `).join("");

}


/* =========================================================
   19. DISPLAY ANALYSIS RESULTS
========================================================= */

function displayResults(
    score,
    matched,
    missing,
    checks,
    suggestions,
    requirements
) {

    let matchLabel = "Needs Improvement";

    if (score >= 80) {
        matchLabel = "Strong Match";
    } else if (score >= 60) {
        matchLabel = "Good Match";
    } else if (score >= 40) {
        matchLabel = "Moderate Match";
    }

    const matchedCount = matched.length;
    const missingCount = missing.length;
    const totalCount = requirements.length;

    const smartImprovements = generateSmartResumeImprovements(
        resumeText,
        matched,
        missing,
        checks
    );

    results.innerHTML = `

        <div class="results-card">

            <h2>Resume Analysis Dashboard</h2>

            <p>
                Your resume has been compared with the
                recognized requirements in the job description.
            </p>

            <div class="score-dashboard">

                <div class="score-box">
                    <div class="score-circle">
                        <div>
                            <h2>${score}%</h2>
                            <p>Match Score</p>
                        </div>
                    </div>
                    <h3>${matchLabel}</h3>
                    <p>Weighted Job Requirement Match</p>
                </div>

                <div class="score-box">
                    <div class="score-circle">
                        <div>
                            <h2>${matchedCount}/${totalCount}</h2>
                            <p>Skills Matched</p>
                        </div>
                    </div>
                    <h3>Recognized Requirements</h3>
                    <p>${missingCount} requirements not detected</p>
                </div>

            </div>

            <div class="keyword-section">

                <h3>Basic Resume Checklist</h3>

                <p>
                    These checks identify common resume sections.
                    They are not an actual employer ATS score.
                </p>

                <div class="ats-checklist">
                    ${renderChecklist(checks)}
                </div>

            </div>

            <div class="keyword-section">

                <h3>Matched Skills (${matchedCount})</h3>

                <p>These requirements were detected in your resume.</p>

                ${renderGroupedSkills(matched, "matched")}

            </div>

            <div class="keyword-section">

                <h3>Missing Skills (${missingCount})</h3>

                <p>
                    These requirements were not detected in your resume.
                    They may still be skills you possess.
                </p>

                ${renderGroupedSkills(missing, "missing")}

            </div>

            <div class="keyword-section">

                <h3>Skill Gap Analysis</h3>

                ${
                    missing.length > 0
                    ? `<p>
                        Review the missing requirements and prioritize
                        those most relevant to your target role.
                        Learn or gain practical exposure where needed.
                    </p>`
                    : `<p>
                        All recognized requirements were detected.
                        Review your project descriptions to ensure
                        that your resume provides evidence of these skills.
                    </p>`
                }

            </div>

            <div class="suggestion-box">

                <h3>Resume Improvement Suggestions</h3>

                <ul>
                    ${suggestions.map(item => `
                        <li>${escapeHTML(item)}</li>
                    `).join("")}
                </ul>

            </div>

            ${renderSmartResumeImprovements(smartImprovements)}

            <div class="report-download-section">

                <button
                    type="button"
                    id="downloadReportButton"
                    class="primary-button">
                    Download Analysis Report ↓
                </button>

            </div>

            <p class="disclaimer">
                ResumeLens uses a rule-based skill matching system.
                The score represents the weighted match of recognized
                requirements in its built-in skill database.
                It is not an actual employer ATS score or a guarantee
                of selection. Some requirements may not be recognized.
                Missing skills are not proof that you lack those skills.
                Include only genuine qualifications and experience.
            </p>

        </div>

    `;

    const downloadButton = document.getElementById(
        "downloadReportButton"
    );

    downloadButton.addEventListener("click", () => {

        downloadAnalysisReport(
            score,
            matched,
            missing,
            checks,
            suggestions,
            requirements,
            smartImprovements
        );

    });

}


/* =========================================================
   20. CREATE JD HISTORY SECTION AUTOMATICALLY
========================================================= */

function createJDHistorySection() {

    const analyzerSection = document.querySelector(".analyzer-section");

    if (!analyzerSection) {
        console.error("JD Analyzer section was not found.");
        return;
    }

    // Avoid creating the section more than once.

    if (document.getElementById("jd-analysis-history")) {
        return;
    }

    const historySection = document.createElement("section");

    historySection.id = "jd-analysis-history";
    historySection.className = "features-section";

    historySection.innerHTML = `

        <div class="section-heading">

            <span class="tag">
                YOUR PREVIOUS ANALYSES
            </span>

            <h2>JD Analysis History</h2>

            <p>
                View and manage your previous job-description-based
                resume analysis results.
            </p>

        </div>

        <div class="analyzer-container">

            <div id="jdHistoryList">

                <div class="results-card">
                    <h3>No Previous JD Analyses</h3>
                    <p>Your previous analyses will appear here.</p>
                </div>

            </div>

            <button
                type="button"
                id="clearJDHistoryButton"
                class="primary-button"
                style="margin-top:20px;">
                Clear All JD History
            </button>

        </div>

    `;

    // Insert immediately after the JD Analyzer section.
    // This places history above the Features section.

    analyzerSection.insertAdjacentElement(
        "afterend",
        historySection
    );

}


/* =========================================================
   21. RENDER JD HISTORY
========================================================= */

function renderJDHistory() {

    const historyList = document.getElementById("jdHistoryList");

    if (!historyList) return;

    const history = getJDHistory();

    if (history.length === 0) {

        historyList.innerHTML = `
            <div class="results-card">
                <h3>No Previous JD Analyses</h3>
                <p>
                    Your previous job-description-based analyses
                    will appear here after you analyze a resume.
                </p>
            </div>
        `;

        return;

    }

    historyList.innerHTML = history.map(record => {

        const score = Number(
            record.score ?? record.matchScore ?? 0
        );

        const matchedCount = Array.isArray(record.matched)
            ? record.matched.length
            : 0;

        const missingCount = Array.isArray(record.missing)
            ? record.missing.length
            : 0;

        const date = record.date
            ? new Date(record.date).toLocaleString()
            : "Date unavailable";

        const resume = escapeHTML(
            record.resumeName || "Resume"
        );

        const id = escapeHTML(String(record.id));

        const description = escapeHTML(
            (record.jobDescription || "Job description analysis")
                .replace(/\s+/g, " ")
                .slice(0, 110)
        );

        const hasMore = (record.jobDescription || "").length > 110;

        return `

            <div class="results-card jd-history-card"
                 style="margin-bottom:20px;">

                <h3>${resume}</h3>

                <p>
                    Job Description: ${description}${hasMore ? "..." : ""}
                </p>

                <div class="score-dashboard">

                    <div class="score-box">
                        <h2>${score}%</h2>
                        <p>Job Match Score</p>
                    </div>

                    <div class="score-box">
                        <h2>${matchedCount}</h2>
                        <p>Matched Requirements</p>
                    </div>

                    <div class="score-box">
                        <h2>${missingCount}</h2>
                        <p>Missing Requirements</p>
                    </div>

                </div>

                <p class="disclaimer">
                    <strong>Analyzed:</strong>
                    ${escapeHTML(date)}
                </p>

                <div class="jd-history-actions">

                    <button
                        type="button"
                        class="primary-button"
                        data-jd-view="${id}">
                        View Analysis
                    </button>

                    <button
                        type="button"
                        class="primary-button"
                        data-jd-delete="${id}">
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

}


/* =========================================================
   22. VIEW A PREVIOUS JD ANALYSIS
========================================================= */

function viewJDHistory(id) {

    const history = getJDHistory();

    const record = history.find(
        item => String(item.id) === String(id)
    );

    if (!record) {

        alert("This analysis could not be found.");

        renderJDHistory();

        return;

    }

    if (
        !Array.isArray(record.matched) ||
        !Array.isArray(record.missing) ||
        !Array.isArray(record.checks) ||
        !Array.isArray(record.suggestions) ||
        !Array.isArray(record.requirements)
    ) {

        alert("This saved analysis has incomplete information.");

        return;

    }

    resumeText = record.resumeText || "";

    currentResumeName = record.resumeName || "Resume";

    fileName.textContent =
        "Previously analyzed: " + currentResumeName;

    jobDescription.value = record.jobDescription || "";

    displayResults(
        Number(record.score ?? record.matchScore ?? 0),
        record.matched,
        record.missing,
        record.checks,
        record.suggestions,
        record.requirements
    );

    document.getElementById("analyzer").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


/* =========================================================
   23. DELETE ONE JD HISTORY RECORD
========================================================= */

function deleteJDHistory(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this analysis?"
    );

    if (!confirmed) return;

    const updatedHistory = getJDHistory().filter(
        record => String(record.id) !== String(id)
    );

    localStorage.setItem(
        JD_HISTORY_KEY,
        JSON.stringify(updatedHistory)
    );

    renderJDHistory();

}


/* =========================================================
   24. CLEAR ALL JD HISTORY
========================================================= */

function clearJDHistory() {

    const history = getJDHistory();

    if (history.length === 0) {

        alert("There is no JD history to clear.");

        return;

    }

    const confirmed = confirm(
        "Are you sure you want to delete all JD analysis history?"
    );

    if (!confirmed) return;

    localStorage.removeItem(JD_HISTORY_KEY);

    localStorage.removeItem(SELECTED_JD_HISTORY_KEY);

    renderJDHistory();

}


/* =========================================================
   25. JD HISTORY BUTTON EVENTS
========================================================= */

function initializeJDHistoryEvents() {

    const historyList = document.getElementById("jdHistoryList");

    const clearButton = document.getElementById(
        "clearJDHistoryButton"
    );

    if (historyList) {

        historyList.addEventListener("click", event => {

            const viewButton = event.target.closest("[data-jd-view]");

            const deleteButton = event.target.closest("[data-jd-delete]");

            if (viewButton) {

                viewJDHistory(viewButton.dataset.jdView);

            }

            if (deleteButton) {

                deleteJDHistory(deleteButton.dataset.jdDelete);

            }

        });

    }

    if (clearButton) {

        clearButton.addEventListener("click", clearJDHistory);

    }

}


/* =========================================================
   26. RESTORE HISTORY SELECTED FROM ATS PAGE
========================================================= */

function restoreJDHistory() {

    try {

        const selectedId = localStorage.getItem(
            SELECTED_JD_HISTORY_KEY
        );

        if (!selectedId) return;

        const history = getJDHistory();

        const record = history.find(
            item => String(item.id) === String(selectedId)
        );

        // Remove selection after attempting restoration.

        localStorage.removeItem(SELECTED_JD_HISTORY_KEY);

        if (!record) {

            results.innerHTML = `
                <div class="results-card">
                    <h3>Analysis Not Found</h3>
                    <p>
                        This saved analysis could not be found.
                        It may have been deleted.
                    </p>
                </div>
            `;

            return;

        }

        if (
            !Array.isArray(record.matched) ||
            !Array.isArray(record.missing) ||
            !Array.isArray(record.checks) ||
            !Array.isArray(record.suggestions) ||
            !Array.isArray(record.requirements)
        ) {

            throw new Error(
                "The saved analysis has incomplete data."
            );

        }

        resumeText = record.resumeText || "";

        currentResumeName = record.resumeName || "Resume";

        fileName.textContent =
            "Previously analyzed: " + currentResumeName;

        jobDescription.value = record.jobDescription || "";

        displayResults(
            Number(record.score ?? record.matchScore ?? 0),
            record.matched,
            record.missing,
            record.checks,
            record.suggestions,
            record.requirements
        );

        results.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {

        console.error(
            "JD history restoration failed:",
            error
        );

        results.innerHTML = `
            <div class="results-card">
                <h3>Unable to Restore Analysis</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    }

}


/* =========================================================
   27. FILE SELECTION
========================================================= */

resumeFile.addEventListener("change", () => {

    const file = resumeFile.files[0];

    resumeText = "";

    currentResumeName = file ? file.name : "Resume";

    fileName.textContent = file
        ? "Selected: " + file.name
        : "No file selected";

    results.innerHTML = "";

});


/* =========================================================
   28. ANALYZE RESUME
========================================================= */

analyzeButton.addEventListener("click", async () => {

    const file = resumeFile.files[0];

    const description = jobDescription.value.trim();

    if (!file) {

        alert("Please upload your resume PDF.");

        return;

    }

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {

        alert("Please upload a PDF file.");

        return;

    }

    if (file.size > 10 * 1024 * 1024) {

        alert("Please upload a PDF smaller than 10 MB.");

        return;

    }

    if (!description) {

        alert("Please enter the job description.");

        return;

    }

    if (description.length < 40) {

        alert("Please enter a more complete job description.");

        return;

    }

    analyzeButton.disabled = true;

    analyzeButton.textContent = "Analyzing...";

    results.innerHTML = `

        <div class="results-card">
            <h3>Analyzing your resume...</h3>
            <p>Please wait while ResumeLens compares your skills.</p>
        </div>

    `;

    try {

        resumeText = await extractPDFText(file);

        if (!resumeText.trim()) {

            throw new Error(
                "No readable text found. Please upload a text-based PDF."
            );

        }

        currentResumeName = file.name;

        const requirements = detectJobRequirements(description);

        const matching = matchSkills(
            resumeText,
            requirements
        );

        const score = calculateMatchScore(
            requirements,
            matching.matched
        );

        const checks = checkResumeSections(resumeText);

        const suggestions = generateSuggestions(
            matching.matched,
            matching.missing,
            requirements,
            checks
        );

        const smartImprovements = generateSmartResumeImprovements(
            resumeText,
            matching.matched,
            matching.missing,
            checks
        );

        // Save analysis in browser history.

        saveJDHistory(
            score,
            matching.matched,
            matching.missing,
            checks,
            suggestions,
            requirements,
            smartImprovements,
            file.name,
            description
        );

        // Display analysis dashboard.

        displayResults(
            score,
            matching.matched,
            matching.missing,
            checks,
            suggestions,
            requirements
        );

        // Refresh history immediately.

        renderJDHistory();

    } catch (error) {

        console.error("ResumeLens Analysis Error:", error);

        results.innerHTML = `

            <div class="results-card">
                <h3>Analysis Failed</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>

        `;

    } finally {

        analyzeButton.disabled = false;

        analyzeButton.textContent = "Analyze Resume →";

    }

});


/* =========================================================
   29. PAGE INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    // Create history section between Analyzer and Features.

    createJDHistorySection();

    // Set up history buttons.

    initializeJDHistoryEvents();

    // Display saved analyses.

    renderJDHistory();

    // Restore a JD record selected from the ATS page.

    restoreJDHistory();

});
