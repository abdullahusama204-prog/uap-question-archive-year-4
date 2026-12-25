(function () {
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
        });
    }
    function safeUrl(u) { return typeof u === "string" && /^https:\/\//i.test(u) ? u : ""; }
    function signedInUap() {
        if (typeof window.uapGetAuthState !== "function") return Promise.resolve(false);
        return window.uapGetAuthState().then(function (user) {
            return !!user && (typeof window.uapIsAllowedUser !== "function" || window.uapIsAllowedUser(user));
        }).catch(function () { return false; });
    }
    document.addEventListener("DOMContentLoaded", function () {
        var box = document.querySelector(".live-papers");
        if (!box || typeof firebase === "undefined" || typeof firebaseConfig === "undefined" ||
            typeof firebase.firestore !== "function") return;
        if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
        var sem = box.dataset.sem, exam = box.dataset.exam, subject = box.dataset.subject, batch = box.dataset.batch;
        if (!batch) return;
        signedInUap().then(function (allowed) {
            if (!allowed) return;
            return firebase.firestore().collection("questions")
                .where("semester", "==", sem).where("exam", "==", exam)
                .where("subject", "==", subject).where("batch", "==", batch).get();
        }).then(function (snap) {
            if (!snap || snap.empty) return;
            var groups = {};
            snap.forEach(function (d) {
                var q = d.data(), url = safeUrl(q.url);
                if (!url) return;
                var section = q.section ? "Section " + q.section : "Section not listed";
                var teacher = q.teacher || q.teacherName || q.instructor || "Teacher not listed";
                var key = section + "||" + teacher + "||" + (q.set || "");
                if (!groups[key]) groups[key] = { section:section, teacher:teacher, set:q.set || "", items:[] };
                groups[key].items.push({ url:url, q:q });
            });
            var keys = Object.keys(groups);
            if (!keys.length) return;
            keys.sort(function(a,b){return a.localeCompare(b);});
            var html = "";
            keys.forEach(function (key) {
                var g=groups[key];
                g.items.sort(function(a,b){return (a.q.page||0)-(b.q.page||0);});
                html += '<div class="paper-group"><div class="paper-heading"><span class="paper-label">' + esc(g.section) +
                        '</span><span class="teacher-label">' + esc(g.teacher) + '</span></div>' +
                        (g.set ? '<div class="paper-set">Set ' + esc(g.set) + '</div>' : '') +
                        '<div class="question-image-grid">';
                g.items.forEach(function(it){
                    var alt=subject+" "+exam+" Batch "+batch+" "+g.section+(g.set?" Set "+g.set:"");
                    html += '<img src="'+esc(it.url)+'" alt="'+esc(alt)+'" class="question-image" loading="lazy" decoding="async" onclick="openImage(this)">';
                });
                html += '</div></div>';
            });
            box.innerHTML=html;
        }).catch(function(err){console.warn("Live papers unavailable:",err);});
    });
})();
