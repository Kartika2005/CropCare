'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Camera, Upload, Loader2, AlertTriangle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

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

export default function ScanPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [crop, setCrop] = useState<any>(null);

    useEffect(() => {
        // Get user and crop details
        const init = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserId(user.id);
                // Fetch crop name for display
                const { data } = await supabase.from('crops').select('crop_name').eq('id', params.id).single();
                if (data) setCrop(data);
            }
        };
        init();
    }, [params.id]);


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

        // Simulate network delay
        setTimeout(async () => {
            // Use Mock Data
            const prediction = MOCK_RESULT; // Or randomize: Math.random() > 0.5 ? MOCK_RESULT : HEALTHY_RESULT;

            setResult(prediction);
            setLoading(false);

            // Save to Supabase
            if (userId) {
                await supabase.from('predictions').insert([{
                    user_id: userId,
                    crop_id: params.id,
                    image_url: 'mock_url_placeholder', // We are not actually uploading file to storage in this MVP
                    predicted_disease: prediction.disease,
                    confidence: prediction.confidence,
                    severity: prediction.severity,
                    recommendation: prediction.recommendation
                }]);
            }

        }, 2000);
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

                        <Link href="/dashboard" className="block mt-8 bg-gray-900 text-white py-3 rounded-xl font-semibold hover:bg-black transition shadow-lg">
                            Back to Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <Navbar />
            <div className="container mx-auto p-4 max-w-lg flex flex-col h-[80vh]">
                <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 mb-4 hover:text-green-600 transition w-fit">
                    <ArrowLeft size={20} />
                    <span>Back</span>
                </Link>

                <h1 className="text-2xl font-bold text-gray-800 mb-2">Check Disease 🔍</h1>
                <p className="text-gray-500 mb-8">Take a clear photo of the affected leaf</p>

                <div className="flex-1 flex flex-col items-center justify-center">

                    {loading ? (
                        <div className="flex flex-col items-center gap-4">
                            <Loader2 size={64} className="text-green-600 animate-spin" />
                            <p className="text-xl font-semibold text-green-700">Analyzing crop...</p>
                            <p className="text-gray-400">Please wait a moment</p>
                        </div>
                    ) : (
                        <div className="w-full">
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                            />

                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-green-300 bg-green-50 rounded-3xl h-80 w-full flex flex-col items-center justify-center cursor-pointer hover:bg-green-100 transition relative overflow-hidden group"
                            >
                                {preview ? (
                                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                    <>
                                        <div className="bg-green-100 p-6 rounded-full group-hover:scale-110 transition duration-300">
                                            <Camera size={48} className="text-green-600" />
                                        </div>
                                        <p className="mt-4 text-green-700 font-semibold">Tap to Scan Leaf</p>
                                    </>
                                )}
                            </div>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full mt-8 bg-green-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 hover:bg-green-700 transition"
                            >
                                <Camera size={24} />
                                Open Camera
                            </button>

                            <p className="text-center text-gray-400 mt-4 text-sm">Or upload from gallery</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
