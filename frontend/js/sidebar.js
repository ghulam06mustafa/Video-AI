/* =========================================================
   SHARED SIDEBAR
========================================================= */

/* Load the shared sidebar HTML */
async function loadSidebar() {
    const container = document.getElementById("sidebar");

    if (!container) return;

    try {
        const response = await fetch("components/sidebar.html");

        if (!response.ok) {
            throw new Error("Unable to load sidebar.");
        }

        container.innerHTML = await response.text();
        setActiveSidebarItem();

    } catch (error) {
        console.error("Sidebar loading error:", error);

        /* Fallback sidebar */
        container.innerHTML = `
            <aside class="sidebar">
                <div>
                    <div class="logo">
                        Video<span>AI</span>
                    </div>

                    <div class="logo-subtitle">
                        AI-Powered Video Knowledge
                    </div>

                    <nav class="menu">
                        <a href="dashboard.html" data-page="dashboard.html">
                            Dashboard
                        </a>

                        <a href="upload.html" data-page="upload.html">
                            Upload Video
                        </a>

                        <a href="about.html" data-page="about.html">
                            About
                        </a>
                    </nav>
                </div>

                <div class="sidebar-footer">
                    Video AI System
                </div>
            </aside>
        `;

        setActiveSidebarItem();
    }
}

/* =========================================================
   ACTIVE SIDEBAR ITEM
========================================================= */

function setActiveSidebarItem() {
    const currentPage = (
        window.location.pathname.split("/").pop() || "dashboard.html"
    ).toLowerCase();

    const menuItems = document.querySelectorAll(
        "#sidebar a[data-page]"
    );

    menuItems.forEach(item => {
        item.classList.remove("active");

        const page = (item.dataset.page || "").toLowerCase();

        if (page === currentPage) {
            item.classList.add("active");
        }
    });
}

/* =========================================================
   INITIALIZATION
========================================================= */

document.addEventListener("DOMContentLoaded", loadSidebar);