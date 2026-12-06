import { useEffect } from "react";
import {
    BrowserRouter,
    Link,
    Route,
    Routes,
    useLocation,
} from "react-router";

import Navbar from "./components/Navbar.jsx";
import Footer from "./components/footer.jsx";

import CartProvider from "./context/CartProvider.jsx";
import { VehicleProvider } from "./context/VehicleProvider.jsx";

import Home from "./pages/Home.jsx";
import Vehicles from "./pages/Vehicles.jsx";
import VehicleDetails from "./pages/VehicleDetails.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/checkout.jsx";
import Contact from "./pages/Contact.jsx";
import Information from "./pages/Information.jsx";
import Login from "./pages/Login.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Register from "./pages/Register.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import RentalDesk from "./pages/RentalDesk.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminCustomers from "./pages/AdminCustomers.jsx";
import AdminVehicles from "./pages/AdminVehicles.jsx";
import AdminReservations from "./pages/AdminReservations.jsx";
import AdminRentals from "./pages/AdminRentals.jsx";
import AdminMessages from "./pages/AdminMessages.jsx";

function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);

    return null;
}

export default function App() {
    return (
        <BrowserRouter>
            <VehicleProvider>
                <CartProvider>
                    <ScrollToTop />

                    <Navbar />

                    <Routes>
                        <Route path="/" element={<Home />} />

                        <Route path="/vehicles" element={<Vehicles />} />

                        <Route
                            path="/vehicles/:id"
                            element={<VehicleDetails />}
                        />

                        <Route
                            path="/my-bookings"
                            element={<MyBookings />}
                        />

                        <Route
                            path="/admin"
                            element={<AdminDashboard />}
                        />

                        <Route
                            path="/admin/customers"
                            element={<AdminCustomers />}
                        />

                        <Route
                            path="/admin/vehicles"
                            element={<AdminVehicles />}
                        />

                        <Route
                            path="/admin/available-vehicles"
                            element={<AdminVehicles availableOnly={true} />}
                        />

                        <Route
                            path="/admin/reservations"
                            element={<AdminReservations />}
                        />

                        <Route
                            path="/admin/active-rentals"
                            element={<AdminRentals />}
                        />

                        <Route
                            path="/admin/messages"
                            element={<AdminMessages />}
                        />

                        <Route
                            path="/rental-desk"
                            element={<RentalDesk />}
                        />

                        <Route path="/cart" element={<Cart />} />

                        <Route path="/checkout" element={<Checkout />} />

                        <Route path="/login" element={<Login />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/reset-password" element={<ResetPassword />} />

                        <Route path="/register" element={<Register />} />

                        <Route
                            path="/about"
                            element={<Information page="about" />}
                        />

                        <Route path="/contact" element={<Contact />} />

                        <Route
                            path="*"
                            element={
                                <main className="container section">
                                    <h1>Page not found</h1>

                                    <Link to="/" className="button">
                                        Return home
                                    </Link>
                                </main>
                            }
                        />
                    </Routes>

                    <Footer />
                </CartProvider>
            </VehicleProvider>
        </BrowserRouter>
    );
}
