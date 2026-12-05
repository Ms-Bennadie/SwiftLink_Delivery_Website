import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import express from 'express';
import cors from 'cors';
import { MongoClient } from 'mongodb';
import'dotenv/config'; // Loads the .env file

//@ts-ignore
import paystackPkg from 'paystack-api';
const paystack = paystackPkg(process.env.PAYSTACK_SECRET_KEY);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// --- DATABASE CONNECTION ---
const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

let ordersCollection; // This will hold our database collection

async function connectDB() {
    try {
        await client.connect();
        console.log("✅ Connected to MongoDB Atlas!");
        
        const db = client.db('SwiftLink'); // Database name
        ordersCollection = db.collection('orders'); // Collection name
        //You might have othe collections here like errands
app.get('/admin/errands', async (req, res) => {
    try {
        const db = client.db('SwiftLink');
        const errands = await db.collection('errands').find().sort({ createdAt: -1 }).toArray();
        res.json({ success: true, errands: errands });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

        // Start the server only aafter connection is succesful
        app.listen(PORT, () => {
    console.log(`✅ SwiftLink Server is running on http://localhost:${PORT}`);
});

    } catch (error) {
        console.error("❌ Database connection failed:", error);
    }
}
connectDB();

// --- CUSTOMER ENDPOINTS ---

app.post('/book-delivery', async (req, res) => {
    const { pickup, dropoff, phone, parcel, deliveryType } = req.body;
    const trackingNumber = 'SW-' + Math.floor(1000 + Math.random() * 9000);

    const newOrder = {
        trackingNumber: trackingNumber,
        status: "Order Received",
        location: "Awaiting Rider Assignment",
        pickup: pickup,
        dropoff: dropoff,
        phone: phone,
        parcel: parcel,
        type: deliveryType,
        createdAt: new Date()
    };

    // Save to REAL Database
    await ordersCollection.insertOne(newOrder);

    console.log(`✅ SAVED TO DATABASE: ${trackingNumber}`);
    res.json({ success: true, trackingNumber: trackingNumber });
});

app.get('/track/:trackingNumber', async (req, res) => {
    const trackingNum = req.params.trackingNumber;
    
    try {
        const db = client.db('SwiftLink');
        let order = null;

        // Check if it's an Errand (starts with ER-)
        if (trackingNum.startsWith('ER-')) {
            order = await db.collection('errands').findOne({ trackingNumber: trackingNum });
        } 
        // Otherwise, check standard Orders (starts with SW-)
        else {
            order = await db.collection('orders').findOne({ trackingNumber: trackingNum });
        }

        if (order) {
            res.json({ success: true, order: order });
        } else {
            res.json({ success: false, message: "Not found" });
        }
    } catch (error) {
        console.error("Tracking Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- ADMIN ENDPOINTS ---

app.get('/admin/orders', async (req, res) => {
    // Get all orders from database, newest first
    const orders = await ordersCollection.find().sort({ createdAt: -1 }).toArray();
    res.json({ success: true, orders: orders });
});

app.post('/admin/update-status', async (req, res) => {
    const { trackingNumber, newStatus, newLocation } = req.body;
    
    // Update in REAL Database
    const result = await ordersCollection.updateOne(
        { trackingNumber: trackingNumber },
        { $set: { status: newStatus, location: newLocation } }
    );

    if (result.modifiedCount > 0) {
        console.log(`🔄 UPDATED: ${trackingNumber} is now ${newStatus}`);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: "Order not found or no changes made" });
    }
});

// --- ADMIN GET ERRANDS ENDPOINT ---
app.get('/admin/errands', async (req, res) => {
    try {
        const db = client.db('SwiftLink');
        // Get all errands, newest first
        const errands = await db.collection('errands').find().sort({ createdAt: -1 }).toArray();
        res.json({ success: true, errands: errands });
    } catch (error) {
        console.error("Error fetching errands:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- VERIFY PAYMENT & SAVE TO DATABASE ---
app.post('/verify-payment', async (req, res) => {
    const { reference } = req.body;

    try {
        // 1. Verify the payment with Paystack
        const response = await paystack.transaction.verify({ reference: reference });

        if (response.status && response.data.status === 'success') {

            const db = client.db('SwiftLink');
            const ordersCollection = db.collection('orders');

            // Get data from Paystack metadata
              const meta = response.data.metadata || {};

            // 2. Payment is real! Save to MongoDB
            const newOrder = {
                trackingNumber: reference,
                status: "Paid & Order Received", // Updated status
                location: "Awaiting Rider Assignment",
                pickup: meta.pickup || "Unknown",
                dropoff: meta.dropoff || "Unknown",
                phone: meta.phone || "Unknown",
                parcel: meta.parcel || "Unknown",
                type: meta.deliveryType || "Standard",
                amountPaid: response.data.amount / 100, // Convert back to GHS
                createdAt: new Date()
            };

            await ordersCollection.insertOne(newOrder);
            console.log(`💰 PAYMENT VERIFIED & SAVED: ${reference}`);

            res.json({ success: true, trackingNumber: reference });
        } else {
            console.log(`❌ Payment failed or not found: ${reference}`);
            res.json({ success: false, message: "Payment not successful" });
        }
    } catch (error) {
        console.error("Verification Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- CONTACT US ENDPOINT ---
app.post('/contact', async (req, res) => {
    const { name, email, message } = req.body;

    try {
        // Create a new collection for messages
        const db = client.db('SwiftLink');
        const messagesCollection = db.collection('messages');

        const newMessage = {
            name: name,
            email: email,
            message: message,
            date: new Date(),
            status: "Unread"
        };

        await messagesCollection.insertOne(newMessage);
        console.log(`📩 NEW MESSAGE FROM: ${name}`);
        
        res.json({ success: true, message: "Message sent successfully!" });
    } catch (error) {
        console.error("Contact Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- GET ALL MESSAGES (For Admin) ---
app.get('/admin/messages', async (req, res) => {
    try {
        const db = client.db('SwiftLink');
        const messages = await db.collection('messages').find().sort({ date: -1 }).toArray();
        res.json({ success: true, messages: messages });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- ERRAND PAYMENT ENDPOINT ---
app.post('/initialize-errand', async (req, res) => {
    const { email, amount, formData } = req.body;

    // 🚨 ADD THIS CHECK: Stop the crash if formData is missing
    if (!formData) {
        console.log("❌ Error: Form data is missing from the request.");
        return res.status(400).json({ success: false, message: "Form data missing" });
    }

    const amountInPesewas = amount * 100; 
    const trackingNumber = 'ER-' + Math.floor(1000 + Math.random() * 9000); 

    try {
        const response = await paystack.transaction.initialize({
            email: email,
            amount: amountInPesewas,
            reference: trackingNumber,
            /*callback_url: 'http://127.0.0.1:5500/public/index.html?payment=success&type=errand',*/
            /*callback_url: 'http://localhost:3000/index.html?payment=success&type=errand',*/
            callback_url: 'https://swiftlink-delivery-website.onrender.com/index.html?payment=success&type=errand',
            metadata: {
                type: "Errand",
                errandType: formData.errandType,
                details: formData.details,
                pickup: formData.pickup,
                dropoff: formData.dropoff,
                phone: formData.phone
            }
        });

        if (response.status) {
            res.json({ success: true, authorization_url: response.data.authorization_url });
        } else {
            res.json({ success: false, message: "Payment initialization failed" });
        }
    } catch (error) {
        console.error("Paystack Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- VERIFY ERRAND & SAVE ---
app.post('/verify-errand', async (req, res) => {
    const { reference } = req.body;

    try {
        const response = await paystack.transaction.verify({ reference: reference });

        if (response.status && response.data.status === 'success') {
            const db = client.db('SwiftLink');
            const errandsCollection = db.collection('errands'); 

            // 🚨 THE FIX: Use formData if it exists, otherwise pull from Paystack's metadata
            const meta = response.data.metadata || {};

            const newErrand = {
                trackingNumber: reference,
                status: "Errand Paid & Pending",
                errandType: meta.errandType || "Custom",
                details: meta.details || "Unknown",
                pickup: meta.pickup || "Unknown", //Safe fallback
                dropoff: meta.dropoff || "Unknown", //Safe fallback
                phone: meta.phone || "Unknown", //Safe fallback
                amountPaid: response.data.amount / 100,
                createdAt: new Date()
            };

            await errandsCollection.insertOne(newErrand);
            console.log(`🛵 ERRAND VERIFIED & SAVED: ${reference}`);

            res.json({ success: true, trackingNumber: reference });
        } else {
            res.json({ success: false, message: "Payment not successful" });
        }
    } catch (error) {
        console.error("Errand Verification Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// --- PAYMENT ENDPOINT ---
app.post('/initialize-payment', async (req, res) => {
    const { email, amount, formData } = req.body;
    
    // Paystack expects the amount in Pesewas (multiply GHS by 100)
    const amountInPesewas = amount * 100; 
    const trackingNumber = 'SW-' + Math.floor(1000 + Math.random() * 9000);

    try {
        const response = await paystack.transaction.initialize({
            email: email,
            amount: amountInPesewas,
            reference: trackingNumber,
            /*callback_url: 'http://127.0.0.1:5500/public/index.html?payment=success&type=errand',*/ // Redirects here after payment
            /*callback_url: 'http://localhost:3000/index.html?payment=success&type=errand',*/
             callback_url: 'https://swiftlink-delivery-website.onrender.com/index.html?payment=success',
            metadata: {
                pickup: formData.pickup,
                dropoff: formData.dropoff,
                phone: formData.phone,
                parcel: formData.parcel,
                deliveryType: formData.deliveryType
            }
        });

        if (response.status) {
            res.json({ success: true, authorization_url: response.data.authorization_url });
        } else {
            res.json({ success: false, message: "Payment initialization failed" });
        }
    } catch (error) {
        console.error("Paystack Error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
});

/*module.exports = app; */