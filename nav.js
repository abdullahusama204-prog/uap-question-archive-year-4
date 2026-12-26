

(function () {

    function setOpen(links, toggle, open) {
        if (open) {
            links.classList.add("open");
            links.style.display = "flex";
            toggle.setAttribute("aria-expanded", "true");
        } else {
            links.classList.remove("open");
            links.style.display = "";
            toggle.setAttribute("aria-expanded", "false");
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        setMainNavigation();
        var toggle = document.getElementById("navToggle");
        var links  = document.getElementById("navLinks");
        if (!toggle || !links) return;

        toggle.addEventListener("click", function () {
            var isOpen = links.classList.contains("open");
            setOpen(links, toggle, !isOpen);
        });


        links.querySelectorAll("a, button").forEach(function (el) {
            el.addEventListener("click", function () {
                setOpen(links, toggle, false);
            });
        });

        document.addEventListener("click", function (e) {
            if (!links.classList.contains("open")) return;
            if (links.contains(e.target) || toggle.contains(e.target)) return;
            setOpen(links, toggle, false);
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") setOpen(links, toggle, false);
        });



        window.addEventListener("resize", function () {
            if (window.innerWidth > 1150) setOpen(links, toggle, false);
        });

        setupAutoHide(links, toggle);
    });

    function setMainNavigation() {
        var parts = window.location.pathname.split("/").filter(Boolean);
        var siteIndex = parts.findIndex(function (part) {
            return part === "Main_Site_2_1-2_2" || /^Year_\d+_/.test(part);
        });
        var main = "";
        if (siteIndex >= 0) {
            var base = siteIndex ? "/" + parts.slice(0, siteIndex).join("/") : "";
            main = base + "/Main_Site_2_1-2_2/";
        } else if (/\.github\.io$/i.test(window.location.hostname)) {
            main = "https://abdullahusama204-prog.github.io/uap-question-archive-final/";
        } else {
            return;
        }
        var nav = document.querySelector(".site-nav");
        if (nav) {
            nav.querySelectorAll("a").forEach(function (link) {
                var label = (link.textContent || "").trim().toLowerCase();
                var target = "";
                if (link.classList.contains("brand") || label === "home") target = "home.html";
                else if (label === "previous questions") target = "semester.html";
                else if (label === "notes") target = "notes.html";
                else if (label === "gallery") target = "gallery.html";
                else if (label === "about") target = "about.html";
                else if (link.classList.contains("report-link")) target = "report.html";
                else if (link.classList.contains("signin-link")) target = "signin.html";
                if (target) link.href = main + target;
            });
        }
        var footer = document.querySelector(".site-footer");
        if (footer) {
            footer.querySelectorAll("a").forEach(function (link) {
                var label = (link.textContent || "").trim().toLowerCase();
                var target = "";
                if (label === "home") target = "home.html";
                else if (label === "all semesters" || label === "semester" || label === "previous questions") target = "semester.html";
                else if (label === "about") target = "about.html";
                else if (label === "notes") target = "notes.html";
                else if (label === "gallery") target = "gallery.html";
                else if (label === "contact") target = "contact.html";
                else if (label === "updates") target = "updates.html";
                if (target) link.href = main + target;
            });
        }
    }

    
    function setupAutoHide(links, toggle) {
        var nav = document.querySelector(".site-nav");
        if (!nav) return;

        var lastY = window.pageYOffset;
        var ticking = false;
        var THRESHOLD = 90;   
        var DELTA = 6;        

        function onScroll() {
            var y = window.pageYOffset;

            if (links && links.classList.contains("open")) {
                nav.classList.remove("nav-hidden");
                lastY = y;
                ticking = false;
                return;
            }

            if (Math.abs(y - lastY) < DELTA) { ticking = false; return; }

            if (y > lastY && y > THRESHOLD) {
                nav.classList.add("nav-hidden");        
            } else {
                nav.classList.remove("nav-hidden");     
            }

            lastY = y;
            ticking = false;
        }

        window.addEventListener("scroll", function () {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(onScroll);
        }, { passive: true });
    }

})();


(function(){
    var sites = {"Main_Site_2_1-2_2":"uap-question-archive-final","Year_1_1-1_2_Site":"uap-question-archive-year-1","Year_3_1-3_2_Site":"uap-question-archive-year-3","Year_4_1-4_2_Site":"uap-question-archive-year-4"};
    var host = location.hostname.toLowerCase();
    if (!host.endsWith(".github.io") && !host.endsWith(".web.app") && !host.endsWith(".firebaseapp.com")) return;
    document.addEventListener("DOMContentLoaded",function(){
        document.querySelectorAll("a[href]").forEach(function(link){
            var raw = link.getAttribute("href");
            if (!raw || !raw.startsWith("../")) return;
            var match = raw.match(/^(?:\.\.\/)+(Main_Site_2_1-2_2|Year_1_1-1_2_Site|Year_3_1-3_2_Site|Year_4_1-4_2_Site)\/(.+)$/);
            if (match) link.href = "https://abdullahusama204-prog.github.io/" + sites[match[1]] + "/" + match[2];
        });
    });
})();
