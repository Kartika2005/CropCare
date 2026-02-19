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
                        {predictions.map((pred) => (
                            <PredictionCard
                                key={pred.id}
                                date={pred.created_at}
                                cropName={pred.crops?.crop_name || 'Unknown Crop'}
                                disease={pred.predicted_disease}
                                confidence={pred.confidence}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
