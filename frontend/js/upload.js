
"use strict";

/* =========================================================
   DOM ELEMENTS
========================================================= */

const uploadForm = document.getElementById("uploadForm");
const videoFileInput = document.getElementById("videoFile");
const youtubeUrlInput = document.getElementById("youtubeUrl");
const uploadButton = document.getElementById("uploadButton");
const uploadMessage = document.getElementById("uploadMessage");
const uploadProgress = document.getElementById("uploadProgress");
const uploadProgressBar = document.getElementById("uploadProgressBar");
const selectedFileName = document.getElementById("selectedFileName");

const localUploadPanel = document.getElementById("localUploadPanel");
const youtubeUploadPanel = document.getElementById("youtubeUploadPanel");

const uploadModeButtons = document.querySelectorAll("[data-upload-mode]");

let activeUploadMode = "file";
let isUploading = false;


/* =========================================================
   UPLOAD MODE
========================================================= */

function setUploadMode(mode) {
    if (isUploading) return;

    activeUploadMode = mode;

    const isFileMode = mode === "file";

    if (localUploadPanel) {
        localUploadPanel.hidden = !isFileMode;
    }

    if (youtubeUploadPanel) {
        youtubeUploadPanel.hidden = isFileMode;
    }

    uploadModeButtons.forEach((button) => {
        const isActive = button.dataset.uploadMode === mode;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    if (uploadButton) {
        uploadButton.textContent = isFileMode
            ? "Upload Video"
            : "Import YouTube Video";
    }

    if (uploadMessage) {
        uploadMessage.style.display = "none";
    }
}

uploadModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setUploadMode(button.dataset.uploadMode);
    });
});


/* =========================================================
   FILE SELECTION
========================================================= */

if (videoFileInput) {
    videoFileInput.addEventListener("change", function () {
        const file = this.files[0];

        if (selectedFileName) {
            selectedFileName.textContent = file ? file.name : "";
        }

        if (uploadMessage) {
            uploadMessage.style.display = "none";
        }
    });
}


/* =========================================================
   FORM SUBMISSION
========================================================= */

if (uploadForm) {
    uploadForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (isUploading) return;

        if (activeUploadMode === "youtube") {
            await importYouTubeVideo();
        } else {
            await uploadVideo();
        }
    });
}


/* =========================================================
   LOCAL VIDEO UPLOAD
========================================================= */

async function uploadVideo() {
    const file = videoFileInput?.files?.[0];

    if (!file) {
        showUploadMessage("Please select a video file.", "error");
        return;
    }

    if (!file.type.startsWith("video/")) {
        showUploadMessage("Please select a valid video file.", "error");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploadState(true);
    showUploadMessage("Uploading video...", "info");

    try {
        const response = await fetch(`${API_BASE_URL}/upload-video`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Video upload failed.");
        }

        const video = data.video || data;
        const videoId = video.id;

        if (!videoId) {
            throw new Error("The server did not return a video ID.");
        }

        saveCurrentVideo(videoId, video.filename);

        showUploadMessage(
            "Video uploaded successfully. Opening processing page...",
            "success"
        );

        redirectToProcessing(videoId);
    } catch (error) {
        console.error("Local upload error:", error);

        setUploadState(false);
        showUploadMessage(
            error.message || "Video upload failed.",
            "error"
        );
    }
}


/* =========================================================
   YOUTUBE VIDEO IMPORT
========================================================= */

async function importYouTubeVideo() {
    const url = youtubeUrlInput?.value.trim();

    if (!url) {
        showUploadMessage("Please enter a YouTube video URL.", "error");
        return;
    }

    if (!isValidYouTubeUrl(url)) {
        showUploadMessage(
            "Enter a valid YouTube link, such as https://www.youtube.com/watch?v=VIDEO_ID",
            "error"
        );
        return;
    }

    setUploadState(true);
    showUploadMessage(
        "Importing YouTube video. Downloading may take some time...",
        "info"
    );

    try {
        const response = await fetch(`${API_BASE_URL}/upload-youtube`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ url })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "YouTube video import failed."
            );
        }

        const video = data.video || data;
        const videoId = video.id;

        if (!videoId) {
            throw new Error("The server did not return a video ID.");
        }

        saveCurrentVideo(videoId, video.filename);

        showUploadMessage(
            "YouTube video imported successfully. Opening processing page...",
            "success"
        );

        redirectToProcessing(videoId);
    } catch (error) {
        console.error("YouTube import error:", error);

        setUploadState(false);
        showUploadMessage(
            error.message || "YouTube video import failed.",
            "error"
        );
    }
}


/* =========================================================
   YOUTUBE URL VALIDATION
========================================================= */

function isValidYouTubeUrl(value) {
    try {
        const url = new URL(value);

        if (url.protocol !== "https:" && url.protocol !== "http:") {
            return false;
        }

        const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

        const allowedHosts = [
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "music.youtube.com",
            "youtu.be",
            "www.youtube-nocookie.com"
        ];

        if (!allowedHosts.includes(hostname)) {
            return false;
        }

        if (hostname === "youtu.be") {
            return url.pathname.split("/").filter(Boolean).length === 1;
        }

        if (hostname === "www.youtube-nocookie.com") {
            return /^\/embed\/[^/]+\/?$/.test(url.pathname);
        }

        if (url.pathname === "/watch") {
            return Boolean(url.searchParams.get("v"));
        }

        return /^\/(shorts|embed|live)\/[^/]+\/?$/.test(url.pathname);
    } catch {
        return false;
    }
}


/* =========================================================
   SHARED HELPERS
========================================================= */

function saveCurrentVideo(videoId, filename) {
    if (typeof setCurrentVideoId === "function") {
        setCurrentVideoId(videoId);
    } else {
        localStorage.setItem("currentVideoId", String(videoId));
    }

    if (
        filename &&
        typeof setCurrentVideoName === "function"
    ) {
        setCurrentVideoName(filename);
    }
}

function redirectToProcessing(videoId) {
    window.location.href =
        `processing.html?id=${encodeURIComponent(videoId)}`;
}

function setUploadState(isBusy) {
    isUploading = isBusy;

    if (uploadButton) {
        uploadButton.disabled = isBusy;

        uploadButton.textContent = isBusy
            ? (
                activeUploadMode === "youtube"
                    ? "Importing..."
                    : "Uploading..."
            )
            : (
                activeUploadMode === "youtube"
                    ? "Import YouTube Video"
                    : "Upload Video"
            );
    }

    if (videoFileInput) {
        videoFileInput.disabled = isBusy;
    }

    if (youtubeUrlInput) {
        youtubeUrlInput.disabled = isBusy;
    }

    uploadModeButtons.forEach((button) => {
        button.disabled = isBusy;
    });

    if (uploadProgress) {
        uploadProgress.style.display = isBusy ? "block" : "none";
    }

    if (isBusy && uploadProgressBar) {
        uploadProgressBar.style.width = "0%";
    }
}

function showUploadMessage(message, type = "info") {
    if (!uploadMessage) return;

    uploadMessage.textContent = message;
    uploadMessage.className = `upload-message ${type}`;
    uploadMessage.style.display = "block";
}
