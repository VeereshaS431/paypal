import './App.css'
// import Chat from './Pages/chat'
// import Login from './Pages/Login/login'
// import { BrowserRouter, Route, Routes } from 'react-router-dom'
// // import PushNotification from './Pages/pushNotification/pushNotification'
// import RazorpayPayment from './Pages/checkout/checkout'
// import CallPage from './Pages/callPage/callppage'
import PayPalButton from './Pages/paypal/PayPal'

function App() {

  return (
    <>
      {/* <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/chat" element={<Chat />} />
        </Routes>
      </BrowserRouter> */}
      {/* <PushNotification />  */}
      {/* <RazorpayPayment /> */}
      {/* <PushNotification /> */}
      {/* <CallPage /> */}
      <PayPalButton amount="10.00" />
    </>

  )
}

export default App
