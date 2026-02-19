'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';

export default function AddCropPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);

    // Form State
    const [cropName, setCropName] = useState('Rice');
    const [area, setArea] = useState('');
    const [location, setLocation] = useState('');
    const [sowingDate, setSowingDate] = useState('');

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
        <div className="min-h-screen bg-gray-50 pb-20">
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

                        {/* Location */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Location / Field Name</label>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="e.g. North Field"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                                required
                            />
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
