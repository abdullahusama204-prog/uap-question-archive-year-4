(function () {
    document.addEventListener('DOMContentLoaded', function () {
        var nav = document.getElementById('navLinks');
        if (!nav) return;

        var prefix = window.SITE_PREFIX || '';
        var isPublished = location.hostname.endsWith('.github.io');
        var mainRoot = isPublished
            ? 'https://abdullahusama204-prog.github.io/uap-question-archive-final/'
            : prefix + '../Main_Site_2_1-2_2/';

        var previousQuestions = nav.querySelector('a[data-i18n="nav.questions"], a[href$="semester.html"]');
        if (previousQuestions) previousQuestions.href = mainRoot + 'semester.html';

        var sharedNotes = nav.querySelector('a[data-i18n="nav.notes"], a[href$="notes.html"]');
        if (sharedNotes) sharedNotes.href = mainRoot + 'notes.html';
    });
})();
