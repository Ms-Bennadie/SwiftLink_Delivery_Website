// --- Mobile Menu Toggle (Robust) ---
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');

  if (hamburger && navLinks) {
    hamburger.style.cursor = 'pointer';
    hamburger.style.zIndex = '10000';
    hamburger.style.position = 'relative';

    hamburger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      navLinks.classList.toggle('active');
    });

    // Close when clicking any link inside the menu
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
      });
    });

    // Close when tapping outside the menu
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
        navLinks.classList.remove('active');
      }
    });
  }
});

const deliveryForm = document.getElementById('deliveryForm');

if (deliveryForm) {
    deliveryForm.addEventListener('submit', async function(e) {
        e.preventDefault(); 
        
        // 1. Gather data
        const formData = {
            pickup: document.getElementById('pickup').value,
            dropoff: document.getElementById('dropoff').value,
            phone: document.getElementById('phone').value,
            parcel: document.getElementById('parcel').value,
            deliveryType: document.getElementById('deliveryType').value
        };

        const email = document.getElementById('email').value;
        
        // 2. Calculate Price (You can adjust these prices later)
        let amount = 50; // Default 50 GHS
        if (formData.deliveryType === 'same-day') amount = 80;
        if (formData.deliveryType === 'bulk') amount = 150;

        // Loading state
        const submitBtn = this.querySelector('button');
        submitBtn.innerText = "Redirecting to Pay...";
        submitBtn.disabled = true;

        try {
            const response = await fetch('https://swiftlink-delivery-website.onrender.com/initialize-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, amount, formData })
            });

            const result = await response.json();

            if (result.success) {
                //Save the form data before leaving te page
                localStorage.setItem('pendingOrder', JSON.stringify(formData));

                // Redirect to Paystack
                window.location.href = result.authorization_url;
            } else {
                alert("Failed to start payment. Please try again.");
                submitBtn.innerText = "Submit & Pay";
                submitBtn.disabled = false;
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Cannot connect to server.");
            submitBtn.innerText = "Submit & Pay";
            submitBtn.disabled = false;
        }
    });
}

// --- CHECK FOR PAYMENT SUCCESS ON PAGE LOAD ---
// --- CHECK FOR PAYMENT SUCCESS ON PAGE LOAD ---
window.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    const paymentType = urlParams.get('type'); // Added from the errand block
    const trackingNum = urlParams.get('trxref'); 

    // 1. Handle normal deliveries
    if (paymentType !== 'errand' && paymentStatus === 'success' && trackingNum) {
        alert("Payment successful! Finalizing your delivery...");
        const savedFormData = JSON.parse(localStorage.getItem('pendingOrder'));
        
        try {
            const response = await fetch('https://swiftlink-delivery-website.onrender.com/verify-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reference: trackingNum, formData: savedFormData })
            });
            const result = await response.json();
            if (result.success) {
                alert(`Delivery Confirmed!\n\nTracking Number: ${result.trackingNumber}`);
                localStorage.removeItem('pendingOrder');
            } else {
                alert("Payment successful, but failed to save order.");
            }
        } catch (error) {
            console.error("Error:", error);
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // 2. Handle Errands (Merged from the second block)
    if (paymentType === 'errand' && paymentStatus === 'success' && trackingNum) {
        alert("Payment successful! Finalizing your errand...");
        const savedErrandData = JSON.parse(localStorage.getItem('pendingErrand'));

        try {
            const response = await fetch('https://swiftlink-delivery-website.onrender.com/verify-errand', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reference: trackingNum, formData: savedErrandData })
            });
            const result = await response.json();
            if (result.success) {
                alert(`Errand Confirmed!\n\nTracking Number: ${result.trackingNumber}`);
                localStorage.removeItem('pendingErrand');
            } else {
                alert("Payment successful, but failed to save errand.");
            }
        } catch (error) {
            console.error("Error:", error);
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }
});

// --- REAL Tracking System ---
async function trackParcel() {
    const trackingNumber = document.getElementById('trackingNumber').value;
    const resultDiv = document.getElementById('trackingResult');

    if (trackingNumber.trim() === "") {
        alert("Please enter a tracking number.");
        return;
    }

    // Show loading state
    resultDiv.classList.remove('hidden');
    resultDiv.innerHTML = `<p><i class="fas fa-spinner fa-spin"></i> Searching for parcel...</p>`;

    try {
        const response = await fetch(`https://swiftlink-delivery-website.onrender.com/track/${trackingNumber}`);
        
        if (!response.ok) {
            throw new Error("Order not found");
        }

        const result = await response.json();

        if (result.success) {
            const order = result.order;
            const destination = order.dropoff || "Unknown";

            // Display the result
            resultDiv.innerHTML = `
                <h3>Status: <span style="color: var(--primary-color);">${order.status}</span></h3>
                <p><strong>Tracking Number:</strong> ${order.trackingNumber}</p>
                <p><strong>Current Location:</strong> ${order.location}</p>
                <p><strong>Destination:</strong> ${destination}</p>
            `;
        } else {
            resultDiv.innerHTML = `
                <h3 style="color: red;">Not Found</h3>
                <p>We could not find a parcel with the tracking number: <strong>${trackingNumber}</strong></p>
            `;
        }
    } catch (error) {
        console.error("Tracking Error:", error);
        resultDiv.innerHTML = `
            <h3 style="color: red;">Not Found</h3>
            <p>We could not find a parcel with the tracking number: <strong>${trackingNumber}</strong>.</p>
            <p><small>Please check the number and try again.</small></p>
        `;
    }
}

// Connect the Track button to the function
const trackBtn = document.querySelector('#track button');
if (trackBtn) {
    trackBtn.addEventListener('click', trackParcel);
}

// --- CONTACT FORM SUBMISSION ---
const contactForm = document.getElementById('contactForm');

if (contactForm) {
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const name = document.getElementById('contactName').value;
        const email = document.getElementById('contactEmail').value;
        const message = document.getElementById('contactMessage').value;

        try {
            const response = await fetch('https://swiftlink-delivery-website.onrender.com/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, message })
            });

            const result = await response.json();

            if (result.success) {
                alert("Thank you! Your message has been sent to SwiftLink.");
                this.reset(); // Clears the form
            } else {
                alert("Failed to send message. Please try again.");
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Cannot connect to server.");
        }
    });
}

// --- ERRAND FORM SUBMISSION ---
const errandForm = document.getElementById('errandForm');

if (errandForm) {
    errandForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = {
            errandType: document.getElementById('errandType').value,
            details: document.getElementById('errandDetails').value,
            pickup: document.getElementById('errandPickup').value,
            dropoff: document.getElementById('errandDropoff').value,
            phone: document.getElementById('errandPhone').value
        };

        const email = document.getElementById('errandEmail').value;
        
        // Errand flat fee (e.g., 70 GHS)
        let amount = 70; 

        const submitBtn = this.querySelector('button');
        submitBtn.innerText = "Redirecting to Pay...";
        submitBtn.disabled = true;

        try {
            const response = await fetch('https://swiftlink-delivery-website.onrender.com/initialize-errand', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, amount, formData })
            });

            const result = await response.json();

            if (result.success) {
                // Save to local storage so we can retrieve it after payment
                localStorage.setItem('pendingErrand', JSON.stringify(formData));
                window.location.href = result.authorization_url;
            } else {
                alert("Failed to start payment.");
                submitBtn.innerText = "Submit & Pay";
                submitBtn.disabled = false;
            }
        } catch (error) {
            console.error("Error:", error);
            alert("Cannot connect to server.");
        }
    });
}
// --- Interactive Hero Map Highlight ---
const svg = document.querySelector('.hero-map-bg');
const groups = document.querySelectorAll('.hub-group');

if (svg && groups.length > 0) {
  svg.addEventListener('mousemove', (e) => {
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 1000;
    const mouseY = ((e.clientY - rect.top) / rect.height) * 600;

    groups.forEach(group => {
      const circle = group.querySelector('.hub-node');
      const label = group.querySelector('.hub-label');
      const cx = parseFloat(circle.getAttribute('cx'));
      const cy = parseFloat(circle.getAttribute('cy'));
      const dist = Math.hypot(mouseX - cx, mouseY - cy);

      if (dist < 120) {
        circle.classList.add('active');
        label.classList.add('active');
      } else {
        circle.classList.remove('active');
        label.classList.remove('active');
      }
    });
  });

  svg.addEventListener('mouseleave', () => {
    groups.forEach(g => {
      g.querySelector('.hub-node').classList.remove('active');
      g.querySelector('.hub-label').classList.remove('active');
    });
  });
}
// --- Navbar Scroll Effect ---
const navbar = document.querySelector('.navbar') || document.querySelector('header');

if (navbar) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

// --- Active Link Highlight on Scroll ---
const sections = document.querySelectorAll('section[id]');
const navAnchors = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop - 120;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  navAnchors.forEach(link => {
    link.classList.remove('active');
    const href = link.getAttribute('href');
    if (href && href.startsWith('#') && href === #${current}) {
      link.classList.add('active');
    }
  });
});

// --- Interactive About Tabs ---
window.showAboutTab = function (tabName, btn) {
  const panels = document.querySelectorAll('.about-tab-panel');
  const buttons = document.querySelectorAll('.about-tab-btn');

  panels.forEach(panel => panel.classList.remove('active'));
  buttons.forEach(button => button.classList.remove('active'));

  const targetPanel = document.getElementById('tab-' + tabName);
  if (targetPanel) {
    targetPanel.classList.add('active');
  }
  if (btn) {
    btn.classList.add('active');
  }
};

// --- 3D Tilt Animation on About Photo ---
const tiltCard = document.getElementById('tiltCard');
if (tiltCard) {
  tiltCard.addEventListener('mousemove', (e) => {
    const rect = tiltCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -7;
    const rotateY = ((x - centerX) / centerX) * 7;

    tiltCard.style.transform = perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02);
  });

  tiltCard.addEventListener('mouseleave', () => {
    tiltCard.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
  });
}
