import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Heart, PawPrint, Phone, MapPin, User, Calendar } from 'lucide-react';
import { Loader2 } from 'lucide-react';

interface PetPublicInfo {
    id: number;
    name: string;
    species: string;
    breed: string;
    age: number;
    gender: string;
    bloodType: string;
    imageUrl: string;
    ownerName: string;
    ownerPhone: string;
    ownerAddress: string;
}

export default function PublicPetInfo() {
    const { qrCode } = useParams<{ qrCode: string }>();
    const [petInfo, setPetInfo] = useState<PetPublicInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchPetInfo = async () => {
            try {
                const response = await fetch(`http://localhost:8080/api/public/pets/qr/${qrCode}`);
                if (!response.ok) {
                    throw new Error('Pet not found');
                }
                const data = await response.json();
                setPetInfo(data);
            } catch (err) {
                setError('Unable to load pet information. Please check the QR code.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        if (qrCode) {
            fetchPetInfo();
        }
    }, [qrCode]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="size-16 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-lg text-muted-foreground">Loading pet information...</p>
                </div>
            </div>
        );
    }

    if (error || !petInfo) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center p-4">
                <Card className="max-w-md w-full">
                    <CardContent className="pt-6 text-center">
                        <PawPrint className="size-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <h2 className="text-2xl font-bold mb-2">Pet Not Found</h2>
                        <p className="text-muted-foreground mb-6">{error}</p>
                        <Link to="/">
                            <Button>Go to Home</Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary/10 to-accent/10">
            {/* Header */}
            <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-1 group">
                        <div className="relative flex items-center">
                            <Heart className="size-8 text-primary" fill="currentColor" />
                            <div className="absolute -right-2 -top-1 flex">
                                <PawPrint className="size-4 text-accent rotate-12" fill="currentColor" />
                                <PawPrint className="size-4 text-accent -rotate-12 mt-2 -ml-1" fill="currentColor" />
                            </div>
                        </div>
                        <span className="text-2xl font-bold text-primary ml-2">PetGuardian</span>
                    </Link>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-12 max-w-4xl">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold mb-2">Pet Information</h1>
                    <p className="text-muted-foreground">Scanned from QR Code</p>
                </div>

                <Card className="overflow-hidden shadow-2xl">
                    <div className="bg-gradient-to-r from-primary/20 to-accent/20 p-8">
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            <img
                                src={petInfo.imageUrl || '/placeholder-dog.svg'}
                                alt={petInfo.name}
                                className="w-40 h-40 rounded-full object-cover border-4 border-white shadow-lg"
                            />
                            <div className="text-center md:text-left">
                                <h2 className="text-4xl font-bold mb-2">{petInfo.name}</h2>
                                <p className="text-xl text-muted-foreground mb-4">
                                    {petInfo.breed} • {petInfo.species}
                                </p>
                                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                                    <span className="px-3 py-1 bg-white rounded-full text-sm font-semibold">
                                        {petInfo.gender === 'MALE' ? '♂ Male' : petInfo.gender === 'FEMALE' ? '♀ Female' : 'Unknown'}
                                    </span>
                                    <span className="px-3 py-1 bg-white rounded-full text-sm font-semibold">
                                        {petInfo.age} {petInfo.age === 1 ? 'year' : 'years'} old
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <CardContent className="p-8 space-y-6">
                        {/* Pet Details */}
                        <div>
                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <PawPrint className="size-5 text-primary" />
                                Pet Details
                            </h3>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                                    <Calendar className="size-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Age</p>
                                        <p className="font-semibold">{petInfo.age} years old</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                                    <Heart className="size-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Blood Type</p>
                                        <p className="font-semibold">{petInfo.bloodType || 'Not specified'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Owner Information */}
                        <div>
                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <User className="size-5 text-primary" />
                                Owner Information
                            </h3>
                            <div className="space-y-4">
                                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                                    <User className="size-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Name</p>
                                        <p className="font-semibold">{petInfo.ownerName}</p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                                    <Phone className="size-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Contact Number</p>
                                        <p className="font-semibold">
                                            {petInfo.ownerPhone || 'Not provided'}
                                        </p>
                                        {petInfo.ownerPhone && (
                                            <a 
                                                href={`tel:${petInfo.ownerPhone}`}
                                                className="text-primary text-sm hover:underline"
                                            >
                                                Call Owner
                                            </a>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                                    <MapPin className="size-5 text-primary mt-0.5" />
                                    <div>
                                        <p className="text-sm text-muted-foreground">Address</p>
                                        <p className="font-semibold">{petInfo.ownerAddress}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Emergency Notice */}
                        <div className="bg-accent/10 border-2 border-accent/30 rounded-lg p-6 text-center">
                            <p className="text-sm text-muted-foreground mb-2">
                                If you found this pet, please contact the owner immediately
                            </p>
                            {petInfo.ownerPhone && (
                                <a href={`tel:${petInfo.ownerPhone}`}>
                                    <Button size="lg" className="mt-2">
                                        <Phone className="size-4 mr-2" />
                                        Call Owner Now
                                    </Button>
                                </a>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="text-center mt-8">
                    <p className="text-sm text-muted-foreground">
                        Powered by <span className="font-semibold text-primary">PetGuardian</span>
                    </p>
                </div>
            </main>
        </div>
    );
}
