
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

const VehicleContext = createContext(null);

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

// Convert Oracle/API vehicle data into a consistent frontend format.
function formatVehicle(car) {
    return {
        id: String(car.ID ?? car.id),
        slug: car.SLUG ?? car.slug,
        name: car.NAME ?? car.name,
        category: car.CATEGORY ?? car.category,
        price: Number(car.PRICE ?? car.price),
        seats: Number(car.SEATS ?? car.seats),
        transmission: car.TRANSMISSION ?? car.transmission,
        fuel: car.FUEL ?? car.fuel,
        image: car.IMAGE ?? car.image,
        description: car.DESCRIPTION ?? car.description ?? "",
        productionYear: car.PRODUCTIONYEAR ?? car.productionYear,
        color: car.COLOR ?? car.color,
        locationId: car.LOCATIONID ?? car.locationId,
        status: car.STATUS ?? car.status
    };
}

export function VehicleProvider({ children }) {
    const [vehicles, setVehicles] = useState([]);
    const [loadingVehicles, setLoadingVehicles] = useState(true);
    const [vehicleError, setVehicleError] = useState("");

    async function loadVehicles() {
        try {
            setLoadingVehicles(true);
            setVehicleError("");

            const response = await fetch(`${API_URL}/api/cars`);

            if (!response.ok) {
                throw new Error("Could not load vehicles from the server.");
            }

            const data = await response.json();

            // The API may return either an array or an object containing value.
            const carList = Array.isArray(data)
                ? data
                : Array.isArray(data.value)
                    ? data.value
                    : [];

            setVehicles(carList.map(formatVehicle));
        } catch (error) {
            setVehicleError(error.message || "Unable to load vehicles.");
        } finally {
            setLoadingVehicles(false);
        }
    }

    useEffect(() => {
        loadVehicles();
    }, []);

    return (
        <VehicleContext.Provider
            value={{
                vehicles,
                loadingVehicles,
                vehicleError,
                refreshVehicles: loadVehicles
            }}
        >
            {children}
        </VehicleContext.Provider>
    );
}

export function useVehicles() {
    const context = useContext(VehicleContext);

    if (!context) {
        throw new Error(
            "useVehicles must be used inside VehicleProvider."
        );
    }

    return context;
}
