import { AlertTriangle, CheckCircle } from 'lucide-react';

interface PredictionCardProps {
    date: string;
    cropName: string;
    disease: string;
    confidence?: number;
}

export default function PredictionCard({ date, cropName, disease, confidence }: PredictionCardProps) {
    const isHealthy = disease.toLowerCase() === 'healthy' || disease.toLowerCase() === 'no disease';

    return (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div className="flex flex-col">
                <span className="text-xs text-gray-400">{new Date(date).toLocaleDateString()}</span>
                <span className="font-semibold text-gray-800">{cropName}</span>
            </div>

            <div className="flex flex-col items-end">
                <div className={`flex items-center gap-1 font-medium ${isHealthy ? 'text-green-600' : 'text-red-600'}`}>
                    {isHealthy ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                    <span>{disease}</span>
                </div>
                {!isHealthy && confidence && (
                    <span className="text-xs text-gray-500">Confidence: {confidence}%</span>
                )}
            </div>
        </div>
    );
}
