import React, { useEffect, useRef } from "react";
import axios from "axios";

const PayPalButton = ({ amount }) => {
    const paypalRef = useRef();

    useEffect(() => {
        // Load PayPal SDK script
        const script = document.createElement("script");
        script.src = `https://www.paypal.com/sdk/js?client-id=AT3Lw2yU8kZAxrO4hM6qu2e48JpHgK7T_FptQaKy5LCs2s8cpXSn7ISY2J_W-G0i0_a7ls9wH0Xutd8Q&currency=USD`;
        script.addEventListener("load", () => {
            window.paypal.Buttons({
                createOrder: async (data, actions) => {
                    try {
                        const response = await axios.post(
                            "http://localhost:5000/create-order",
                            { amount }
                        );
                        return response.data.id; // Return order ID to PayPal SDK
                    } catch (err) {
                        console.error(err);
                        alert("Order creation failed");
                    }
                },
                onApprove: async (data, actions) => {
                    try {
                        const response = await axios.post(
                            `http://localhost:5000/capture-order/${data.orderID}`
                        );
                        const capture = response.data.purchase_units[0].payments.captures[0];
                        alert(`Payment Successful! Transaction ID: ${capture.id}`);
                    } catch (err) {
                        console.error(err);
                        alert("Payment capture failed");
                    }
                },
                onError: (err) => {
                    console.error(err);
                    alert("Payment failed");
                }
            }).render(paypalRef.current);
        });
        document.body.appendChild(script);

        return () => {
            // Cleanup script
            document.body.removeChild(script);
        };
    }, [amount]);

    return <div ref={paypalRef}></div>;
};

export default PayPalButton;
