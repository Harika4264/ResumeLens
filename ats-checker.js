
/* ==========================================
   RESUMELENS - DUAL RESUME EVALUATOR
   VERSION 16

   Features:
   1. ATS Compatibility Score
   2. Resume Quality Score
   3. PDF Text Extraction
   4. Reading Flow Analysis
   5. Resume Section Recognition
   6. Improvement Suggestions
   7. Downloadable ATS Report
   8. ATS Analysis History
========================================== */

console.log("ResumeLens Version 16 Loaded");

// ==========================================
// HTML ELEMENTS
// ==========================================

const fileInput = document.getElementById("atsResumeFile");
const fileName = document.getElementById("atsFileName");
const analyzeButton = document.getElementById("atsAnalyzeButton");
const results = document.getElementById("atsResults");

// ==========================================
// PDF.JS CONFIGURATION
// ==========================================

if (typeof pdfjsLib !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// ==========================================
// FILE SELECTION
// ==========================================

if (fileInput) {
    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];

        if (fileName) {
            fileName.textContent = file
                ? "Selected: " + file.name
                : "No file selected";
        }

        if (results) {
            results.innerHTML = "";
        }
    });
}

// ==========================================
// ANALYZE BUTTON
// ==========================================

if (analyzeButton) {
    analyzeButton.addEventListener("click", async () => {
        const file = fileInput?.files?.[0];

        if (!file) {
            alert("Please upload your resume PDF first.");
            return;
        }

        if (
            !file.name.toLowerCase().endsWith(".pdf") &&
            file.type !== "application/pdf"
        ) {
            alert("Please select a valid PDF file.");
            return;
        }

        if (typeof pdfjsLib === "undefined") {
            alert("PDF reader failed to load. Refresh the page.");
            return;
        }

        analyzeButton.disabled = true;
        analyzeButton.textContent = "Analyzing Resume...";

        results.innerHTML = `
            <div class="score-box">
                <h3>Analyzing Your Resume...</h3>
                <p>Checking ATS compatibility and resume quality.</p>
            </div>
        `;

        try {
            const data = await extractPDF(file);

            if (!data.text || data.text.trim().length < 50) {
                throw new Error(
                    "Unable to extract enough text. Please upload a text-based PDF."
                );
            }

            const report = evaluateResume(data);

            // SAVE ANALYSIS TO HISTORY
            saveATSHistory(report, file.name);

            // DISPLAY RESULTS
            displayResults(report, file.name);

        } catch (error) {
            console.error("ResumeLens Error:", error);

            results.innerHTML = `
                <div class="score-box">
                    <h3>Analysis Failed</h3>
                    <p>${escapeHTML(error.message)}</p>
                </div>
            `;

        } finally {
            analyzeButton.disabled = false;
            analyzeButton.textContent = "Check ATS Score →";
        }
    });
}

// ==========================================
// PDF TEXT EXTRACTION
// ==========================================

async function extractPDF(file) {
    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let fullText = "";
    let totalItems = 0;
    let pagesWithText = 0;

    const pageMetrics = [];

    for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
    ) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const viewport = page.getViewport({ scale: 1 });

        const rawItems = content.items
            .filter(item => item.str && item.str.trim())
            .map(item => ({
                text: item.str.trim(),
                x: item.transform[4],
                y: item.transform[5]
            }));

        const items = [...rawItems].sort((a, b) => {
            if (Math.abs(b.y - a.y) > 2) {
                return b.y - a.y;
            }

            return a.x - b.x;
        });

        // Compare stored order with approximate visual order.
        let orderMismatchRatio = 0;

        if (rawItems.length >= 12) {
            const visualSequence = items.map(item => item.text);
            const rawSequence = rawItems.map(item => item.text);

            let mismatches = 0;

            for (let i = 0; i < rawSequence.length; i++) {
                if (rawSequence[i] !== visualSequence[i]) {
                    mismatches++;
                }
            }

            orderMismatchRatio =
                mismatches / rawSequence.length;
        }

        totalItems += items.length;

        if (items.length > 0) {
            pagesWithText++;
        }

        const lines = [];
        let currentLine = [];
        let currentY = null;

        for (const item of items) {
            if (
                currentY === null ||
                Math.abs(item.y - currentY) <= 2
            ) {
                currentLine.push(item);
                currentY = currentY === null
                    ? item.y
                    : currentY;
            } else {
                lines.push(currentLine);
                currentLine = [item];
                currentY = item.y;
            }
        }

        if (currentLine.length) {
            lines.push(currentLine);
        }

        const pageText = lines.map(line =>
            line.sort((a, b) => a.x - b.x)
                .map(item => item.text)
                .join(" ")
        ).join("\n");

        fullText += pageText + "\n";

        const xPositions = items.map(item => item.x);

        const minX = xPositions.length
            ? Math.min(...xPositions)
            : 0;

        const maxX = xPositions.length
            ? Math.max(...xPositions)
            : 0;

        const midpoint = (minX + maxX) / 2;

        pageMetrics.push({
            width: viewport.width,
            itemCount: items.length,
            leftCount: items.filter(
                item => item.x < midpoint
            ).length,
            rightCount: items.filter(
                item => item.x >= midpoint
            ).length,
            xSpread: maxX - minX,
            orderMismatchRatio
        });
    }

    return {
        text: fullText,
        pages: pdf.numPages,
        totalItems,
        pagesWithText,
        pageMetrics,
        fileSize: file.size
    };
}

// ==========================================
// TEXT UTILITIES
// ==========================================

function countWords(value) {
    return (value.match(/\b[\w+#.-]+\b/g) || []).length;
}

function containsTerm(text, term) {
    const escaped = term.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

    return new RegExp(
        `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
        "i"
    ).test(text);
}

function normalizeHeading(value) {
    return value.toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// ==========================================
// RECOGNIZED RESUME HEADINGS
// ==========================================

const headingGroups = {
    summary: [
        "professional summary", "summary", "career objective",
        "objective", "profile", "about me", "career summary"
    ],

    skills: [
        "skills", "technical skills", "core skills",
        "key skills", "technical expertise", "skill set",
        "competencies"
    ],

    education: [
        "education", "academic details",
        "academic qualifications",
        "educational qualifications",
        "educational background"
    ],

    projects: [
        "projects", "academic projects", "personal projects",
        "project experience", "key projects"
    ],

    experience: [
        "work experience", "professional experience",
        "experience", "internship", "internships",
        "internship and training", "training and internship",
        "work history"
    ],

    certifications: [
        "certifications", "certificates",
        "professional certifications", "courses",
        "training", "certifications and training",
        "courses and certifications"
    ],

    achievements: [
        "achievements", "leadership and achievements",
        "leadership", "accomplishments", "awards",
        "extracurricular activities",
        "positions of responsibility"
    ],

    languages: ["languages", "language proficiency"],
    interests: ["interests", "hobbies", "areas of interest"],
    tools: ["tools", "tools and technologies"],
    softSkills: ["soft skills", "personal skills"]
};

// ==========================================
// HEADING DETECTION
// ==========================================

function isHeading(line) {
    const normalized = normalizeHeading(line);

    return Object.values(headingGroups).some(group =>
        group.some(heading =>
            normalizeHeading(heading) === normalized
        )
    );
}

// ==========================================
// EXTRACT RESUME SECTION
// ==========================================

function getSection(text, sectionName) {
    const lines = text.split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    const acceptedHeadings =
        headingGroups[sectionName].map(normalizeHeading);

    const startIndex = lines.findIndex(line =>
        acceptedHeadings.includes(normalizeHeading(line))
    );

    if (startIndex === -1) return "";

    const content = [];

    for (
        let i = startIndex + 1;
        i < lines.length;
        i++
    ) {
        if (isHeading(lines[i])) break;

        content.push(lines[i]);
    }

    return content.join("\n").trim();
}

// ==========================================
// SCORE LABEL
// ==========================================

function scoreLabel(score) {
    if (score >= 85) {
        return { label: "Strong", color: "#16a36a" };
    }

    if (score >= 70) {
        return { label: "Good", color: "#087f8c" };
    }

    if (score >= 50) {
        return {
            label: "Needs Improvement",
            color: "#d69a32"
        };
    }

    return { label: "Weak", color: "#d9534f" };
}

// ==========================================
// EVIDENCE AND CONTENT HELPERS
// ==========================================

function hasMetricEvidence(value) {
    return /\b\d+(?:\.\d+)?\s*(?:%|percent|users?|students?|projects?|months?|years?|certifications?|awards?|marks?|hours?|problems?|cases?|records?|tests?|requests?|pages?|entries?|members?|participants?|downloads?|commits?|features?)\b/i.test(value);
}

function countMatches(value, pattern) {
    return (value.match(pattern) || []).length;
}

function hasOutcomeEvidence(value) {
    return /\b(?:resulting in|which|thereby|so that|to improve|to reduce|to detect|to prevent|allowing|enabling|helping|improved|reduced|increased|detected|prevented|validated|tracked|generated|automated|secured|supported)\b/i.test(value);
}

function hasContributionEvidence(value) {
    return /\b(?:my role|role:|responsible for|contributed|contribution|led|co-led|coordinated|owned|implemented|designed|developed|built|created|configured|tested|integrated|deployed|maintained)\b/i.test(value);
}

function hasAchievementEvidence(value) {
    return /\b(?:award(?:ed)?|winner|finalist|ranked|rank|recognized|recognition|achievement|consolation|first place|second place|third place|vice president|president|secretary|lead(?:er|ership)|volunteer|organized|conducted|presented|published|certified|certification|completed|qualified|selected)\b/i.test(value);
}

function extractProjectBlocks(value) {
    const lines = value.split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    if (!lines.length) return [];

    const blocks = [];
    let current = [];

    const likelyTitle = line => {
        const words = line.split(/\s+/).filter(Boolean);

        return words.length >= 1 &&
            words.length <= 8 &&
            line.length <= 75 &&
            !/[.!?]$/.test(line) &&
            !/^[-•▪◦‣]/.test(line) &&
            !/^(developed|designed|built|created|implemented|used|responsible|worked|tested)\b/i.test(line);
    };

    for (const line of lines) {
        if (likelyTitle(line) && current.length >= 2) {
            blocks.push(current.join(" "));
            current = [line];
        } else {
            current.push(line);
        }
    }

    if (current.length) {
        blocks.push(current.join(" "));
    }

    return blocks;
}

// ==========================================
// MAIN RESUME EVALUATION
// ==========================================

function evaluateResume(data) {
    const text = data.text || "";
    const wordCount = countWords(text);

    const lines = text.split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    // EXTRACT SECTIONS
    const sections = {
        summary: getSection(text, "summary"),
        skills: getSection(text, "skills"),
        education: getSection(text, "education"),
        projects: getSection(text, "projects"),
        experience: getSection(text, "experience"),
        certifications: getSection(text, "certifications"),
        achievements: getSection(text, "achievements")
    };

    // PDF EXTRACTION AND READING SIGNALS
    const pagesWithTextRatio = data.pages > 0
        ? data.pagesWithText / data.pages
        : 0;

    const replacementChars =
        (text.match(/\uFFFD/g) || []).length;

    const suspiciousControlChars =
        (text.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g) || []).length;

    const alphabeticChars =
        (text.match(/[A-Za-z]/g) || []).length;

    const readableRatio = text.length
        ? alphabeticChars /
            Math.max(1, text.replace(/\s/g, "").length)
        : 0;

    const averageCharsPerPage = data.pages > 0
        ? text.trim().length / data.pages
        : 0;

    const orderReviewPages =
        (data.pageMetrics || []).filter(page =>
            page.itemCount >= 12 &&
            page.orderMismatchRatio > 0.65
        ).length;

    const atsChecks = [];
    const qualityChecks = [];
    const atsImprovements = [];
    const qualityImprovements = [];

    function addAts(name, score, max, message) {
        const safeScore = Math.max(0, Math.min(max, score));

        atsChecks.push({
            name,
            score: safeScore,
            max
        });

        if (safeScore < max) {
            atsImprovements.push({
                section: name,
                message
            });
        }
    }

    function addQuality(name, score, max, message) {
        const safeScore = Math.max(0, Math.min(max, score));

        qualityChecks.push({
            name,
            score: safeScore,
            max
        });

        if (safeScore < max) {
            qualityImprovements.push({
                section: name,
                message
            });
        }
    }

    // ======================================
    // SCORE 1: ATS COMPATIBILITY
    // TOTAL: 100
    // ======================================

    // 1. PDF TEXT EXTRACTION - 25

    let extractionScore = 0;
    const extractedLength = text.trim().length;

    if (extractedLength >= 600) extractionScore += 8;
    else if (extractedLength >= 350) extractionScore += 6;
    else if (extractedLength >= 200) extractionScore += 4;
    else if (extractedLength >= 100) extractionScore += 2;

    if (data.totalItems >= 50) extractionScore += 5;
    else if (data.totalItems >= 30) extractionScore += 4;
    else if (data.totalItems >= 15) extractionScore += 2;
    else if (data.totalItems > 0) extractionScore += 1;

    if (pagesWithTextRatio === 1) extractionScore += 6;
    else if (pagesWithTextRatio >= 0.8) extractionScore += 4;
    else if (pagesWithTextRatio >= 0.5) extractionScore += 2;

    if (
        replacementChars === 0 &&
        suspiciousControlChars === 0
    ) {
        extractionScore += 3;
    } else if (
        replacementChars <= 2 &&
        suspiciousControlChars <= 2
    ) {
        extractionScore += 1;
    }

    if (averageCharsPerPage >= 250) extractionScore += 3;
    else if (averageCharsPerPage >= 100) extractionScore += 2;
    else if (averageCharsPerPage >= 50) extractionScore += 1;

    addAts(
        "PDF Text Extraction",
        extractionScore,
        25,
        "Some pages may contain too little extractable text or text encoding issues. Select the PDF text and check that the important content can be copied."
    );

    // 2. TEXT INTEGRITY AND READING FLOW - 20

    let flowScore = 0;

    const duplicateLineCount = lines.filter((line, index) =>
        line.length > 12 &&
        lines.indexOf(line) !== index
    ).length;

    const unusuallyLongLines = lines.filter(line =>
        line.length > 220
    ).length;

    const nonTextRatio = text.length
        ? (text.match(/[^\x09\x0A\x0D\x20-\x7E]/g) || []).length /
            text.length
        : 1;

    const longLineRatio = lines.length
        ? unusuallyLongLines / lines.length
        : 1;

    if (readableRatio >= 0.65) flowScore += 5;
    else if (readableRatio >= 0.52) flowScore += 3;
    else if (readableRatio >= 0.40) flowScore += 1;

    if (replacementChars === 0) flowScore += 3;
    if (suspiciousControlChars === 0) flowScore += 2;

    if (lines.length >= 15) flowScore += 2;
    else if (lines.length >= 10) flowScore += 1;

    if (duplicateLineCount === 0) flowScore += 3;
    else if (duplicateLineCount <= 2) flowScore += 2;
    else if (duplicateLineCount <= 5) flowScore += 1;

    if (longLineRatio <= 0.10) flowScore += 2;
    else if (longLineRatio <= 0.20) flowScore += 1;

    if (nonTextRatio < 0.08) flowScore += 1;

    if (orderReviewPages === 0) flowScore += 2;
    else if (orderReviewPages === 1) flowScore += 1;

    addAts(
        "Text Integrity and Reading Flow",
        flowScore,
        20,
        orderReviewPages > 0
            ? "The PDF's stored text order differs noticeably from its approximate visual order on one or more pages. Copy the PDF text into a plain-text editor and verify that headings and descriptions appear in a sensible sequence."
            : duplicateLineCount > 2 || longLineRatio > 0.20
                ? "Review repeated or unusually long extracted lines. Check for broken text, unusual symbols and content that appears in the wrong order."
                : "Review the extracted text for broken words, unusual symbols and reading-order problems. This check cannot confirm visual layout by itself."
    );

    // 3. STANDARD SECTION RECOGNITION - 20

    const sectionWordCounts = {
        summary: countWords(sections.summary),
        skills: countWords(sections.skills),
        education: countWords(sections.education),
        projects: countWords(sections.projects),
        experience: countWords(sections.experience),
        certifications: countWords(sections.certifications),
        achievements: countWords(sections.achievements)
    };

    const hasMeaningfulSection = (
        sectionName,
        minimumWords = 4
    ) => sectionWordCounts[sectionName] >= minimumWords;

    const meaningfulPractical =
        hasMeaningfulSection("projects", 6) ||
        hasMeaningfulSection("experience", 6);

    let headingScore = 0;

    if (hasMeaningfulSection("education", 4)) headingScore += 5;
    else if (sections.education) headingScore += 2;

    if (hasMeaningfulSection("skills", 4)) headingScore += 5;
    else if (sections.skills) headingScore += 2;

    if (meaningfulPractical) headingScore += 5;
    else if (sections.projects || sections.experience) {
        headingScore += 2;
    }

    if (hasMeaningfulSection("summary", 8)) headingScore += 3;
    else if (sections.summary) headingScore += 1;

    if (
        hasMeaningfulSection("certifications", 4) ||
        hasMeaningfulSection("achievements", 4)
    ) {
        headingScore += 2;
    } else if (
        sections.certifications ||
        sections.achievements
    ) {
        headingScore += 1;
    }

    addAts(
        "Standard Section Recognition",
        headingScore,
        20,
        "Use conventional headings and include meaningful text beneath them. Education, Skills and Projects or Experience are useful core sections; optional sections should only be included when relevant."
    );

    // 4. CONTACT INFORMATION PARSING - 15

    const email =
        /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text);

    const phoneCandidates =
        text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || [];

    const phone = phoneCandidates.some(candidate => {
        const digits = candidate.replace(/\D/g, "");

        return digits.length >= 10 &&
            digits.length <= 15;
    });

    const linkedin = /linkedin\.com/i.test(text);
    const github = /github\.com/i.test(text);

    let contactScore = 0;

    if (email) contactScore += 8;
    if (phone) contactScore += 7;

    addAts(
        "Contact Information Parsing",
        contactScore,
        15,
        "Add a clearly written email address and phone number as selectable PDF text. LinkedIn and GitHub links are optional and are not required for this score."
    );

    // 5. PDF DOCUMENT STRUCTURE - 10

    let documentScore = 0;

    if (data.pages >= 1) documentScore += 2;

    if (pagesWithTextRatio === 1) documentScore += 4;
    else if (pagesWithTextRatio >= 0.8) documentScore += 3;
    else if (pagesWithTextRatio >= 0.5) documentScore += 1;

    if (averageCharsPerPage >= 150) documentScore += 2;
    else if (averageCharsPerPage >= 75) documentScore += 1;

    const pageItemCounts = (data.pageMetrics || [])
        .map(page => page.itemCount)
        .filter(count => count > 0);

    if (
        pageItemCounts.length > 0 &&
        pageItemCounts.length === data.pages &&
        Math.min(...pageItemCounts) >= 5
    ) {
        documentScore += 2;
    } else if (pageItemCounts.length > 0) {
        documentScore += 1;
    }

    addAts(
        "PDF Document Structure",
        documentScore,
        10,
        "Check that every page contains selectable text and that no page is unexpectedly blank. Resume length and PDF file size are not automatically treated as problems."
    );

    // 6. RESUME SECTION ORGANIZATION - 10

    let organizationScore = 0;

    if (hasMeaningfulSection("education", 4)) {
        organizationScore += 3;
    }

    if (hasMeaningfulSection("skills", 4)) {
        organizationScore += 3;
    }

    if (meaningfulPractical) {
        organizationScore += 3;
    }

    const meaningfulSectionCount = [
        hasMeaningfulSection("summary", 8),
        hasMeaningfulSection("certifications", 4),
        hasMeaningfulSection("achievements", 4)
    ].filter(Boolean).length;

    if (meaningfulSectionCount >= 2) {
        organizationScore += 1;
    }

    addAts(
        "Resume Section Organization",
        organizationScore,
        10,
        "Keep important information under clearly labelled sections. Include meaningful content in Education, Skills and Projects or Experience, and add optional sections only when they contain relevant information."
    );

    // ======================================
    // SCORE 2: RESUME QUALITY
    // TOTAL: 100
    // ======================================

    // 1. PROFESSIONAL SUMMARY - 20

    const summary = sections.summary;
    const summaryWords = countWords(summary);

    const summaryHasStatus =
        /\b(student|graduate|developer|engineer|analyst|professional|fresher|aspiring)\b/i.test(summary);

    const summaryHasFocus =
        /\b(java|python|sql|cybersecurity|security|web development|software|network|data|cloud|testing)\b/i.test(summary);

    const summaryHasAction =
        /\b(developed|built|designed|implemented|analyzed|created|tested|managed|secured|automated|worked)\b/i.test(summary);

    const summaryHasEvidence =
        /\b(project|application|portal|system|tool|dashboard|certification|internship|competition|leadership|experience)\b/i.test(summary);

    const summaryHasGenericClaim =
        /\b(hardworking|honest|sincere|dedicated|quick learner|passionate|self motivated|team player)\b/i.test(summary);

    let summaryScore = 0;

    if (summaryWords >= 25 && summaryWords <= 75) {
        summaryScore += 4;
    } else if (summaryWords >= 15 && summaryWords <= 90) {
        summaryScore += 2;
    }

    if (summaryHasStatus) summaryScore += 3;
    if (summaryHasFocus) summaryScore += 4;
    if (summaryHasAction) summaryScore += 3;
    if (summaryHasEvidence) summaryScore += 3;

    if (summary && !summaryHasGenericClaim) {
        summaryScore += 3;
    }

    addQuality(
        "Professional Summary",
        summaryScore,
        20,
        !summary
            ? "Add a concise summary describing your current status, strongest relevant skills, career direction and one practical strength."
            : summaryScore < 14
                ? "Make the summary more specific. State your current status, relevant technical focus and one concrete project, training or achievement. Reduce generic claims."
                : "Keep the summary focused on your role direction, strongest skills and practical evidence. Avoid repeating the full skills list."
    );

    // 2. SKILLS AND COMPETENCIES - 20

    const skillTerms = [
        "java", "python", "c", "c++", "sql",
        "javascript", "html", "css",
        "flask", "node.js", "mysql", "sqlite",
        "mongodb", "salesforce", "wireshark",
        "nmap", "kali linux", "git", "github",
        "postman", "power bi",
        "vulnerability assessment",
        "penetration testing",
        "network security",
        "cybersecurity", "cyber security",
        "data structures", "algorithms",
        "dbms", "computer networks",
        "operating systems", "software testing",
        "debugging", "input validation",
        "rest api", "rest apis", "linux",
        "communication", "teamwork",
        "problem solving"
    ];

    const foundSkills = skillTerms.filter(skill =>
        containsTerm(sections.skills.toLowerCase(), skill)
    );

    let skillScore = 0;

    if (sections.skills) skillScore += 4;

    if (foundSkills.length >= 10) {
        skillScore += 8;
    } else if (foundSkills.length >= 7) {
        skillScore += 6;
    } else if (foundSkills.length >= 4) {
        skillScore += 4;
    } else if (foundSkills.length >= 1) {
        skillScore += 2;
    }

    if (sections.skills.length >= 40) skillScore += 3;
    if (sections.skills.length >= 100) skillScore += 2;

    if (
        sections.skills &&
        !/\b(expert|master|guru)\b/i.test(sections.skills)
    ) {
        skillScore += 3;
    }

    addQuality(
        "Skills and Competencies",
        skillScore,
        20,
        !sections.skills
            ? "Add a Skills section with technical skills you can explain and demonstrate."
            : foundSkills.length < 7
                ? "Include a balanced, organized list of genuine technical and professional skills. Avoid adding skills you cannot discuss."
                : "Group related skills clearly and remove tools or technologies you cannot confidently discuss."
    );

    // 3. PROJECTS AND PRACTICAL EXPERIENCE - 25
    // Academic and personal projects count for freshers.

    const practical = [
        sections.projects,
        sections.experience
    ].filter(Boolean).join("\n");

    const practicalWords = countWords(practical);
    const projectBlocks = extractProjectBlocks(
        sections.projects || ""
    );

    const actionCount = countMatches(
        practical,
        /\b(?:developed|designed|built|implemented|created|analyzed|automated|tested|secured|deployed|integrated|configured|programmed|validated|maintained)\b/gi
    );

    const techCount = countMatches(
        practical,
        /\b(?:python|java|sql|sqlite|javascript|html|css|flask|node(?:\.js)?|api|database|framework|wireshark|nmap|linux|mysql|react|git|postman|salesforce|splunk|bootstrap)\b/gi
    );

    const outcomeCount = countMatches(
        practical,
        /\b(?:reduced|improved|enabled|supported|detected|classified|secured|automated|validated|tested|generated|processed|tracked|managed|increased|prevented|monitored)\b/gi
    );

    const hasProblemContext =
        /\b(?:problem|challenge|issue|purpose|objective|designed to|aimed to|for users|to help|to identify|to detect|to manage|to solve)\b/i.test(practical);

    const hasRoleEvidence =
        hasContributionEvidence(practical);

    const hasOutcome =
        hasOutcomeEvidence(practical);

    let practicalScore = 0;

    if (practical) practicalScore += 3;

    if (practicalWords >= 35) {
        practicalScore += 3;
    } else if (practicalWords >= 15) {
        practicalScore += 2;
    }

    if (
        projectBlocks.length >= 2 ||
        (sections.projects && sections.experience)
    ) {
        practicalScore += 3;
    } else if (sections.projects || sections.experience) {
        practicalScore += 2;
    }

    if (actionCount >= 3) {
        practicalScore += 4;
    } else if (actionCount >= 1) {
        practicalScore += 2;
    }

    if (techCount >= 3) {
        practicalScore += 4;
    } else if (techCount >= 1) {
        practicalScore += 2;
    }

    if (hasProblemContext) practicalScore += 2;
    if (hasRoleEvidence) practicalScore += 2;

    if (outcomeCount >= 2 || hasOutcome) {
        practicalScore += 2;
    }

    if (practicalWords >= 100) {
        practicalScore += 2;
    }

    addQuality(
        "Projects and Practical Experience",
        practicalScore,
        25,
        !practical
            ? "Add academic or personal projects. For each project, explain its purpose, your contribution, technologies used and outcome. Employment history is not required for freshers."
            : !hasProblemContext || !hasRoleEvidence || !hasOutcome
                ? "Strengthen each project with its purpose or problem, your individual contribution, technologies used and a genuine outcome. Add specific details rather than only listing tools."
                : "Your project descriptions contain useful detail. Where possible, clarify the result or what the project enabled, using only verifiable evidence."
    );

    // 4. EDUCATION DETAILS - 15

    const education = sections.education;
    let educationScore = 0;

    if (education.length > 15) educationScore += 3;

    if (/\b(b\.?tech|bachelor|degree|b\.?sc|b\.?e|master|diploma|12th|higher secondary)\b/i.test(education)) {
        educationScore += 3;
    }

    if (/\b(university|college|school|institute)\b/i.test(education)) {
        educationScore += 3;
    }

    if (/\b(19\d{2}|20\d{2})\b/.test(education)) {
        educationScore += 3;
    }

    if (/\b(cgpa|gpa|percentage|percent|grade)\b/i.test(education)) {
        educationScore += 3;
    }

    addQuality(
        "Education Details",
        educationScore,
        15,
        !education
            ? "Add your degree, institution and study period."
            : "Make sure your qualification, institution and study dates are clear. Include grades only when appropriate."
    );

    // 5. ACHIEVEMENTS AND EVIDENCE - 10

    const evidenceText = [
        sections.achievements,
        sections.projects,
        sections.experience,
        sections.certifications
    ].filter(Boolean).join("\n");

    const quantified = hasMetricEvidence(evidenceText);

    const achievementTermsPresent =
        hasAchievementEvidence(sections.achievements);

    const evidenceAction =
        hasContributionEvidence(evidenceText);

    const evidenceOutcome =
        hasOutcomeEvidence(evidenceText);

    const hasCertificationEvidence =
        /\b(?:certified|certification|certificate|completed|credential|course)\b/i.test(sections.certifications);

    const hasLeadershipEvidence =
        /\b(?:leader|leadership|president|vice president|secretary|coordinator|organized|conducted|volunteer|captain)\b/i.test(sections.achievements);

    let impactScore = 0;

    if (
        sections.achievements &&
        sections.achievements.length >= 20
    ) {
        impactScore += 2;
    } else if (achievementTermsPresent) {
        impactScore += 1;
    }

    if (evidenceAction) impactScore += 2;
    if (evidenceOutcome) impactScore += 2;
    if (quantified) impactScore += 2;

    if (
        hasCertificationEvidence ||
        hasLeadershipEvidence
    ) {
        impactScore += 2;
    }

    addQuality(
        "Achievements and Evidence",
        impactScore,
        10,
        impactScore < 5
            ? "Add genuine evidence where available: awards, leadership roles, certifications, competition results, project outcomes or verified metrics. Do not invent numbers."
            : !quantified
                ? "Your resume includes some achievement signals. Strengthen them with verifiable evidence, such as a competition result, certification, team responsibility or project test result. Numbers are optional when none are available."
                : "Keep achievements specific and verifiable. Explain what you did and what the result represents."
    );

    // 6. CLARITY AND CONSISTENCY - 10

    let clarityScore = 0;

    const repeatedSpaces = / {3,}/.test(text);
    const repeatedPunctuation = /([,.;:])\1+/.test(text);

    const longLineCount = lines.filter(line =>
        line.length > 180
    ).length;

    const bulletCount =
        (text.match(/[•▪◦‣]/g) || []).length;

    if (wordCount >= 150 && wordCount <= 900) {
        clarityScore += 3;
    } else if (wordCount >= 100 && wordCount <= 1100) {
        clarityScore += 2;
    }

    if (!repeatedSpaces) clarityScore += 2;
    if (!repeatedPunctuation) clarityScore += 2;

    if (
        longLineCount <= Math.max(2, lines.length * 0.15)
    ) {
        clarityScore += 1;
    }

    if (bulletCount > 0 || lines.length >= 12) {
        clarityScore += 2;
    }

    addQuality(
        "Clarity and Consistency Signals",
        clarityScore,
        10,
        "Review spelling, punctuation, date formats, bullet consistency and sentence clarity. This automated check cannot reliably proofread every sentence."
    );

    // ======================================
    // FINAL SCORES
    // ======================================

    function calculateScore(checks) {
        const total = checks.reduce(
            (sum, item) => sum + item.score,
            0
        );

        const maximum = checks.reduce(
            (sum, item) => sum + item.max,
            0
        );

        return maximum > 0
            ? Math.round((total / maximum) * 100)
            : 0;
    }

    const atsScore = calculateScore(atsChecks);
    const qualityScore = calculateScore(qualityChecks);

    // ======================================
    // SMART SUGGESTIONS
    // ======================================

    const suggestions = [];

    if (!sections.summary) {
        suggestions.push(
            "Add a short, specific professional summary."
        );
    }

    if (!sections.skills) {
        suggestions.push(
            "Create a clearly labelled Skills section."
        );
    }

    if (!sections.projects && !sections.experience) {
        suggestions.push(
            "Add academic or personal projects to demonstrate practical ability."
        );
    } else if (
        qualityImprovements.some(item =>
            item.section === "Projects and Practical Experience"
        )
    ) {
        suggestions.push(
            "For each project, describe the problem, your contribution, technologies used and the result. Include only outcomes you can explain."
        );
    }

    if (
        qualityImprovements.some(item =>
            item.section === "Achievements and Evidence"
        )
    ) {
        suggestions.push(
            "Add genuine evidence such as awards, leadership responsibilities, certifications, completed tests or verified project outcomes. Metrics are useful but never invent them."
        );
    }

    if (!email || !phone) {
        suggestions.push(
            "Check that your email address and phone number are selectable text in the PDF."
        );
    }

    if (orderReviewPages > 0) {
        suggestions.push(
            "Check the PDF reading order by copying its text into a plain-text editor. Confirm that headings, dates and descriptions stay together. This signal can also be triggered by legitimate multi-column layouts."
        );
    }

    suggestions.push(
        "Tailor your resume to each vacancy using genuine skills and evidence. Use the separate JD Analyzer for job-specific matching."
    );

    return {
        atsScore,
        qualityScore,
        atsChecks,
        qualityChecks,
        atsImprovements,
        qualityImprovements,
        suggestions: suggestions.slice(0, 6),
        wordCount,
        pages: data.pages,
        foundSkills: foundSkills.length,
        contact: {
            email,
            phone,
            linkedin,
            github
        }
    };
}

// ==========================================
// RESUMELENS - ATS ANALYSIS HISTORY
// ==========================================

const ATS_HISTORY_KEY = "resumelens_ats_history";

// GET SAVED HISTORY

function getATSHistory() {
    try {
        const savedHistory =
            localStorage.getItem(ATS_HISTORY_KEY);

        const parsedHistory = savedHistory
            ? JSON.parse(savedHistory)
            : [];

        return Array.isArray(parsedHistory)
            ? parsedHistory
            : [];

    } catch (error) {
        console.error("History loading error:", error);
        return [];
    }
}

// SAVE NEW ATS ANALYSIS

function saveATSHistory(report, resumeName) {
    try {
        const history = getATSHistory();

        const record = {
            id: Date.now().toString(),
            type: "ATS",
            resumeName: resumeName || "Resume",
            date: new Date().toISOString(),
            atsScore: report.atsScore,
            qualityScore: report.qualityScore,
            pages: report.pages,
            wordCount: report.wordCount,
            report: report
        };

        history.unshift(record);

        // Keep only the latest 30 records.
        localStorage.setItem(
            ATS_HISTORY_KEY,
            JSON.stringify(history.slice(0, 30))
        );

        renderATSHistory();

    } catch (error) {
        console.error("History saving error:", error);

        alert(
            "Analysis completed, but history could not be saved."
        );
    }
}

// DISPLAY ATS HISTORY

function renderATSHistory() {
    const historyList =
        document.getElementById("historyList");

    if (!historyList) return;

    const history = getATSHistory();

    if (history.length === 0) {
        historyList.innerHTML = `
            <div class="score-box">
                <h3>No Analysis History Yet</h3>
                <p>Your previous ATS analyses will appear here.</p>
            </div>
        `;

        return;
    }

    historyList.innerHTML = history.map(item => `
        <div class="score-box" style="margin-bottom:15px;">

            <h3>${escapeHTML(item.resumeName || "Resume")}</h3>

            <p>
                <strong>Analysis Type:</strong>
                ATS Evaluation
            </p>

            <p>
                ${escapeHTML(
                    item.date
                        ? new Date(item.date).toLocaleString()
                        : "Date unavailable"
                )}
            </p>

            <p>
                <strong>ATS Score:</strong>
                ${Number(item.atsScore) || 0}/100
            </p>

            <p>
                <strong>Resume Quality:</strong>
                ${Number(item.qualityScore) || 0}/100
            </p>

            <p>
                <strong>Pages:</strong>
                ${Number(item.pages) || 0}
                &nbsp; | &nbsp;
                <strong>Words:</strong>
                ${Number(item.wordCount) || 0}
            </p>

            <button
                type="button"
                class="primary-button"
                data-view-history="${escapeHTML(item.id)}">
                View Analysis
            </button>

            <button
                type="button"
                class="primary-button"
                data-delete-history="${escapeHTML(item.id)}"
                style="margin-left:8px;">
                Delete
            </button>

        </div>
    `).join("");
}

// ==========================================
// HISTORY BUTTON ACTIONS
// ==========================================

const historyListElement =
    document.getElementById("historyList");

if (historyListElement) {
    historyListElement.addEventListener("click", event => {

        const viewButton =
            event.target.closest("[data-view-history]");

        const deleteButton =
            event.target.closest("[data-delete-history]");

        // VIEW PREVIOUS ANALYSIS

        if (viewButton) {
            const id = viewButton.dataset.viewHistory;

            const record = getATSHistory().find(
                item => item.id === id
            );

            if (record && record.report) {
                displayResults(
                    record.report,
                    record.resumeName
                );

                document.getElementById("ats-checker")
                    ?.scrollIntoView({
                        behavior: "smooth"
                    });
            }
        }

        // DELETE ONE ANALYSIS

        if (deleteButton) {
            const id =
                deleteButton.dataset.deleteHistory;

            try {
                const updatedHistory =
                    getATSHistory().filter(
                        item => item.id !== id
                    );

                localStorage.setItem(
                    ATS_HISTORY_KEY,
                    JSON.stringify(updatedHistory)
                );

                renderATSHistory();

            } catch (error) {
                console.error(
                    "History deletion error:",
                    error
                );

                alert(
                    "Unable to delete this history record."
                );
            }
        }
    });
}

// ==========================================
// CLEAR ALL ATS HISTORY
// ==========================================

const clearHistoryButton =
    document.getElementById("clearHistoryButton");

if (clearHistoryButton) {
    clearHistoryButton.addEventListener("click", () => {

        const history = getATSHistory();

        if (history.length === 0) {
            alert("There is no history to clear.");
            return;
        }

        const confirmed = confirm(
            "Are you sure you want to delete all ATS analysis history?"
        );

        if (!confirmed) return;

        try {
            localStorage.removeItem(ATS_HISTORY_KEY);

            renderATSHistory();

            alert("ATS analysis history cleared successfully.");

        } catch (error) {
            console.error(
                "History clearing error:",
                error
            );

            alert("Unable to clear analysis history.");
        }
    });
}

// ==========================================
// LOAD HISTORY WHEN PAGE OPENS
// ==========================================

renderATSHistory();

// ==========================================
// DISPLAY SCORE CARD
// ==========================================

function renderScoreCard(title, score, description) {
    const rating = scoreLabel(score);

    return `
        <div class="score-box dual-score-card">

            <p>${escapeHTML(title)}</p>

            <h3 style="
                color:${rating.color};
                font-size:42px;
                margin:8px 0;
            ">
                ${score}/100
            </h3>

            <strong style="color:${rating.color};">
                ${rating.label}
            </strong>

            <div class="overall-score-track">
                <div
                    class="overall-score-fill"
                    style="
                        width:${score}%;
                        background:${rating.color};
                    "
                ></div>
            </div>

            <p class="score-note">
                ${escapeHTML(description)}
            </p>

        </div>
    `;
}

// ==========================================
// DISPLAY SECTION BREAKDOWN
// ==========================================

function renderCheckList(checks) {
    return checks.map(item => {

        const percentage = Math.round(
            (item.score / item.max) * 100
        );

        const color =
            percentage >= 80 ? "#16a36a" :
            percentage >= 60 ? "#d69a32" :
            "#d9534f";

        const status =
            percentage >= 80 ? "Good" :
            percentage >= 60 ? "Needs Improvement" :
            "Needs Attention";

        const statusClass =
            percentage >= 80 ? "good" :
            percentage >= 60 ? "needs-improvement" :
            "missing";

        return `
            <div class="section-score-item">

                <div class="section-score-heading">

                    <strong class="section-score-name">
                        ${escapeHTML(item.name)}
                    </strong>

                    <div class="section-score-right">

                        <span class="section-score-value">
                            ${item.score}/${item.max}
                        </span>

                        <span class="section-status ${statusClass}">
                            ${status}
                        </span>

                    </div>

                </div>

                <div class="section-score-track">

                    <div
                        class="section-score-fill"
                        style="
                            width:${percentage}%;
                            background:${color};
                        "
                    ></div>

                </div>

            </div>
        `;
    }).join("");
}

// ==========================================
// DISPLAY IMPROVEMENTS
// ==========================================

function renderIssues(items) {
    if (!items.length) {
        return `
            <li>
                No major issues were identified by these preliminary automated checks.
            </li>
        `;
    }

    return items.map(item => `
        <li>
            <strong>${escapeHTML(item.section)}:</strong>
            ${escapeHTML(item.message)}
        </li>
    `).join("");
}

// ==========================================
// DOWNLOAD ATS ANALYSIS REPORT
// ==========================================

function downloadATSReport(
    report,
    resumeNameOverride = ""
) {
    const selectedFile = fileInput?.files?.[0];

    const resumeName =
        resumeNameOverride ||
        (selectedFile ? selectedFile.name : "Resume");

    const reportDate = new Date().toLocaleString();

    function renderReportBreakdown(checks) {
        return checks.map(item => {

            const percentage = Math.round(
                (item.score / item.max) * 100
            );

            const status =
                percentage >= 80 ? "Strong" :
                percentage >= 60 ? "Review" :
                "Improve";

            return `
                <div class="breakdown-item">

                    <div class="breakdown-heading">

                        <strong>
                            ${escapeHTML(item.name)}
                        </strong>

                        <span>
                            ${item.score}/${item.max}
                            (${percentage}%) · ${status}
                        </span>

                    </div>

                    <div class="track">
                        <div
                            class="fill"
                            style="width:${percentage}%"
                        ></div>
                    </div>

                </div>
            `;
        }).join("");
    }

    function renderReportIssues(items) {
        if (!items || !items.length) {
            return "<li>No major issues were identified by these checks.</li>";
        }

        return items.map(item => `
            <li>
                <strong>${escapeHTML(item.section)}:</strong>
                ${escapeHTML(item.message)}
            </li>
        `).join("");
    }

    function renderReportSuggestions(items) {
        if (!items || !items.length) {
            return "<li>No additional suggestions.</li>";
        }

        return items.map(item =>
            `<li>${escapeHTML(item)}</li>`
        ).join("");
    }

    function ratingClass(score) {
        if (score >= 85) return "strong";
        if (score >= 70) return "good";
        if (score >= 50) return "moderate";

        return "weak";
    }

    const reportHTML = `<!DOCTYPE html>
<html lang="en">

<head>

<meta charset="UTF-8">

<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>ResumeLens ATS Evaluation Report</title>

<style>

* {
    box-sizing: border-box;
}

body {
    max-width: 850px;
    margin: 28px auto;
    padding: 24px;
    color: #20372d;
    background: #fff;
    font: 14px/1.55 Arial, Helvetica, sans-serif;
}

h1, h2, h3, p {
    overflow-wrap: anywhere;
}

h1 {
    color: #087a50;
    font-size: 29px;
    margin: 0 0 4px;
}

h2 {
    color: #087a50;
    font-size: 18px;
    margin: 0 0 12px;
}

h3 {
    color: #087a50;
    font-size: 14px;
    margin: 0 0 8px;
}

.header {
    border-bottom: 3px solid #087a50;
    padding-bottom: 14px;
    margin-bottom: 17px;
}

.subtitle {
    color: #65766d;
    margin: 0;
}

.metadata {
    background: #f3f1e7;
    border-radius: 8px;
    padding: 12px 15px;
    margin-bottom: 14px;
}

.metadata p {
    margin: 3px 0;
}

.score-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin: 14px 0;
}

.score-card,
.section {
    border: 1px solid #d8dfd3;
    border-radius: 9px;
    padding: 14px;
    margin: 13px 0;
    background: #fffef9;
    break-inside: avoid;
    page-break-inside: avoid;
}

.score-card {
    background: #eaf2e9;
    text-align: center;
}

.score {
    font-size: 38px;
    line-height: 1.2;
    font-weight: 700;
    margin: 8px 0;
}

.strong {
    color: #087a50;
}

.good {
    color: #087f8c;
}

.moderate {
    color: #b47d1b;
}

.weak {
    color: #c2413b;
}

.score-label {
    font-weight: 700;
}

.breakdown-item {
    margin: 13px 0;
    break-inside: avoid;
    page-break-inside: avoid;
}

.breakdown-heading {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 6px;
}

.breakdown-heading span {
    color: #52675a;
    text-align: right;
}

.track {
    height: 9px;
    background: #e5ebe1;
    border-radius: 20px;
    overflow: hidden;
}

.fill {
    height: 100%;
    background: #087a50;
    border-radius: 20px;
}

ul {
    padding-left: 21px;
    margin: 8px 0;
}

li {
    margin-bottom: 8px;
    overflow-wrap: anywhere;
}

.disclaimer {
    background: #f3f1e7;
    border-left: 4px solid #087a50;
    padding: 13px;
    margin-top: 18px;
    color: #53665a;
    font-size: 11px;
}

.print-button {
    background: #087a50;
    color: #fff;
    border: 0;
    border-radius: 7px;
    padding: 11px 18px;
    cursor: pointer;
    margin-bottom: 18px;
    font-size: 14px;
}

@page {
    size: A4;
    margin: 14mm;
}

@media print {

    body {
        max-width: none;
        margin: 0;
        padding: 0;
        font-size: 10.5px;
    }

    .print-button {
        display: none !important;
    }

    .section,
    .score-card,
    .breakdown-item {
        break-inside: avoid;
        page-break-inside: avoid;
    }

    h1, h2, h3 {
        break-after: avoid;
        page-break-after: avoid;
    }

    p, li {
        orphans: 3;
        widows: 3;
    }

    * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
    }
}

@media screen and (max-width: 600px) {

    body {
        margin: 10px;
        padding: 14px;
    }

    .score-grid {
        grid-template-columns: 1fr;
    }

    .breakdown-heading {
        flex-wrap: wrap;
    }
}

</style>

</head>

<body>

<button class="print-button" onclick="window.print()">
    Print / Save as PDF
</button>

<header class="header">

    <h1>ResumeLens</h1>

    <p class="subtitle">
        Universal ATS and Resume Quality Evaluation Report
    </p>

</header>

<div class="metadata">

    <p>
        <strong>Resume:</strong>
        ${escapeHTML(resumeName)}
    </p>

    <p>
        <strong>Analysis date:</strong>
        ${escapeHTML(reportDate)}
    </p>

    <p>
        <strong>Pages:</strong>
        ${Number(report.pages) || 0}
    </p>

    <p>
        <strong>Word count:</strong>
        ${Number(report.wordCount) || 0}
    </p>

</div>

<h2>Overall Evaluation</h2>

<div class="score-grid">

    <section class="score-card">

        <h3>ATS Compatibility Score</h3>

        <div class="score ${ratingClass(report.atsScore)}">
            ${report.atsScore}/100
        </div>

        <div class="score-label ${ratingClass(report.atsScore)}">
            ${escapeHTML(scoreLabel(report.atsScore).label)}
        </div>

        <p>
            PDF extraction and common resume section recognition.
        </p>

    </section>

    <section class="score-card">

        <h3>Resume Quality Score</h3>

        <div class="score ${ratingClass(report.qualityScore)}">
            ${report.qualityScore}/100
        </div>

        <div class="score-label ${ratingClass(report.qualityScore)}">
            ${escapeHTML(scoreLabel(report.qualityScore).label)}
        </div>

        <p>
            Skills, education, projects and resume presentation.
        </p>

    </section>

</div>

<section class="section">

    <h2>ATS Compatibility Breakdown</h2>

    ${renderReportBreakdown(report.atsChecks)}

</section>

<section class="section">

    <h2>Resume Quality Breakdown</h2>

    ${renderReportBreakdown(report.qualityChecks)}

</section>

<section class="section">

    <h2>ATS Improvements Needed</h2>

    <ul>
        ${renderReportIssues(report.atsImprovements)}
    </ul>

</section>

<section class="section">

    <h2>Resume Quality Improvements</h2>

    <ul>
        ${renderReportIssues(report.qualityImprovements)}
    </ul>

</section>

<section class="section">

    <h2>Smart Suggestions</h2>

    <ul>
        ${renderReportSuggestions(report.suggestions)}
    </ul>

</section>

<div class="disclaimer">

    <strong>Important:</strong>

    ResumeLens provides transparent, rule-based estimates.
    These are not scores from Jobscan, Resume Worded, Teal,
    an employer's ATS or any other vendor.

    This universal checker does not measure job-description match,
    guarantee parsing by every ATS or predict recruiter selection.

    It cannot fully inspect visual layout, embedded graphics,
    every font issue or grammar.

    Use the separate JD Analyzer for job-specific matching.
    Include only genuine skills, qualifications and achievements.

</div>

</body>
</html>`;

    const blob = new Blob(
        [reportHTML],
        { type: "text/html;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ResumeLens_ATS_Report.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

// ==========================================
// DISPLAY FINAL REPORT
// ==========================================

function displayResults(
    report,
    resumeNameOverride = ""
) {
    if (!results) return;

    results.innerHTML = `
        <div class="ats-report">

            <h2>Your Resume Evaluation</h2>

            <p class="section-score-description">
                ResumeLens provides two separate estimates.
                ATS compatibility estimates basic PDF text extraction,
                reading-flow and section-recognition signals.
                Resume quality evaluates how clearly your qualifications
                and practical work are presented.
            </p>

            <!-- TWO INDEPENDENT SCORES -->

            <div class="dual-score-grid">

                ${renderScoreCard(
                    "ATS Compatibility Score",
                    report.atsScore,
                    "How well the PDF text and common resume sections can be extracted and recognized."
                )}

                ${renderScoreCard(
                    "Resume Quality Score",
                    report.qualityScore,
                    "How effectively your resume communicates skills, education, projects and evidence."
                )}

            </div>

            <!-- ATS BREAKDOWN -->

            <div class="improvement-section">

                <h3>ATS Compatibility Breakdown</h3>

                <p class="section-score-description">
                    These are rule-based estimates from extracted PDF text.
                    Visual layout and employer-specific ATS behaviour
                    cannot be fully tested here.
                </p>

                <div class="section-scores-list">
                    ${renderCheckList(report.atsChecks)}
                </div>

            </div>

            <!-- QUALITY BREAKDOWN -->

            <div class="improvement-section">

                <h3>Resume Quality Breakdown</h3>

                <p class="section-score-description">
                    Freshers can use academic and personal
                    projects to demonstrate practical ability.
                </p>

                <div class="section-scores-list">
                    ${renderCheckList(report.qualityChecks)}
                </div>

            </div>

            <!-- ATS IMPROVEMENTS -->

            <div class="improvement-section">

                <h3>ATS Improvements Needed</h3>

                <ul>
                    ${renderIssues(report.atsImprovements)}
                </ul>

            </div>

            <!-- QUALITY IMPROVEMENTS -->

            <div class="improvement-section">

                <h3>Resume Quality Improvements</h3>

                <ul>
                    ${renderIssues(report.qualityImprovements)}
                </ul>

            </div>

            <!-- SMART SUGGESTIONS -->

            <div class="improvement-section">

                <h3>Smart Suggestions</h3>

                <ul>
                    ${(report.suggestions || []).map(item =>
                        `<li>${escapeHTML(item)}</li>`
                    ).join("")}
                </ul>

            </div>

            <!-- DOWNLOAD ATS REPORT -->

            <div class="report-download-section"
                 style="margin:22px 0;text-align:center;">

                <button
                    type="button"
                    id="downloadATSReportButton"
                    class="primary-button">

                    Download ATS Report ↓

                </button>

            </div>

            <!-- DISCLAIMER -->

            <div class="ats-disclaimer">

                <strong>Important:</strong>

                These are transparent, rule-based estimates
                created by ResumeLens. They are not scores
                from Jobscan, Resume Worded, Teal, an employer's
                ATS or any other vendor.

                Different ATS products and employers use
                different parsing and screening configurations.

                This universal checker does not measure
                job-description match, guarantee parsing by
                every ATS, or predict recruiter selection.

                It cannot fully inspect visual layout,
                embedded graphics, every font issue or grammar.

                Use the separate JD Analyzer for
                job-specific matching.

            </div>

        </div>
    `;

    // DOWNLOAD BUTTON ACTION

    const downloadButton =
        document.getElementById("downloadATSReportButton");

    if (downloadButton) {
        downloadButton.addEventListener("click", () => {
            downloadATSReport(
                report,
                resumeNameOverride
            );
        });
    }

    results.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// HTML SECURITY
// ==========================================

function escapeHTML(value) {
    return String(value).replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );
}
