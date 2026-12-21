"use strict";


/* =========================================================
   VIDEO PROCESSING
========================================================= */

const processingTitle =
    document.getElementById("processingTitle");

const processingStatus =
    document.getElementById("processingStatus");

const processingMessage =
    document.getElementById("processingMessage");

const processingProgress =
    document.getElementById("processingProgress");

const processingProgressBar =
    document.getElementById("processingProgressBar");

const processingActions =
    document.getElementById("processingActions");


let processingStarted = false;
let processingFinished = false;



/* =========================================================
   GET VIDEO ID
========================================================= */

const processingVideoId =
    getCurrentVideoId();



/* =========================================================
   LOAD VIDEO INFORMATION
========================================================= */

async function loadProcessingVideo() {

    if (!processingVideoId) {

        showProcessingError(
            "No video was selected for processing."
        );

        return;
    }


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/video/${processingVideoId}`
            );


        if (!response.ok) {

            throw new Error(
                "Unable to find the selected video."
            );
        }


        const video =
            await response.json();


        setCurrentVideoId(
            video.id
        );


        if (video.filename) {

            setCurrentVideoName(
                video.filename
            );


            if (processingTitle) {

                processingTitle.textContent =
                    video.filename;
            }
        }


        const status =
            String(
                video.status || ""
            )
                .trim()
                .toLowerCase();


        if (status === "processed") {

            showProcessingComplete();

            return;
        }


        if (status === "processing") {

            showProcessingRunning();

            return;
        }


        startVideoProcessing();


    } catch (error) {

        console.error(
            "Processing page error:",
            error
        );


        showProcessingError(
            error.message ||
            "Unable to load video."
        );
    }
}



/* =========================================================
   START VIDEO PROCESSING
========================================================= */

async function startVideoProcessing() {

    if (processingStarted) {
        return;
    }


    processingStarted = true;


    showProcessingRunning();


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/process-video/${processingVideoId}`,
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


        processingFinished = true;


        showProcessingComplete(
            data.video
        );


    } catch (error) {

        console.error(
            "Video processing error:",
            error
        );


        processingStarted = false;


        showProcessingError(
            error.message ||
            "Video processing failed."
        );
    }
}



/* =========================================================
   PROCESSING RUNNING
========================================================= */

function showProcessingRunning() {

    if (processingStatus) {

        processingStatus.textContent =
            "Processing";
    }


    if (processingMessage) {

        processingMessage.textContent =
            "Your video is being processed. Audio is being extracted, transcribed, and prepared for AI knowledge search.";
    }


    if (processingProgress) {

        processingProgress.style.display =
            "block";
    }


    if (processingProgressBar) {

        processingProgressBar.style.width =
            "65%";
    }


    if (processingActions) {

        processingActions.innerHTML = `
            <a
                href="dashboard.html"
                class="btn btn-secondary"
            >
                Back to Dashboard
            </a>
        `;
    }
}



/* =========================================================
   PROCESSING COMPLETE
========================================================= */

function showProcessingComplete(video = null) {

    processingFinished = true;


    if (processingStatus) {

        processingStatus.textContent =
            "Processed";
    }


    if (processingMessage) {

        processingMessage.textContent =
            "Your video has been successfully processed and is ready for transcript search, RAG chat, and AI lecture notes.";
    }


    if (processingProgress) {

        processingProgress.style.display =
            "block";
    }


    if (processingProgressBar) {

        processingProgressBar.style.width =
            "100%";
    }


    if (processingActions) {

        processingActions.innerHTML = `

            <a
                href="video.html?id=${processingVideoId}"
                class="btn btn-secondary"
            >
                Watch Video
            </a>


            <a
                href="transcript.html?id=${processingVideoId}"
                class="btn btn-secondary"
            >
                View Transcript
            </a>


            <a
                href="chatbot.html?id=${processingVideoId}"
                class="btn btn-primary"
            >
                Chat with Video
            </a>


            <a
                href="notes.html?id=${processingVideoId}"
                class="btn btn-secondary"
            >
                AI Lecture Notes
            </a>

        `;
    }
}



/* =========================================================
   PROCESSING ERROR
========================================================= */

function showProcessingError(message) {

    if (processingStatus) {

        processingStatus.textContent =
            "Processing Failed";
    }


    if (processingMessage) {

        processingMessage.textContent =
            message;
    }


    if (processingProgress) {

        processingProgress.style.display =
            "none";
    }


    if (processingActions) {

        processingActions.innerHTML = `

            <a
                href="dashboard.html"
                class="btn btn-secondary"
            >
                Back to Dashboard
            </a>

            <button
                type="button"
                class="btn btn-primary"
                onclick="retryProcessing()"
            >
                Try Again
            </button>

        `;
    }
}



/* =========================================================
   RETRY PROCESSING
========================================================= */

function retryProcessing() {

    processingStarted = false;
    processingFinished = false;

    startVideoProcessing();
}



/* =========================================================
   INITIALIZE
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadProcessingVideo();

    }
);