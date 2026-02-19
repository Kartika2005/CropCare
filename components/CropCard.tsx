'use client';

import { useRouter } from 'next/navigation';
import { Calendar, MapPin, Sprout, TrendingUp } from 'lucide-react';

interface CropCardProps {
    id: string;
    name: string;
    sowingDate: string;
    area: string | number;
}

export default function CropCard({ id, name, sowingDate, area }: CropCardProps) {
    const router = useRouter();
    const today = new Date();
    const sowing = new Date(sowingDate);
    const diffTime = Math.abs(today.getTime() - sowing.getTime());
    const daysAfterSowing = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let stage = 'Seedling';
    // Simple rule: Rice: 0-30 Seedling, 30-60 Vegetative, 60-90 Reproductive, 90+ Maturity
    if (daysAfterSowing > 90) stage = 'Maturity';
    else if (daysAfterSowing > 60) stage = 'Reproductive';
    else if (daysAfterSowing > 30) stage = 'Vegetative';

    const handleCardClick = () => {
        router.push(`/scan/${id}`);
    };

    const handleCheckDisease = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent card click
        router.push(`/scan/${id}?autoScan=true`);
    };

    return (
        <div
            onClick={handleCardClick}
            className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-3 hover:shadow-md transition-shadow cursor-pointer relative group"
        >
            <div className="flex justify-between items-start">
                <h3 className="text-lg font-bold text-gray-800">{name}</h3>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${stage === 'Maturity' ? 'bg-yellow-100 text-yellow-700' :
                    stage === 'Reproductive' ? 'bg-orange-100 text-orange-700' :
                        stage === 'Vegetative' ? 'bg-green-100 text-green-700' :
                            'bg-blue-100 text-blue-700'
                    }`}>
                    {stage}
                </span>
            </div>

            <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-gray-400" />
                    <span>Sowing: {new Date(sowingDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-gray-400" />
                    <span>Area: {area} Acres</span>
                </div>
                <div className="flex items-center gap-2">
                    <Sprout size={16} className="text-gray-400" />
                    <span>Age: {daysAfterSowing} days</span>
                </div>
            </div>

            <button
                onClick={handleCheckDisease}
                className="mt-2 w-full bg-green-50 text-green-700 py-3 rounded-xl text-center font-semibold hover:bg-green-100 transition flex items-center justify-center gap-2"
            >
                <TrendingUp size={18} />
                Check Disease
            </button>
        </div>
    );
}
