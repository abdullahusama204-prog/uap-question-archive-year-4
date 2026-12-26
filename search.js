document.addEventListener("DOMContentLoaded", function () {
    const input = document.getElementById("siteSearch");
    const resultsBox = document.getElementById("searchResults");
    if (!input || !resultsBox || typeof SITE_PAGES === "undefined") return;

    const prefix = window.SITE_PREFIX || "";
    const pages = SITE_PAGES.map(function (page) {
        const title = String(page.title || "");
        const tag = String(page.tag || "");
        const url = String(page.url || "");
        return {
            title: title,
            tag: tag,
            url: url,
            site: page.site || window.SITE_ID,
            searchText: normalize([title, tag, url].join(" "))
        };
    });
    let activeIndex = -1;
    const repoBySite = {
        "Main_Site_2_1-2_2": "uap-question-archive-final",
        "Year_1_1-1_2_Site": "uap-question-archive-year-1",
        "Year_3_1-3_2_Site": "uap-question-archive-year-3",
        "Year_4_1-4_2_Site": "uap-question-archive-year-4"
    };

    function normalize(value) {
        return String(value == null ? "" : value)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/(\d)\.(\d)/g, "$1dot$2")
            .replace(/[^\p{L}\p{N}]+/gu, " ")
            .trim();
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }

    function closeResults() {
        activeIndex = -1;
        resultsBox.classList.remove("active");
        input.setAttribute("aria-expanded", "false");
    }

    function render(query) {
        let normalizedQuery = normalize(query);
        if (/^[1-4][1-2]$/.test(normalizedQuery)) {
            normalizedQuery = normalizedQuery.charAt(0) + "dot" + normalizedQuery.charAt(1);
        }
        const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).map(function (token) { return /^[1-4][12]$/.test(token) ? token[0] + "dot" + token[1] : token; }) : [];
        if (!tokens.length) {
            resultsBox.innerHTML = "";
            closeResults();
            return;
        }

        const matches = pages
            .filter(function (page) {
                return tokens.every(function (token) {
                    return page.searchText.includes(token) || page.searchText.replace(/\s+/g, "").includes(token);
                });
            })
            .sort(function (a, b) {
                const aTitle = normalize(a.title);
                const bTitle = normalize(b.title);
                const aScore = (aTitle.startsWith(normalizedQuery) ? 4 : 0) +
                    (aTitle.includes(normalizedQuery) ? 2 : 0) +
                    (normalize(a.tag).includes(normalizedQuery) ? 1 : 0);
                const bScore = (bTitle.startsWith(normalizedQuery) ? 4 : 0) +
                    (bTitle.includes(normalizedQuery) ? 2 : 0) +
                    (normalize(b.tag).includes(normalizedQuery) ? 1 : 0);
                return bScore - aScore || a.title.localeCompare(b.title);
            })
            .slice(0, 8);

        if (!matches.length) {
            resultsBox.innerHTML = '<div class="search-empty">No matches. Try a course code or subject.</div>';
        } else {
            resultsBox.innerHTML = matches.map(function (page) {
                let target = prefix + page.url;
                if (page.site && page.site !== window.SITE_ID) {
                    if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
                        target = prefix + "../" + page.site + "/" + page.url;
                    } else {
                        target = "https://abdullahusama204-prog.github.io/" + repoBySite[page.site] + "/" + page.url;
                    }
                }
                const safeUrl = escapeHtml(target);
                return '<a href="' + safeUrl + '">' + escapeHtml(page.title) +
                    '<small>' + escapeHtml(page.tag) + '</small></a>';
            }).join("");
        }

        activeIndex = -1;
        resultsBox.classList.add("active");
        input.setAttribute("aria-expanded", "true");
    }

    input.setAttribute("type", "search");
    input.setAttribute("aria-label", "Search courses, course codes, semesters and exams");
    input.setAttribute("aria-controls", "searchResults");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");

    input.addEventListener("input", function () {
        render(input.value);
    });

    input.addEventListener("focus", function () {
        if (input.value.trim()) render(input.value);
    });

    input.addEventListener("keydown", function (event) {
        const links = Array.from(resultsBox.querySelectorAll("a"));
        if (event.key === "Escape") {
            closeResults();
            return;
        }
        if (event.key === "ArrowDown" && links.length) {
            event.preventDefault();
            activeIndex = (activeIndex + 1) % links.length;
            links[activeIndex].focus();
        }
    });

    resultsBox.addEventListener("keydown", function (event) {
        const links = Array.from(resultsBox.querySelectorAll("a"));
        const currentIndex = links.indexOf(document.activeElement);
        if (event.key === "Escape") {
            event.preventDefault();
            input.focus();
            closeResults();
        } else if (event.key === "ArrowDown" && links.length) {
            event.preventDefault();
            links[(currentIndex + 1) % links.length].focus();
        } else if (event.key === "ArrowUp" && links.length) {
            event.preventDefault();
            if (currentIndex <= 0) input.focus();
            else links[currentIndex - 1].focus();
        }
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".nav-search")) closeResults();
    });

    input.addEventListener("search", function () {
        render(input.value);
    });
});
