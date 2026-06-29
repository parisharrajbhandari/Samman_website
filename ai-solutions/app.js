// app.js - Landing Page Controller & Virtual Assistant Integration

document.addEventListener('DOMContentLoaded', function() {
    initHeaderScroll();
    initMobileMenu();
    initProjectFilter();
    initTestimonialsSlider();
    initContactForm();
    initVirtualAssistant();
});

// 1. Header Scroll Effect
function initHeaderScroll() {
    const header = document.getElementById('header');
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// 2. Mobile Nav Bar Menu Toggle
function initMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const navLinks = document.getElementById('nav-links');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            // Toggle hamburger animation
            const spans = menuToggle.querySelectorAll('span');
            spans[0].style.transform = navLinks.classList.contains('active') ? 'rotate(45deg) translate(5px, 5px)' : 'none';
            spans[1].style.opacity = navLinks.classList.contains('active') ? '0' : '1';
            spans[2].style.transform = navLinks.classList.contains('active') ? 'rotate(-45deg) translate(7px, -7px)' : 'none';
        });

        // Close menu when clicking nav link
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                const spans = menuToggle.querySelectorAll('span');
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            });
        });
    }
}

// 3. Projects Category Filter
function initProjectFilter() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('#projects-grid .project-card');

    filterButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const filterValue = this.getAttribute('data-filter');

            projectCards.forEach(card => {
                const category = card.getAttribute('data-category');
                if (filterValue === 'all' || category === filterValue) {
                    card.style.display = 'flex';
                    card.style.opacity = '0';
                    setTimeout(() => {
                        card.style.transition = 'opacity 0.4s ease';
                        card.style.opacity = '1';
                    }, 50);
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// 4. Testimonials Slider / Carousel
function initTestimonialsSlider() {
    const track = document.getElementById('testimonial-track');
    const dots = document.querySelectorAll('.carousel-dot');
    let currentIndex = 0;

    if (track && dots.length > 0) {
        // Dot navigation clicks
        dots.forEach(dot => {
            dot.addEventListener('click', function() {
                const index = parseInt(this.getAttribute('data-index'));
                goToSlide(index);
            });
        });

        function goToSlide(index) {
            dots.forEach(d => d.classList.remove('active'));
            dots[index].classList.add('active');
            track.style.transform = `translateX(-${index * 100}%)`;
            currentIndex = index;
        }

        // Auto rotation every 8 seconds
        setInterval(function() {
            let nextIndex = (currentIndex + 1) % dots.length;
            goToSlide(nextIndex);
        }, 8000);
    }
}

// 5. Contact Form Submissions Handler
function initContactForm() {
    const form = document.getElementById('contact-form');
    const alertBox = document.getElementById('form-alert');

    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Clear prior states
            alertBox.style.display = 'none';
            alertBox.className = 'form-alert';

            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const company = document.getElementById('company').value.trim();
            const country = document.getElementById('country').value.trim();
            const job_title = document.getElementById('job_title').value.trim();
            const job_details = document.getElementById('job_details').value.trim();

            if (!name || !email || !job_details) {
                alertBox.textContent = 'Please fill out all required fields marked with (*).';
                alertBox.classList.add('error');
                return;
            }

            const payload = { name, email, phone, company, country, job_title, job_details };

            fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            })
            .then(async res => {
                const data = await res.json();
                if (res.ok) {
                    alertBox.textContent = data.success || 'Thank you! Your inquiry was successfully recorded.';
                    alertBox.classList.add('success');
                    form.reset();
                    // Scroll to alert
                    alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                } else {
                    alertBox.textContent = data.error || 'A validation error occurred. Verify inputs.';
                    alertBox.classList.add('error');
                }
            })
            .catch(err => {
                console.error('Submit Error:', err);
                alertBox.textContent = 'Connection to servers interrupted. Please try again.';
                alertBox.classList.add('error');
            });
        });
    }
}

// 6. Floating Virtual Assistant Chat Widget
function initVirtualAssistant() {
    const bubble = document.getElementById('chat-bubble');
    const drawer = document.getElementById('chat-drawer');
    const closeBtn = document.getElementById('chat-close');
    const sendBtn = document.getElementById('chat-send-btn');
    const input = document.getElementById('chat-input');
    const msgContainer = document.getElementById('chat-messages');

    if (!bubble || !drawer) return;

    // Toggle Chat Panel
    bubble.addEventListener('click', () => {
        drawer.classList.add('open');
    });

    closeBtn.addEventListener('click', () => {
        drawer.classList.remove('open');
    });

    // Send Message on click/enter
    sendBtn.addEventListener('click', handleUserSendMessage);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            handleUserSendMessage();
        }
    });

    function handleUserSendMessage() {
        const text = input.value.trim();
        if (!text) return;

        // Display user bubble
        appendChatMessage(text, 'user');
        input.value = '';

        // Display typing indicator
        const typingId = appendTypingIndicator();

        // Fetch from Assistant API
        fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: text })
        })
        .then(res => res.json())
        .then(data => {
            // Remove typing bubble
            removeTypingIndicator(typingId);
            // Append response bubble
            appendChatMessage(data.response, 'bot');
        })
        .catch(err => {
            console.error('Chat error:', err);
            removeTypingIndicator(typingId);
            appendChatMessage("Forgive me, my neural circuits are currently experiencing a disruption. Please refresh and try again.", 'bot');
        });
    }
}

// Append Chat Bubbles to Widget
function appendChatMessage(text, sender) {
    const container = document.getElementById('chat-messages');
    if (!container) return;

    const msg = document.createElement('div');
    msg.classList.add('chat-msg', sender);
    
    // Parse simple markdown-like formatting (bold: **, linebreaks: \n)
    let formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
        
    msg.innerHTML = formattedText;
    container.appendChild(msg);
    
    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
}

// Typing Indicator Setup
function appendTypingIndicator() {
    const container = document.getElementById('chat-messages');
    if (!container) return null;

    const id = 'typing-' + Date.now();
    const indicator = document.createElement('div');
    indicator.classList.add('chat-msg', 'bot');
    indicator.setAttribute('id', id);
    indicator.innerHTML = '<span style="display: flex; gap: 4px; align-items: center;"><i class="fa-solid fa-circle fa-beat" style="font-size: 6px; color: var(--gold-primary);"></i><i class="fa-solid fa-circle fa-beat" style="font-size: 6px; color: var(--gold-primary); animation-delay: 0.2s;"></i><i class="fa-solid fa-circle fa-beat" style="font-size: 6px; color: var(--gold-primary); animation-delay: 0.4s;"></i></span>';
    
    container.appendChild(indicator);
    container.scrollTop = container.scrollHeight;
    return id;
}

function removeTypingIndicator(id) {
    if (!id) return;
    const item = document.getElementById(id);
    if (item) {
        item.remove();
    }
}

// Global scope chip clicks helper
window.sendSuggestion = function(topic) {
    const input = document.getElementById('chat-input');
    if (input) {
        input.value = topic;
        // Trigger send button
        document.getElementById('chat-send-btn').click();
    }
};
