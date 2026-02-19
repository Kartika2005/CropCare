'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import PredictionCard from '@/components/PredictionCard';
import { ArrowLeft, History as HistoryIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function HistoryPage() {
    const [predictions, setPredictions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const fetchHistory = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            // Fetch predictions with crop details
            const { data, error } = await supabase
                .from('predictions')
                .select(`
            *,
            crops (crop_name)
        `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (data) setPredictions(data);
            setLoading(false);
        };

        fetchHistory();
    }, [router]);

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <Navbar />
            <div className="container mx-auto p-4 max-w-2xl">
                <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 mb-6 hover:text-green-600 transition w-fit">
                    <ArrowLeft size={20} />
                    <span>Back to Dashboard</span>
                </Link>

                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-green-100 p-2 rounded-lg">
                        <HistoryIcon className="text-green-600" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">Scan History</h1>
                </div>

                {loading ? (
                    <div className="text-center py-10 text-gray-500">Loading history...</div>
                ) : predictions.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-100">
                        <p className="text-gray-500">No scans recorded yet.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {predictions.map((prediction) => (
                            <div key={prediction.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex gap-4">
                                {prediction.image_url && prediction.image_url !== 'api_uploaded_image' ? (
                                    <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden bg-gray-100">
                                        <img
                                            src={prediction.image_url}
                                            alt={prediction.crops.crop_name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-24 h-24 shrink-0 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                                        <HistoryIcon size={24} />
                                    </div>
                                )}

                                <div className="flex-1">
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className="font-bold text-gray-800">{prediction.crops.crop_name}</h3>
                                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${prediction.predicted_disease === 'Healthy'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-red-100 text-red-700'
                                            }`}>
                                            {prediction.predicted_disease}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mb-2">{new Date(prediction.created_at).toLocaleDateString()}</p>

                                    <div className="flex gap-2 text-xs">
                                        <span className="bg-gray-100 px-2 py-1 rounded text-gray-600">Conf: {prediction.confidence}%</span>
                                        <span className={`px-2 py-1 rounded ${prediction.severity === 'High' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                                            }`}>Sev: {prediction.severity}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
