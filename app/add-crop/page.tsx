'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Save, Loader2, Crosshair, MapPin } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamically import MapPicker to avoid SSR issues with Leaflet
const MapPicker = dynamic(() => import('@/components/MapPicker'), {
    ssr: false,
    loading: () => <div className="h-[300px] w-full bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">Loading Map...</div>
});

export default function AddCropPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);

    // Form State
    const [cropName, setCropName] = useState('Rice');
    const [area, setArea] = useState('');
    const [location, setLocation] = useState('');
    const [sowingDate, setSowingDate] = useState('');

    // Location State
    const [mapPosition, setMapPosition] = useState<{ lat: number; lng: number } | null>(null);
    const [locationLoading, setLocationLoading] = useState(false);

    // Autocomplete State
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
            } else {
                setUserId(user.id);
            }
        };
        getUser();
    }, [router]);

    // Live Location Logic
    const handleLiveLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }

        setLocationLoading(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setMapPosition({ lat: latitude, lng: longitude });
                reverseGeocode(latitude, longitude);
                setLocationLoading(false);
            },
            (error) => {
                console.error('Error getting location:', error);
                alert('Unable to retrieve your location. Please ensure location services are enabled.');
                setLocationLoading(false);
            }
        );
    };

    // Map Click Logic
    const handleMapClick = (lat: number, lng: number) => {
        setMapPosition({ lat, lng });
        reverseGeocode(lat, lng);
    };

    // Reverse geocoding (Coords -> Address)
    const reverseGeocode = async (lat: number, lng: number) => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
                headers: { 'User-Agent': 'AgritechFarmerDashboard/1.0' }
            });
            const data = await response.json();

            if (data && data.display_name) {
                setLocation(data.display_name);
                setShowSuggestions(false); // Hide suggestions if we set exact location
            } else {
                setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
            }
        } catch (error) {
            console.error('Error reverse geocoding:', error);
            setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        }
    };

    // Input Change & Autocomplete Search (Address -> Suggestions)
    const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setLocation(value);
        setShowSuggestions(true);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        if (value.length > 2) {
            const fetchSuggestions = async () => {
                try {
                    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(value)}&addressdetails=1&limit=5`;
                    const response = await fetch(url);
                    const data = await response.json();
                    setSuggestions(data || []);
                } catch (error) {
                    console.error('Error fetching suggestions:', error);
                    setSuggestions([]);
                }
            };

            // @ts-ignore
            searchTimeoutRef.current = setTimeout(fetchSuggestions, 500);
        } else {
            setSuggestions([]);
        }
    };

    // Select Suggestion Logic
    const handleSuggestionClick = (suggestion: any) => {
        const lat = parseFloat(suggestion.lat);
        const lng = parseFloat(suggestion.lon);

        setLocation(suggestion.display_name);
        setMapPosition({ lat, lng });
        setSuggestions([]);
        setShowSuggestions(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;
        setLoading(true);

        try {
            const { error } = await supabase.from('crops').insert([
                {
                    user_id: userId,
                    crop_name: cropName,
                    area: parseFloat(area),
                    location,
                    sowing_date: sowingDate,
                }
            ]);

            if (error) throw error;

            router.push('/dashboard');
        } catch (error) {
            console.error('Error adding crop:', error);
            alert('Failed to add crop. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-20" onClick={() => setShowSuggestions(false)}>
            <Navbar />
            <div className="container mx-auto p-4 max-w-lg">

                <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 mb-6 hover:text-green-600 transition w-fit">
                    <ArrowLeft size={20} />
                    <span>Back to Dashboard</span>
                </Link>

                <h1 className="text-2xl font-bold text-gray-800 mb-6">Add New Crop 🌾</h1>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Crop Name */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Crop Name</label>
                            <select
                                value={cropName}
                                onChange={(e) => setCropName(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                            >
                                <option value="Rice">Rice</option>
                                <option value="Wheat">Wheat</option>
                                <option value="Sorghum">Sorghum</option>
                            </select>
                        </div>

                        {/* Area */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Area (Acres)</label>
                            <input
                                type="number"
                                step="0.1"
                                value={area}
                                onChange={(e) => setArea(e.target.value)}
                                placeholder="e.g. 2.5"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                                required
                            />
                        </div>

                        {/* Location with Live Button & Autocomplete */}
                        <div className="relative">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Location / Field Name</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={location}
                                    onChange={handleLocationChange}
                                    onClick={(e) => e.stopPropagation()}
                                    onFocus={() => setShowSuggestions(true)}
                                    placeholder="Address, City, or Coords"
                                    className="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={handleLiveLocation}
                                    disabled={locationLoading}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition"
                                    title="Get Live Location"
                                >
                                    {locationLoading ? <Loader2 size={20} className="animate-spin" /> : <Crosshair size={20} />}
                                </button>
                            </div>

                            {/* Suggestions List */}
                            {showSuggestions && suggestions.length > 0 && (
                                <div className="absolute z-10 w-full bg-white mt-1 rounded-xl shadow-lg border border-gray-100 max-h-60 overflow-y-auto">
                                    {suggestions.map((suggestion, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSuggestionClick(suggestion);
                                            }}
                                            className="w-full text-left px-4 py-3 hover:bg-green-50 border-b border-gray-50 last:border-0 flex items-start gap-2 transition"
                                        >
                                            <MapPin size={16} className="text-gray-400 mt-1 shrink-0" />
                                            <span className="text-sm text-gray-700 line-clamp-2">{suggestion.display_name}</span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            <p className="text-xs text-gray-400 mt-1">Tap target for live location, type to search, or pick on map.</p>
                        </div>

                        {/* Map Display */}
                        <div className="rounded-xl overflow-hidden border border-gray-200 shadow-inner">
                            <MapPicker position={mapPosition} onLocationSelect={handleMapClick} />
                        </div>

                        {/* Sowing Date */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Sowing Date</label>
                            <input
                                type="date"
                                value={sowingDate}
                                onChange={(e) => setSowingDate(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                                required
                            />
                        </div>

                        <div className="pt-4 flex gap-3">
                            <Link
                                href="/dashboard"
                                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-center hover:bg-gray-200 transition"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex-1 bg-green-600 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-green-700 transition shadow-md disabled:bg-green-400"
                            >
                                {loading ? 'Saving...' : <><Save size={18} /> Save Crop</>}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    );
}
