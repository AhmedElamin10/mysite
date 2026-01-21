'use strict';

// Utility Functions
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Performance Optimization - Lazy Loading
document.addEventListener('DOMContentLoaded', () => {
    // Lazy load images
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    if ('loading' in HTMLImageElement.prototype) {
        lazyImages.forEach(img => {
            img.src = img.dataset.src;
            img.classList.add('loaded');
        });
    } else {
        const lazyLoadScript = document.createElement('script');
        lazyLoadScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/lazysizes/5.3.2/lazysizes.min.js';
        document.body.appendChild(lazyLoadScript);
    }

    // Initialize components
    initScrollToTop();
    initMap();
    initReviews();
    initWeatherWidget();
});

// Scroll to Top - Throttled
const initScrollToTop = () => {
    const scrollButton = document.createElement('button');
    scrollButton.id = 'scrollToTop';
    scrollButton.innerHTML = '<i class="fas fa-arrow-up"></i>';
    scrollButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 99;
        opacity: 0;
        visibility: hidden;
    `;
    document.body.appendChild(scrollButton);

    let isThrottled = false;
    window.addEventListener('scroll', () => {
        if (!isThrottled) {
            isThrottled = true;
            setTimeout(() => {
                if (window.pageYOffset > 300) {
                    scrollButton.style.opacity = '1';
                    scrollButton.style.visibility = 'visible';
                } else {
                    scrollButton.style.opacity = '0';
                    scrollButton.style.visibility = 'hidden';
                }
                isThrottled = false;
            }, 100);
        }
    });

    scrollButton.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
};

// Map Initialization - Deferred Loading
const initMap = () => {
    const mapElement = document.getElementById('tourMap');
    if (!mapElement) return;

    // Defer map loading
    const loadMap = () => {
        if (typeof L === 'undefined') {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.css';
            document.head.appendChild(link);

            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet.js';
            script.onload = initializeMap;
            document.body.appendChild(script);
        } else {
            initializeMap();
        }
    };

    // Initialize map only when in viewport
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            loadMap();
            observer.disconnect();
        }
    });
    observer.observe(mapElement);
};

const initializeMap = () => {
    const luxorMap = L.map('tourMap').setView([25.6872, 32.6396], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(luxorMap);

    // Add markers for tourist attractions
    const attractions = [
        {
            name: 'معبد الكرنك',
            coords: [25.7188, 32.6571],
            description: 'أكبر مجمع معابد في مصر القديمة'
        },
        {
            name: 'معبد الأقصر',
            coords: [25.7000, 32.6396],
            description: 'معبد فرعوني قديم في قلب مدينة الأقصر'
        },
        {
            name: 'وادي الملوك',
            coords: [25.7402, 32.6014],
            description: 'موقع مقابر ملوك مصر القديمة'
        },
        {
            name: 'معبد حتشبسوت',
            coords: [25.7379, 32.6073],
            description: 'معبد الدير البحري الشهير'
        }
    ];

    attractions.forEach(attraction => {
        const marker = L.marker(attraction.coords)
            .addTo(luxorMap)
            .bindPopup(`
                <h5>${attraction.name}</h5>
                <p>${attraction.description}</p>
                <a href="#" class="btn btn-sm btn-primary">عرض التفاصيل</a>
            `);
    });
};

// Reviews System - Optimized
const initReviews = () => {
    const reviewsContainer = document.getElementById('reviewsContainer');
    if (!reviewsContainer) return;

    const reviews = JSON.parse(localStorage.getItem('tourReviews')) || [];
    const reviewTemplate = document.createElement('template');

    const renderReviews = () => {
        const fragment = document.createDocumentFragment();
        reviews.forEach(review => {
            reviewTemplate.innerHTML = `
                <div class="review-card">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <h5 class="mb-0">${review.tourName}</h5>
                        <div class="stars">${'★'.repeat(review.rating)}${'☆'.repeat(5-review.rating)}</div>
                    </div>
                    <p class="mb-2">${review.comment}</p>
                    <small class="text-muted">بواسطة ${review.name} - ${review.date}</small>
                </div>
            `;
            fragment.appendChild(reviewTemplate.content.cloneNode(true));
        });
        reviewsContainer.innerHTML = '';
        reviewsContainer.appendChild(fragment);
    };

    const reviewForm = document.getElementById('reviewForm');
    if (reviewForm) {
        reviewForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(reviewForm);
            const newReview = {
                tourName: formData.get('tourSelect'),
                rating: parseInt(formData.get('rating')),
                comment: formData.get('comment'),
                name: formData.get('name'),
                date: new Date().toLocaleDateString('ar-EG')
            };
            reviews.push(newReview);
            localStorage.setItem('tourReviews', JSON.stringify(reviews));
            renderReviews();
            reviewForm.reset();
            alert('شكراً لك! تم إضافة تقييمك بنجاح.');
        });
    }

    renderReviews();
};

// Weather Widget - Cached
const initWeatherWidget = () => {
    const weatherWidget = document.getElementById('weatherWidget');
    if (!weatherWidget) return;

    const CACHE_TIME = 30 * 60 * 1000; // 30 minutes
    const WEATHER_CACHE_KEY = 'weatherData';

    const getWeatherData = async () => {
        const cachedData = localStorage.getItem(WEATHER_CACHE_KEY);
        if (cachedData) {
            const { data, timestamp } = JSON.parse(cachedData);
            if (Date.now() - timestamp < CACHE_TIME) {
                return data;
            }
        }

        try {
            const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=25.6872&lon=32.6396&units=metric&appid=YOUR_API_KEY`);
            const data = await response.json();
            localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({
                data,
                timestamp: Date.now()
            }));
            return data;
        } catch (error) {
            console.error('Error fetching weather data:', error);
            return null;
        }
    };

    const updateWeatherWidget = async () => {
        const data = await getWeatherData();
        if (!data) {
            weatherWidget.innerHTML = '<p class="text-center">عذراً، لا يمكن تحميل بيانات الطقس حالياً</p>';
            return;
        }

        weatherWidget.innerHTML = `
            <div class="weather-info p-3 text-center">
                <h5>الطقس في الأقصر</h5>
                <div class="temperature display-4 mb-2">${Math.round(data.main.temp)}°C</div>
                <div class="description mb-2">${data.weather[0].description}</div>
                <div class="details">
                    <span>الرطوبة: ${data.main.humidity}%</span>
                    <span class="mx-2">|</span>
                    <span>الرياح: ${data.wind.speed} م/ث</span>
                </div>
            </div>
        `;
    };

    // Update weather initially and every 30 minutes
    updateWeatherWidget();
    setInterval(updateWeatherWidget, CACHE_TIME);
};

// Form Submission
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.querySelector('form');
    if (contactForm) {
        contactForm.addEventListener('submit', function(event) {
            event.preventDefault();
            alert('تم إرسال الرسالة بنجاح! سنتواصل معك قريبًا.');
            contactForm.reset();
        });
    }
});

// Tour Filter Enhancement
function filterTours() {
    const duration = document.getElementById('duration').value;
    const price = document.getElementById('price').value;
    const location = document.getElementById('location').value;
    
    const cards = document.querySelectorAll('.custom-card');
    
    cards.forEach(card => {
        const cardDuration = card.dataset.duration;
        const cardPrice = parseFloat(card.dataset.price);
        const cardLocation = card.dataset.location;
        
        const durationMatch = duration === 'all' || cardDuration === duration;
        const locationMatch = location === 'all' || cardLocation === location;
        const priceMatch = price === 'all' || 
            (price === 'low' && cardPrice <= 50) ||
            (price === 'medium' && cardPrice > 50 && cardPrice <= 100) ||
            (price === 'high' && cardPrice > 100);
        
        if (durationMatch && locationMatch && priceMatch) {
            card.style.display = 'block';
            card.classList.add('animate__animated', 'animate__fadeIn');
        } else {
            card.style.display = 'none';
        }
    });
}

function resetFilters() {
    document.getElementById('duration').value = 'all';
    document.getElementById('price').value = 'all';
    document.getElementById('location').value = 'all';
    filterTours();
}

// Animation on Scroll
document.addEventListener('DOMContentLoaded', function() {
    const animatedElements = document.querySelectorAll('.animate-on-scroll');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    });
    
    animatedElements.forEach(element => observer.observe(element));
});

// Initialize on page load
window.addEventListener('load', () => {
    window.scrollTo(0, 0);
    filterTours();
});

// Handle page reload
window.onbeforeunload = () => {
    window.scrollTo(0, 0);
};
