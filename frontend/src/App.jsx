
import { useEffect } from "react";

import {
    BrowserRouter,
    Link,
    Route,
    Routes,
    useLocation,
} from "react-router";

import Navbar from "./components/Navbar.jsx";
import CartProvider from "./context/CartProvider.jsx";

import Home from "./pages/Home.jsx";
import Vehicles from "./pages/Vehicles.jsx";
import VehicleDetails from "./pages/VehicleDetails.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Contact from "./pages/Contact.jsx";
import Information from "./pages/Information.jsx";

import Footer from "./components/footer.jsx";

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
            <CartProvider>
                <ScrollToTop />

                <Navbar />

                <Routes>
                    <Route
                        path="/"
                        element={<Home />}
                    />

                    <Route
                        path="/vehicles"
                        element={<Vehicles />}
                    />

                    <Route
                        path="/vehicles/:id"
                        element={<VehicleDetails />}
                    />

                    <Route
                        path="/cart"
                        element={<Cart />}
                    />

                    <Route
                        path="/checkout"
                        element={<Checkout />}
                    />

                    <Route
                        path="/about"
                        element={<Information page="about" />}
                    />

                    <Route
                        path="/contact"
                        element={<Contact />}
                    />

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
        </BrowserRouter>
    );
}
