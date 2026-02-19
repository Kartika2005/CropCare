'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import CropCard from '@/components/CropCard';
import Link from 'next/link';
import { Plus, Sprout } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
    const [user, setUser] = useState<any>(null);
    const [crops, setCrops] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const fetchUserAndCrops = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }
            setUser(user);

            // Fetch crops
            // Note: We are selecting * from crops. Ensure the table exists in Supabase.
            // If table doesn't exist, this will return error, but we'll specific handling might be needed.
            const { data, error } = await supabase
                .from('crops')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching crops:', error);
            } else if (data) {
                setCrops(data);
            }
            setLoading(false);
        };

        fetchUserAndCrops();
    }, [router]);

    if (loading) {
        return (
            <div className="min-h-screen bg-green-50 flex items-center justify-center">
                <Sprout className="animate-bounce text-green-600" size={40} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-24">
            <Navbar />
            <div className="container mx-auto p-4 max-w-4xl">
                <div className="mb-8 mt-4">
                    <h1 className="text-2xl font-bold text-gray-800">👋 Hello, {user?.email}</h1>
                    <p className="text-gray-500">Welcome to your farm dashboard</p>
                </div>

                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-gray-800 border-l-4 border-green-600 pl-3">My Crops</h2>
                    <Link
                        href="/add-crop"
                        className="bg-green-600 text-white px-4 py-2.5 rounded-xl shadow-md flex items-center gap-2 hover:bg-green-700 transition active:scale-95"
                    >
                        <Plus size={20} /> <span className="hidden sm:inline">Add New Crop</span> <span className="sm:hidden">Add</span>
                    </Link>
                </div>

                {crops.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl shadow-sm border border-dashed border-gray-300">
                        <div className="bg-green-50 p-4 rounded-full mb-4">
                            <Sprout size={32} className="text-green-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">No crops added yet</h3>
                        <p className="text-gray-500 mb-6 text-center max-w-xs">Start monitoring your farm by adding your first crop.</p>
                        <Link
                            href="/add-crop"
                            className="bg-green-100 text-green-700 px-6 py-3 rounded-xl font-semibold hover:bg-green-200 transition"
                        >
                            Add Crop Now
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {crops.map((crop) => (
                            <CropCard
                                key={crop.id}
                                id={crop.id}
                                name={crop.crop_name}
                                sowingDate={crop.sowing_date}
                                area={crop.area}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
