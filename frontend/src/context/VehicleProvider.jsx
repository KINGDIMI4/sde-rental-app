import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

const VehicleContext = createContext(null);

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

const MODEL_IMAGES = {
    // Economy
    "dacia sandero": "/images/dacia-sandero.jpg",
    "renault clio": "/images/renault-clio.jpg",
    "opel corsa": "/images/opel-corsa.jpg",
    "toyota yaris": "/images/toyota-yaris.jpg",
    "kia rio": "/images/kia-rio.jpg",
    "volkswagen polo": "/images/volkswagen-polo.jpg",
    "hyundai i20": "/images/hyundai-i20.jpg",
    "peugeot 208": "/images/peugeot-208.jpg",
    "skoda fabia": "/images/skoda-fabia.jpg",
    "suzuki swift": "/images/suzuki-swift.jpg",

    // SUVs
    "nissan qashqai": "/images/fleet/nissan-qashqai.jpg",
    "volvo xc60": "/images/fleet/volvo-xc60.jpg",
    "toyota rav4": "/images/fleet/toyota-rav4.jpg",
    "volkswagen tiguan": "/images/fleet/volkswagen-tiguan.jpg",
    "honda cr-v": "/images/honda-cr-v.png",
    "skoda kodiaq": "/images/fleet/skoda-kodiaq.jpg",
    "hyundai tucson": "/images/fleet/hyundai-tucson.jpg",
    "mazda cx-5": "/images/fleet/mazda-cx-5.jpg",
    "ford kuga": "/images/fleet/ford-kuga.jpg",
    "kia sportage": "/images/fleet/kia-sportage.jpg",

    // Sedans
    "audi a4": "/images/fleet/audi-a4.jpg",
    "tesla model 3": "/images/tesla-model-3.png",
    "mercedes-benz c-class": "/images/fleet/mercedes-benz-c-class.jpg",
    "toyota corolla": "/images/toyota-corolla.png",
    "hyundai elantra": "/images/fleet/hyundai-elantra.jpg",
    "skoda octavia": "/images/fleet/skoda-octavia.jpg",
    "honda civic": "/images/fleet/honda-civic.jpg",
    "volkswagen passat": "/images/fleet/volkswagen-passat.jpg",
    "bmw 3 series": "/images/fleet/bmw-3-series.jpg",
    "mazda 6": "/images/fleet/mazda-6.jpg",

    // Sports
    "audi tt": "/images/fleet/audi-tt.jpg",
    "bmw z4": "/images/fleet/bmw-z4.jpg",
    "chevrolet camaro": "/images/fleet/chevrolet-camaro.jpg",
    "ford mustang": "/images/ford-mustang.png",
    "mercedes-benz amg cla 45": "/images/fleet/mercedes-benz-amg-cla-45.jpg",
    "nissan z": "/images/fleet/nissan-z.jpg",
    "porsche 718 cayman": "/images/fleet/porsche-718-cayman.jpg",
    "toyota gr supra": "/images/fleet/toyota-gr-supra.png",
    "alpine a110": "/images/fleet/alpine-a110.jpg",
    "bmw m4": "/images/fleet/bmw-m4.jpg"
};

function getFallbackImage(car) {
    const category = String(
        car.CATEGORY ?? car.category ?? ""
    ).toLowerCase();

    if (category.includes("suv")) {
        return "/images/hero-suv.png";
    }

    return "/images/coastal-drive.png";
}

function formatVehicle(car) {
    const name = String(
        car.NAME ?? car.name ?? ""
    ).trim().toLowerCase();

    const databaseImage = car.IMAGE ?? car.image;

    const image =
        MODEL_IMAGES[name] ||
        (
            typeof databaseImage === "string" &&
            databaseImage.trim()
                ? databaseImage.trim()
                : getFallbackImage(car)
        );

    return {
        id: String(car.ID ?? car.id),
        slug: car.SLUG ?? car.slug,
        name: car.NAME ?? car.name,
        category: car.CATEGORY ?? car.category,
        price: Number(car.PRICE ?? car.price),
        seats: Number(car.SEATS ?? car.seats),
        transmission: car.TRANSMISSION ?? car.transmission,
        fuel: car.FUEL ?? car.fuel,
        image,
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
                throw new Error(
                    "Could not load vehicles from the server."
                );
            }

            const data = await response.json();

            const carList = Array.isArray(data)
                ? data
                : Array.isArray(data.value)
                    ? data.value
                    : [];

            setVehicles(carList.map(formatVehicle));
        } catch (error) {
            setVehicleError(
                error.message || "Unable to load vehicles."
            );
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
