"use strict";


/* =========================================================
   DASHBOARD
   Handles:
   - Video loading
   - Statistics
   - Video table
   - Watch
   - Chat
   - Transcript
   - AI Notes
   - Delete
========================================================= */


/* =========================================================
   DOM ELEMENTS
========================================================= */

const videoTableBody =
    document.getElementById("videoTableBody");

const totalVideosElement =
    document.getElementById("totalVideos");

const processedVideosElement =
    document.getElementById("processedVideos");

const processingVideosElement =
    document.getElementById("processingVideos");

const pendingVideosElement =
    document.getElementById("pendingVideos");

const dashboardMessage =
    document.getElementById("dashboardMessage");


/* =========================================================
   LOAD VIDEOS
========================================================= */

async function loadVideos() {

    try {

        showDashboardMessage(
            "Loading videos...",
            "info"
        );


        const response =
            await fetch(
                `${API_BASE_URL}/videos`
            );


        if (!response.ok) {

            throw new Error(
                `Failed to load videos. Server returned ${response.status}.`
            );
        }


        const videos =
            await response.json();


        updateStatistics(videos);

        renderVideoTable(videos);

        hideDashboardMessage();


    } catch (error) {

        console.error(
            "Dashboard loading error:",
            error
        );


        updateStatistics([]);

        renderEmptyTable(
            "Unable to load videos."
        );


        showDashboardMessage(
            error.message ||
            "Unable to load videos.",
            "error"
        );
    }
}



/* =========================================================
   UPDATE STATISTICS
========================================================= */

function updateStatistics(videos) {

    const total =
        videos.length;


    const processed =
        videos.filter(
            video =>
                normalizeStatus(video.status) ===
                "processed"
        ).length;


    const processing =
        videos.filter(
            video =>
                normalizeStatus(video.status) ===
                "processing"
        ).length;


    const pending =
        videos.filter(
            video => {

                const status =
                    normalizeStatus(
                        video.status
                    );


                return (
                    status === "pending" ||
                    status === "uploaded" ||
                    status === "failed"
                );
            }
        ).length;


    totalVideosElement.textContent =
        total;


    processedVideosElement.textContent =
        processed;


    processingVideosElement.textContent =
        processing;


    pendingVideosElement.textContent =
        pending;
}



/* =========================================================
   NORMALIZE STATUS
========================================================= */

function normalizeStatus(status) {

    return String(
        status || ""
    )
        .trim()
        .toLowerCase();
}



/* =========================================================
   RENDER VIDEO TABLE
========================================================= */

function renderVideoTable(videos) {

    if (
        !videos ||
        videos.length === 0
    ) {

        renderEmptyTable(
            "No videos uploaded yet."
        );

        return;
    }


    videoTableBody.innerHTML =
        videos
            .map(
                video =>
                    createVideoRow(video)
            )
            .join("");
}



/* =========================================================
   CREATE VIDEO ROW
========================================================= */

function createVideoRow(video) {

    const videoId =
        video.id;


    const filename =
        escapeText(
            video.filename ||
            "Untitled Video"
        );


    const status =
        normalizeStatus(
            video.status
        );


    const statusLabel =
        getStatusLabel(status);


    const statusClass =
        getStatusClass(status);


    const duration =
        formatVideoDuration(
            video.duration
        );


    const createdAt =
        formatDate(
            video.created_at
        );


    let actions = "";


    /* -----------------------------------------------------
       Watch
    ----------------------------------------------------- */

    actions += `

        <button
            class="table-action"
            onclick="watchVideo(${videoId})"
        >
            Watch
        </button>

    `;


    /* -----------------------------------------------------
       Process
    ----------------------------------------------------- */

    if (
        status !== "processed" &&
        status !== "processing"
    ) {

        actions += `

            <button
                class="table-action"
                onclick="processVideo(${videoId})"
            >
                Process
            </button>

        `;
    }


    /* -----------------------------------------------------
       Processed-only actions
    ----------------------------------------------------- */

    if (
        status === "processed"
    ) {

        actions += `

            <button
                class="table-action"
                onclick="openChat(${videoId})"
            >
                Chat
            </button>


            <button
                class="table-action"
                onclick="openTranscript(${videoId})"
            >
                Transcript
            </button>


            <button
                class="table-action"
                onclick="openNotes(${videoId})"
            >
                Notes
            </button>

        `;
    }


    /* -----------------------------------------------------
       Delete
    ----------------------------------------------------- */

    actions += `

        <button
            class="table-action table-action-danger"
            onclick="deleteVideo(${videoId})"
        >
            Delete
        </button>

    `;


    return `

        <tr>

            <td>

                <div class="video-name-cell">

                    <div class="video-icon">
                        ▶
                    </div>

                    <div class="video-name-wrapper">

                        <span class="video-name">
                            ${filename}
                        </span>

                    </div>

                </div>

            </td>


            <td>

                <span
                    class="status-badge ${statusClass}"
                >
                    ${statusLabel}
                </span>

            </td>


            <td>
                ${duration}
            </td>


            <td>
                ${createdAt}
            </td>


            <td>

                <div class="table-actions">

                    ${actions}

                </div>

            </td>

        </tr>

    `;
}



/* =========================================================
   STATUS LABEL
========================================================= */

function getStatusLabel(status) {

    const labels = {

        processed: "Processed",

        processing: "Processing",

        pending: "Pending",

        uploaded: "Uploaded",

        failed: "Failed"

    };


    return (
        labels[status] ||
        capitalizeFirstLetter(
            status || "Unknown"
        )
    );
}



/* =========================================================
   STATUS CSS CLASS
========================================================= */

function getStatusClass(status) {

    switch (status) {

        case "processed":
            return "status-processed";

        case "processing":
            return "status-processing";

        case "failed":
            return "status-failed";

        case "pending":
        case "uploaded":
            return "status-pending";

        default:
            return "status-pending";
    }
}



/* =========================================================
   CAPITALIZE
========================================================= */

function capitalizeFirstLetter(value) {

    if (!value) {
        return "";
    }


    return (
        value.charAt(0).toUpperCase() +
        value.slice(1)
    );
}



/* =========================================================
   FORMAT VIDEO DURATION
========================================================= */

function formatVideoDuration(seconds) {

    if (
        seconds === null ||
        seconds === undefined ||
        seconds === ""
    ) {

        return "-";
    }


    return formatTimestamp(
        Number(seconds)
    );
}



/* =========================================================
   EMPTY TABLE
========================================================= */

function renderEmptyTable(message) {

    videoTableBody.innerHTML = `

        <tr>

            <td
                colspan="5"
                class="empty-state"
            >

                ${escapeText(message)}

            </td>

        </tr>

    `;
}



/* =========================================================
   WATCH VIDEO
========================================================= */

function watchVideo(videoId) {

    setCurrentVideoId(
        videoId
    );


    window.location.href =
        `video.html?id=${videoId}`;
}



/* =========================================================
   OPEN CHAT
========================================================= */

function openChat(videoId) {

    setCurrentVideoId(
        videoId
    );


    window.location.href =
        `chatbot.html?id=${videoId}`;
}



/* =========================================================
   OPEN TRANSCRIPT
========================================================= */

function openTranscript(videoId) {

    setCurrentVideoId(
        videoId
    );


    window.location.href =
        `transcript.html?id=${videoId}`;
}



/* =========================================================
   OPEN AI NOTES
========================================================= */

function openNotes(videoId) {

    setCurrentVideoId(
        videoId
    );


    window.location.href =
        `notes.html?id=${videoId}`;
}



/* =========================================================
   PROCESS VIDEO
========================================================= */

async function processVideo(videoId) {

    const confirmed =
        window.confirm(
            "Start processing this video?"
        );


    if (!confirmed) {
        return;
    }


    showDashboardMessage(
        "Processing video. This may take some time...",
        "info"
    );


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/process-video/${videoId}`,
                {
                    method: "POST"
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Video processing failed."
            );
        }


        showDashboardMessage(
            "Video processed successfully.",
            "success"
        );


        await loadVideos();


    } catch (error) {

        console.error(
            "Video processing error:",
            error
        );


        showDashboardMessage(
            error.message ||
            "Video processing failed.",
            "error"
        );
    }
}



/* =========================================================
   DELETE VIDEO
========================================================= */

async function deleteVideo(videoId) {

    const confirmed =
        window.confirm(
            "Are you sure you want to delete this video?"
        );


    if (!confirmed) {
        return;
    }


    showDashboardMessage(
        "Deleting video...",
        "info"
    );


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/video/${videoId}`,
                {
                    method: "DELETE"
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.detail ||
                "Failed to delete video."
            );
        }


        showDashboardMessage(
            "Video deleted successfully.",
            "success"
        );


        await loadVideos();


    } catch (error) {

        console.error(
            "Delete error:",
            error
        );


        showDashboardMessage(
            error.message ||
            "Failed to delete video.",
            "error"
        );
    }
}



/* =========================================================
   DASHBOARD MESSAGE
========================================================= */

function showDashboardMessage(
    message,
    type = "info"
) {

    if (!dashboardMessage) {
        return;
    }


    dashboardMessage.textContent =
        message;


    dashboardMessage.className =
        `dashboard-message ${type}`;


    dashboardMessage.style.display =
        "block";
}



/* =========================================================
   HIDE DASHBOARD MESSAGE
========================================================= */

function hideDashboardMessage() {

    if (!dashboardMessage) {
        return;
    }


    dashboardMessage.textContent =
        "";


    dashboardMessage.style.display =
        "none";
}



/* =========================================================
   INITIALIZE DASHBOARD
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadVideos();

    }
);