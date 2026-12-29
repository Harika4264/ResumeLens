
/* =====================================================
   RESUMELENS - RESUME IMPROVEMENT TRACKER
   VERSION 3 - CORRECTED BALANCED SCORING

   FEATURES:
   1. PDF Resume Text Extraction
   2. Balanced Resume Completeness Scoring
   3. Accurate Section Heading Detection
   4. Added and Removed Skill Detection
   5. Section Comparison
   6. Project Evidence Analysis
   7. Action Verb Detection
   8. Measurable Achievement Detection
   9. Word Count and Organization Analysis
   10. Comparison History
   11. PDF Report Download

   NOTE:
   This is a rule-based completeness indicator,
   not an official ATS score.
===================================================== */

console.log("ResumeLens Improvement Tracker Version 3 Loaded");


// ==========================================
// PDF.JS CONFIGURATION
// ==========================================

if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}


// ==========================================
// HTML ELEMENTS
// ==========================================

const originalInput = document.getElementById("originalResume");
const improvedInput = document.getElementById("improvedResume");

const originalFileName = document.getElementById("originalFileName");
const improvedFileName = document.getElementById("improvedFileName");

const compareButton = document.getElementById("compareResumeButton");
const message = document.getElementById("trackerMessage");

const scoreComparison = document.getElementById("scoreComparison");
const improvementDetails = document.getElementById("improvementDetails");

const downloadButton = document.getElementById("downloadImprovementReport");

const historyContainer = document.getElementById("improvementHistory");
const clearHistoryButton = document.getElementById("clearImprovementHistory");


// ==========================================
// STORAGE
// ==========================================

const HISTORY_KEY = "resumelens_improvement_history";

let currentReport = null;


// ==========================================
// SKILL DATABASE
// ==========================================

const skillDatabase = [
    "Python",
    "Java",
    "C",
    "C++",
    "JavaScript",
    "HTML",
    "CSS",
    "Bootstrap",
    "Flask",
    "Django",
    "Node.js",
    "React",
    "SQL",
    "MySQL",
    "SQLite",
    "MongoDB",
    "REST API",
    "Postman",
    "Git",
    "GitHub",
    "Linux",
    "Kali Linux",
    "Cybersecurity",
    "Network Security",
    "Ethical Hacking",
    "Penetration Testing",
    "Vulnerability Assessment",
    "Nmap",
    "Wireshark",
    "Splunk",
    "SIEM",
    "OWASP",
    "Cryptography",
    "Cloud Computing",
    "AWS",
    "Azure",
    "Power BI",
    "Salesforce",
    "Apex",
    "Data Structures",
    "Algorithms",
    "Object Oriented Programming",
    "DBMS",
    "Operating Systems",
    "Computer Networks",
    "Machine Learning",
    "Artificial Intelligence"
];


// ==========================================
// RESUME SECTION DATABASE
// ==========================================

const sectionDatabase = {

    "Professional Summary": [
        "professional summary",
        "summary",
        "profile summary",
        "career objective",
        "objective",
        "about me"
    ],

    "Technical Skills": [
        "technical skills",
        "skills",
        "technical expertise",
        "core competencies",
        "key skills"
    ],

    "Education": [
        "education",
        "academic qualification",
        "educational qualification",
        "academic background"
    ],

    "Projects": [
        "projects",
        "academic projects",
        "personal projects",
        "project experience"
    ],

    "Work Experience": [
        "work experience",
        "professional experience",
        "employment history",
        "experience"
    ],

    "Certifications": [
        "certifications",
        "certificates",
        "professional certifications",
        "courses"
    ],

    "Achievements": [
        "achievements",
        "awards",
        "honors",
        "accomplishments"
    ],

    "Leadership and Activities": [
        "leadership",
        "positions of responsibility",
        "extracurricular activities",
        "activities",
        "volunteering"
    ]

};


// ==========================================
// TEXT UTILITIES
// ==========================================

function normalizeText(text) {

    return String(text)
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

}


function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


function escapeRegex(value) {

    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

}


function createPattern(value) {

    const escaped = escapeRegex(value);

    return new RegExp(
        `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
        "i"
    );

}


function countWords(text) {

    return (text.match(/\b[\w.+#@-]+\b/g) || []).length;

}


// ==========================================
// PDF EXTRACTION
// ==========================================

async function extractResumeText(file) {

    if (!file || file.type !== "application/pdf") {
        throw new Error("Please select a valid PDF resume.");
    }

    if (!window.pdfjsLib) {
        throw new Error(
            "PDF reader could not load. Check your internet connection and refresh."
        );
    }

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let extractedText = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

        const page = await pdf.getPage(pageNumber);

        const content = await page.getTextContent();

        let pageLines = [];
        let currentLine = "";
        let previousY = null;

        content.items.forEach(item => {

            if (!item.str) return;

            const currentY =
                item.transform ? item.transform[5] : null;

            // Detect a new visual line using PDF coordinates.
            if (
                previousY !== null &&
                currentY !== null &&
                Math.abs(currentY - previousY) > 2.5
            ) {

                if (currentLine.trim()) {
                    pageLines.push(currentLine.trim());
                }

                currentLine = "";

            }

            currentLine += (currentLine ? " " : "") + item.str;

            if (item.hasEOL) {

                if (currentLine.trim()) {
                    pageLines.push(currentLine.trim());
                }

                currentLine = "";

            }

            previousY = currentY;

        });

        if (currentLine.trim()) {
            pageLines.push(currentLine.trim());
        }

        extractedText += pageLines.join("\n") + "\n";

    }

    if (extractedText.trim().length < 40) {

        throw new Error(
            "Very little text was extracted. This PDF may be scanned or image-based."
        );

    }

    return {
        text: extractedText,
        pages: pdf.numPages
    };

}


// ==========================================
// SKILL DETECTION
// ==========================================

function detectSkills(text) {

    const normalized = normalizeText(text);

    return skillDatabase.filter(skill => {

        return createPattern(skill).test(normalized);

    });

}


// ==========================================
// SECTION HEADING DETECTION
// ==========================================

// Only treat a line as a heading when the line itself
// matches a known heading. This avoids detecting a heading
// simply because its name appears inside a paragraph.

function identifySectionHeading(line) {

    const cleaned = normalizeText(line)
        .replace(/^[\s:|•●▪◦\-–—]+/, "")
        .replace(/[\s:|•●▪◦\-–—]+$/, "")
        .trim();

    for (const [section, aliases] of Object.entries(sectionDatabase)) {

        for (const alias of aliases) {

            const normalizedAlias = normalizeText(alias);

            if (
                cleaned === normalizedAlias ||
                cleaned === normalizedAlias + ":"
            ) {

                return section;

            }

        }

    }

    return null;

}


function detectSections(text) {

    const found = new Set();

    const lines = text.split(/\r?\n/);

    lines.forEach(line => {

        const section = identifySectionHeading(line);

        if (section) {
            found.add(section);
        }

    });

    return [...found];

}


// ==========================================
// SECTION CONTENT EXTRACTION
// ==========================================

function getSectionContent(text) {

    const lines = text.split(/\r?\n/);

    const contentMap = {};

    let currentSection = null;

    lines.forEach(line => {

        const heading = identifySectionHeading(line);

        if (heading) {

            currentSection = heading;

            if (!contentMap[currentSection]) {
                contentMap[currentSection] = "";
            }

            return;

        }

        if (currentSection) {

            contentMap[currentSection] +=
                (contentMap[currentSection] ? " " : "") + line;

        }

    });

    Object.keys(contentMap).forEach(section => {

        contentMap[section] = normalizeText(contentMap[section]);

    });

    return contentMap;

}


// ==========================================
// SECTION POPULATION CHECK
// ==========================================

function isSectionPopulated(content) {

    if (!content) return false;

    const cleaned = content
        .replace(/[•●▪◦|]/g, " ")
        .trim();

    return (
        cleaned.length >= 25 &&
        countWords(cleaned) >= 5
    );

}


// ==========================================
// ACTION VERB DETECTION
// ==========================================

const actionVerbs = [

    "developed",
    "created",
    "implemented",
    "designed",
    "built",
    "managed",
    "analyzed",
    "improved",
    "tested",
    "secured",
    "automated",
    "integrated",
    "led",
    "optimized",
    "configured",
    "deployed",
    "maintained",
    "performed",
    "established",
    "organized",
    "conducted",
    "resolved",
    "delivered",
    "generated",
    "achieved"

];


function countActionVerbs(text) {

    let count = 0;

    actionVerbs.forEach(verb => {

        const pattern = new RegExp(
            `\\b${escapeRegex(verb)}\\b`,
            "gi"
        );

        const matches = text.match(pattern) || [];

        count += matches.length;

    });

    return count;

}


// ==========================================
// MEASURABLE ACHIEVEMENT DETECTION
// ==========================================

function detectMeasurableEvidence(text) {

    const patterns = [

        /\b\d+(?:\.\d+)?\s?%/gi,

        /\b(?:increased|reduced|decreased|improved|saved|achieved|generated)\b.{0,45}\b\d+/gi,

        /\b\d+(?:\.\d+)?\s?(?:users|clients|customers|projects|records|hours|days|months|years|members|tests|requests|students|employees)\b/gi,

        /\b(?:top|ranked|rank)\s?\d+\b/gi

    ];

    const matchesFound = new Set();

    patterns.forEach(pattern => {

        const matches = text.match(pattern) || [];

        matches.forEach(match => {

            matchesFound.add(normalizeText(match));

        });

    });

    return matchesFound.size;

}


// ==========================================
// RESUME METRICS
// ==========================================

function analyzeResume(text, pages) {

    const normalized = normalizeText(text);

    const wordCount = countWords(text);

    const skills = detectSkills(text);

    const sections = detectSections(text);

    const sectionContents = getSectionContent(text);


    // --------------------------------------
    // CONTACT INFORMATION
    // --------------------------------------

    const emailFound =
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);

    const phoneFound =
        /(?:\+?\d{1,3}[-.\s]?)?(?:\d[-.\s]?){10,12}\b/.test(text);

    const linkedinFound =
        /linkedin/i.test(text);

    const githubFound =
        /github/i.test(text);


    // --------------------------------------
    // CONTENT METRICS
    // --------------------------------------

    const actionVerbCount =
        countActionVerbs(normalized);

    const measurableEvidenceCount =
        detectMeasurableEvidence(normalized);

    const bulletCount =
        (text.match(/[•●▪◦]/g) || []).length;

    const sentenceCount =
        (text.match(/[.!?](?=\s|$)/g) || []).length;


    // --------------------------------------
    // SECTION POPULATION
    // --------------------------------------

    const populatedSections = {};

    Object.keys(sectionDatabase).forEach(section => {

        const content = sectionContents[section] || "";

        populatedSections[section] =
            isSectionPopulated(content);

    });


    // --------------------------------------
    // SECTION AND CONTACT CHECKS
    // --------------------------------------

    const checks = {

        summary: populatedSections["Professional Summary"],

        skills: populatedSections["Technical Skills"],

        education: populatedSections["Education"],

        projects: populatedSections["Projects"],

        experience: populatedSections["Work Experience"],

        certifications: populatedSections["Certifications"],

        achievements: populatedSections["Achievements"],

        leadership: populatedSections["Leadership and Activities"],

        email: emailFound,

        phone: phoneFound,

        linkedin: linkedinFound,

        github: githubFound

    };


    // ======================================
    // BALANCED SCORING SYSTEM - 100 POINTS
    // ======================================

    const breakdown = {};


    // --------------------------------------
    // 1. SECTION COMPLETENESS - 23 POINTS
    // --------------------------------------

    // Work experience is not compulsory.
    // This is suitable for students and freshers.

    const sectionWeights = {

        "Professional Summary": 4,

        "Technical Skills": 4,

        "Education": 4,

        "Projects": 6,

        "Certifications": 2,

        "Achievements": 1,

        "Leadership and Activities": 2

    };

    let sectionScore = 0;

    Object.entries(sectionWeights).forEach(([section, weight]) => {

        if (populatedSections[section]) {
            sectionScore += weight;
        }

    });

    breakdown.sections = {
        score: sectionScore,
        max: 23
    };


    // --------------------------------------
    // 2. SKILL COVERAGE - 15 POINTS
    // --------------------------------------

    let skillScore = 0;

    if (skills.length >= 11) {

        skillScore = 15;

    } else if (skills.length >= 7) {

        skillScore = 12;

    } else if (skills.length >= 4) {

        skillScore = 8;

    } else if (skills.length >= 1) {

        skillScore = 4;

    }

    breakdown.skills = {
        score: skillScore,
        max: 15
    };


    // --------------------------------------
    // 3. CONTACT INFORMATION - 12 POINTS
    // --------------------------------------

    let contactScore = 0;

    if (emailFound) contactScore += 4;

    if (phoneFound) contactScore += 3;

    if (linkedinFound) contactScore += 2;

    if (githubFound) contactScore += 2;

    if (
        /\b(?:india|karnataka|bengaluru|bangalore|chennai|hyderabad|mumbai|delhi)\b/i.test(text)
    ) {
        contactScore += 1;
    }

    breakdown.contact = {
        score: contactScore,
        max: 12
    };


    // --------------------------------------
    // 4. PROJECT EVIDENCE - 20 POINTS
    // --------------------------------------

    // Evaluate evidence specifically inside the Projects section.

    const projectText =
        sectionContents["Projects"] || "";

    const projectWords =
        countWords(projectText);

    const projectActionVerbs =
        countActionVerbs(projectText);

    const projectSkills =
        detectSkills(projectText);

    const projectEvidence =
        detectMeasurableEvidence(projectText);

    let projectScore = 0;

    if (populatedSections["Projects"]) {
        projectScore += 5;
    }

    if (projectWords >= 50) {
        projectScore += 3;
    }

    if (projectActionVerbs >= 1) {
        projectScore += 4;
    }

    if (projectSkills.length >= 2) {
        projectScore += 3;
    }

    if (projectEvidence >= 1) {
        projectScore += 3;
    }

    if (
        /\b(?:using|technologies|tools|frameworks|developed with|built with)\b/i.test(projectText)
    ) {
        projectScore += 2;
    }

    breakdown.projects = {
        score: projectScore,
        max: 20
    };


    // --------------------------------------
    // 5. ACTION VERBS - 10 POINTS
    // --------------------------------------

    let actionScore = 0;

    if (actionVerbCount >= 8) {

        actionScore = 10;

    } else if (actionVerbCount >= 5) {

        actionScore = 8;

    } else if (actionVerbCount >= 3) {

        actionScore = 6;

    } else if (actionVerbCount >= 1) {

        actionScore = 3;

    }

    breakdown.actionVerbs = {
        score: actionScore,
        max: 10
    };


    // --------------------------------------
    // 6. MEASURABLE EVIDENCE - 10 POINTS
    // --------------------------------------

    let evidenceScore = 0;

    if (measurableEvidenceCount >= 5) {

        evidenceScore = 10;

    } else if (measurableEvidenceCount >= 3) {

        evidenceScore = 8;

    } else if (measurableEvidenceCount >= 2) {

        evidenceScore = 6;

    } else if (measurableEvidenceCount >= 1) {

        evidenceScore = 3;

    }

    breakdown.evidence = {
        score: evidenceScore,
        max: 10
    };


    // --------------------------------------
    // 7. CONTENT ORGANIZATION - 10 POINTS
    // --------------------------------------

    let organizationScore = 0;

    // Reasonable word count. More words do not
    // automatically increase the score.

    if (wordCount >= 250 && wordCount <= 900) {

        organizationScore += 4;

    } else if (wordCount >= 150 && wordCount < 250) {

        organizationScore += 2;

    } else if (wordCount > 900 && wordCount <= 1100) {

        organizationScore += 2;

    }

    if (bulletCount >= 5) {

        organizationScore += 3;

    } else if (bulletCount >= 2) {

        organizationScore += 2;

    } else if (bulletCount >= 1) {

        organizationScore += 1;

    }

    if (sentenceCount >= 5) {

        organizationScore += 3;

    } else if (sentenceCount >= 3) {

        organizationScore += 2;

    } else if (sentenceCount >= 1) {

        organizationScore += 1;

    }

    breakdown.organization = {
        score: organizationScore,
        max: 10
    };


    // --------------------------------------
    // FINAL SCORE
    // --------------------------------------

    const score = Object.values(breakdown).reduce(
        (total, item) => total + item.score,
        0
    );

    return {

        score: Math.min(100, score),

        breakdown,

        wordCount,

        pages,

        skills,

        sections,

        populatedSections,

        sectionContents,

        checks,

        actionVerbCount,

        measurableEvidenceCount,

        bulletCount,

        sentenceCount,

        projectWords,

        projectActionVerbs,

        projectSkills,

        projectEvidence

    };

}


// ==========================================
// COMPARE RESUMES
// ==========================================

function compareResumes(original, improved) {

    const addedSkills = improved.skills.filter(skill => {

        return !original.skills.includes(skill);

    });

    const removedSkills = original.skills.filter(skill => {

        return !improved.skills.includes(skill);

    });

    const addedSections = improved.sections.filter(section => {

        return !original.sections.includes(section);

    });

    const removedSections = original.sections.filter(section => {

        return !improved.sections.includes(section);

    });

    const addedChecks = [];

    const removedChecks = [];

    Object.keys(improved.checks).forEach(key => {

        if (!original.checks[key] && improved.checks[key]) {
            addedChecks.push(key);
        }

        if (original.checks[key] && !improved.checks[key]) {
            removedChecks.push(key);
        }

    });


    const addedPopulatedSections = [];

    const removedPopulatedSections = [];

    Object.keys(improved.populatedSections).forEach(section => {

        if (
            !original.populatedSections[section] &&
            improved.populatedSections[section]
        ) {
            addedPopulatedSections.push(section);
        }

        if (
            original.populatedSections[section] &&
            !improved.populatedSections[section]
        ) {
            removedPopulatedSections.push(section);
        }

    });


    return {

        original,

        improved,

        addedSkills,

        removedSkills,

        addedSections,

        removedSections,

        addedChecks,

        removedChecks,

        addedPopulatedSections,

        removedPopulatedSections,

        scoreDifference: improved.score - original.score,

        wordDifference: improved.wordCount - original.wordCount,

        actionVerbDifference:
            improved.actionVerbCount - original.actionVerbCount,

        evidenceDifference:
            improved.measurableEvidenceCount -
            original.measurableEvidenceCount

    };

}


// ==========================================
// FILE NAME DISPLAY
// ==========================================

originalInput.addEventListener("change", () => {

    originalFileName.textContent =
        originalInput.files[0]?.name || "No file selected";

});


improvedInput.addEventListener("change", () => {

    improvedFileName.textContent =
        improvedInput.files[0]?.name || "No file selected";

});


// ==========================================
// DISPLAY LIST
// ==========================================

function createList(items, emptyMessage) {

    if (!items.length) {

        return `<p>${escapeHTML(emptyMessage)}</p>`;

    }

    return `
        <ul>
            ${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}
        </ul>
    `;

}


// ==========================================
// SCORE BREAKDOWN DISPLAY
// ==========================================

function displayScoreBreakdown(analysis, title) {

    const categories = [

        ["Section Completeness", analysis.breakdown.sections],

        ["Skill Coverage", analysis.breakdown.skills],

        ["Contact Information", analysis.breakdown.contact],

        ["Project Evidence", analysis.breakdown.projects],

        ["Action Verbs", analysis.breakdown.actionVerbs],

        ["Measurable Evidence", analysis.breakdown.evidence],

        ["Content Organization", analysis.breakdown.organization]

    ];

    return `

        <div class="tracker-detail-card">

            <h3>${escapeHTML(title)}</h3>

            ${categories.map(([name, item]) => `

                <div style="margin-bottom:12px;">

                    <div style="
                        display:flex;
                        justify-content:space-between;
                        gap:10px;
                        margin-bottom:5px;
                    ">

                        <span>${name}</span>

                        <strong>
                            ${item.score}/${item.max}
                        </strong>

                    </div>

                    <div class="tracker-progress-bar">

                        <div style="
                            width:${(item.score / item.max) * 100}%;
                        "></div>

                    </div>

                </div>

            `).join("")}

        </div>

    `;

}


// ==========================================
// DISPLAY COMPARISON RESULTS
// ==========================================

function displayComparison(report) {

    const { original, improved } = report;

    const scoreDifference = report.scoreDifference;

    let changeText = "No change in completeness indicator.";

    let changeColor = "var(--muted)";

    if (scoreDifference > 0) {

        changeText =
            `Improved by ${scoreDifference} points`;

        changeColor = "var(--success)";

    } else if (scoreDifference < 0) {

        changeText =
            `Decreased by ${Math.abs(scoreDifference)} points`;

        changeColor = "var(--danger)";

    }


    // --------------------------------------
    // SCORE SUMMARY AND BREAKDOWN
    // --------------------------------------

    scoreComparison.innerHTML = `

        <div class="tracker-score-grid">

            <div class="tracker-score-card">

                <span>Original Resume</span>

                <h2>${original.score}/100</h2>

                <p>${original.wordCount} words</p>

            </div>

            <div class="tracker-score-card">

                <span>Improved Resume</span>

                <h2>${improved.score}/100</h2>

                <p>${improved.wordCount} words</p>

            </div>

        </div>


        <div class="tracker-progress-summary">

            <h3>Resume Completeness Indicator</h3>

            <h2 style="color:${changeColor}">
                ${changeText}
            </h2>

            <p>
                Original: ${original.score}/100
                &nbsp; | &nbsp;
                Improved: ${improved.score}/100
            </p>

            <div class="tracker-progress-bar">
                <div style="width:${improved.score}%"></div>
            </div>

        </div>


        <p class="tracker-disclaimer">

            This is a rule-based resume completeness indicator.
            It evaluates content signals and organization.
            It is not an official ATS score or a prediction of recruitment success.

        </p>


        <div class="tracker-detail-grid">

            ${displayScoreBreakdown(
                original,
                "Original Resume Score Breakdown"
            )}

            ${displayScoreBreakdown(
                improved,
                "Improved Resume Score Breakdown"
            )}

        </div>

    `;


    // --------------------------------------
    // DETAILED COMPARISON
    // --------------------------------------

    improvementDetails.innerHTML = `

        <div class="tracker-detail-grid">


            <div class="tracker-detail-card">

                <h3>Newly Added Skills</h3>

                ${createList(
                    report.addedSkills,
                    "No new skills detected."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Skills No Longer Detected</h3>

                ${createList(
                    report.removedSkills,
                    "All previously detected skills are still present."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Newly Added Sections</h3>

                ${createList(
                    report.addedSections,
                    "No new sections detected."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Sections No Longer Detected</h3>

                ${createList(
                    report.removedSections,
                    "No sections were removed."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Newly Completed Sections</h3>

                ${createList(
                    report.addedPopulatedSections,
                    "No newly completed sections detected."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Sections That Need Review</h3>

                ${createList(
                    report.removedPopulatedSections,
                    "No previously completed sections became incomplete."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Contact Information Improvements</h3>

                ${createList(
                    report.addedChecks.filter(key =>
                        ["email", "phone", "linkedin", "github"].includes(key)
                    ).map(key =>
                        key.charAt(0).toUpperCase() + key.slice(1)
                    ),
                    "No new contact information detected."
                )}

            </div>


            <div class="tracker-detail-card">

                <h3>Project Evidence Analysis</h3>

                <p>
                    Original project words:
                    <strong>${original.projectWords}</strong>
                </p>

                <p>
                    Improved project words:
                    <strong>${improved.projectWords}</strong>
                </p>

                <p>
                    Original project action verbs:
                    <strong>${original.projectActionVerbs}</strong>
                </p>

                <p>
                    Improved project action verbs:
                    <strong>${improved.projectActionVerbs}</strong>
                </p>

                <p>
                    Original project skills:
                    <strong>${original.projectSkills.length}</strong>
                </p>

                <p>
                    Improved project skills:
                    <strong>${improved.projectSkills.length}</strong>
                </p>

                <p>
                    Original project measurable evidence:
                    <strong>${original.projectEvidence}</strong>
                </p>

                <p>
                    Improved project measurable evidence:
                    <strong>${improved.projectEvidence}</strong>
                </p>

            </div>


            <div class="tracker-detail-card">

                <h3>Action Verbs and Achievement Evidence</h3>

                <p>
                    Original action verbs:
                    <strong>${original.actionVerbCount}</strong>
                </p>

                <p>
                    Improved action verbs:
                    <strong>${improved.actionVerbCount}</strong>
                </p>

                <p>
                    Action verb change:
                    <strong>
                        ${report.actionVerbDifference > 0 ? "+" : ""}
                        ${report.actionVerbDifference}
                    </strong>
                </p>

                <p>
                    Original measurable evidence:
                    <strong>${original.measurableEvidenceCount}</strong>
                </p>

                <p>
                    Improved measurable evidence:
                    <strong>${improved.measurableEvidenceCount}</strong>
                </p>

                <p>
                    Measurable evidence change:
                    <strong>
                        ${report.evidenceDifference > 0 ? "+" : ""}
                        ${report.evidenceDifference}
                    </strong>
                </p>

            </div>


            <div class="tracker-detail-card">

                <h3>Other Changes</h3>

                <p>
                    Word count change:
                    <strong>
                        ${report.wordDifference > 0 ? "+" : ""}
                        ${report.wordDifference}
                    </strong>
                </p>

                <p>
                    Original pages:
                    <strong>${original.pages}</strong>
                </p>

                <p>
                    Improved pages:
                    <strong>${improved.pages}</strong>
                </p>

                <p>
                    Original bullet points:
                    <strong>${original.bulletCount}</strong>
                </p>

                <p>
                    Improved bullet points:
                    <strong>${improved.bulletCount}</strong>
                </p>

            </div>


        </div>

    `;

}


// ==========================================
// HISTORY STORAGE
// ==========================================

function getHistory() {

    try {

        const history = JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );

        return Array.isArray(history) ? history : [];

    } catch (error) {

        return [];

    }

}


function saveHistory(report) {

    const history = getHistory();

    const record = {

        id: Date.now().toString(),

        date: new Date().toLocaleString(),

        originalName: report.originalName,

        improvedName: report.improvedName,

        originalScore: report.original.score,

        improvedScore: report.improved.score,

        scoreDifference: report.scoreDifference,

        addedSkills: report.addedSkills,

        removedSkills: report.removedSkills,

        addedSections: report.addedSections,

        removedSections: report.removedSections,

        addedPopulatedSections: report.addedPopulatedSections,

        removedPopulatedSections: report.removedPopulatedSections,

        wordDifference: report.wordDifference,

        originalWords: report.original.wordCount,

        improvedWords: report.improved.wordCount,

        originalBreakdown: report.original.breakdown,

        improvedBreakdown: report.improved.breakdown,

        actionVerbDifference: report.actionVerbDifference,

        evidenceDifference: report.evidenceDifference

    };

    history.unshift(record);

    try {

        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history.slice(0, 20))
        );

    } catch (error) {

        console.error("Could not save comparison history:", error);

        message.textContent =
            "Comparison completed, but history could not be saved in this browser.";

    }

    displayHistory();

}


// ==========================================
// DISPLAY HISTORY
// ==========================================

function displayHistory() {

    const history = getHistory();

    if (!history.length) {

        historyContainer.innerHTML =
            "<p>No comparison history available yet.</p>";

        return;

    }

    historyContainer.innerHTML = history.map(record => {

        const difference = Number(record.scoreDifference);

        const differenceText =
            difference > 0
                ? `+${difference} points`
                : `${difference} points`;

        return `

            <div class="tracker-history-card">

                <div>

                    <h3>
                        ${escapeHTML(record.originalName)}
                        →
                        ${escapeHTML(record.improvedName)}
                    </h3>

                    <p>${escapeHTML(record.date)}</p>

                    <p>
                        Completeness:
                        ${record.originalScore}/100
                        →
                        ${record.improvedScore}/100
                    </p>

                    <p>
                        Change:
                        <strong>${differenceText}</strong>
                    </p>

                </div>


                <div class="tracker-history-actions">

                    <button
                        type="button"
                        onclick="viewHistory('${escapeHTML(record.id)}')"
                    >
                        View
                    </button>

                    <button
                        type="button"
                        onclick="deleteHistory('${escapeHTML(record.id)}')"
                    >
                        Delete
                    </button>

                </div>

            </div>

        `;

    }).join("");

}


// ==========================================
// VIEW HISTORY
// ==========================================

window.viewHistory = function(id) {

    const record = getHistory().find(item => item.id === id);

    if (!record) return;

    alert(

        `Resume Comparison\n\n` +

        `Original: ${record.originalName}\n` +

        `Improved: ${record.improvedName}\n\n` +

        `Original completeness: ${record.originalScore}/100\n` +

        `Improved completeness: ${record.improvedScore}/100\n` +

        `Difference: ${record.scoreDifference} points\n\n` +

        `New skills: ${record.addedSkills.join(", ") || "None"}\n` +

        `Removed skills: ${record.removedSkills.join(", ") || "None"}\n` +

        `New sections: ${record.addedSections.join(", ") || "None"}\n` +

        `Newly completed sections: ${
            (record.addedPopulatedSections || []).join(", ") || "None"
        }`

    );

};


// ==========================================
// DELETE HISTORY
// ==========================================

window.deleteHistory = function(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this comparison?"
    );

    if (!confirmed) return;

    const updatedHistory = getHistory().filter(item => {

        return item.id !== id;

    });

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updatedHistory)
    );

    displayHistory();

};


// ==========================================
// CLEAR HISTORY
// ==========================================

clearHistoryButton.addEventListener("click", () => {

    if (!getHistory().length) {

        alert("There is no comparison history to clear.");

        return;

    }

    const confirmed = confirm(
        "Are you sure you want to clear all comparison history?"
    );

    if (!confirmed) return;

    localStorage.removeItem(HISTORY_KEY);

    displayHistory();

    alert("Comparison history cleared.");

});


// ==========================================
// COMPARE BUTTON
// ==========================================

compareButton.addEventListener("click", async () => {

    const originalFile = originalInput.files[0];

    const improvedFile = improvedInput.files[0];


    if (!originalFile || !improvedFile) {

        message.textContent =
            "Please upload both resume versions.";

        return;

    }


    if (originalFile.size === 0 || improvedFile.size === 0) {

        message.textContent =
            "One of the selected PDF files is empty.";

        return;

    }


    if (
        originalFile.size > 10 * 1024 * 1024 ||
        improvedFile.size > 10 * 1024 * 1024
    ) {

        message.textContent =
            "Each PDF must be smaller than 10 MB.";

        return;

    }


    if (
        originalFile.name === improvedFile.name &&
        originalFile.size === improvedFile.size
    ) {

        message.textContent =
            "You selected the same file twice. Please select two different resume versions.";

        return;

    }


    try {

        compareButton.disabled = true;

        compareButton.textContent = "Analyzing Resumes...";

        message.textContent =
            "Extracting and comparing your resume content...";

        scoreComparison.innerHTML = "";

        improvementDetails.innerHTML = "";

        currentReport = null;


        const originalPDF = await extractResumeText(originalFile);

        const improvedPDF = await extractResumeText(improvedFile);


        const originalAnalysis = analyzeResume(
            originalPDF.text,
            originalPDF.pages
        );

        const improvedAnalysis = analyzeResume(
            improvedPDF.text,
            improvedPDF.pages
        );


        const report = compareResumes(
            originalAnalysis,
            improvedAnalysis
        );


        report.originalName = originalFile.name;

        report.improvedName = improvedFile.name;


        currentReport = report;

        displayComparison(report);

        saveHistory(report);


        message.textContent =
            "Resume comparison completed successfully!";

        document.getElementById("comparisonResults")
            .scrollIntoView({ behavior: "smooth" });


    } catch (error) {

        console.error("Resume comparison error:", error);

        message.textContent =
            error.message || "Something went wrong while comparing resumes.";

    } finally {

        compareButton.disabled = false;

        compareButton.textContent =
            "Compare Resume Versions →";

    }

});


// ==========================================
// DOWNLOAD PDF REPORT
// ==========================================

downloadButton.addEventListener("click", () => {

    if (!currentReport) {

        alert("Please compare two resumes before downloading the report.");

        return;

    }


    if (!window.jspdf || !window.jspdf.jsPDF) {

        alert("PDF download library could not load. Refresh and try again.");

        return;

    }


    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();

    const report = currentReport;

    let y = 20;


    function addLine(text, size = 10) {

        doc.setFontSize(size);

        const lines = doc.splitTextToSize(String(text), 175);

        lines.forEach(line => {

            if (y > 275) {

                doc.addPage();

                y = 20;

            }

            doc.text(line, 15, y);

            y += 7;

        });

    }


    function addBreak() {

        y += 5;

    }


    function addBreakdown(title, breakdown) {

        addLine(title, 13);

        Object.entries(breakdown).forEach(([key, item]) => {

            addLine(
                `${key}: ${item.score}/${item.max}`
            );

        });

        addBreak();

    }


    function addList(title, items, emptyMessage) {

        addLine(title, 13);

        if (items.length) {

            items.forEach(item => {
                addLine(`- ${item}`);
            });

        } else {

            addLine(emptyMessage);

        }

        addBreak();

    }


    // REPORT HEADER

    addLine("RESUMELENS - RESUME IMPROVEMENT REPORT", 16);

    addBreak();

    addLine(`Original Resume: ${report.originalName}`);

    addLine(`Improved Resume: ${report.improvedName}`);

    addLine(`Date: ${new Date().toLocaleString()}`);

    addBreak();


    // COMPLETENESS SCORE

    addLine("COMPLETENESS INDICATOR", 13);

    addLine(
        `Original: ${report.original.score}/100`
    );

    addLine(
        `Improved: ${report.improved.score}/100`
    );

    addLine(
        `Difference: ${report.scoreDifference} points`
    );

    addBreak();


    // SCORE BREAKDOWNS

    addBreakdown(
        "ORIGINAL RESUME SCORE BREAKDOWN",
        report.original.breakdown
    );

    addBreakdown(
        "IMPROVED RESUME SCORE BREAKDOWN",
        report.improved.breakdown
    );


    // RESUME CONTENT

    addLine("RESUME CONTENT", 13);

    addLine(
        `Original word count: ${report.original.wordCount}`
    );

    addLine(
        `Improved word count: ${report.improved.wordCount}`
    );

    addLine(
        `Word count change: ${report.wordDifference}`
    );

    addLine(
        `Original pages: ${report.original.pages}`
    );

    addLine(
        `Improved pages: ${report.improved.pages}`
    );

    addBreak();


    // SKILLS AND SECTIONS

    addList(
        "NEWLY ADDED SKILLS",
        report.addedSkills,
        "No new skills detected."
    );

    addList(
        "SKILLS NO LONGER DETECTED",
        report.removedSkills,
        "No skills removed."
    );

    addList(
        "NEWLY ADDED SECTIONS",
        report.addedSections,
        "No new sections detected."
    );

    addList(
        "SECTIONS NO LONGER DETECTED",
        report.removedSections,
        "No sections removed."
    );

    addList(
        "NEWLY COMPLETED SECTIONS",
        report.addedPopulatedSections,
        "No newly completed sections detected."
    );

    addList(
        "SECTIONS THAT NEED REVIEW",
        report.removedPopulatedSections,
        "No previously completed sections became incomplete."
    );


    // PROJECT EVIDENCE

    addLine("PROJECT EVIDENCE ANALYSIS", 13);

    addLine(
        `Original project words: ${report.original.projectWords}`
    );

    addLine(
        `Improved project words: ${report.improved.projectWords}`
    );

    addLine(
        `Original project action verbs: ${report.original.projectActionVerbs}`
    );

    addLine(
        `Improved project action verbs: ${report.improved.projectActionVerbs}`
    );

    addLine(
        `Original project skills: ${report.original.projectSkills.length}`
    );

    addLine(
        `Improved project skills: ${report.improved.projectSkills.length}`
    );

    addLine(
        `Original project measurable evidence: ${report.original.projectEvidence}`
    );

    addLine(
        `Improved project measurable evidence: ${report.improved.projectEvidence}`
    );

    addBreak();


    // ACTION VERBS AND EVIDENCE

    addLine("ACTION VERBS AND ACHIEVEMENT EVIDENCE", 13);

    addLine(
        `Original action verbs: ${report.original.actionVerbCount}`
    );

    addLine(
        `Improved action verbs: ${report.improved.actionVerbCount}`
    );

    addLine(
        `Action verb change: ${report.actionVerbDifference}`
    );

    addLine(
        `Original measurable evidence: ${report.original.measurableEvidenceCount}`
    );

    addLine(
        `Improved measurable evidence: ${report.improved.measurableEvidenceCount}`
    );

    addLine(
        `Measurable evidence change: ${report.evidenceDifference}`
    );

    addBreak();


    // IMPORTANT NOTE

    addLine("IMPORTANT NOTE", 13);

    addLine(
        "This is a rule-based resume completeness indicator. " +
        "It is not an official ATS score or a guarantee of recruitment success."
    );


    doc.save("ResumeLens_Improvement_Report.pdf");

});


// ==========================================
// INITIALIZE HISTORY
// ==========================================

displayHistory();
