
"use strict";

const notesVideoTitle = document.getElementById("notesVideoTitle");
const notesSubtitle = document.getElementById("notesSubtitle");
const generateNotesButton = document.getElementById("generateNotesButton");
const notesGenerationStatus = document.getElementById("notesGenerationStatus");
const notesContainer = document.getElementById("notesContainer");
const notesMessage = document.getElementById("notesMessage");
const notesTranscriptButton = document.getElementById("notesTranscriptButton");
const notesChatButton = document.getElementById("notesChatButton");

const notesVideoId = getCurrentVideoId();

let notesGenerating = false;
let notesExist = false;

function escapeHTML(value) {
    if (typeof escapeText === "function") {
        return escapeText(String(value ?? ""));
    }

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatNotesText(text) {
    return escapeHTML(text).replace(/\r\n|\r|\n/g, "<br>");
}

async function fetchJSON(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.detail || "Request failed.");
        error.status = response.status;
        throw error;
    }

    return data;
}

async function loadNotesPage() {
    if (!notesVideoId) {
        showNotesMessage("No video was selected.", "error");
        generateNotesButton.disabled = true;
        return;
    }

    try {
        showNotesMessage("Loading video information...", "info");

        const video = await fetchJSON(
            `${API_BASE_URL}/video/${encodeURIComponent(notesVideoId)}`
        );

        setCurrentVideoId(video.id);

        if (video.filename) {
            setCurrentVideoName(video.filename);
        }

        renderVideoInformation(video);

        if (String(video.status || "").toLowerCase() !== "processed") {
            generateNotesButton.disabled = true;
            showNotesMessage(
                "This video must be processed before generating notes.",
                "error"
            );
            return;
        }

        // Load existing notes first; do not generate automatically.
        try {
            const savedNotes = await fetchJSON(
                `${API_BASE_URL}/notes/${encodeURIComponent(notesVideoId)}`
            );

            renderNotes(savedNotes);
            setNotesAvailableState();
            showGenerationStatus("Saved notes loaded.");
            hideNotesMessage();
        } catch (error) {
            if (error.status === 404) {
                showGenerationStatus("No saved notes yet.");
                showNotesMessage(
                    "Generate AI notes once. They will be saved for future visits.",
                    "info"
                );
                generateNotesButton.disabled = false;
            } else {
                throw error;
            }
        }
    } catch (error) {
        console.error("Notes page error:", error);
        showNotesMessage(error.message || "Unable to load notes.", "error");
    }
}

function renderVideoInformation(video) {
    notesVideoTitle.textContent = video.filename || "AI Lecture Notes";

    notesSubtitle.textContent =
        "Your saved study material for this video.";

    notesTranscriptButton.href = `transcript.html?id=${video.id}`;
    notesChatButton.href = `chatbot.html?id=${video.id}`;
}

async function generateNotes() {
    if (notesGenerating || !notesVideoId) return;

    if (notesExist) {
        showNotesMessage(
            "Your notes are already saved. Use Download Word Document to export them.",
            "info"
        );
        return;
    }

    notesGenerating = true;
    generateNotesButton.disabled = true;
    generateNotesButton.textContent = "Generating...";
    showGenerationStatus("Generating and saving AI lecture notes...");
    showNotesMessage(
        "The AI is analyzing the transcript. Please wait.",
        "info"
    );

    try {
        const data = await fetchJSON(
            `${API_BASE_URL}/generate-notes/${encodeURIComponent(notesVideoId)}`,
            { method: "POST" }
        );

        renderNotes(data);
        setNotesAvailableState();
        showGenerationStatus("Notes generated and saved successfully.");
        showNotesMessage("Your study material is ready.", "success");
    } catch (error) {
        console.error("Notes generation error:", error);
        showGenerationStatus("Notes generation failed.");
        showNotesMessage(error.message || "Unable to generate notes.", "error");
        generateNotesButton.disabled = false;
    } finally {
        notesGenerating = false;

        if (!notesExist) {
            generateNotesButton.disabled = false;
            generateNotesButton.textContent = "Generate AI Notes";
        }
    }
}

function setNotesAvailableState() {
    notesExist = true;
    generateNotesButton.disabled = true;
    generateNotesButton.textContent = "Notes Saved";

    let downloadButton = document.getElementById("downloadNotesButton");

    if (!downloadButton) {
        downloadButton = document.createElement("a");
        downloadButton.id = "downloadNotesButton";
        downloadButton.className = "btn btn-primary";
        downloadButton.textContent = "Download Word Document";
        downloadButton.href =
            `${API_BASE_URL}/notes/${encodeURIComponent(notesVideoId)}/download`;
        downloadButton.style.marginLeft = "10px";

        generateNotesButton.insertAdjacentElement("afterend", downloadButton);
    }
}

function renderNotes(data) {
    if (!notesContainer) return;

    const topics = Array.isArray(data.topics) ? data.topics : [];

    if (!topics.length) {
        notesContainer.innerHTML = `
            <div class="content-card">
                <div class="empty-state">
                    No lecture topics were returned.
                </div>
            </div>
        `;
        return;
    }

    notesContainer.innerHTML = topics.map((topic, index) => {
        const start = Number(topic.start || 0);
        const end = Number(topic.end ?? start);

        const keyPoints = Array.isArray(topic.key_points)
            ? topic.key_points
            : [];

        const keyPointsHTML = keyPoints.length
            ? `<ul class="notes-key-points">
                ${keyPoints.map(point => `<li>${escapeHTML(point)}</li>`).join("")}
               </ul>`
            : `<p class="notes-empty-text">No key points available.</p>`;

        return `
            <article class="content-card note-topic-card">
                <div class="note-topic-header">
                    <div>
                        <span class="note-topic-number">Topic ${index + 1}</span>
                        <h2 class="note-topic-title">${escapeHTML(topic.topic || `Topic ${index + 1}`)}</h2>
                    </div>
                    <button type="button"
                        class="note-timestamp"
                        data-start="${start}">
                        ${formatTimestamp(start)} → ${formatTimestamp(end)}
                    </button>
                </div>

                <div class="note-section">
                    <div class="note-section-title">Original Transcript</div>
                    <div class="note-transcript">
                        ${escapeHTML(topic.transcript_text || "No transcript excerpt available.")}
                    </div>
                </div>

                <div class="note-section">
                    <div class="note-section-title">AI Generated Notes</div>
                    <div class="note-generated">
                        ${formatNotesText(topic.generated_notes || "No generated notes available.")}
                    </div>
                </div>

                <div class="note-section">
                    <div class="note-section-title">Key Points</div>
                    ${keyPointsHTML}
                </div>
            </article>
        `;
    }).join("");

    notesContainer.querySelectorAll(".note-timestamp").forEach(button => {
        button.addEventListener("click", () => {
            const seconds = Number(button.dataset.start || 0);
            sessionStorage.setItem("notesTopicTime", String(seconds));
            window.location.href = `video.html?id=${encodeURIComponent(notesVideoId)}`;
        });
    });
}

function showGenerationStatus(message) {
    if (!notesGenerationStatus) return;
    notesGenerationStatus.textContent = message;
    notesGenerationStatus.style.display = "block";
}

function showNotesMessage(message, type = "info") {
    if (!notesMessage) return;
    notesMessage.textContent = message;
    notesMessage.className = `dashboard-message ${type}`;
    notesMessage.style.display = "block";
}

function hideNotesMessage() {
    if (!notesMessage) return;
    notesMessage.textContent = "";
    notesMessage.style.display = "none";
}

if (generateNotesButton) {
    generateNotesButton.addEventListener("click", generateNotes);
}

document.addEventListener("DOMContentLoaded", loadNotesPage);
