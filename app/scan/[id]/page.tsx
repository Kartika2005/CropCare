'use client';

import { useState, useRef, useEffect, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Camera, Upload, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const MapPicker = dynamic(() => import('@/components/MapPicker'), {
    ssr: false,
    loading: () => <div className="h-[200px] w-full bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">Loading Map...</div>
});

// Mock Result
const MOCK_RESULT = {
    disease: "Leaf Blast",
    confidence: 87,
    severity: "Early Stage",
    recommendation: "Spray fungicide within 3 days."
};

// Alternative Healthy Mock (for testing logic if needed, but per prompt using diseased)
const HEALTHY_RESULT = {
    disease: "Healthy",
    confidence: 99,
    severity: "None",
    recommendation: "Keep monitoring regularly."
};

export default function ScanPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const searchParams = useSearchParams();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [crop, setCrop] = useState<any>(null);
    const [mapPosition, setMapPosition] = useState<{ lat: number; lng: number } | null>(null);
    const [latestPrediction, setLatestPrediction] = useState<any>(null);
    const [showScanner, setShowScanner] = useState(false);

    useEffect(() => {
        // Handle Auto Scan from Dashboard
        if (searchParams.get('autoScan') === 'true') {
            setShowScanner(true);
            setTimeout(() => {
                fileInputRef.current?.click();
            }, 500); // Slightly longer delay to ensure DOM is ready
        }
    }, [searchParams]);

    useEffect(() => {
        // Get user and crop details
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserId(user.id);

                // Fetch crop details
                const { data: cropData } = await supabase.from('crops').select('*').eq('id', id).single();
                if (cropData) {
                    setCrop(cropData);
                    geocodeLocation(cropData.location);
                }

                // Fetch latest prediction
                const { data: predData } = await supabase
                    .from('predictions')
                    .select('*')
                    .eq('crop_id', id)
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                if (predData) {
                    setLatestPrediction(predData);
                }
            }
        };
        init();
    }, [id]);

    const geocodeLocation = async (location: string) => {
        if (!location) return;

        // Check if location is "lat, lng" format
        const coordsRegex = /^(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)$/;
        const match = location.match(coordsRegex);

        if (match) {
            setMapPosition({
                lat: parseFloat(match[1]),
                lng: parseFloat(match[3])
            });
            return;
        }

        // Otherwise search by address
        // Otherwise search by address
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'AgritechFarmerDashboard/1.0',
                    'Accept-Language': 'en'
                }
            });
            clearTimeout(timeoutId);

            if (!response.ok) throw new Error('Network response was not ok');

            const data = await response.json();
            if (data && data.length > 0) {
                setMapPosition({
                    lat: parseFloat(data[0].lat),
                    lng: parseFloat(data[0].lon)
                });
            }
        } catch (error) {
            console.warn("Error geocoding location:", error);
            // Non-critical error, so we verify we don't block the UI
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const objectUrl = URL.createObjectURL(file);
            setPreview(objectUrl);
            processScan(file);
        }
    };

    const processScan = async (file: File) => {
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("http://127.0.0.1:8000/predict", {
                method: "POST",
                body: formData
            });

            if (!response.ok) {
                throw new Error("Failed to analyze image");
            }

            const data = await response.json();

            // Map API response to UI model
            const prediction = {
                disease: data.disease,
                confidence: data.confidence,
                severity: data.confidence > 80 ? "High" : "Moderate", // Derived severity
                recommendation: data.disease === 'Healthy' ? "Keep monitoring." : "Consult an expert for treatment." // Simple fallback
            };

            setResult(prediction);

            // Upload Image to Supabase Storage
            let imageUrl = 'api_uploaded_image'; // Fallback
            if (userId && file) {
                const fileExt = file.name.split('.').pop();
                const fileName = `${userId}/${Date.now()}.${fileExt}`;
                const { error: uploadError } = await supabase.storage
                    .from('scans')
                    .upload(fileName, file);

                if (uploadError) {
                    console.error('Error uploading image:', uploadError);
                } else {
                    const { data: { publicUrl } } = supabase.storage
                        .from('scans')
                        .getPublicUrl(fileName);
                    imageUrl = publicUrl;
                }
            }

            // Save to Supabase
            if (userId) {
                const newPrediction = {
                    user_id: userId,
                    crop_id: id,
                    image_url: imageUrl,
                    predicted_disease: prediction.disease,
                    confidence: prediction.confidence,
                    severity: prediction.severity,
                    recommendation: prediction.recommendation,
                    created_at: new Date().toISOString() // Add timestamp for UI
                };

                await supabase.from('predictions').insert([newPrediction]);

                // Update local state so "Latest Diagnosis" shows this new scan immediately
                setLatestPrediction(newPrediction);
            }

        } catch (error) {
            console.error("Error analyzing crop:", error);
            alert("Failed to analyze crop. Please ensure the backend server is running.");
        } finally {
            setLoading(false);
        }
    };

    const handleStartScan = () => {
        setResult(null); // Clear previous result when starting a new scan
        setShowScanner(true);
        // Small delay to ensure UI updates and input is clickable if needed (though now always rendered)
        setTimeout(() => {
            fileInputRef.current?.click();
        }, 100);
    };

    if (result) {
        // Result Screen
        const isHealthy = result.disease === 'Healthy';

        return (
            <div className="min-h-screen bg-gray-50 pb-20">
                <Navbar />
                <div className="container mx-auto p-4 max-w-lg">
                    <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 mb-6 hover:text-green-600 transition w-fit">
                        <ArrowLeft size={20} />
                        <span>Back to Dashboard</span>
                    </Link>

                    <div className={`rounded-3xl p-6 shadow-lg border-2 ${isHealthy ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} text-center`}>
                        <div className={`inline-flex p-4 rounded-full mb-4 ${isHealthy ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                            {isHealthy ? <CheckCircle size={48} /> : <AlertTriangle size={48} />}
                        </div>

                        {preview && (
                            <div className="mb-6 rounded-xl overflow-hidden shadow-sm mx-auto w-48 h-48 border-4 border-white">
                                <img src={preview} alt="Scanned Leaf" className="w-full h-full object-cover" />
                            </div>
                        )}

                        <h2 className={`text-2xl font-bold mb-2 ${isHealthy ? 'text-green-800' : 'text-red-800'}`}>
                            {isHealthy ? 'No Disease Detected' : 'Disease Detected'}
                        </h2>

                        {!isHealthy && (
                            <div className="bg-white rounded-xl p-4 shadow-sm mb-6 text-left space-y-3">
                                <div className="flex justify-between border-b pb-2">
                                    <span className="text-gray-500">Crop</span>
                                    <span className="font-semibold">{crop?.crop_name || 'Crop'}</span>
                                </div>
                                <div className="flex justify-between border-b pb-2">
                                    <span className="text-gray-500">Disease</span>
                                    <span className="font-semibold text-red-600">{result.disease}</span>
                                </div>
                                <div className="flex justify-between border-b pb-2">
                                    <span className="text-gray-500">Confidence</span>
                                    <span className="font-semibold">{result.confidence}%</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Severity</span>
                                    <span className="font-semibold text-orange-600">{result.severity}</span>
                                </div>
                            </div>
                        )}

                        <div className="bg-blue-50 p-4 rounded-xl text-left border border-blue-100">
                            <h3 className="font-bold text-blue-800 mb-1">Recommendation:</h3>
                            <p className="text-blue-700">{result.recommendation}</p>
                        </div>

                        {/* Updated Result Actions */}
                        <div className="flex flex-col gap-3 mt-8">
                            <button
                                onClick={() => { setResult(null); setShowScanner(false); }}
                                className="block w-full bg-gray-900 text-white py-3 rounded-xl font-semibold hover:bg-black transition shadow-lg"
                            >
                                Done
                            </button>
                            <button
                                onClick={handleStartScan}
                                className="block w-full bg-green-50 text-green-700 py-3 rounded-xl font-semibold hover:bg-green-100 transition"
                            >
                                Scan Another Leaf
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <Navbar />

            {/* Hidden Input Always Rendered */}
            <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
            />

            <div className="container mx-auto p-4 max-w-lg flex flex-col min-h-[80vh]">
                <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 mb-6 hover:text-green-600 transition w-fit">
                    <ArrowLeft size={20} />
                    <span>Back</span>
                </Link>

                {/* Crop Details Section */}
                {crop && (
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 mb-8">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-800">{crop.crop_name}</h1>
                                {/* Calculate Stage */}
                                {(() => {
                                    const today = new Date();
                                    const sowing = new Date(crop.sowing_date);
                                    const diffTime = Math.abs(today.getTime() - sowing.getTime());
                                    const daysAfterSowing = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                    let stage = 'Seedling';
                                    if (daysAfterSowing > 90) stage = 'Maturity';
                                    else if (daysAfterSowing > 60) stage = 'Reproductive';
                                    else if (daysAfterSowing > 30) stage = 'Vegetative';

                                    return (
                                        <span className={`inline-block mt-2 text-sm px-3 py-1 rounded-full font-medium ${stage === 'Maturity' ? 'bg-yellow-100 text-yellow-700' :
                                            stage === 'Reproductive' ? 'bg-orange-100 text-orange-700' :
                                                stage === 'Vegetative' ? 'bg-green-100 text-green-700' :
                                                    'bg-blue-100 text-blue-700'
                                            }`}>
                                            {stage} ({daysAfterSowing} days)
                                        </span>
                                    );
                                })()}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                            <div>
                                <p className="text-gray-400">Sowing Date</p>
                                <p className="font-semibold">{new Date(crop.sowing_date).toLocaleDateString()}</p>
                            </div>
                            <div>
                                <p className="text-gray-400">Area</p>
                                <p className="font-semibold">{crop.area} Acres</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-gray-400">Location</p>
                                <p className="font-semibold truncate mb-2">{crop.location}</p>
                                {mapPosition && (
                                    <div className="h-48 rounded-xl overflow-hidden border border-gray-200">
                                        <MapPicker position={mapPosition} onLocationSelect={() => { }} />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Disease Status or Scanner */}
                {!showScanner ? (
                    <div className="flex-1">
                        {latestPrediction ? (
                            <div className={`p-6 rounded-3xl shadow-lg border-2 mb-6 ${latestPrediction.predicted_disease === 'Healthy' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                                <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                                    Latest Diagnosis
                                    <span className="text-sm font-normal text-gray-500">{new Date(latestPrediction.created_at).toLocaleDateString()}</span>
                                </h2>

                                <div className="flex items-center gap-4 mb-4">
                                    {latestPrediction.image_url && latestPrediction.image_url !== 'api_uploaded_image' ? (
                                        <img src={latestPrediction.image_url} alt="Latest Scan" className="w-20 h-20 rounded-xl object-cover border-2 border-white shadow-sm" />
                                    ) : (
                                        <div className="w-20 h-20 rounded-xl bg-gray-200 flex items-center justify-center text-gray-400">No Img</div>
                                    )}
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className={`text-lg font-bold ${latestPrediction.predicted_disease === 'Healthy' ? 'text-green-700' : 'text-red-700'}`}>
                                                    {latestPrediction.predicted_disease}
                                                </h3>
                                                <p className="text-sm text-gray-600 mb-2">{latestPrediction.recommendation}</p>
                                            </div>
                                            {latestPrediction.predicted_disease !== 'Healthy' && (
                                                <span className={`px-2 py-1 rounded text-xs font-semibold ${latestPrediction.severity === 'High' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                                    {latestPrediction.severity}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex gap-3 text-xs text-gray-500">
                                            <span className="bg-gray-100 px-2 py-1 rounded">Confidence: {latestPrediction.confidence}%</span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={handleStartScan}
                                    className="w-full bg-white text-gray-800 py-3 rounded-xl font-semibold border border-gray-200 hover:bg-gray-50 transition shadow-sm"
                                >
                                    Check Disease Again
                                </button>
                            </div>
                        ) : (
                            <div className="text-center py-10">
                                <h2 className="text-xl font-bold text-gray-800 mb-2">No Diseases Recorded</h2>
                                <p className="text-gray-500 mb-8">Scan your crop to check for potential diseases.</p>
                                <button
                                    onClick={handleStartScan}
                                    className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 hover:bg-green-700 transition"
                                >
                                    <Camera size={24} />
                                    Check Disease
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="w-full flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-gray-800">Check Disease 🔍</h2>
                            <button onClick={() => setShowScanner(false)} className="text-gray-400 hover:text-gray-600">Cancel</button>
                        </div>

                        <p className="text-gray-500 mb-6 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm w-full text-center">
                            Take a clear photo of the affected leaf 🌿
                        </p>

                        {loading ? (
                            <div className="flex flex-col items-center gap-4 py-10">
                                <Loader2 size={64} className="text-green-600 animate-spin" />
                                <p className="text-xl font-semibold text-green-700">Analyzing crop...</p>
                                <p className="text-gray-400">Please wait a moment</p>
                            </div>
                        ) : (
                            <div className="w-full">
                                <div
                                    onClick={handleStartScan}
                                    className="border-2 border-dashed border-green-300 bg-green-50 rounded-3xl h-72 w-full flex flex-col items-center justify-center cursor-pointer hover:bg-green-100 transition relative overflow-hidden group"
                                >
                                    {preview ? (
                                        <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="flex flex-col items-center">
                                            <div className="bg-green-100 p-6 rounded-full group-hover:scale-110 transition duration-300 shadow-sm">
                                                <Camera size={40} className="text-green-600" />
                                            </div>
                                            <p className="mt-4 text-green-700 font-semibold">Tap to Scan</p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={handleStartScan}
                                    className="w-full mt-6 bg-green-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 hover:bg-green-700 transition"
                                >
                                    <Camera size={24} />
                                    Open Camera
                                </button>

                                <p className="text-center text-gray-400 mt-4 text-sm">Or upload from gallery</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
