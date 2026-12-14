import { lazy, Suspense } from "react"
import { Routes, Route } from "react-router-dom"
import Start from "./pages/Start"
import Menu from "./pages/Menu"
import Finish from "./pages/Finish"
import Kitchen from "./pages/Kitchen"
import Admin from "./pages/Admin"
import Cashier from "./pages/Cashier"
import MobileMenu from "./pages/MobileMenu"
import MobileFinish from "./pages/MobileFinish"
import OnlineMenu from "./pages/OnlineMenu"
import OnlineFinish from "./pages/OnlineFinish"
import DeliveryTracking from "./pages/DeliveryTracking"
import OnlineAcaiMenu from "./pages/OnlineAcaiMenu"

const Payment = lazy(() => import("./pages/Payment"))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Start />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/mesa/:tableId" element={<MobileMenu />} />
      <Route path="/mesa/:tableId/sucesso" element={<MobileFinish />} />
      <Route
        path="/mesa/:tableId/pagamento"
        element={
          <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
            <Payment />
          </Suspense>
        }
      />
      <Route path="/cardapio" element={<OnlineMenu />} />
      <Route path="/cardapio/sucesso" element={<OnlineFinish />} />
      <Route path="/entrega" element={<DeliveryTracking />} />
      <Route path="/finish" element={<Finish />} />
      <Route path="/kitchen" element={<Kitchen />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/caixa" element={<Cashier />} />
      <Route path="/cardapio/acai" element={<OnlineAcaiMenu />} />
      <Route
        path="/pagamento"
        element={
          <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
            <Payment />
          </Suspense>
        }
      />
    </Routes>
  )
}
