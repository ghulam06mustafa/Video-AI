/* =========================================================
   COMMON FRONTEND HELPERS
========================================================= */


/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeText(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return "";
    }


    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}



/* =========================================================
   FORMAT TIMESTAMP
========================================================= */

function formatTimestamp(seconds) {

    const totalSeconds =
        Math.max(
            0,
            Math.floor(
                Number(seconds) || 0
            )
        );


    const hours =
        Math.floor(
            totalSeconds / 3600
        );


    const minutes =
        Math.floor(
            (totalSeconds % 3600) / 60
        );


    const secs =
        totalSeconds % 60;


    if (hours > 0) {

        return [
            String(hours).padStart(2, "0"),
            String(minutes).padStart(2, "0"),
            String(secs).padStart(2, "0")
        ].join(":");
    }


    return [
        String(minutes).padStart(2, "0"),
        String(secs).padStart(2, "0")
    ].join(":");
}



/* =========================================================
   GET VIDEO ID FROM URL
========================================================= */

function getVideoIdFromUrl() {

    const params =
        new URLSearchParams(
            window.location.search
        );


    return params.get("id");
}



/* =========================================================
   GET CURRENT VIDEO ID
========================================================= */

function getCurrentVideoId() {

    return (
        getVideoIdFromUrl() ||
        localStorage.getItem(
            "currentVideoId"
        )
    );
}



/* =========================================================
   SAVE CURRENT VIDEO
========================================================= */

function setCurrentVideoId(videoId) {

    if (!videoId) {
        return;
    }


    localStorage.setItem(
        "currentVideoId",
        videoId
    );
}



/* =========================================================
   GET CURRENT VIDEO NAME
========================================================= */

function getCurrentVideoName() {

    return localStorage.getItem(
        "currentVideoName"
    );
}



/* =========================================================
   SAVE CURRENT VIDEO NAME
========================================================= */

function setCurrentVideoName(name) {

    if (!name) {
        return;
    }


    localStorage.setItem(
        "currentVideoName",
        name
    );
}



/* =========================================================
   FORMAT DATE
========================================================= */

function formatDate(dateString) {

    if (!dateString) {
        return "-";
    }


    const date =
        new Date(dateString);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "-";
    }


    return date.toLocaleString();
}