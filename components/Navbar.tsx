import Link from 'next/link';
import { Leaf } from 'lucide-react';

export default function Navbar() {
    return (
        <nav className="bg-green-600 text-white p-4 shadow-md sticky top-0 z-50">
            <div className="container mx-auto flex justify-between items-center">
                <Link href="/dashboard" className="flex items-center gap-2 text-xl font-bold">
                    <Leaf className="fill-white" />
                    <span>CropCare</span>
                </Link>
                <div className="flex gap-4">
                    <Link href="/dashboard" className="hover:text-green-100">Home</Link>
                    <Link href="/history" className="hover:text-green-100">History</Link>
                </div>
            </div>
        </nav>
    );
}
