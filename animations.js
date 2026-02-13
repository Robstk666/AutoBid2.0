// Animations & Preloader

document.addEventListener('DOMContentLoaded', () => {
    const preloader = document.getElementById('preloader');
    const mainContent = document.getElementById('main-content');
    const heroTitle = document.querySelector('.hero-title');

    /* ============================================
       TEXT SCRAMBLE ANIMATION CLASS
       ============================================ */
    class TextScramble {
        constructor(el) {
            this.el = el;
            this.chars = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            this.originalText = el.innerText;
            this.frameRequest = null;
            this.frame = 0;
            this.queue = [];
            this.resolve = null;
            this.duration = 800; // ms
            this.speed = 40; // ms per frame
        }

        setText(newText) {
            const oldText = this.el.innerText;
            const length = Math.max(oldText.length, newText.length);
            const promise = new Promise((resolve) => this.resolve = resolve);
            this.queue = [];
            for (let i = 0; i < length; i++) {
                const from = oldText[i] || '';
                const to = newText[i] || '';
                const start = Math.floor(Math.random() * 40);
                const end = start + Math.floor(Math.random() * 40);
                this.queue.push({ from, to, start, end });
            }
            cancelAnimationFrame(this.frameRequest);
            this.frame = 0;
            this.update();
            return promise;
        }

        scramble() {
            if (this.isAnimating) return;
            this.isAnimating = true;
            const targetText = this.originalText;
            const duration = this.duration;
            const speed = this.speed;
            const totalSteps = duration / speed;
            let step = 0;
            const interval = setInterval(() => {
                let scrambled = '';
                const progress = step / totalSteps;
                for (let i = 0; i < targetText.length; i++) {
                    if (targetText[i] === ' ') {
                        scrambled += ' ';
                        continue;
                    }
                    if (progress * targetText.length > i) {
                        scrambled += targetText[i];
                    } else {
                        scrambled += this.chars[Math.floor(Math.random() * this.chars.length)];
                    }
                }
                this.el.innerText = scrambled;
                step++;
                if (step > totalSteps) {
                    clearInterval(interval);
                    this.el.innerText = targetText;
                    this.isAnimating = false;
                }
            }, speed);
        }

        update() {
            let output = '';
            let complete = 0;
            for (let i = 0, n = this.queue.length; i < n; i++) {
                let { from, to, start, end, char } = this.queue[i];
                if (this.frame >= end) {
                    complete++;
                    output += to;
                } else if (this.frame >= start) {
                    if (!char || Math.random() < 0.28) {
                        char = this.randomChar();
                        this.queue[i].char = char;
                    }
                    output += `<span class="dud">${char}</span>`;
                } else {
                    output += from;
                }
            }
            this.el.innerHTML = output;
            if (complete === this.queue.length) {
                this.resolve();
            } else {
                this.frameRequest = requestAnimationFrame(this.update.bind(this));
                this.frame++;
            }
        }

        randomChar() {
            return this.chars[Math.floor(Math.random() * this.chars.length)];
        }
    }

    // 1. Initial Load Sequence
    window.onload = () => {
        setTimeout(() => {
            // Hide preloader
            preloader.style.opacity = '0';

            // Show main content
            mainContent.style.opacity = '1';

            // Remove preloader from DOM after transition
            setTimeout(() => {
                preloader.style.display = 'none';

                // Trigger Hero Animations manually to ensure they start after preloader
                document.querySelectorAll('.fade-in-up').forEach(el => {
                    el.classList.add('visible');
                });

                // Trigger logo scroll logic if already scrolled
                if (window.scrollY > 400) {
                    const navLogo = document.querySelector('.nav-logo');
                    if (navLogo) navLogo.classList.add('visible');
                }

            }, 800);

        }, 1500); // Wait 1.5s for logo pulse
    };

    // 2. Scroll Animations (Intersection Observer)
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1 // Trigger when 10% visible
    };

    const animateOnScroll = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Animate only once
            }
        });
    }, observerOptions);

    // Target elements
    const scrollElements = document.querySelectorAll('.scroll-fade-in, .scroll-slide-up');
    scrollElements.forEach(el => animateOnScroll.observe(el));

    // 2.5 Curtain Reveal Observer
    const curtainObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // If the trigger is the parent, activate children
                if (entry.target.classList.contains('reveal-trigger')) {
                    const blocks = entry.target.querySelectorAll('.reveal-block');
                    blocks.forEach(block => {
                        block.classList.add('active');
                        // Check for text-scramble inside
                        const scrambleEl = block.querySelector('.text-scramble');
                        if (scrambleEl && typeof TextScramble !== 'undefined') {
                            // Delay slightly to match reveal
                            setTimeout(() => {
                                if (!scrambleEl.dataset.scrambleInit) {
                                    new TextScramble(scrambleEl).scramble();
                                    scrambleEl.dataset.scrambleInit = 'true';
                                }
                            }, 200);
                        }
                    });
                } else {
                    // If target is the block itself
                    entry.target.classList.add('active');
                    // Check for text-scramble inside
                    const scrambleEl = entry.target.querySelector('.text-scramble');
                    if (scrambleEl && typeof TextScramble !== 'undefined') {
                        setTimeout(() => {
                            if (!scrambleEl.dataset.scrambleInit) {
                                new TextScramble(scrambleEl).scramble();
                                scrambleEl.dataset.scrambleInit = 'true';
                            }
                        }, 200);
                    }
                }
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.2 });

    const revealTriggers = document.querySelectorAll('.reveal-trigger');
    revealTriggers.forEach(el => curtainObserver.observe(el));


    // 3. Hero Video Loop Control (Custom 3s pause)
    const heroVideo = document.querySelector('.hero-bg-video');
    if (heroVideo) {
        // Ensure native loop is off so 'ended' event fires
        heroVideo.removeAttribute('loop');

        heroVideo.addEventListener('ended', () => {
            setTimeout(() => {
                heroVideo.currentTime = 0;
                heroVideo.play().catch(e => console.error('Replay error:', e));
            }, 3000);
        });
    }

    // 4. FAQ Accordion
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const btn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');

        if (btn && answer) {
            btn.addEventListener('click', () => {
                item.classList.toggle('active');
                if (item.classList.contains('active')) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                } else {
                    answer.style.maxHeight = '0px';
                }
            });
        }
    });

    // 4. Glowing Cards Effect (Aceternity Port) - NEW LOGIC
    // Implements angle calculation based on mouse position relative to card center
    const glowingCards = document.querySelectorAll('.glowing-card');

    if (glowingCards.length > 0) {
        document.body.addEventListener('pointermove', (e) => {
            glowingCards.forEach(card => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                // Center coordinates
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                // Check if mouse is near or inside
                // Use a proximity of 0 for strict hover as implied by "when hovering on block"
                const isHovering = (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height);

                card.style.setProperty('--active', isHovering ? '1' : '0');

                if (isHovering) {
                    // Calculate angle
                    // Math.atan2(y, x) returns angle in radians.
                    // We want 0deg at top? The CSS gradient starts from top if we use 'from ...'
                    // Standard atan2 is 0 at right (3 o'clock).
                    // let's try standard conversion
                    const deltaX = x - centerX;
                    const deltaY = y - centerY;
                    let angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

                    // Adjust angle to match CSS conic-gradient 'from' orientation if needed
                    // Usually adding 90 degrees aligns it well if 0 is top
                    angle = angle + 90;

                    card.style.setProperty('--start', angle);
                }
            });
        });
    }

    // 5. Logo Scroll Animation (Hero -> Header) - SCROLL BASED
    const navLogo = document.querySelector('.nav-logo');
    const navGears = document.querySelector('.nav-gears');
    const heroLogoWrapper = document.getElementById('hero-logo-wrapper');

    if (navLogo) {
        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;
            // Header logo appears after 400px
            if (scrollY > 400) {
                navLogo.classList.add('visible');
                if (navGears) navGears.classList.add('hidden');
            } else {
                navLogo.classList.remove('visible');
                if (navGears) navGears.classList.remove('hidden');
            }

            // Hero logo fades out faster
            if (heroLogoWrapper) {
                // Simple opacity calculation: 1 at 0px, 0 at 300px
                let opacity = 1 - (scrollY / 300);
                if (opacity < 0) opacity = 0;
                heroLogoWrapper.style.opacity = opacity;
                heroLogoWrapper.style.transform = `scale(${1 - (scrollY / 1000)})`; // Slight scale down
            }
        });
    }

    // 6. Glowing Grid Effect (Mouse tracking)
    const glowCards = document.querySelectorAll('.glow-card');
    if (glowCards.length > 0) {
        document.body.addEventListener('mousemove', (e) => {
            glowCards.forEach(card => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                card.style.setProperty('--mouse-x', `${x}px`);
                card.style.setProperty('--mouse-y', `${y}px`);
            });
        });
    }

    // 7. Lottie Animation for 'Call' Icon
    const callContainer = document.getElementById('lottie-call-container');
    if (callContainer && typeof lottie !== 'undefined' && typeof callIconData !== 'undefined') {
        const anim = lottie.loadAnimation({
            container: callContainer,
            renderer: 'svg',
            loop: true,
            autoplay: false, // Wait for hover
            animationData: callIconData
        });
        // Show first frame immediately so it's not empty
        anim.addEventListener('DOMLoaded', () => {
            anim.goToAndStop(0, true);
        });

        const card = callContainer.closest('.glowing-card');
        if (card) {
            card.addEventListener('mouseenter', () => anim.play());
            card.addEventListener('mouseleave', () => anim.stop());
        }
    }
    // 8. Lottie Animation for 'Money' Icon
    const moneyContainer = document.getElementById('lottie-money-container');
    if (moneyContainer && typeof lottie !== 'undefined' && typeof moneyIconData !== 'undefined') {
        const animMoney = lottie.loadAnimation({
            container: moneyContainer,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            animationData: moneyIconData
        });
        animMoney.addEventListener('DOMLoaded', () => {
            animMoney.goToAndStop(0, true);
        });

        const cardMoney = moneyContainer.closest('.glowing-card');
        if (cardMoney) {
            cardMoney.addEventListener('mouseenter', () => animMoney.play());
            cardMoney.addEventListener('mouseleave', () => animMoney.stop());
        }
    }

    // 8.1 Lottie Animation for 'Services' (Loader) Icon
    const servicesContainer = document.getElementById('lottie-services-container');
    if (servicesContainer && typeof lottie !== 'undefined' && typeof servicesIconData !== 'undefined') {
        const animServices = lottie.loadAnimation({
            container: servicesContainer,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            animationData: servicesIconData
        });
        animServices.addEventListener('DOMLoaded', () => {
            animServices.goToAndStop(0, true);
        });

        const cardServices = servicesContainer.closest('.glowing-card');
        if (cardServices) {
            cardServices.addEventListener('mouseenter', () => animServices.play());
            cardServices.addEventListener('mouseleave', () => animServices.stop());
        }
    }

    // 8.2 Lottie Animation for 'Missed Deadlines' Icon
    const deadlinesContainer = document.getElementById('lottie-deadlines-container');
    if (deadlinesContainer && typeof lottie !== 'undefined' && typeof missedDeadlinesData !== 'undefined') {
        const animDeadlines = lottie.loadAnimation({
            container: deadlinesContainer,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            animationData: missedDeadlinesData
        });
        animDeadlines.addEventListener('DOMLoaded', () => {
            animDeadlines.goToAndStop(0, true);
        });

        const cardDeadlines = deadlinesContainer.closest('.glowing-card');
        if (cardDeadlines) {
            cardDeadlines.addEventListener('mouseenter', () => animDeadlines.play());
            cardDeadlines.addEventListener('mouseleave', () => animDeadlines.stop());
        }
    }

    // 8.3 Lottie Animation for 'Risk' Icon
    const riskContainer = document.getElementById('lottie-risk-container');
    if (riskContainer && typeof lottie !== 'undefined' && typeof riskData !== 'undefined') {
        const animRisk = lottie.loadAnimation({
            container: riskContainer,
            renderer: 'svg',
            loop: true,
            autoplay: false,
            animationData: riskData
        });
        animRisk.addEventListener('DOMLoaded', () => {
            animRisk.goToAndStop(0, true);
        });

        // The Risk card is a 3D Tilt Card (.card-3d), not a .glowing-card (benefits section)
        // So we target .card-3d-container or .tracker hover logic
        // But simply targeting the container for mouseenter/leave should work if it has pointer events
        // However, the 3D card logic uses .tracker overlays.
        // We should attach the listener to the .card-3d-container wrapper or utilize the existing hover state if possible.
        // Let's try attaching to the container first.

        const cardRisk = riskContainer.closest('.card-3d-container');
        if (cardRisk) {
            // Since trackers are on top, we might need to listen on them or the container
            cardRisk.addEventListener('mouseenter', () => animRisk.play());
            cardRisk.addEventListener('mouseleave', () => animRisk.stop());
        }
    }


    /* ==========================================================================
       9. "Magic Repair" Lens Effect (DOM-based Overlay)
       ========================================================================== */
    const container = document.getElementById("scratch-container");
    const lens = document.getElementById("repair-lens");
    const imgDamaged = document.getElementById("car-damaged");
    const imgFixed = document.getElementById("car-fixed");
    const instruction = document.getElementById("scratch-instruction");

    if (container && lens && imgDamaged && imgFixed) {

        // Function to ensure fixed image matches damaged image dimensions exactly
        const syncDimensions = () => {
            const width = imgDamaged.clientWidth;
            const height = imgDamaged.clientHeight;

            if (width > 0 && height > 0) {
                // Set fixed image to match damaged image size exactly
                imgFixed.style.width = width + 'px';
                imgFixed.style.height = height + 'px';
            }
        };

        // Initialize dimensions
        window.addEventListener('resize', syncDimensions);

        // Also run on load
        if (imgDamaged.complete) {
            syncDimensions();
        } else {
            imgDamaged.onload = syncDimensions;
        }

        // Just in case, poll for a bit
        setTimeout(syncDimensions, 100);
        setTimeout(syncDimensions, 500);

        // Interaction
        container.addEventListener("mousemove", (e) => {
            // Show lens
            lens.style.display = "block";
            if (instruction) instruction.style.opacity = "0";

            const rect = container.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // Lens dimensions (200x200 defined in HTML, or read from computed style)
            const lensSize = 200;
            const half = lensSize / 2;

            // Move lens center to mouse
            let lensX = x - half;
            let lensY = y - half;

            lens.style.left = lensX + 'px';
            lens.style.top = lensY + 'px';

            // Move fixed image OPPOSITE to lens to keep it "static" relative to container
            // We want the image inside the lens to start at -lensX, -lensY relative to the lens
            imgFixed.style.left = -lensX + 'px';
            imgFixed.style.top = -lensY + 'px';
        });

        // Touch support
        container.addEventListener("touchmove", (e) => {
            e.preventDefault();
            // Show lens
            lens.style.display = "block";
            if (instruction) instruction.style.opacity = "0";

            const touch = e.touches[0];
            const rect = container.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            const lensSize = 200;
            const half = lensSize / 2;

            let lensX = x - half;
            let lensY = y - half;

            lens.style.left = lensX + 'px';
            lens.style.top = lensY + 'px';

            imgFixed.style.left = -lensX + 'px';
            imgFixed.style.top = -lensY + 'px';
        }, { passive: false });

        container.addEventListener("mouseleave", () => {
            lens.style.display = "none";
        });

        container.addEventListener("touchend", () => {
            lens.style.display = "none";
        });
    }
});
// 10. Testimonials Infinite Scroll Data & Logic
const testimonials = [
    {
        text: "Очень удобно! Отправил фото царапины, через час получил 5 предложений. Выбрал сервис рядом с домом, сделали отлично.",
        name: "Алексей С.",
        role: "Toyota Camry",
        image: "https://randomuser.me/api/portraits/men/32.jpg"
    },
    {
        text: "Раньше обзванивала сервисы сама, тратила кучу времени. Тут все сразу видно — и цены, и отзывы. Сэкономила около 5000р.",
        name: "Елена В.",
        role: "Mazda CX-5",
        image: "https://randomuser.me/api/portraits/women/44.jpg"
    },
    {
        text: "Боялся, что накрутят цену по факту, но в AutoBid сумма фиксируется. Мастер попался толковый, рекомендую.",
        name: "Дмитрий К.",
        role: "Ford Focus",
        image: "https://randomuser.me/api/portraits/men/86.jpg"
    },
    {
        text: "Сервис работает как часы. Заявка -> Предложения -> Ремонт. Никаких лишних звонков от менеджеров.",
        name: "Максим П.",
        role: "Kia Rio",
        image: "https://randomuser.me/api/portraits/men/22.jpg"
    },
    {
        text: "Понравилось, что можно посмотреть рейтинг СТО. Выбрала тех, у кого больше всего положительных отзывов, и не прогадала.",
        name: "Ольга М.",
        role: "Hyundai Solaris",
        image: "https://randomuser.me/api/portraits/women/68.jpg"
    }
];

const testimonialTracks = document.querySelectorAll('.testimonials-track');

if (testimonialTracks.length > 0) {
    testimonialTracks.forEach(track => {
        // Duplicate data to ensure seamless loop
        const itemsToRender = [...testimonials, ...testimonials, ...testimonials];

        itemsToRender.forEach(item => {
            const card = document.createElement('div');
            card.className = 'testimonial-card';
            card.innerHTML = `
                    <p class="testimonial-text">"${item.text}"</p>
                    <div class="testimonial-author">
                        <div class="testimonial-avatar">
                            <img src="${item.image}" alt="${item.name}">
                        </div>
                        <div class="testimonial-info">
                            <span class="testimonial-name">${item.name}</span>
                            <span class="testimonial-role">${item.role}</span>
                        </div>
                    </div>
                `;
            track.appendChild(card);
        });
    });
}

// Glass Cards Expansion on Scroll (Security Section)
document.addEventListener('DOMContentLoaded', () => {
    const glassContainer = document.querySelector('#glass-cards-container');
    if (glassContainer) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    glassContainer.classList.add('expanded');
                    observer.unobserve(glassContainer); // Animate once and stay open
                }
            });
        }, {
            threshold: 0.3 // Trigger earlier
        });
        observer.observe(glassContainer);
    }
});

/* ==========================================================================
   11. Dock Navigation Interaction (Magnification)
   ========================================================================== */
const dock = document.querySelector('.dock-navbar');
if (dock) {
    const dockItems = dock.querySelectorAll('.dock-item');
    const defaultSize = 40;
    const magnification = 80;
    const distance = 150;

    dock.addEventListener('mousemove', (e) => {
        const mouseX = e.clientX;

        dockItems.forEach(item => {
            const rect = item.getBoundingClientRect();
            const itemCenterX = rect.left + rect.width / 2;
            const distanceFromMouse = mouseX - itemCenterX;

            // Gaussian-like curve for scaling
            // Scale factor based on distance
            // If distance is 0, val is 1. If distance is large, val approaches 0.
            // Linear interpolation: val = 1 - Math.abs(distanceFromMouse) / distance;
            // Clamp between 0 and 1

            let val = 1 - Math.abs(distanceFromMouse) / distance;
            val = Math.max(0, val);

            // Width = default + (magnification - default) * val
            // Actually the React code uses spring physics but we use direct mapping for simplicity
            const width = defaultSize + (magnification - defaultSize) * val;

            item.style.width = `${width}px`;
            item.style.height = `${width}px`; // Keep aspect ratio

            // Icon scaling (half of width in React example)
            // We just let flexbox handle it or scale svg
        });
    });

    dock.addEventListener('mouseleave', () => {
        dockItems.forEach(item => {
            item.style.width = `${defaultSize}px`;
            item.style.height = `${defaultSize}px`;
        });
    });
}

/* ==========================================================================
   12. Slide Tabs Navigation Logic
   ========================================================================== */
const slideTabsNav = document.querySelector('.slide-tabs-nav');
if (slideTabsNav) {
    const tabs = slideTabsNav.querySelectorAll('.slide-tab');
    const cursor = slideTabsNav.querySelector('.slide-cursor');
    let activeTab = null; // No default selection unless specified

    const updateCursor = (element) => {
        if (!element || !cursor) return;

        // Calculate position relative to the container
        // The container has padding: 4px. The cursor top/bottom is fixed at 4px.
        // We just need 'left' and 'width'.
        const navRect = slideTabsNav.getBoundingClientRect();
        const tabRect = element.getBoundingClientRect();

        // Offset left relative to nav (including nav padding)
        const left = tabRect.left - navRect.left;
        const width = tabRect.width;

        cursor.style.left = `${left}px`;
        cursor.style.width = `${width}px`;
        cursor.style.opacity = '1';
    };

    const resetCursor = () => {
        if (activeTab) {
            updateCursor(activeTab);
        } else {
            cursor.style.opacity = '0';
        }
    };

    tabs.forEach(tab => {
        // Remove hover listener to prevent cursor movement on hover
        // tab.addEventListener('mouseenter', () => {
        //     updateCursor(tab);
        // });

        // Click (set active)
        tab.addEventListener('click', () => {
            // Remove active class from all
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tab;
            updateCursor(tab); // Update cursor position on click
        });
    });

    slideTabsNav.addEventListener('mouseleave', resetCursor);

    // Initial set if one has active class (optional)
    const initialActive = slideTabsNav.querySelector('.slide-tab.active');
    if (initialActive) {
        activeTab = initialActive;
        updateCursor(initialActive);
    }
}

/* ==========================================================================
   13. Infinite Grid Animation (Benefits Section)
   ========================================================================== */
const benefitsSection = document.querySelector('.section-benefits');
const gridHighlight = document.querySelector('.grid-highlight');

if (benefitsSection && gridHighlight) {
    let gridX = 0;
    let gridY = 0;
    const speed = 0.5;
    const gridSize = 40;

    // Mouse Mask Logic
    benefitsSection.addEventListener('mousemove', (e) => {
        const rect = benefitsSection.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Update CSS variables for mask position
        // Using setProperty on the grid-highlight element or section
        gridHighlight.style.setProperty('--mouse-x', `${x}px`);
        gridHighlight.style.setProperty('--mouse-y', `${y}px`);
    });

    // Infinite Scroll Animation Loop
    const animateGrid = () => {
        gridX = (gridX + speed) % gridSize;
        gridY = (gridY + speed) % gridSize;

        // Apply translation
        gridHighlight.style.setProperty('--grid-x', `${gridX}px`);
        gridHighlight.style.setProperty('--grid-y', `${gridY}px`);

        requestAnimationFrame(animateGrid);
    };

    requestAnimationFrame(animateGrid);
}

/* ==========================================================================
   14. Modal Logic (Registration & Request)
   ========================================================================== */
const modalRegister = document.getElementById('modal-register');
const modalRequest = document.getElementById('modal-request');

// Triggers
const registerBtns = document.querySelectorAll('a[href="#register"], .register-trigger');
const requestBtns = document.querySelectorAll('a[href="#request"], .request-trigger, #floating-request-btn');

const openModal = (modal) => {
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Lock scroll
};

const closeModal = (modal) => {
    if (!modal) return;
    modal.classList.remove('active');
    document.body.style.overflow = ''; // Unlock scroll
};

// Bind Register Buttons
registerBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalRegister);
    });
});

// Bind Request Buttons

requestBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalRequest);
    });
});

// Close Logic (Overlay click & Close button)
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            closeModal(overlay);
        }
    });

    const closeBtn = overlay.querySelector('.modal-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => closeModal(overlay));
    }
});

/* ============================================
   SCROLL REVEAL BY WORD (Vanilla JS port)
   ============================================ */
function initScrollReveal() {
    const revealElements = document.querySelectorAll('.scroll-reveal-text');

    revealElements.forEach(el => {
        const text = el.innerText.trim();
        // Split by whitespace
        const words = text.split(/\s+/);
        el.innerHTML = ''; // Clear content

        // Create word wrappers
        const wordSpans = words.map((word, i) => {
            const wrapper = document.createElement('span');
            wrapper.className = 'word-wrapper';
            // Use CSS for spacing or add space char
            // Adding a space character after wrapper is safer for copy-paste and flow

            // Ghost (opacity base)
            const ghost = document.createElement('span');
            ghost.className = 'word-ghost';
            ghost.textContent = word;

            // Fill (opacity 0 to 1)
            const fill = document.createElement('span');
            fill.className = 'word-fill';
            fill.textContent = word;

            wrapper.appendChild(ghost);
            wrapper.appendChild(fill);
            el.appendChild(wrapper);

            // Add space text node after wrapper, except for last
            if (i < words.length - 1) {
                el.appendChild(document.createTextNode(' '));
            }

            return fill; // Return the fill element to control
        });

        // Store reference for animation loop
        el.wordSpans = wordSpans;
    });

    // Animation Loop
    function animateReveal() {
        revealElements.forEach(el => {
            if (!el.wordSpans) return;

            const rect = el.getBoundingClientRect();
            const viewportHeight = window.innerHeight;

            // Logic: Start revealing when element enters bottom (e.g. at 90% viewport height)
            // Finish revealing when element reaches TOP 30% or Center.
            // Let's use a "scrub" range.

            const startY = viewportHeight * 0.9;
            const endY = viewportHeight * 0.75;

            // progress 0 at startY, 1 at endY
            // If rect.top > startY (lower down), progress is 0.
            // If rect.top < endY (higher up), progress is 1.

            let progress = (startY - rect.top) / (startY - endY);
            progress = Math.max(0, Math.min(1, progress));

            // Apply to words
            const totalWords = el.wordSpans.length;
            el.wordSpans.forEach((span, i) => {
                const wordStart = i / totalWords;
                const wordEnd = (i + 1) / totalWords;

                // wordProgress: how far are we inside [wordStart, wordEnd]?
                let wordProgress = (progress - wordStart) / (wordEnd - wordStart);
                wordProgress = Math.max(0, Math.min(1, wordProgress));

                span.style.opacity = wordProgress;
            });
        });

        requestAnimationFrame(animateReveal);
    }

    // Start loop
    if (revealElements.length > 0) {
        requestAnimationFrame(animateReveal);
    }
}

// Call initScrollReveal on load
window.addEventListener('load', initScrollReveal);


// Initialize Scramble Animation
function initScramble() {
    const scrambleElements = document.querySelectorAll('.text-scramble');

    if (scrambleElements.length > 0) {
        // Use IntersectionObserver with negative rootMargin to ensure element is clearly on screen
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    // Create instance if not already attached
                    if (!el.dataset.scrambleInit) {
                        const scrambler = new TextScramble(el);
                        scrambler.scramble();
                        el.dataset.scrambleInit = 'true';
                    }
                    observer.unobserve(el);
                }
            });
        }, { threshold: 0.5, rootMargin: "0px 0px -50px 0px" });

        scrambleElements.forEach(el => observer.observe(el));
    }
}

/* ============================================
   TIME REVEAL BY WORD (1s duration from appearance)
   ============================================ */
function initTimeReveal() {
    const revealElements = document.querySelectorAll('.time-reveal-text');

    revealElements.forEach(el => {
        const text = el.innerText.trim();
        const words = text.split(/\s+/);
        el.innerHTML = '';

        // Create word wrappers
        const wordSpans = words.map((word, i) => {
            const wrapper = document.createElement('span');
            wrapper.className = 'word-wrapper';

            const ghost = document.createElement('span');
            ghost.className = 'word-ghost';
            ghost.textContent = word;

            const fill = document.createElement('span');
            fill.className = 'word-fill';
            fill.textContent = word;

            wrapper.appendChild(ghost);
            wrapper.appendChild(fill);
            el.appendChild(wrapper);

            if (i < words.length - 1) {
                el.appendChild(document.createTextNode(' '));
            }

            return fill;
        });

        // Store spans
        el.wordSpans = wordSpans;

        // Observe
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const element = entry.target;
                    startAnimation(element);
                    observer.unobserve(element);
                }
            });
        }, { threshold: 0.2 });

        observer.observe(el);
    });

    function startAnimation(el) {
        let startTime = null;
        const duration = 1000; // 1 second

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            let progress = elapsed / duration;
            progress = Math.min(progress, 1);

            const totalWords = el.wordSpans.length;

            el.wordSpans.forEach((span, i) => {
                // Stagger logic: Wipe effect
                const wordStart = i / totalWords;
                const wordEnd = (i + 1) / totalWords;

                // Map global progress (0-1) to word progress
                // Let's allow some overlap for smoother wave
                // Actually, simple linear mapping works well for "paint"
                let wordProgress = (progress - wordStart) / (wordEnd - wordStart);

                // To make it softer, maybe extend the range?
                // Let's stick to the requested logic: complete in 1s.
                // The linear map above completes strictly in 1s.

                wordProgress = Math.max(0, Math.min(1, wordProgress));
                span.style.opacity = wordProgress;
            });

            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }

        requestAnimationFrame(step);
    }
}

// Call initTimeReveal on load
window.addEventListener('load', initTimeReveal);

// Delayed initialization to ensure preloader is gone and layout is stable
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initScramble, 2500);
});
