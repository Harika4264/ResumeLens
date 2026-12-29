
/* ==========================================
   RESUMELENS - MOCK INTERVIEW
   VERSION 1
========================================== */

console.log("ResumeLens Mock Interview Loaded");

const questionBank = {

    technical: [
        {
            difficulty: "beginner",
            question: "What is Object-Oriented Programming?",
            answer: "Object-Oriented Programming (OOP) is a programming approach based on objects and classes. Its four main principles are encapsulation, inheritance, polymorphism and abstraction."
        },
        {
            difficulty: "beginner",
            question: "What is the difference between a primary key and a foreign key?",
            answer: "A primary key uniquely identifies each record in a database table. A foreign key is used to create a relationship between two tables by referring to the primary key of another table."
        },
        {
            difficulty: "intermediate",
            question: "What is the difference between a stack and a queue?",
            answer: "A stack follows LIFO (Last In, First Out), whereas a queue follows FIFO (First In, First Out). A stack is commonly used in function calls, while a queue is used in scheduling and task processing."
        },
        {
            difficulty: "intermediate",
            question: "What is the difference between HTTP and HTTPS?",
            answer: "HTTP transfers data between a browser and a server without encryption. HTTPS uses TLS encryption to protect communication and improve data confidentiality and integrity."
        },
        {
            difficulty: "advanced",
            question: "Explain SQL injection and how to prevent it.",
            answer: "SQL injection is a vulnerability where untrusted input changes the structure of a database query. It can be prevented using parameterized queries, prepared statements, input validation and least-privilege database accounts."
        },
        {
            difficulty: "advanced",
            question: "What is the difference between authentication and authorization?",
            answer: "Authentication verifies who a user is, while authorization determines what an authenticated user is allowed to access. Both are important for securing applications."
        }
    ],

    projects: [
        {
            difficulty: "beginner",
            question: "Explain one project you have developed.",
            answer: "Start by explaining the project's name, purpose, problem it solves, technologies used and your contribution. Then briefly describe its main features and what you learned."
        },
        {
            difficulty: "beginner",
            question: "Why did you choose the technologies used in your project?",
            answer: "Explain how each technology supports the project's requirements. For example, Python may be used for backend logic, Flask for web application development and SQLite or MySQL for data storage."
        },
        {
            difficulty: "intermediate",
            question: "What was the biggest challenge you faced while developing your project?",
            answer: "Describe a real technical challenge, explain how you investigated it, what solution you implemented and what you learned. Use a specific example from your own project."
        },
        {
            difficulty: "intermediate",
            question: "How did you test your project?",
            answer: "Explain the test cases you performed, including valid inputs, invalid inputs, boundary conditions and expected outputs. Mention any tools or debugging methods you actually used."
        },
        {
            difficulty: "advanced",
            question: "How would you improve the security and scalability of your project?",
            answer: "I would improve security through input validation, secure authentication, access controls, safe error handling and secure configuration. For scalability, I would consider database optimization, caching, modular architecture and appropriate deployment infrastructure."
        }
    ],

    hr: [
        {
            difficulty: "beginner",
            question: "Tell me about yourself.",
            answer: "I am a final-year B.Tech Computer Science student specializing in Cyber Security. I have knowledge of programming, databases, web development and cybersecurity fundamentals. I have worked on academic projects that helped me improve my technical and problem-solving skills. I am eager to learn and begin my professional career."
        },
        {
            difficulty: "beginner",
            question: "Why should we hire you as a fresher?",
            answer: "As a fresher, I bring a willingness to learn, adaptability and a strong interest in technology. I have developed academic projects that helped me apply my knowledge practically. I am ready to learn from experienced team members and contribute to the organization."
        },
        {
            difficulty: "intermediate",
            question: "What are your strengths and weaknesses?",
            answer: "My strengths include communication, quick learning and adaptability. One area I am improving is my confidence when speaking in unfamiliar situations. I am working on it by practising presentations and participating in discussions."
        },
        {
            difficulty: "intermediate",
            question: "Where do you see yourself in five years?",
            answer: "In five years, I see myself as a skilled professional with strong technical knowledge, practical experience and the ability to take responsibility for important tasks. I also want to continue learning and contribute to the organization's growth."
        },
        {
            difficulty: "advanced",
            question: "How would you handle criticism from your manager?",
            answer: "I would listen carefully, understand the feedback and identify areas where I need to improve. I would take constructive criticism positively and use it to improve my performance."
        }
    ],

    scenario: [
        {
            difficulty: "beginner",
            question: "What would you do if you were assigned a task you had never performed before?",
            answer: "I would first understand the requirements, research the topic and divide the task into smaller steps. If needed, I would ask my teammates or manager for guidance and complete the task while learning the required skills."
        },
        {
            difficulty: "beginner",
            question: "What would you do if you found an error in your work?",
            answer: "I would identify the cause of the error, correct it, test the solution and inform the relevant team members if necessary. I would also learn from the mistake to avoid repeating it."
        },
        {
            difficulty: "intermediate",
            question: "What would you do if you had multiple tasks with the same deadline?",
            answer: "I would evaluate each task based on urgency and importance, organize them into a priority list and communicate with my manager if deadlines conflict. I would complete the tasks systematically."
        },
        {
            difficulty: "intermediate",
            question: "What would you do if a team member disagreed with your solution?",
            answer: "I would listen to their perspective, explain my reasoning and compare both approaches based on the requirements. I would focus on selecting the most effective solution rather than proving myself right."
        },
        {
            difficulty: "advanced",
            question: "You discover a possible security vulnerability in a company application. What would you do?",
            answer: "I would document the issue, assess its potential impact safely and report it through the organization's authorized security reporting process. I would avoid exploiting the vulnerability beyond the approved scope and follow the organization's remediation procedures."
        }
    ]
};


// HTML ELEMENTS

const setup = document.getElementById("mockSetup");
const session = document.getElementById("mockSession");
const summary = document.getElementById("mockSummary");

const categorySelect = document.getElementById("mockCategory");
const difficultySelect = document.getElementById("mockDifficulty");
const countSelect = document.getElementById("mockQuestionCount");

const startButton = document.getElementById("startMockButton");
const previousButton = document.getElementById("previousQuestionButton");
const nextButton = document.getElementById("nextQuestionButton");
const suggestedButton = document.getElementById("showSuggestedAnswer");
const restartButton = document.getElementById("restartMockButton");

const questionNumber = document.getElementById("mockQuestionNumber");
const progressPercent = document.getElementById("mockProgressPercent");
const progressBar = document.getElementById("mockProgressBar");

const questionCategory = document.getElementById("mockQuestionCategory");
const questionText = document.getElementById("mockQuestionText");
const answerInput = document.getElementById("mockAnswer");

const suggestedBox = document.getElementById("suggestedAnswerBox");
const suggestedText = document.getElementById("suggestedAnswerText");

const summaryText = document.getElementById("mockSummaryText");
const answerReview = document.getElementById("mockAnswerReview");
const message = document.getElementById("mockMessage");


// SESSION VARIABLES

let questions = [];
let currentIndex = 0;
let userAnswers = [];


// SHUFFLE QUESTIONS

function shuffleQuestions(array) {

    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];
    }

    return shuffled;
}


// GENERATE QUESTIONS

function generateQuestions() {

    const category = categorySelect.value;
    const difficulty = difficultySelect.value;
    const count = Number(countSelect.value);

    let availableQuestions = [];

    if (category === "mixed") {

        Object.values(questionBank).forEach(categoryQuestions => {

            availableQuestions.push(...categoryQuestions);

        });

    } else {

        availableQuestions = [...questionBank[category]];

    }

    if (difficulty !== "all") {

        availableQuestions = availableQuestions.filter(question => {

            return question.difficulty === difficulty;

        });

    }

    if (availableQuestions.length === 0) {

        message.textContent = "No questions available for this selection.";
        return;

    }

    questions = shuffleQuestions(availableQuestions).slice(0, count);

    userAnswers = questions.map(() => "");

    currentIndex = 0;

    setup.style.display = "none";
    summary.style.display = "none";
    session.style.display = "block";

    displayQuestion();

}


// DISPLAY QUESTION

function displayQuestion() {

    const question = questions[currentIndex];

    questionNumber.textContent =
        `Question ${currentIndex + 1} of ${questions.length}`;

    const percentage = Math.round(
        (currentIndex / questions.length) * 100
    );

    progressPercent.textContent =
        `${percentage}% Completed`;

    progressBar.style.width = `${percentage}%`;

    questionCategory.textContent =
        question.difficulty.toUpperCase();

    questionText.textContent = question.question;

    answerInput.value = userAnswers[currentIndex];

    suggestedText.textContent = question.answer;

    suggestedBox.style.display = "none";

    previousButton.disabled = currentIndex === 0;

    if (currentIndex === questions.length - 1) {

        nextButton.textContent = "Finish Interview ✓";

    } else {

        nextButton.textContent = "Save & Next →";

    }

}


// SAVE CURRENT ANSWER

function saveAnswer() {

    userAnswers[currentIndex] = answerInput.value.trim();

}


// NEXT QUESTION

function nextQuestion() {

    saveAnswer();

    if (currentIndex < questions.length - 1) {

        currentIndex++;

        displayQuestion();

    } else {

        finishInterview();

    }

}


// PREVIOUS QUESTION

function previousQuestion() {

    saveAnswer();

    if (currentIndex > 0) {

        currentIndex--;

        displayQuestion();

    }

}


// SHOW SUGGESTED ANSWER

function showSuggestedAnswer() {

    suggestedBox.style.display = "block";

    suggestedButton.textContent = "Suggested Answer Shown";

}


// FINISH INTERVIEW

function finishInterview() {

    saveAnswer();

    session.style.display = "none";
    summary.style.display = "block";

    progressBar.style.width = "100%";
    progressPercent.textContent = "100% Completed";

    const answeredCount = userAnswers.filter(answer => {

        return answer.trim().length > 0;

    }).length;

    summaryText.textContent =
        `You completed ${questions.length} questions and attempted ${answeredCount} answers. Review your answers and compare them with the suggested answers.`;

    answerReview.innerHTML = "";

    questions.forEach((question, index) => {

        const card = document.createElement("div");

        card.className = "mock-review-card";

        const heading = document.createElement("h3");
        heading.textContent = `Question ${index + 1}: ${question.question}`;

        const yourHeading = document.createElement("h4");
        yourHeading.textContent = "Your Answer";

        const yourAnswer = document.createElement("p");
        yourAnswer.textContent =
            userAnswers[index] || "Not attempted.";

        const suggestedHeading = document.createElement("h4");
        suggestedHeading.textContent = "Suggested Answer";

        const suggestedAnswer = document.createElement("p");
        suggestedAnswer.textContent = question.answer;

        card.append(
            heading,
            yourHeading,
            yourAnswer,
            suggestedHeading,
            suggestedAnswer
        );

        answerReview.appendChild(card);

    });

}


// RESTART INTERVIEW

function restartInterview() {

    questions = [];
    userAnswers = [];
    currentIndex = 0;

    answerInput.value = "";

    setup.style.display = "block";
    session.style.display = "none";
    summary.style.display = "none";

    message.textContent = "";

}


// EVENT LISTENERS

startButton.addEventListener("click", generateQuestions);

previousButton.addEventListener("click", previousQuestion);

nextButton.addEventListener("click", nextQuestion);

suggestedButton.addEventListener("click", showSuggestedAnswer);

restartButton.addEventListener("click", restartInterview);

