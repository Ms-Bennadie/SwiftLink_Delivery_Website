async function login() {
  const passwordInput = document.getElementById('adminPassword').value;
  const errorMsg = document.getElementById('loginError');

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: passwordInput })
    });

    const data = await res.json();

    if (res.ok) {
      errorMsg.style.display = 'none';
      document.getElementById('loginScreen').style.display = 'none';
      document.getElementById('dashboardScreen').style.display = 'flex'; // Changed to flex for the layout
      loadOrders();
    } else {
      errorMsg.style.display = 'block';
    }
  } catch (err) {
    errorMsg.style.display = 'block';
  }
}

function logout() {
    document.getElementById('dashboardScreen').style.display = 'none';
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('adminPassword').value = '';
    document.getElementById('loginError').style.display = 'none';
    window.location.reload(); // Reload the page to reset any state
}

async function loadOrders() {
    try {
        const response = await fetch('https://swiftlink-delivery-website.onrender.com/admin/orders');
        const result = await response.json();

        const tableBody = document.getElementById('ordersTableBody');
        const noOrdersMsg = document.getElementById('noOrdersMsg');
        tableBody.innerHTML = ''; 

        // Stats variables
        let total = 0;
        let inTransit = 0;
        let delivered = 0;

        if (result.success && result.orders.length > 0) {
            noOrdersMsg.style.display = 'none';
            
            result.orders.forEach(order => {
                total++;
                if (order.status === 'In Transit') inTransit++;
                if (order.status === 'Delivered') delivered++;

                // Determine badge color
                let badgeClass = 'status-received';
                if (order.status === 'In Transit') badgeClass = 'status-transit';
                if (order.status === 'Delivered') badgeClass = 'status-delivered';

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${order.trackingNumber}</strong></td>
                    <td>${order.phone}</td>
                    <td>${order.dropoff}</td>
                    <td><span class="status-badge ${badgeClass}">${order.status}</span></td>
                    <td>
                        <select onchange="updateStatus('${order.trackingNumber}', this.value)">
                            <option value="Order Received" ${order.status === 'Order Received' ? 'selected' : ''}>Order Received</option>
                            <option value="Rider Assigned" ${order.status === 'Rider Assigned' ? 'selected' : ''}>Rider Assigned</option>
                            <option value="In Transit" ${order.status === 'In Transit' ? 'selected' : ''}>In Transit</option>
                            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                        </select>
                    </td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            noOrdersMsg.style.display = 'block';
        }

        // Update the stat cards
        document.getElementById('totalOrders').innerText = total;
        document.getElementById('inTransitOrders').innerText = inTransit;
        document.getElementById('deliveredOrders').innerText = delivered;

    } catch (error) {
        console.error("Error loading orders:", error);
        alert("Failed to load orders. Is the server running?");
    }
}

async function updateStatus(trackingNumber, newStatus) {
    try {
        const response = await fetch('https://swiftlink-delivery-website.onrender.com/admin/update-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                trackingNumber: trackingNumber, 
                newStatus: newStatus,
                newLocation: "Updated by Admin" 
            })
        });
        const result = await response.json();
        if (result.success) {
            // Instead of an alert, just silently reload the table to show the new badge and stats
            loadOrders(); 
        }
    } catch (error) {
        console.error("Error updating status:", error);
    }
}

// --- SWITCH TABS ---
function showTab(tabName) {
    const ordersDiv = document.getElementById('ordersContainer');
    const messagesDiv = document.getElementById('messagesContainer');
    const errandsDiv = document.getElementById('errandsContainer');

    ordersDiv.style.display = 'none';
    messagesDiv.style.display = 'none';
    errandsDiv.style.display = 'none';

    if (tabName === 'orders') {
        ordersDiv.style.display = 'block';
        loadOrders();
    } else if (tabName === 'messages') {
        messagesDiv.style.display = 'block';
        loadMessages();
    } else if (tabName === 'errands') {
        errandsDiv.style.display = 'block';
        loadErrands();
    }
}

// --- LOAD MESSAGES (Replaces the old alert version) ---
async function loadMessages() {
    try {
        const response = await fetch('https://swiftlink-delivery-website.onrender.com/admin/messages');
        const result = await response.json();

        const tableBody = document.getElementById('messagesTableBody');
        const noMsg = document.getElementById('noMessagesMsg');
        tableBody.innerHTML = ''; 

        if (result.success && result.messages.length > 0) {
            noMsg.style.display = 'none';
            
            result.messages.forEach(msg => {
                // Format the date
                const date = new Date(msg.date).toLocaleDateString();
                
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${date}</td>
                    <td><strong>${msg.name}</strong></td>
                    <td><a href="mailto:${msg.email}">${msg.email}</a></td>
                    <td>${msg.message}</td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            noMsg.style.display = 'block';
        }
    } catch (error) {
        console.error("Error loading messages:", error);
    }
}

async function loadErrands() {
    try {
        const response = await fetch('https://swiftlink-delivery-website.onrender.com/admin/errands');
        const result = await response.json();

        const tableBody = document.getElementById('errandsTableBody');
        const noMsg = document.getElementById('noErrandsMsg');
        tableBody.innerHTML = '';

        if (result.success && result.errands.length > 0) {
            noMsg.style.display = 'none';
            result.errands.forEach(errand => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${errand.trackingNumber}</strong></td>
                    <td>${errand.phone}</td>
                    <td>${errand.errandType}</td>
                    <td>${errand.dropoff}</td>
                    <td><span style="color: var(--primary-color); font-weight: bold;">${errand.status}</span></td>
                `;
                tableBody.appendChild(row);
            });
        } else {
            noMsg.style.display = 'block';
        }
    } catch (error) {
        console.error("Error loading errands:", error);
    }
}
