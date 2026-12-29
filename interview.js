
/* =========================================================
   RESUMELENS - INTERVIEWREADY
   VERSION 2

   FEATURES:
   1. Resume PDF upload and extraction
   2. Resume skill detection
   3. Technical interview questions
   4. Project-based questions
   5. HR questions
   6. Scenario-based questions
   7. Beginner, Intermediate and Advanced levels
   8. Suggested answers for every question
   9. Download Questions and Answers as PDF
   10. Interview preparation history
========================================================= */

console.log("ResumeLens InterviewReady Version 2 Loaded");

// ---------------------------------------------------------
// HTML ELEMENTS
// ---------------------------------------------------------

const resumeInput = document.getElementById("interviewResume");
const fileNameDisplay = document.getElementById("interviewFileName");
const generateButton = document.getElementById("generateInterviewButton");
const message = document.getElementById("interviewMessage");
const questionList = document.getElementById("questionList");
const resultsSection = document.getElementById("interviewResults");
const downloadButton = document.getElementById("downloadQuestionsButton");
const historyContainer = document.getElementById("interviewHistory");
const clearHistoryButton = document.getElementById("clearInterviewHistory");

const difficultySelect = document.getElementById("difficultyLevel");

const HISTORY_KEY = "resumelens_interview_history";

let resumeText = "";
let resumeSkills = [];
let generatedQuestions = [];

// ---------------------------------------------------------
// PDF.JS CONFIGURATION
// ---------------------------------------------------------

if (typeof pdfjsLib !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// ---------------------------------------------------------
// QUESTION DATABASE
// ---------------------------------------------------------

const technicalQuestions = {

    Python: {
        beginner: [
            "What is Python and why is it popular?",
            "What is the difference between a list and a tuple?",
            "What are Python dictionaries?"
        ],
        intermediate: [
            "What is the difference between mutable and immutable objects?",
            "What is exception handling in Python?",
            "What are decorators in Python?"
        ],
        advanced: [
            "How does memory management work in Python?",
            "What is the Global Interpreter Lock?",
            "How would you improve the performance of a Python application?"
        ]
    },

    Java: {
        beginner: [
            "What is Java and what are its main features?",
            "What is the difference between JDK, JRE and JVM?",
            "What is the difference between a class and an object?"
        ],
        intermediate: [
            "Explain the four pillars of Object-Oriented Programming.",
            "What is the difference between an interface and an abstract class?",
            "What is exception handling in Java?"
        ],
        advanced: [
            "How does garbage collection work in Java?",
            "What is multithreading and why is it useful?",
            "How does HashMap work internally?"
        ]
    },

    SQL: {
        beginner: [
            "What is SQL?",
            "What is a primary key?",
            "What is the difference between DELETE and DROP?"
        ],
        intermediate: [
            "Explain the different types of SQL joins.",
            "What is database normalization?",
            "What is the difference between WHERE and HAVING?"
        ],
        advanced: [
            "What are database indexes?",
            "Explain ACID properties.",
            "How would you optimize a slow SQL query?"
        ]
    },

    JavaScript: {
        beginner: [
            "What is JavaScript?",
            "What is the difference between let, const and var?",
            "What is the DOM?"
        ],
        intermediate: [
            "What is the difference between == and ===?",
            "What are promises in JavaScript?",
            "What is event bubbling?"
        ],
        advanced: [
            "Explain the JavaScript event loop.",
            "What are closures in JavaScript?",
            "How does asynchronous programming work in JavaScript?"
        ]
    },

    Cybersecurity: {
        beginner: [
            "What is cybersecurity?",
            "What is the difference between a threat and a vulnerability?",
            "What is the CIA triad?"
        ],
        intermediate: [
            "What is phishing and how can it be identified?",
            "What is the difference between encryption and hashing?",
            "What is vulnerability assessment?"
        ],
        advanced: [
            "Explain the steps involved in incident response.",
            "How would you prioritize multiple security vulnerabilities?",
            "How would you investigate suspicious network activity?"
        ]
    },

    "Network Security": {
        beginner: [
            "What is network security?",
            "What is a firewall?",
            "What is the difference between TCP and UDP?"
        ],
        intermediate: [
            "How does HTTPS protect communication?",
            "What is a man-in-the-middle attack?",
            "What is DNS and why is it important?"
        ],
        advanced: [
            "How would you investigate unusual network traffic?",
            "What is network segmentation?",
            "How would you secure a corporate network?"
        ]
    },

    Linux: {
        beginner: [
            "What is Linux?",
            "What are ls, cd and pwd commands?",
            "What is the purpose of the Linux terminal?"
        ],
        intermediate: [
            "How do Linux file permissions work?",
            "What is the difference between chmod and chown?",
            "How can you check running processes in Linux?"
        ],
        advanced: [
            "How would you investigate suspicious Linux processes?",
            "How would you analyze system logs?",
            "How would you improve Linux server security?"
        ]
    },

    Nmap: {
        beginner: [
            "What is Nmap?",
            "What is port scanning?",
            "What information can Nmap provide?"
        ],
        intermediate: [
            "What is service version detection?",
            "Why is port scanning useful in vulnerability assessment?",
            "How do you interpret open, closed and filtered ports?"
        ],
        advanced: [
            "How would you use Nmap during an authorized security assessment?",
            "What are the limitations of network scanning?",
            "How would you prioritize findings from a network scan?"
        ]
    },

    Wireshark: {
        beginner: [
            "What is Wireshark?",
            "What is packet analysis?",
            "What is a network packet?"
        ],
        intermediate: [
            "What are display filters in Wireshark?",
            "How can you identify TCP communication?",
            "How can Wireshark help troubleshoot network issues?"
        ],
        advanced: [
            "How would you investigate suspicious packet activity?",
            "How can encrypted traffic be analyzed?",
            "How would you identify unusual communication patterns?"
        ]
    },

    Flask: {
        beginner: [
            "What is Flask?",
            "What is a route in Flask?",
            "What is the purpose of templates in Flask?"
        ],
        intermediate: [
            "How does Flask handle HTTP requests?",
            "How can Flask connect to an SQLite database?",
            "How would you implement user authentication in Flask?"
        ],
        advanced: [
            "How would you secure a Flask application?",
            "How would you handle errors in a Flask application?",
            "How would you structure a scalable Flask project?"
        ]
    },

    HTML: {
        beginner: [
            "What is HTML?",
            "What is the difference between div and span?",
            "What are HTML forms?"
        ],
        intermediate: [
            "What are semantic HTML elements?",
            "Why are labels important in forms?",
            "How can you improve HTML accessibility?"
        ],
        advanced: [
            "How would you improve the accessibility of a web application?",
            "What are the benefits of semantic HTML?",
            "How would you structure a large HTML application?"
        ]
    },

    CSS: {
        beginner: [
            "What is CSS?",
            "What is the CSS box model?",
            "What is the difference between class and ID selectors?"
        ],
        intermediate: [
            "What is Flexbox?",
            "What is CSS Grid?",
            "What are media queries?"
        ],
        advanced: [
            "How does CSS specificity work?",
            "How would you build a responsive web application?",
            "How would you improve CSS maintainability?"
        ]
    },

    Git: {
        beginner: [
            "What is Git?",
            "What is GitHub?",
            "What is a Git commit?"
        ],
        intermediate: [
            "What is the difference between merge and rebase?",
            "What is a branch in Git?",
            "How do you resolve a merge conflict?"
        ],
        advanced: [
            "Explain a Git workflow for a development team.",
            "How would you recover from an accidental commit?",
            "Why is version control important in software development?"
        ]
    },

    OOP: {
        beginner: [
            "What is Object-Oriented Programming?",
            "What is a class and an object?",
            "What is inheritance?"
        ],
        intermediate: [
            "Explain encapsulation, abstraction, inheritance and polymorphism.",
            "What is the difference between method overloading and overriding?",
            "What is an interface?"
        ],
        advanced: [
            "What are SOLID principles?",
            "What is the difference between composition and inheritance?",
            "How does polymorphism improve code reusability?"
        ]
    },

    DBMS: {
        beginner: [
            "What is DBMS?",
            "What is a database?",
            "What is a foreign key?"
        ],
        intermediate: [
            "What is normalization?",
            "What are the different types of database relationships?",
            "What are ACID properties?"
        ],
        advanced: [
            "How do indexes improve database performance?",
            "What is transaction management?",
            "How would you improve database efficiency?"
        ]
    },

    "REST API": {
        beginner: [
            "What is an API?",
            "What is a REST API?",
            "What are GET and POST requests?"
        ],
        intermediate: [
            "What is the difference between PUT and PATCH?",
            "What are common HTTP status codes?",
            "How do you test REST APIs using Postman?"
        ],
        advanced: [
            "How would you secure a REST API?",
            "What is API rate limiting?",
            "How would you handle API failures?"
        ]
    },

    "Power BI": {
        beginner: [
            "What is Power BI?",
            "What is a dashboard?",
            "What is a report in Power BI?"
        ],
        intermediate: [
            "What is Power Query?",
            "What is DAX?",
            "How do relationships work in Power BI?"
        ],
        advanced: [
            "How would you optimize a Power BI report?",
            "What is row-level security?",
            "How would you design a useful business dashboard?"
        ]
    },

    Salesforce: {
        beginner: [
            "What is Salesforce?",
            "What is CRM?",
            "What are objects in Salesforce?"
        ],
        intermediate: [
            "What is the difference between a profile and a permission set?",
            "What is a Salesforce Flow?",
            "What is the difference between lookup and master-detail relationships?"
        ],
        advanced: [
            "What are governor limits in Salesforce?",
            "How would you automate a business process using Flow?",
            "How would you control access to Salesforce records?"
        ]
    }
};

// ---------------------------------------------------------
// PROJECT QUESTIONS
// ---------------------------------------------------------

const projectQuestions = {
    beginner: [
        "Explain your project and the problem it solves.",
        "Why did you choose this project?",
        "What technologies did you use?",
        "What was your individual contribution?",
        "Explain the main features of your project."
    ],

    intermediate: [
        "Explain the architecture of your project.",
        "How does data flow through your application?",
        "What challenges did you face during development?",
        "How did you test your project?",
        "How did you handle errors and invalid inputs?",
        "What security measures did you implement?"
    ],

    advanced: [
        "How would you improve the scalability of your project?",
        "What security weaknesses could exist in your application?",
        "If you had more time, what would you improve?",
        "How would you handle a large number of users?",
        "How would you redesign your project for production use?"
    ]
};

// ---------------------------------------------------------
// HR QUESTIONS
// ---------------------------------------------------------

const hrQuestions = {
    beginner: [
        "Tell me about yourself.",
        "Why should we hire you?",
        "What are your strengths?",
        "What is one weakness you are working to improve?",
        "Why are you interested in this role?",
        "Where do you see yourself in five years?"
    ],

    intermediate: [
        "How do you handle pressure and deadlines?",
        "Tell me about a challenge you faced and how you handled it.",
        "How do you learn a new technology?",
        "How do you handle feedback?",
        "Do you prefer working independently or in a team?",
        "Why do you want to join our company?"
    ],

    advanced: [
        "How would you handle a disagreement with a teammate?",
        "What would you do if you did not know how to complete a task?",
        "How would you respond if you made a mistake at work?",
        "How do you prioritize multiple tasks?",
        "What makes you different from other candidates?"
    ]
};

// ---------------------------------------------------------
// SCENARIO QUESTIONS
// ---------------------------------------------------------

const scenarioQuestions = {
    beginner: [
        "What would you do if your application stopped working?",
        "How would you handle a task you have never done before?",
        "What would you do if you found a mistake in your code?"
    ],

    intermediate: [
        "What would you do if a user reported a security issue?",
        "How would you troubleshoot an application that is running slowly?",
        "What would you do if a teammate disagreed with your solution?",
        "How would you handle an unexpected project deadline?"
    ],

    advanced: [
        "You discover a critical vulnerability before deployment. What would you do?",
        "A production application is unavailable. How would you investigate?",
        "You notice suspicious activity on a company network. What steps would you take?",
        "A project requirement changes close to the deadline. How would you respond?"
    ]
};

// ---------------------------------------------------------
// SKILL DETECTION
// ---------------------------------------------------------

const skillAliases = {
    Python: ["python", "flask", "django"],
    Java: ["java", "spring boot", "spring"],
    SQL: ["sql", "mysql", "sqlite", "postgresql"],
    JavaScript: ["javascript", "js", "node.js", "nodejs"],
    Cybersecurity: [
        "cybersecurity",
        "cyber security",
        "information security",
        "ethical hacking",
        "penetration testing",
        "vulnerability assessment",
        "soc"
    ],
    "Network Security": [
        "network security",
        "networking",
        "tcp",
        "udp",
        "firewall"
    ],
    Linux: ["linux", "kali linux", "ubuntu"],
    Nmap: ["nmap"],
    Wireshark: ["wireshark"],
    Flask: ["flask"],
    HTML: ["html", "html5"],
    CSS: ["css", "css3", "bootstrap"],
    Git: ["git", "github"],
    OOP: ["oop", "object oriented programming"],
    DBMS: ["dbms", "database management system"],
    "REST API": ["rest api", "restful api", "api testing", "postman"],
    "Power BI": ["power bi", "powerbi"],
    Salesforce: ["salesforce", "apex", "lightning web components", "lwc"]
};

function detectSkills(text) {

    const lowerText = text.toLowerCase();
    const found = [];

    Object.entries(skillAliases).forEach(([skill, aliases]) => {

        const matched = aliases.some(alias => {
            const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lowerText);
        });

        if (matched) {
            found.push(skill);
        }
    });

    return found;
}

// ---------------------------------------------------------
// PDF RESUME EXTRACTION
// ---------------------------------------------------------

async function extractResumeText(file) {

    if (!file) {
        throw new Error("Please select a resume PDF.");
    }

    if (file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Please upload a PDF file.");
    }

    if (typeof pdfjsLib === "undefined") {
        throw new Error("PDF reader library could not be loaded. Check your internet connection.");
    }

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let extractedText = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        const pageText = content.items
            .map(item => item.str)
            .join(" ");

        extractedText += pageText + "\n";
    }

    if (extractedText.trim().length < 30) {
        throw new Error("Could not extract enough text. Please upload a text-based PDF resume.");
    }

    return extractedText;
}

// ---------------------------------------------------------
// ANSWER DATABASE
// ---------------------------------------------------------

const answerBank = {

    Python: [
        "Python is a high-level, interpreted programming language. It is popular because of its simple syntax, readability and large collection of libraries.",
        "A list is mutable, which means its values can be changed. A tuple is immutable, which means its values cannot be changed after creation.",
        "A dictionary stores data as key-value pairs. Keys are unique and are used to retrieve their corresponding values."
    ],

    Java: [
        "Java is an object-oriented programming language. Its major features include platform independence, object-oriented design, security, robustness and automatic memory management.",
        "JDK is used to develop Java programs. JRE provides the environment to run Java programs. JVM executes Java bytecode.",
        "A class is a blueprint that defines properties and methods. An object is an instance of that class."
    ],

    SQL: [
        "SQL stands for Structured Query Language. It is used to create, retrieve, update and manage data in relational databases.",
        "A primary key uniquely identifies each record in a table. It cannot contain duplicate or NULL values.",
        "DELETE removes selected rows, while DROP removes the entire database object such as a table."
    ],

    JavaScript: [
        "JavaScript is a programming language mainly used to make web pages interactive. It can also be used on the server through Node.js.",
        "var has function scope, while let and const have block scope. const prevents reassignment of the variable.",
        "The DOM stands for Document Object Model. It represents an HTML page as objects that JavaScript can access and modify."
    ],

    Cybersecurity: [
        "Cybersecurity is the practice of protecting systems, networks and data from unauthorized access, attacks and damage.",
        "A threat is a possible cause of harm. A vulnerability is a weakness that can be exploited. Risk is the potential impact and likelihood of that exploitation.",
        "The CIA triad represents Confidentiality, Integrity and Availability. These are three important goals of information security."
    ],

    "Network Security": [
        "Network security protects network infrastructure and data from unauthorized access, misuse and attacks.",
        "A firewall monitors and controls incoming and outgoing network traffic based on security rules.",
        "TCP is connection-oriented and provides reliable delivery. UDP is connectionless and has lower overhead but does not guarantee delivery."
    ],

    Linux: [
        "Linux is an open-source operating system widely used in servers, development environments and cybersecurity.",
        "ls lists directory contents, cd changes the current directory, and pwd displays the current working directory.",
        "The Linux terminal allows users to interact with the operating system using commands and scripts."
    ],

    Nmap: [
        "Nmap stands for Network Mapper. It is a tool used to discover hosts and services on computer networks.",
        "Port scanning checks network ports to identify which services may be listening on a system.",
        "Nmap can identify hosts, open ports, services and, where supported, service versions."
    ],

    Wireshark: [
        "Wireshark is a network protocol analyzer used to capture and inspect network traffic.",
        "Packet analysis means examining network packets to understand communication, troubleshoot issues and investigate suspicious activity.",
        "A network packet is a formatted unit of data transmitted across a network."
    ],

    Flask: [
        "Flask is a lightweight Python web framework used to build web applications and APIs.",
        "A route connects a URL to a Python function that handles the request.",
        "Templates allow Flask applications to generate dynamic HTML pages, commonly using the Jinja template engine."
    ],

    HTML: [
        "HTML stands for HyperText Markup Language. It defines the structure and content of web pages.",
        "A div is a block-level container, while a span is an inline container.",
        "HTML forms collect user input through elements such as text fields, buttons and dropdowns."
    ],

    CSS: [
        "CSS stands for Cascading Style Sheets. It controls the appearance and layout of web pages.",
        "The CSS box model consists of content, padding, border and margin.",
        "A class selector applies styles to elements with a particular class, while an ID selector targets an element with a particular ID."
    ],

    Git: [
        "Git is a distributed version control system used to track changes in source code.",
        "GitHub is a hosting platform for Git repositories. It supports collaboration and project management.",
        "A commit is a saved snapshot of changes in a Git repository."
    ],

    OOP: [
        "Object-Oriented Programming is a programming approach based on objects that combine data and methods.",
        "A class is a blueprint, and an object is an instance of a class.",
        "Inheritance allows one class to acquire properties and methods from another class."
    ],

    DBMS: [
        "DBMS stands for Database Management System. It is software used to store, organize and manage data.",
        "A database is an organized collection of data that can be accessed and managed.",
        "A foreign key is a field that refers to a key in another table and helps maintain relationships between tables."
    ],

    "REST API": [
        "An API allows different software applications to communicate. A REST API uses HTTP methods to access and manage resources.",
        "A REST API follows architectural principles that commonly use HTTP methods and resource-based URLs.",
        "GET retrieves data, while POST is commonly used to submit data or create a resource."
    ],

    "Power BI": [
        "Power BI is a Microsoft business intelligence tool used to analyze data and create interactive reports and dashboards.",
        "A dashboard presents important information and visualizations in one view.",
        "A report contains visualizations that help users explore and understand data."
    ],

    Salesforce: [
        "Salesforce is a cloud-based CRM platform used to manage customer relationships, sales, service and business processes.",
        "CRM stands for Customer Relationship Management. It helps organizations manage interactions with customers.",
        "Salesforce objects are structures used to store data. Examples include Account, Contact, Lead and Opportunity."
    ]
};

// ---------------------------------------------------------
// GET TECHNICAL ANSWERS
// ---------------------------------------------------------

function getTechnicalAnswer(question, skill, difficulty) {

    const q = question.toLowerCase();

    const answers = answerBank[skill];

    if (answers) {

        if (q.includes("difference between a list") ||
            q.includes("difference between mutable")) {
            return "A list is mutable and can be modified after creation. A tuple is immutable. Mutable objects can be changed, while immutable objects cannot be changed after creation.";
        }

        if (q.includes("jdk") || q.includes("jre") || q.includes("jvm")) {
            return "JDK contains development tools and the runtime environment. JRE provides the libraries and environment required to run Java applications. JVM executes Java bytecode.";
        }

        if (q.includes("class and an object") ||
            q.includes("class and object")) {
            return "A class is a blueprint that defines data and behavior. An object is an instance created from that class. For example, Car can be a class and a particular car can be an object.";
        }

        if (q.includes("four pillars") ||
            q.includes("encapsulation") ||
            q.includes("polymorphism")) {
            return "The four pillars are encapsulation, abstraction, inheritance and polymorphism. Encapsulation protects data, abstraction hides implementation details, inheritance supports reuse, and polymorphism allows different implementations through a common interface.";
        }

        if (q.includes("interface and an abstract")) {
            return "An interface defines a contract that implementing classes follow. An abstract class can contain both abstract and implemented methods, along with instance variables and constructors.";
        }

        if (q.includes("exception handling")) {
            return "Exception handling manages runtime errors so that an application can respond safely. In Java, try, catch, finally, throw and throws are commonly used. Python uses try, except and finally.";
        }

        if (q.includes("join")) {
            return "SQL joins combine records from two or more tables using related columns. INNER JOIN returns matching rows, LEFT JOIN keeps all rows from the left table, RIGHT JOIN keeps all rows from the right table, and FULL JOIN returns rows from both sides.";
        }

        if (q.includes("normalization")) {
            return "Normalization organizes database tables to reduce duplicate data and improve consistency. Common normal forms include 1NF, 2NF and 3NF.";
        }

        if (q.includes("where and having")) {
            return "WHERE filters individual rows before grouping. HAVING filters grouped results after GROUP BY.";
        }

        if (q.includes("delete and drop")) {
            return "DELETE removes rows from a table and can use a WHERE condition. DROP removes the entire database object. TRUNCATE removes all rows while keeping the table structure.";
        }

        if (q.includes("firewall")) {
            return "A firewall monitors network traffic and allows or blocks connections according to configured security rules. It helps prevent unauthorized network access.";
        }

        if (q.includes("cia triad")) {
            return "Confidentiality ensures that information is accessible only to authorized users. Integrity protects data from unauthorized changes. Availability ensures that systems and information remain accessible when needed.";
        }

        if (q.includes("phishing")) {
            return "Phishing is a social engineering attack in which an attacker impersonates a trusted source to trick users into revealing information or clicking malicious links. Warning signs include suspicious URLs, unexpected attachments and urgent requests.";
        }

        if (q.includes("encryption and hashing")) {
            return "Encryption is reversible using the correct decryption key. Hashing is designed to be one-way and produces a fixed-length digest. Encryption protects confidentiality, while hashing is commonly used for integrity checks and password verification.";
        }

        if (q.includes("vulnerability assessment")) {
            return "Vulnerability assessment identifies, analyzes and prioritizes security weaknesses in systems. The process generally includes defining scope, scanning, validating findings, prioritizing risks and recommending remediation.";
        }

        if (q.includes("incident response")) {
            return "Incident response generally includes preparation, identification, containment, eradication, recovery and lessons learned. The goal is to limit damage, restore services and prevent similar incidents.";
        }

        if (q.includes("port scanning")) {
            return "Port scanning checks ports on a system to understand which services may be listening. It should only be performed on systems where you have permission.";
        }

        if (q.includes("wireshark") || q.includes("packet")) {
            return "Wireshark captures and displays network packets. Analysts can use filters and packet details to troubleshoot communication and investigate unusual traffic. Encrypted content may not be readable without appropriate decryption material.";
        }

        if (q.includes("rest api") || q.includes("api")) {
            return "A REST API allows applications to communicate through HTTP. Common methods include GET, POST, PUT, PATCH and DELETE. APIs commonly exchange data in JSON format.";
        }

        if (q.includes("http status")) {
            return "Common HTTP status codes include 200 for success, 201 for resource creation, 400 for a bad request, 401 for unauthenticated access, 403 for forbidden access, 404 for not found and 500 for a server error.";
        }

        if (q.includes("git")) {
            return "Git tracks changes in source code. Common commands include git init, git add, git commit, git status, git push, git pull and git branch.";
        }

        if (q.includes("power query")) {
            return "Power Query is used to connect to data sources and clean or transform data before loading it into Power BI.";
        }

        if (q.includes("dax")) {
            return "DAX stands for Data Analysis Expressions. It is a formula language used in Power BI to create measures, calculated columns and calculated tables.";
        }

        if (q.includes("salesforce flow")) {
            return "Salesforce Flow is a declarative automation tool. It can automate business processes using elements such as assignments, decisions, records and actions.";
        }

        if (q.includes("profile and a permission")) {
            return "A profile defines a user's baseline permissions in Salesforce. Permission sets provide additional permissions without changing the user's profile.";
        }

        if (q.includes("tcp and udp")) {
            return "TCP is connection-oriented and provides reliable, ordered delivery. UDP is connectionless and has lower overhead but does not guarantee delivery.";
        }

        if (q.includes("media quer")) {
            return "CSS media queries apply styles based on screen characteristics such as width. They help create responsive layouts for different devices.";
        }

        if (q.includes("flexbox")) {
            return "Flexbox is a CSS layout model designed to arrange elements along a row or column. It helps align and distribute space between items.";
        }

        if (q.includes("grid")) {
            return "CSS Grid is a two-dimensional layout system that arranges elements in rows and columns. It is useful for creating structured page layouts.";
        }

        if (q.includes("event loop")) {
            return "The JavaScript event loop coordinates synchronous code, asynchronous callbacks and the call stack. It allows JavaScript to handle asynchronous operations without blocking the main thread.";
        }

        if (q.includes("promise")) {
            return "A Promise represents the eventual success or failure of an asynchronous operation. It can be pending, fulfilled or rejected.";
        }

        if (q.includes("linux file permissions") ||
            q.includes("chmod")) {
            return "Linux permissions define read, write and execute access for the owner, group and others. The chmod command changes permissions, while chown changes ownership.";
        }

        if (q.includes("nmap")) {
            return "Nmap is a network discovery and security auditing tool. It can identify hosts, open ports and services on authorized systems.";
        }

        return answers[0];
    }

    return "A good answer should begin with a clear definition, explain the main concept, and include a practical example. Connect your explanation to something you have studied or implemented.";
}

// ---------------------------------------------------------
// PROJECT ANSWERS
// ---------------------------------------------------------

function getProjectAnswer(question) {

    const q = question.toLowerCase();

    if (q.includes("problem it solves")) {
        return "My project was developed to solve a specific practical problem. It provides a structured solution using the technologies mentioned in my resume. I would explain the problem, the intended users and how the main features address it.";
    }

    if (q.includes("why did you choose")) {
        return "I chose this project because I wanted to apply my technical knowledge to a practical problem. It also helped me improve my development, debugging and problem-solving skills.";
    }

    if (q.includes("technologies")) {
        return "I selected the technologies based on the requirements of the project. Each technology had a specific purpose, such as frontend development, backend processing, database management or testing. I would explain the actual tools I used and why I selected them.";
    }

    if (q.includes("individual contribution")) {
        return "I was responsible for the tasks assigned to me, including understanding requirements, implementing features, testing and debugging. I would clearly explain the parts I personally developed rather than claiming work completed by others.";
    }

    if (q.includes("architecture")) {
        return "I would explain the architecture in layers: the user interface, application or backend logic, and database. I would describe how requests move between these components and how the application returns results.";
    }

    if (q.includes("data flow")) {
        return "I would explain how the user provides input, how the application validates it, how the backend processes it, and how the database stores or retrieves information. Finally, I would explain how the result is displayed.";
    }

    if (q.includes("challenges")) {
        return "One challenge during development was understanding how different components work together. I approached challenges by breaking the problem into smaller parts, checking documentation, testing possible solutions and debugging errors.";
    }

    if (q.includes("test")) {
        return "I tested the project by checking normal inputs, invalid inputs, boundary cases and important user workflows. I also verified whether the expected output was produced and fixed issues found during testing.";
    }

    if (q.includes("security")) {
        return "I would discuss the security measures actually implemented, such as input validation, password hashing, access control, secure configuration and error handling. I would also explain any security improvements that are still needed.";
    }

    if (q.includes("scalability")) {
        return "I would improve scalability by separating application components, optimizing database queries, adding appropriate caching and monitoring performance. The design should also support increased traffic and maintainability.";
    }

    return "Use a clear structure: explain the objective, your actual contribution, the technologies used, the implementation, the challenges and the result. Include only details that are true about your project.";
}

// ---------------------------------------------------------
// HR ANSWERS
// ---------------------------------------------------------

const hrAnswers = {

    "Tell me about yourself.":
        "I am a final-year student pursuing a degree in Computer Science. I have learned programming, databases and software development fundamentals. I enjoy learning new technologies and applying my knowledge through practical projects. I am looking for an entry-level opportunity where I can contribute, learn and grow professionally.",

    "Why should we hire you?":
        "As a fresher, I bring a willingness to learn, a strong interest in technology and a positive attitude. I am comfortable learning new concepts, working with others and taking responsibility for assigned tasks. I will put consistent effort into contributing to the team.",

    "What are your strengths?":
        "My strengths are communication, quick learning, adaptability and willingness to learn. I try to understand problems clearly and complete my work responsibly.",

    "What is one weakness you are working to improve?":
        "Sometimes I spend extra time checking my work because I want it to be accurate. I am improving by setting time limits, prioritizing tasks and balancing quality with efficiency.",

    "Why are you interested in this role?":
        "I am interested in this role because it matches my technical interests and gives me an opportunity to apply what I have learned. I also see it as a chance to develop practical skills and grow with the organization.",

    "Where do you see yourself in five years?":
        "In five years, I want to become a skilled professional with strong technical knowledge, practical experience and the ability to take responsibility for important tasks. I also want to keep learning and contribute to the organization's goals.",

    "How do you handle pressure and deadlines?":
        "I first understand the deadline and requirements. Then I divide the work into smaller tasks, prioritize important items and track my progress. If I face a blocker, I communicate early and ask for guidance when needed.",

    "Tell me about a challenge you faced and how you handled it.":
        "I would describe a real challenge from my academic or project experience. I would explain the situation, the action I personally took, and the result. I would also mention what I learned from that experience.",

    "How do you learn a new technology?":
        "I begin with the fundamentals, use official documentation or beginner tutorials, and then practice with small examples. I learn best by implementing something and resolving the errors I encounter.",

    "How do you handle feedback?":
        "I listen carefully, understand the areas that need improvement and apply the feedback to my work. I see constructive feedback as an opportunity to improve.",

    "Do you prefer working independently or in a team?":
        "I am comfortable with both. I can take responsibility for individual tasks, and I also value teamwork because sharing ideas and communicating helps achieve better results.",

    "Why do you want to join our company?":
        "I am interested in joining because the role offers an opportunity to learn and contribute. I would also like to understand more about the company's work, team and learning environment.",

    "How would you handle a disagreement with a teammate?":
        "I would listen to the teammate's point of view, explain my reasoning respectfully and compare the possible solutions. I would focus on the project requirements and choose the approach that best supports the team.",

    "What would you do if you did not know how to complete a task?":
        "I would first understand the task, research the relevant concepts and try a small solution. If I remained stuck, I would explain what I had tried and ask an experienced teammate for guidance.",

    "How would you respond if you made a mistake at work?":
        "I would take responsibility, inform the relevant person if necessary, understand the impact and work on correcting it. I would also identify the reason and take steps to avoid repeating the mistake.",

    "How do you prioritize multiple tasks?":
        "I consider deadlines, importance and dependencies. I break larger tasks into smaller steps, complete urgent and important work first, and communicate if priorities conflict.",

    "What makes you different from other candidates?":
        "I focus on learning continuously and applying what I learn through practical work. I am adaptable, open to feedback and willing to take responsibility as I develop my professional skills."
};

// ---------------------------------------------------------
// SCENARIO ANSWERS
// ---------------------------------------------------------

function getScenarioAnswer(question) {

    const q = question.toLowerCase();

    if (q.includes("vulnerability")) {
        return "I would first verify the vulnerability and assess its severity and potential impact. I would document the evidence, inform the security or development team, recommend appropriate remediation and verify the fix after it is applied.";
    }

    if (q.includes("suspicious activity") ||
        q.includes("network")) {
        return "I would examine available logs and network alerts, validate whether the activity is unusual, identify affected systems and follow the organization's incident response process. I would preserve relevant evidence and report findings to the security team.";
    }

    if (q.includes("application") && q.includes("slow")) {
        return "I would reproduce the issue, identify whether the problem is in the frontend, backend, database or network, and inspect logs and performance metrics. Then I would address the root cause and test the improvement.";
    }

    if (q.includes("production")) {
        return "I would first assess the impact and notify the responsible team. I would check monitoring alerts, application logs, recent changes and infrastructure status. After identifying the cause, I would follow the recovery process and document the incident.";
    }

    if (q.includes("deadline")) {
        return "I would review the remaining work, prioritize essential requirements, divide tasks and communicate any risks early. I would focus on delivering the most important functionality without ignoring quality.";
    }

    if (q.includes("teammate")) {
        return "I would listen to the teammate, understand the disagreement and compare both approaches using project requirements and evidence. I would aim for a respectful decision that benefits the project.";
    }

    if (q.includes("mistake") || q.includes("code")) {
        return "I would reproduce the issue, check the relevant code and logs, identify the cause, implement a fix and test it. I would also document the issue if necessary.";
    }

    return "I would first understand the situation, collect the relevant information, identify possible solutions, evaluate risks and take the most appropriate action. I would communicate with the team and verify the result.";
}

// ---------------------------------------------------------
// ANSWER GENERATOR
// ---------------------------------------------------------

function getSuggestedAnswer(item) {

    if (item.category === "Technical") {
        return getTechnicalAnswer(
            item.question,
            item.skill,
            item.difficulty
        );
    }

    if (item.category === "Project") {
        return getProjectAnswer(item.question);
    }

    if (item.category === "HR") {
        return hrAnswers[item.question] ||
            "Answer honestly using a short structure: explain your point, give a real example and connect it to the role.";
    }

    if (item.category === "Scenario") {
        return getScenarioAnswer(item.question);
    }

    return "Prepare a clear and relevant answer using your actual knowledge and experience.";
}

// ---------------------------------------------------------
// GET SELECTED CATEGORIES
// ---------------------------------------------------------

function getSelectedCategories() {

    return Array.from(
        document.querySelectorAll('input[name="questionCategory"]:checked')
    ).map(input => input.value);
}

// ---------------------------------------------------------
// QUESTION GENERATOR
// ---------------------------------------------------------

function generateInterviewQuestions() {

    const selectedCategories = getSelectedCategories();

    const difficulty = difficultySelect.value;

    if (!resumeText) {
        message.textContent = "Please upload your resume first.";
        return;
    }

    if (selectedCategories.length === 0) {
        message.textContent = "Please select at least one question category.";
        return;
    }

    if (!difficulty) {
        message.textContent = "Please select a difficulty level.";
        return;
    }

    const questions = [];

    // TECHNICAL QUESTIONS

    if (selectedCategories.includes("technical")) {

        if (resumeSkills.length === 0) {
            questions.push({
                question: "Explain the main technical skills mentioned in your resume.",
                category: "Technical",
                skill: "General",
                difficulty
            });
        }

        resumeSkills.forEach(skill => {

            const bank = technicalQuestions[skill];

            if (!bank || !bank[difficulty]) return;

            bank[difficulty].forEach(question => {

                questions.push({
                    question,
                    category: "Technical",
                    skill,
                    difficulty
                });
            });
        });
    }

    // PROJECT QUESTIONS

    if (selectedCategories.includes("projects")) {

        projectQuestions[difficulty].forEach(question => {

            questions.push({
                question,
                category: "Project",
                skill: "Projects",
                difficulty
            });
        });
    }

    // HR QUESTIONS

    if (selectedCategories.includes("hr")) {

        hrQuestions[difficulty].forEach(question => {

            questions.push({
                question,
                category: "HR",
                skill: "General",
                difficulty
            });
        });
    }

    // SCENARIO QUESTIONS

    if (selectedCategories.includes("scenario")) {

        scenarioQuestions[difficulty].forEach(question => {

            questions.push({
                question,
                category: "Scenario",
                skill: "General",
                difficulty
            });
        });
    }

    generatedQuestions = questions.map((item, index) => ({
        ...item,
        id: index + 1,
        answer: getSuggestedAnswer(item)
    }));

    if (generatedQuestions.length === 0) {
        message.textContent = "No questions could be generated. Check your selected categories.";
        return;
    }

    displayQuestions(generatedQuestions);

    saveInterviewHistory();

    message.textContent =
        `${generatedQuestions.length} questions generated successfully!`;

    resultsSection.scrollIntoView({
        behavior: "smooth"
    });
}

// ---------------------------------------------------------
// DISPLAY QUESTIONS AND ANSWERS
// ---------------------------------------------------------

function displayQuestions(questions) {

    questionList.innerHTML = "";

    questions.forEach((item, index) => {

        const card = document.createElement("div");
        card.className = "question-card";

        const heading = document.createElement("h3");
        heading.textContent = `Question ${index + 1}`;

        const category = document.createElement("p");
        category.textContent =
            `${item.category} | ${item.skill} | ${item.difficulty}`;

        const question = document.createElement("p");
        question.className = "interview-question";
        question.textContent = item.question;

        const answerHeading = document.createElement("h4");
        answerHeading.textContent = "Suggested Answer";

        const answer = document.createElement("p");
        answer.className = "interview-answer";
        answer.textContent = item.answer;

        card.appendChild(heading);
        card.appendChild(category);
        card.appendChild(question);
        card.appendChild(answerHeading);
        card.appendChild(answer);

        questionList.appendChild(card);
    });

    downloadButton.style.display = "inline-block";
}

// ---------------------------------------------------------
// DOWNLOAD QUESTIONS AND ANSWERS AS PDF
// ---------------------------------------------------------

function downloadInterviewPDF() {

    if (generatedQuestions.length === 0) {
        alert("Please generate interview questions first.");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF download library is not loaded. Please check your internet connection.");
        return;
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 15;
    const usableWidth = pageWidth - margin * 2;

    let y = 20;

    function addPageIfNeeded(requiredHeight = 10) {

        if (y + requiredHeight > pageHeight - 15) {
            doc.addPage();
            y = 20;
        }
    }

    function addWrappedText(text, fontSize, fontStyle, spacing = 6) {

        doc.setFont("helvetica", fontStyle);
        doc.setFontSize(fontSize);

        const lines = doc.splitTextToSize(
            String(text),
            usableWidth
        );

        const lineHeight = fontSize * 0.45 + 2;

        lines.forEach(line => {

            addPageIfNeeded(lineHeight);

            doc.text(line, margin, y);

            y += lineHeight;
        });

        y += spacing;
    }

    // TITLE

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);

    doc.text("ResumeLens - InterviewReady", margin, y);

    y += 10;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text("Interview Questions and Suggested Answers", margin, y);

    y += 7;

    doc.text(
        `Difficulty: ${difficultySelect.value}`,
        margin,
        y
    );

    y += 7;

    doc.text(
        `Total Questions: ${generatedQuestions.length}`,
        margin,
        y
    );

    y += 8;

    doc.setDrawColor(180);
    doc.line(margin, y, pageWidth - margin, y);

    y += 10;

    // QUESTIONS AND ANSWERS

    generatedQuestions.forEach((item, index) => {

        addPageIfNeeded(30);

        addWrappedText(
            `Question ${index + 1} - ${item.category}`,
            12,
            "bold",
            3
        );

        addWrappedText(
            item.question,
            11,
            "normal",
            3
        );

        addWrappedText(
            "Suggested Answer:",
            10,
            "bold",
            2
        );

        addWrappedText(
            item.answer,
            10,
            "normal",
            7
        );

        doc.setDrawColor(220);
        addPageIfNeeded(5);

        doc.line(margin, y, pageWidth - margin, y);

        y += 8;
    });

    // FOOTER

    const totalPages = doc.internal.getNumberOfPages();

    for (let i = 1; i <= totalPages; i++) {

        doc.setPage(i);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        doc.text(
            `ResumeLens InterviewReady | Page ${i} of ${totalPages}`,
            pageWidth / 2,
            pageHeight - 8,
            { align: "center" }
        );
    }

    doc.save("ResumeLens_Interview_Questions_Answers.pdf");
}

// ---------------------------------------------------------
// INTERVIEW HISTORY
// ---------------------------------------------------------

function getInterviewHistory() {

    try {
        return JSON.parse(
            localStorage.getItem(HISTORY_KEY) || "[]"
        );
    } catch (error) {
        console.error("History loading error:", error);
        return [];
    }
}

// ---------------------------------------------------------
// SAVE HISTORY
// ---------------------------------------------------------

function saveInterviewHistory() {

    if (generatedQuestions.length === 0) return;

    const history = getInterviewHistory();

    const record = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        resumeName: resumeInput.files[0]?.name || "Resume",
        difficulty: difficultySelect.value,
        questionCount: generatedQuestions.length,
        questions: generatedQuestions
    };

    history.unshift(record);

    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history.slice(0, 20))
        );
    } catch (error) {
        console.error("Could not save interview history:", error);
        message.textContent = "Questions generated, but history could not be saved.";
    }

    displayInterviewHistory();
}

// ---------------------------------------------------------
// DISPLAY HISTORY
// ---------------------------------------------------------

function displayInterviewHistory() {

    const history = getInterviewHistory();

    historyContainer.innerHTML = "";

    if (history.length === 0) {

        historyContainer.textContent = "No interview preparation history yet.";

        return;
    }

    history.forEach(record => {

        const card = document.createElement("div");
        card.className = "history-card";

        const title = document.createElement("h3");
        title.textContent = record.resumeName;

        const date = document.createElement("p");
        date.textContent = `Date: ${record.date}`;

        const details = document.createElement("p");
        details.textContent =
            `${record.questionCount} questions | ${record.difficulty}`;

        const viewButton = document.createElement("button");
        viewButton.textContent = "View Questions";
        viewButton.type = "button";

        viewButton.addEventListener("click", () => {

            generatedQuestions = record.questions || [];

            displayQuestions(generatedQuestions);

            resultsSection.scrollIntoView({
                behavior: "smooth"
            });

            message.textContent = "Previous interview preparation loaded.";
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", () => {

            deleteInterviewHistory(record.id);
        });

        card.appendChild(title);
        card.appendChild(date);
        card.appendChild(details);
        card.appendChild(viewButton);
        card.appendChild(deleteButton);

        historyContainer.appendChild(card);
    });
}

// ---------------------------------------------------------
// DELETE ONE HISTORY RECORD
// ---------------------------------------------------------

function deleteInterviewHistory(id) {

    const updatedHistory = getInterviewHistory().filter(
        record => record.id !== id
    );

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(updatedHistory)
    );

    displayInterviewHistory();
}

// ---------------------------------------------------------
// CLEAR ALL HISTORY
// ---------------------------------------------------------

function clearInterviewHistory() {

    const history = getInterviewHistory();

    if (history.length === 0) {
        alert("There is no history to clear.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete all interview history?"
    );

    if (!confirmed) return;

    localStorage.removeItem(HISTORY_KEY);

    displayInterviewHistory();
}

// ---------------------------------------------------------
// RESUME UPLOAD EVENT
// ---------------------------------------------------------

resumeInput.addEventListener("change", async function () {

    const file = this.files[0];

    resumeText = "";
    resumeSkills = [];
    generatedQuestions = [];

    questionList.innerHTML = "";
    downloadButton.style.display = "none";

    if (!file) {
        fileNameDisplay.textContent = "No file selected";
        message.textContent = "";
        return;
    }

    fileNameDisplay.textContent = file.name;

    message.textContent = "Reading your resume...";

    try {

        resumeText = await extractResumeText(file);

        resumeSkills = detectSkills(resumeText);

        message.textContent = resumeSkills.length > 0
            ? `Resume loaded! Detected skills: ${resumeSkills.join(", ")}`
            : "Resume loaded. No recognized technical skills were detected. General questions can still be generated.";

    } catch (error) {

        console.error(error);

        message.textContent = error.message;

        resumeText = "";
        resumeSkills = [];
    }
});

// ---------------------------------------------------------
// GENERATE BUTTON EVENT
// ---------------------------------------------------------

generateButton.addEventListener("click", function () {

    generateInterviewQuestions();

});

// ---------------------------------------------------------
// DOWNLOAD BUTTON EVENT
// ---------------------------------------------------------

downloadButton.addEventListener("click", function () {

    downloadInterviewPDF();

});

// ---------------------------------------------------------
// CLEAR HISTORY BUTTON EVENT
// ---------------------------------------------------------

clearHistoryButton.addEventListener("click", function () {

    clearInterviewHistory();

});

// ---------------------------------------------------------
// INITIALIZE PAGE
// ---------------------------------------------------------

displayInterviewHistory();

downloadButton.style.display = "none";

console.log("InterviewReady initialized successfully.");
