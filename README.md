![SwiftLink Homepage](screenshots/homepage.png)
![SwiftLink Admin Dashboard](screenshots/admin.png)
![SwiftLink Paystack Integration](screenshots/paystacktest.png)
![SwiftLink Tracking](screenshots/tracking.png)

# SwiftLink Delivery Services 🚀

SwiftLink is a full-stack, mobile-responsive delivery and errand management web application. It allows customers to book deliveries, request errands, and pay securely online, while providing administrators with a live dashboard to manage orders, messages, and rider assignments.

## ✨ Features

Customer Frontend:
*   Responsive Design: Fully optimized for mobile, tablet, and desktop viewing.
*   Book a Delivery: Users can input pickup/dropoff locations, parcel details, and phone numbers.
*   Run an Errand: A dedicated section for users to request custom errands (e.g., market runs, laundry pickup).
*   Secure Payments: Integrated with Paystack to accept Mobile Money and Card payments.
*   Real-Time Tracking: Customers can enter their tracking number (SW-XXXX or ER-XXXX) to see the current status of their delivery.
*   Contact Form: Users can send direct messages to the admin.

Admin Dashboard (Hidden):
*   Secure Login: Password-protected dashboard.
*   Live Orders & Errands: View all pending and completed requests in real-time.
*   Status Updates: Update the status of deliveries (e.g., Order Received ➔ In Transit ➔ Delivered).
*   Customer Inbox: Read messages sent from the contact form.
*   Statistics: Quick view of Total Orders, In-Transit, and Delivered parcels.

## 🛠️ Technology Stack

*   Frontend: HTML5, CSS3, Vanilla JavaScript
*   Backend: Node.js, Express.js
*   Database: MongoDB Atlas (Cloud Database)
*   Payment Gateway: Paystack API
*   Deployment: Render

## 🚀 How to Run Locally

1.  Clone the repository:
   
    git clone https://github.com/YourUsername/SwiftLink_Delivery_Website.git
    
2.  Navigate to the project folder:
   
    cd SwiftLink_Delivery_Website
    
3.  Install dependencies:
   
    npm install
    
4.  Set up Environment Variables:
    Create a .env file in the root directory and add the following keys:
   
    MONGODB_URI=your_mongodb_connection_string
    PAYSTACK_SECRET_KEY=your_paystack_secret_key
    
5.  Start the server:
   
    node server.js
    
6.  Access the site:
    Open your browser and go to http://localhost:3000

## 🔒 Security Note
The .env file and node_modules are excluded from this repository using .gitignore to protect sensitive API keys and keep the repository lightweight. The Admin Dashboard is accessed via /admin.html and is not linked publicly on the homepage to prevent unauthorized access attempts.

---
Built by [Benedicta Enyonam]
