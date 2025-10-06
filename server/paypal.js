// import express from "express";
// import dotenv from "dotenv";
// import axios from "axios";

// dotenv.config();

// const app = express();
// app.use(express.json());

// // ✅ Add these to your .env file
// // PAYPAL_CLIENT_ID=YOUR_SANDBOX_CLIENT_ID
// // PAYPAL_CLIENT_SECRET=YOUR_SANDBOX_CLIENT_SECRET
// // PAYPAL_API_URL=https://api-m.sandbox.paypal.com

// // ------------------
// // 🔹 Get Access Token
// // ------------------
// const getPayPalAccessToken = async () => {
//   const auth = Buffer.from(
//     `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
//   ).toString("base64");
//   console.log("CLIENT ID:", process.env.PAYPAL_CLIENT_ID);
//   console.log("CLIENT SECRET:", process.env.PAYPAL_CLIENT_SECRET);
//   console.log(auth, "auth token", process.env.PAYPAL_API_URL);

//   const response = await axios.post(
//     `${process.env.PAYPAL_API_URL}/v1/oauth2/token`,
//     "grant_type=client_credentials",
//     {
//       headers: {
//         Authorization: `Basic ${auth}`,
//         "Content-Type": "application/x-www-form-urlencoded",
//       },
//     }
//   );

//   return response.data.access_token;
// };

// // ------------------
// // 🔹 Create Order
// // ------------------
// app.post("/api/paypal/create-order", async (req, res) => {
//   try {
//     const { total } = req.body; // amount from frontend
//     const accessToken = await getPayPalAccessToken();

//     const response = await axios.post(
//       `${process.env.PAYPAL_API_URL}/v2/checkout/orders`,
//       {
//         intent: "CAPTURE",
//         purchase_units: [
//           {
//             amount: {
//               currency_code: "USD",
//               value: total || "10.00", // default for testing
//             },
//           },
//         ],
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${accessToken}`,
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     return res.json(response.data);
//   } catch (error) {
//     console.error("Create PayPal Order Error:", error.response?.data || error.message);
//     return res.status(500).json({ error: "Failed to create PayPal order" });
//   }
// });

// // ------------------
// // 🔹 Capture Order
// // ------------------
// app.post("/api/paypal/capture-order", async (req, res) => {
//   try {
//     const { orderId } = req.body;
//     const accessToken = await getPayPalAccessToken();

//     const response = await axios.post(
//       `${process.env.PAYPAL_API_URL}/v2/checkout/orders/${orderId}/capture`,
//       {},
//       {
//         headers: {
//           Authorization: `Bearer ${accessToken}`,
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     return res.json(response.data);
//   } catch (error) {
//     console.error("Capture PayPal Order Error:", error.response?.data || error.message);
//     return res.status(500).json({ error: "Failed to capture PayPal order" });
//   }
// });

// // ------------------
// // 🔹 Start Server
// // ------------------
// app.listen(5000, () => {
//   console.log("✅ PayPal Server running on http://localhost:5000");
// });










import express from 'express';
import axios from 'axios';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
// app.use(express.json());
app.use(express.json({ verify: (req, res, buf) => (req.rawBody = buf.toString()) }));
const PAYPAL_BASE = process.env.PAYPAL_ENVIRONMENT === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

// Get Access Token
const getAccessToken = async () => {
    const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`).toString('base64');
    try {
        const response = await axios({
            url: `${PAYPAL_BASE}/v1/oauth2/token`,
            method: 'post',
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            data: 'grant_type=client_credentials'
        });
        return response.data.access_token;
    } catch (err) {
        console.error(err.response.data);
        throw new Error('Failed to get access token');
    }
};


// Create Order
app.post('/create-order', async (req, res) => {
    const { amount } = req.body;
    const accessToken = await getAccessToken();

    try {
        const response = await axios({
            url: `${PAYPAL_BASE}/v2/checkout/orders`,
            method: 'post',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            data: {
                intent: 'CAPTURE',
                purchase_units: [
                    {
                        amount: {
                            currency_code: 'USD',
                            value: amount
                        }
                    }
                ]
            }
        });

        res.json(response.data); // Return order details to client
    } catch (err) {
        console.error(err.response.data);
        res.status(500).json({ error: 'Order creation failed' });
    }
});

// Capture Order
app.post('/capture-order/:orderID', async (req, res) => {
    const { orderID } = req.params;
    const accessToken = await getAccessToken();

    try {
        const response = await axios({
            url: `${PAYPAL_BASE}/v2/checkout/orders/${orderID}/capture`,
            method: 'post',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        res.json(response.data);
    } catch (err) {
        console.error(err.response.data);
        res.status(500).json({ error: 'Payment capture failed' });
    }
});


app.post("/webhook/paypal", async (req, res) => {
    try {
        const webhookId = process.env.PAYPAL_WEBHOOK_ID; // from PayPal dashboard
        const authAlgo = req.headers["paypal-auth-algo"];
        const certUrl = req.headers["paypal-cert-url"];
        const transmissionId = req.headers["paypal-transmission-id"];
        const transmissionSig = req.headers["paypal-transmission-sig"];
        const transmissionTime = req.headers["paypal-transmission-time"];
        const body = req.rawBody;

        // Step 1: Verify the webhook signature
        const accessToken = await getAccessToken();

        const verifyResponse = await axios.post(
            `${PAYPAL_BASE}/v1/notifications/verify-webhook-signature`,
            {
                auth_algo: authAlgo,
                cert_url: certUrl,
                transmission_id: transmissionId,
                transmission_sig: transmissionSig,
                transmission_time: transmissionTime,
                webhook_id: webhookId,
                webhook_event: JSON.parse(body),
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                },
            }
        );

        if (verifyResponse.data.verification_status !== "SUCCESS") {
            console.warn("⚠️ Invalid webhook signature");
            return res.sendStatus(400);
        }

        const event = JSON.parse(body);

        // Step 2: Handle the event type
        switch (event.event_type) {
            case "CHECKOUT.ORDER.APPROVED":
                console.log("✅ Order Approved:", event.resource.id);
                break;

            case "PAYMENT.CAPTURE.COMPLETED":
                console.log("💰 Payment Captured:", event.resource.id);
                // You can update your DB here: mark order as paid
                break;

            case "PAYMENT.CAPTURE.DENIED":
                console.log("❌ Payment Denied:", event.resource.id);
                break;

            case "PAYMENT.REFUND.COMPLETED":
                console.log("🔄 Refund Completed:", event.resource.id);
                break;

            default:
                console.log("📩 Received unhandled event:", event.event_type);
        }

        res.sendStatus(200);
    } catch (err) {
        console.error("Webhook error:", err.message);
        res.sendStatus(500);
    }
});

app.listen(5000, () => {
    console.log(`Server running on port 5000`);
});
