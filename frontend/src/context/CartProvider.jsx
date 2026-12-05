
import { useEffect, useState } from "react";

import { CartContext } from "./CartContext.js";
import { useVehicles } from "./VehicleProvider.jsx";
import { locations } from "../Data.js";

import {
    rentalError,
    rentalQuote,
} from "../utils/rental.js";

const STORAGE_KEY = "ridego-rentals-v1";

function readCart() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(saved)) {
            return [];
        }

        const unique = new Map();

        for (const item of saved) {
            if (
                !item ||
                typeof item !== "object" ||
                !item.vehicleId
            ) {
                continue;
            }

            unique.set(String(item.vehicleId), {
                vehicleId: String(item.vehicleId),
                pickup: item.pickup,
                returnDate: item.returnDate,
                insurance: item.insurance === true,

                location: locations.includes(item.location)
                    ? item.location
                    : locations[0],
            });
        }

        return [...unique.values()];
    } catch {
        return [];
    }
}

export default function CartProvider({ children }) {
    const {
        vehicles,
        loadingVehicles,
    } = useVehicles();

    const [cart, setCart] = useState(readCart);
    const [storageError, setStorageError] = useState(false);

    // Check saved cart items after vehicles have loaded.
    useEffect(() => {
        if (loadingVehicles) {
            return;
        }

        setCart((current) =>
            current.filter((item) => {
                const vehicle = vehicles.find(
                    (entry) => entry.id === item.vehicleId
                );

                return (
                    vehicle &&
                    rentalQuote(
                        vehicle,
                        item.pickup,
                        item.returnDate
                    ).days
                );
            })
        );
    }, [vehicles, loadingVehicles]);

    // Save cart whenever it changes.
    useEffect(() => {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(cart)
            );

            setStorageError(false);
        } catch {
            setStorageError(true);
        }
    }, [cart]);

    function addToCart(item) {
        if (loadingVehicles) {
            return "Vehicles are still loading. Please try again.";
        }

        const vehicleId = String(item.vehicleId);

        const exists = vehicles.some(
            (vehicle) => vehicle.id === vehicleId
        );

        if (!exists) {
            return "This vehicle could not be found.";
        }

        const error = rentalError(
            item.pickup,
            item.returnDate
        );

        if (error) {
            return error;
        }

        const clean = {
            vehicleId,
            pickup: item.pickup,
            returnDate: item.returnDate,
            insurance: item.insurance === true,

            location: locations.includes(item.location)
                ? item.location
                : locations[0],
        };

        setCart((current) => [
            ...current.filter(
                (entry) => entry.vehicleId !== vehicleId
            ),
            clean,
        ]);

        return "";
    }

    function removeFromCart(id) {
        setCart((current) =>
            current.filter(
                (item) => item.vehicleId !== String(id)
            )
        );
    }

    function clearCart() {
        setCart([]);
    }

    return (
        <CartContext.Provider
            value={{
                cart,
                addToCart,
                removeFromCart,
                clearCart,
                storageError,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}
