
"use strict";

/* =========================================================
   TRANSCRIPT PAGE
========================================================= */

const transcriptVideo = document.getElementById("transcriptVideo");
const transcriptTitle = document.getElementById("transcriptTitle");
const transcriptSubtitle = document.getElementById("transcriptSubtitle");
const transcriptContainer = document.getElementById("transcriptContainer");
const transcriptSegmentCount = document.getElementById("transcriptSegmentCount");
const transcriptMessage = document.getElementById("transcriptMessage");
const watchVideoButton = document.getElementById("watchVideoButton");
const chatVideoButton = document.getElementById("chatVideoButton");

const transcriptVideoId = getCurrentVideoId();

let transcriptSegments = [];
let activeTranscriptIndex = -1;

/* =========================================================
   LOAD PAGE
========================================================= */

async function loadTranscriptPage() {
    if (!transcriptVideoId) {
        showTranscriptMessage("No video was selected.", "error");
        return;
    }

    try {
        showTranscriptMessage("Loading transcript...", "info");

        const videoResponse = await fetch(
            `${API_BASE_URL}/video/${encodeURIComponent(transcriptVideoId)}`
        );

        const videoData = await videoResponse.json();

        if (!videoResponse.ok) {
            throw new Error(videoData.detail || "Unable to load video.");
        }

        setCurrentVideoId(videoData.id);

        if (videoData.filename) {
            setCurrentVideoName(videoData.filename);
        }

        renderVideoInformation(videoData);

        await loadTranscript();

        hideTranscriptMessage();
    } catch (error) {
        console.error("Transcript page error:", error);
        showTranscriptMessage(
            error.message || "Unable to load transcript.",
            "error"
        );
    }
}

/* =========================================================
   LOAD TRANSCRIPT
   Correct backend endpoint: /video/{id}/transcript
========================================================= */

async function loadTranscript() {
    const response = await fetch(
        `${API_BASE_URL}/video/${encodeURIComponent(transcriptVideoId)}/transcript`
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.detail || "Unable to load transcript.");
    }

    transcriptSegments = Array.isArray(data)
        ? data
        : Array.isArray(data.segments)
            ? data.segments
            : Array.isArray(data.transcript)
                ? data.transcript
                : [];

    transcriptSegments = transcriptSegments.filter(
        segment =>
            segment &&
            typeof segment.text === "string" &&
            segment.text.trim() !== ""
    );

    renderTranscript(transcriptSegments);
}

/* =========================================================
   VIDEO INFORMATION
========================================================= */

function renderVideoInformation(video) {
    if (transcriptTitle) {
        transcriptTitle.textContent = video.filename || "Transcript";
    }

    if (transcriptSubtitle) {
        transcriptSubtitle.textContent =
            "View and navigate through the video transcript.";
    }

    if (transcriptVideo && video.filepath) {
        transcriptVideo.src = buildVideoUrl(video.filepath);
        transcriptVideo.load();

        transcriptVideo.onerror = () => {
            showTranscriptMessage(
                "Unable to play the video. Check that the file exists in backend/uploads.",
                "error"
            );
        };
    }

    if (watchVideoButton) {
        watchVideoButton.href = `video.html?id=${encodeURIComponent(video.id)}`;
    }

    if (chatVideoButton) {
        chatVideoButton.href = `chatbot.html?id=${encodeURIComponent(video.id)}`;
    }
}

/* =========================================================
   BUILD VIDEO URL
========================================================= */

function buildVideoUrl(filepath) {
    if (!filepath) {
        return "";
    }

    if (/^https?:\/\//i.test(filepath)) {
        return filepath;
    }

    const normalizedPath = filepath.replace(/\\/g, "/");
    const filename = normalizedPath.split("/").pop();

    if (!filename) {
        return "";
    }

    return `${API_BASE_URL}/uploads/${encodeURIComponent(filename)}`;
}

/* =========================================================
   RENDER TRANSCRIPT
========================================================= */

function renderTranscript(segments) {
    if (!transcriptContainer) {
        return;
    }

    if (!segments.length) {
        transcriptContainer.innerHTML = `
            <div class="empty-state">
                No transcript segments were found.
            </div>
        `;

        if (transcriptSegmentCount) {
            transcriptSegmentCount.textContent = "0 segments";
        }

        return;
    }

    if (transcriptSegmentCount) {
        transcriptSegmentCount.textContent = `${segments.length} segments`;
    }

    transcriptContainer.innerHTML = segments
        .map((segment, index) => createTranscriptSegment(segment, index))
        .join("");
}

function createTranscriptSegment(segment, index) {
    const start = Number(segment.start || 0);
    const end = Number(segment.end ?? start);
    const text = escapeText(segment.text || "");

    return `
        <div
            class="transcript-segment"
            data-index="${index}"
            data-start="${start}"
            data-end="${end}"
            role="button"
            tabindex="0"
        >
            <div class="transcript-time">
                ${formatTimestamp(start)} → ${formatTimestamp(end)}
            </div>
            <div class="transcript-text">${text}</div>
        </div>
    `;
}

/* Use event delegation instead of inline onclick attributes. */
if (transcriptContainer) {
    transcriptContainer.addEventListener("click", event => {
        const segmentElement = event.target.closest(".transcript-segment");

        if (segmentElement) {
            seekToTranscriptSegment(
                Number(segmentElement.dataset.index)
            );
        }
    });

    transcriptContainer.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") {
            return;
        }

        const segmentElement = event.target.closest(".transcript-segment");

        if (segmentElement) {
            event.preventDefault();
            seekToTranscriptSegment(
                Number(segmentElement.dataset.index)
            );
        }
    });
}

/* =========================================================
   SEEK TO SEGMENT
========================================================= */

function seekToTranscriptSegment(index) {
    const segment = transcriptSegments[index];

    if (!segment || !transcriptVideo) {
        return;
    }

    transcriptVideo.currentTime = Number(segment.start || 0);
    highlightTranscriptSegment(index);

    const playPromise = transcriptVideo.play();

    if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(error => {
            console.debug("Automatic playback was blocked:", error);
        });
    }
}

/* =========================================================
   HIGHLIGHT AND SYNCHRONIZE
========================================================= */

function highlightTranscriptSegment(index) {
    if (!transcriptContainer || activeTranscriptIndex === index) {
        return;
    }

    activeTranscriptIndex = index;

    const elements = transcriptContainer.querySelectorAll(
        ".transcript-segment"
    );

    elements.forEach((element, elementIndex) => {
        element.classList.toggle("active", elementIndex === index);
    });

    const activeElement = transcriptContainer.querySelector(
        `.transcript-segment[data-index="${index}"]`
    );

    if (activeElement) {
        activeElement.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }
}

function syncTranscriptWithVideo() {
    if (!transcriptVideo || !transcriptSegments.length) {
        return;
    }

    const currentTime = transcriptVideo.currentTime;
    let activeIndex = -1;

    for (let index = 0; index < transcriptSegments.length; index++) {
        const segment = transcriptSegments[index];
        const start = Number(segment.start || 0);
        const end = Number(segment.end ?? start);

        if (currentTime >= start && currentTime <= end) {
            activeIndex = index;
            break;
        }

        if (currentTime >= start) {
            activeIndex = index;
        }
    }

    if (activeIndex !== -1) {
        highlightTranscriptSegment(activeIndex);
    }
}

if (transcriptVideo) {
    transcriptVideo.addEventListener("timeupdate", syncTranscriptWithVideo);
    transcriptVideo.addEventListener("loadedmetadata", syncTranscriptWithVideo);
}

/* =========================================================
   MESSAGES
========================================================= */

function showTranscriptMessage(message, type = "info") {
    if (!transcriptMessage) {
        return;
    }

    transcriptMessage.textContent = message;
    transcriptMessage.className = `dashboard-message ${type}`;
    transcriptMessage.style.display = "block";
}

function hideTranscriptMessage() {
    if (!transcriptMessage) {
        return;
    }

    transcriptMessage.textContent = "";
    transcriptMessage.style.display = "none";
}

/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener("DOMContentLoaded", loadTranscriptPage);
