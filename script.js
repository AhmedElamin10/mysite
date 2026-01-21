// عند تحميل الصفحة
window.onload = function() {
    // تأكد من أن الصفحة في الأعلى
    window.scrollTo(0, 0);
}

// قبل إعادة تحميل الصفحة
window.onbeforeunload = function() {
    window.scrollTo(0, 0);
} 