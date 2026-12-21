
"use strict";

/* =========================================================
   VIDEO VIEWER
========================================================= */

/* DOM ELEMENTS */
const videoPlayer = document.getElementById("videoPlayer");
const videoTitle = document.getElementById("videoTitle");
const videoSubtitle = document.getElementById("videoSubtitle");
const videoInformation = document.getElementById("videoInformation");
const videoMessage = document.getElementById("videoMessage");

const transcriptButton = document.getElementById("transcriptButton");
const chatButton = document.getElementById("chatButton");
const notesButton = document.getElementById("notesButton");

/* VIDEO ID */
const videoId = getCurrentVideoId();

/* =========================================================
   LOAD VIDEO
========================================================= */

async function loadVideo() {
    if (!videoId) {
        showVideoMessage("No video was selected.", "error");
        return;
    }

    try {
        showVideoMessage("Loading video...", "info");

        const response = await fetch(
            `${API_BASE_URL}/video/${encodeURIComponent(videoId)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to load video.");
        }

        setCurrentVideoId(data.id);

        if (data.filename) {
            setCurrentVideoName(data.filename);
        }

        renderVideo(data);
        hideVideoMessage();

    } catch (error) {
        console.error("Video loading error:", error);
        showVideoMessage(error.message || "Unable to load video.", "error");
    }
}

/* =========================================================
   RENDER VIDEO
========================================================= */

function renderVideo(video) {
    const filename = video.filename || "Video";

    if (videoTitle) {
        videoTitle.textContent = filename;
    }

    if (videoSubtitle) {
        videoSubtitle.textContent =
            `Status: ${formatVideoStatus(video.status)}`;
    }

    /*
      Use the backend's static uploads URL instead of exposing
      the absolute Windows filesystem path to the browser.
    */
    if (videoPlayer) {
        const videoUrl = buildVideoUrl(video);

        if (videoUrl) {
            videoPlayer.src = videoUrl;
            videoPlayer.load();

            videoPlayer.onerror = function () {
                showVideoMessage(
                    "Unable to play this video. Check that the video file exists and the backend is running.",
                    "error"
                );
            };
        } else {
            videoPlayer.removeAttribute("src");
            videoPlayer.load();

            showVideoMessage("Video file path is missing.", "error");
        }
    }

    renderVideoInformation(video);

    const id = video.id;

    if (transcriptButton) {
        transcriptButton.href = `transcript.html?id=${encodeURIComponent(id)}`;
    }

    if (chatButton) {
        chatButton.href = `chatbot.html?id=${encodeURIComponent(id)}`;
    }

    if (notesButton) {
        notesButton.href = `notes.html?id=${encodeURIComponent(id)}`;
    }

    const status = String(video.status || "").trim().toLowerCase();
    const isProcessed = status === "processed";

    if (transcriptButton) {
        transcriptButton.style.display = isProcessed ? "" : "none";
    }

    if (chatButton) {
        chatButton.style.display = isProcessed ? "" : "none";
    }

    if (notesButton) {
        notesButton.style.display = isProcessed ? "" : "none";
    }
}

/* =========================================================
   BUILD VIDEO URL
========================================================= */

function buildVideoUrl(video) {
    /*
      Prefer an explicit URL if the backend provides one.
    */
    if (video.video_url) {
        if (/^https?:\/\//i.test(video.video_url)) {
            return video.video_url;
        }

        return `${API_BASE_URL}${video.video_url.startsWith("/")
            ? video.video_url
            : `/${video.video_url}`}`;
    }

    const filepath = video.filepath || "";

    if (!filepath) {
        return "";
    }

    /*
      Support absolute URLs returned by the backend.
    */
    if (/^https?:\/\//i.test(filepath)) {
        return filepath;
    }

    /*
      Convert Windows separators to forward slashes.
    */
    const normalizedPath = filepath.replace(/\\/g, "/");

    /*
      Extract only the filename from paths such as:
      D:/AI/Projects/video-ai/backend/uploads/example.mp4
      uploads/example.mp4
      example.mp4
    */
    const filename = normalizedPath.split("/").pop();

    if (!filename) {
        return "";
    }

    /*
      FastAPI serves the backend uploads directory at /uploads.
    */
    return `${API_BASE_URL}/uploads/${encodeURIComponent(filename)}`;
}

/* =========================================================
   VIDEO INFORMATION
========================================================= */

function renderVideoInformation(video) {
    if (!videoInformation) {
        return;
    }

    const duration =
        video.duration !== null && video.duration !== undefined
            ? formatTimestamp(video.duration)
            : "-";

    const status = formatVideoStatus(video.status);
    const uploaded = formatDate(video.created_at);

    videoInformation.innerHTML = `
        <div class="video-info-item">
            <span class="video-info-label">Status</span>
            <span class="video-info-value">${escapeText(status)}</span>
        </div>

        <div class="video-info-item">
            <span class="video-info-label">Duration</span>
            <span class="video-info-value">${escapeText(duration)}</span>
        </div>

        <div class="video-info-item">
            <span class="video-info-label">Uploaded</span>
            <span class="video-info-value">${escapeText(uploaded)}</span>
        </div>
    `;
}

/* =========================================================
   FORMAT STATUS
========================================================= */

function formatVideoStatus(status) {
    if (!status) {
        return "Unknown";
    }

    return String(status)
        .trim()
        .toLowerCase()
        .replace(/\b\w/g, character => character.toUpperCase());
}

/* =========================================================
   SHOW MESSAGE
========================================================= */

function showVideoMessage(message, type = "info") {
    if (!videoMessage) {
        return;
    }

    videoMessage.textContent = message;
    videoMessage.className = `dashboard-message ${type}`;
    videoMessage.style.display = "block";
}

/* =========================================================
   HIDE MESSAGE
========================================================= */

function hideVideoMessage() {
    if (!videoMessage) {
        return;
    }

    videoMessage.textContent = "";
    videoMessage.style.display = "none";
}

/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener("DOMContentLoaded", loadVideo);
