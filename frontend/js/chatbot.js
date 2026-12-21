"use strict";


/* =========================================================
   CHATBOT / RAG
========================================================= */


/* =========================================================
   DOM ELEMENTS
========================================================= */

const chatMessages =
    document.getElementById(
        "chatMessages"
    );

const chatForm =
    document.getElementById(
        "chatForm"
    );

const chatInput =
    document.getElementById(
        "chatInput"
    );

const chatSendButton =
    document.getElementById(
        "chatSendButton"
    );

const chatVideoTitle =
    document.getElementById(
        "chatVideoTitle"
    );

const chatVideoSubtitle =
    document.getElementById(
        "chatVideoSubtitle"
    );

const chatMessage =
    document.getElementById(
        "chatMessage"
    );

const chatTranscriptButton =
    document.getElementById(
        "chatTranscriptButton"
    );

const chatNotesButton =
    document.getElementById(
        "chatNotesButton"
    );



/* =========================================================
   VIDEO ID
========================================================= */

const chatVideoId =
    getCurrentVideoId();



/* =========================================================
   STATE
========================================================= */

let chatSending = false;



/* =========================================================
   LOAD CHAT PAGE
========================================================= */

async function loadChatPage() {

    if (!chatVideoId) {

        showChatStatus(
            "No video was selected.",
            "error"
        );

        return;
    }


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/video/${chatVideoId}`
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Unable to load video."
            );
        }


        setCurrentVideoId(
            data.id
        );


        if (data.filename) {

            setCurrentVideoName(
                data.filename
            );
        }


        renderChatVideoInfo(
            data
        );


        if (
            String(data.status)
                .toLowerCase() !==
            "processed"
        ) {

            showChatStatus(
                "This video must be processed before you can chat with it.",
                "error"
            );


            disableChatInput();


            return;
        }


        hideChatStatus();


    } catch (error) {

        console.error(
            "Chat page error:",
            error
        );


        showChatStatus(
            error.message ||
            "Unable to load the video.",
            "error"
        );
    }
}



/* =========================================================
   RENDER VIDEO INFORMATION
========================================================= */

function renderChatVideoInfo(video) {

    if (chatVideoTitle) {

        chatVideoTitle.textContent =
            video.filename ||
            "Chat with Video";
    }


    if (chatVideoSubtitle) {

        chatVideoSubtitle.textContent =
            "Ask questions and get answers from your video.";
    }


    if (chatTranscriptButton) {

        chatTranscriptButton.href =
            `transcript.html?id=${video.id}`;
    }


    if (chatNotesButton) {

        chatNotesButton.href =
            `notes.html?id=${video.id}`;
    }
}



/* =========================================================
   SEND MESSAGE
========================================================= */

async function sendChatMessage() {

    if (chatSending) {
        return;
    }


    const question =
        chatInput.value.trim();


    if (!question) {
        return;
    }


    addUserMessage(
        question
    );


    chatInput.value =
        "";


    chatSending = true;


    setChatSendingState(
        true
    );


    const loadingMessage =
        addAssistantLoadingMessage();


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/chat/${chatVideoId}`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        question: question,

                        top_k: 5

                    })
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Unable to generate an answer."
            );
        }


        removeMessage(
            loadingMessage
        );


        addAssistantMessage(
            data.answer ||
            "No answer was returned.",
            data.sources ||
            []
        );


    } catch (error) {

        console.error(
            "Chat error:",
            error
        );


        removeMessage(
            loadingMessage
        );


        addAssistantMessage(
            `Sorry, I couldn't answer that question. ${error.message || ""}`
        );


    } finally {

        chatSending = false;


        setChatSendingState(
            false
        );


        focusChatInput();
    }
}



/* =========================================================
   USER MESSAGE
========================================================= */

function addUserMessage(question) {

    const wrapper =
        document.createElement(
            "div"
        );


    wrapper.className =
        "chat-message user";


    wrapper.innerHTML = `

        <div class="message-content">

            <div class="message-bubble">

                ${escapeText(question)}

            </div>

        </div>

    `;


    chatMessages.appendChild(
        wrapper
    );


    scrollChatToBottom();
}



/* =========================================================
   ASSISTANT MESSAGE
========================================================= */

function addAssistantMessage(
    answer,
    sources = []
) {

    const wrapper =
        document.createElement(
            "div"
        );


    wrapper.className =
        "chat-message assistant";


    const sourcesHTML =
        createSourcesHTML(
            sources
        );


    wrapper.innerHTML = `

        <div class="message-avatar">
            AI
        </div>


        <div class="message-content">

            <div class="message-bubble">

                ${formatAnswer(answer)}

            </div>


            ${sourcesHTML}

        </div>

    `;


    chatMessages.appendChild(
        wrapper
    );


    scrollChatToBottom();
}



/* =========================================================
   LOADING MESSAGE
========================================================= */

function addAssistantLoadingMessage() {

    const wrapper =
        document.createElement(
            "div"
        );


    wrapper.className =
        "chat-message assistant";


    wrapper.innerHTML = `

        <div class="message-avatar">
            AI
        </div>


        <div class="message-content">

            <div class="message-bubble">

                <span class="typing-indicator">
                    Thinking...
                </span>

            </div>

        </div>

    `;


    chatMessages.appendChild(
        wrapper
    );


    scrollChatToBottom();


    return wrapper;
}



/* =========================================================
   FORMAT ANSWER
========================================================= */

function formatAnswer(answer) {

    if (!answer) {
        return "";
    }


    /*
     * Escape HTML first.
     */

    let text =
        escapeText(answer);


    /*
     * Convert basic line breaks.
     */

    text =
        text.replace(
            /\r\n/g,
            "\n"
        );


    text =
        text.replace(
            /\r/g,
            "\n"
        );


    /*
     * Convert new lines to HTML.
     */

    text =
        text.replace(
            /\n/g,
            "<br>"
        );


    return text;
}



/* =========================================================
   CREATE SOURCES
========================================================= */

function createSourcesHTML(
    sources
) {

    if (
        !Array.isArray(sources) ||
        sources.length === 0
    ) {

        return "";
    }


    return `

        <div class="answer-sources">

            <div class="sources-title">
                Sources from video
            </div>


            <div class="sources-list">

                ${sources
                    .map(
                        (source, index) =>
                            createAnswerSource(
                                source,
                                index
                            )
                    )
                    .join("")}

            </div>

        </div>

    `;
}



/* =========================================================
   CREATE SINGLE SOURCE
========================================================= */

function createAnswerSource(
    source,
    index
) {

    const start =
        Number(
            source.start || 0
        );


    const end =
        Number(
            source.end || start
        );


    const text =
        escapeText(
            source.text ||
            ""
        );


    return `

        <button
            type="button"
            class="answer-source"
            onclick="seekToSource(${start})"
        >

            <span class="source-number">
                ${index + 1}
            </span>


            <span class="source-time">

                ${formatTimestamp(start)}

                <span>
                    →
                </span>

                ${formatTimestamp(end)}

            </span>


            <span class="source-text">
                ${text}
            </span>

        </button>

    `;
}



/* =========================================================
   SEEK TO SOURCE
========================================================= */

function seekToSource(seconds) {

    /*
     * Save the requested timestamp so the video page
     * can optionally use it later.
     */

    sessionStorage.setItem(
        "chatSourceTime",
        String(seconds)
    );


    /*
     * Open the video page.
     */

    window.location.href =
        `video.html?id=${chatVideoId}`;
}



/* =========================================================
   REMOVE MESSAGE
========================================================= */

function removeMessage(
    element
) {

    if (
        element &&
        element.parentNode
    ) {

        element.parentNode.removeChild(
            element
        );
    }
}



/* =========================================================
   CHAT SENDING STATE
========================================================= */

function setChatSendingState(
    isSending
) {

    if (chatInput) {

        chatInput.disabled =
            isSending;
    }


    if (chatSendButton) {

        chatSendButton.disabled =
            isSending;


        chatSendButton.textContent =
            isSending
                ? "Thinking..."
                : "Send";
    }
}



/* =========================================================
   DISABLE CHAT
========================================================= */

function disableChatInput() {

    if (chatInput) {

        chatInput.disabled =
            true;

        chatInput.placeholder =
            "Video must be processed first.";
    }


    if (chatSendButton) {

        chatSendButton.disabled =
            true;
    }
}



/* =========================================================
   CHAT STATUS
========================================================= */

function showChatStatus(
    message,
    type = "info"
) {

    if (!chatMessage) {
        return;
    }


    chatMessage.textContent =
        message;


    chatMessage.className =
        `dashboard-message ${type}`;


    chatMessage.style.display =
        "block";
}



/* =========================================================
   HIDE CHAT STATUS
========================================================= */

function hideChatStatus() {

    if (!chatMessage) {
        return;
    }


    chatMessage.textContent =
        "";


    chatMessage.style.display =
        "none";
}



/* =========================================================
   SCROLL CHAT
========================================================= */

function scrollChatToBottom() {

    if (!chatMessages) {
        return;
    }


    chatMessages.scrollTop =
        chatMessages.scrollHeight;
}



/* =========================================================
   FOCUS INPUT
========================================================= */

function focusChatInput() {

    if (chatInput) {

        chatInput.focus();
    }
}



/* =========================================================
   FORM SUBMISSION
========================================================= */

if (chatForm) {

    chatForm.addEventListener(
        "submit",
        function (event) {

            event.preventDefault();

            sendChatMessage();

        }
    );
}



/* =========================================================
   ENTER KEY
========================================================= */

if (chatInput) {

    chatInput.addEventListener(
        "keydown",
        function (event) {

            /*
             * Enter sends the question.
             * Shift + Enter creates a new line.
             */

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendChatMessage();
            }

        }
    );
}



/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadChatPage();

        focusChatInput();

    }
);