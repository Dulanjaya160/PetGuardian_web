import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useRef, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { usePets } from '../contexts/PetContext';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
    Heart, ArrowLeft, QrCode, Download, Share2,
    Syringe, FileText, TrendingUp, Calendar, Weight, Hash,
    Edit, Trash2, Plus, AlertCircle, PawPrint,
    CheckCircle2, Clock, AlertTriangle, Check
, User, Camera, Stethoscope, Loader2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Vaccination, MedicalRecord } from '../data/mockData';
import QRCodeLib from 'qrcode';

export default function PetPassport() {
    const { petId } = useParams<{ petId: string }>();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const {
        pets,
        vaccinations,
        medicalRecords,
        updatePet,
        addVaccination,
        updateVaccination,
        deleteVaccination,
        addMedicalRecord,
        updateMedicalRecord,
        deleteMedicalRecord,
        deletePet
    } = usePets();

    const [showQRCode, setShowQRCode] = useState(false);
    const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
    const [showVaccinationDialog, setShowVaccinationDialog] = useState(false);
    const [showMedicalDialog, setShowMedicalDialog] = useState(false);
    const [showPetEditDialog, setShowPetEditDialog] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [editingVaccination, setEditingVaccination] = useState<Vaccination | null>(null);
    const [editingMedical, setEditingMedical] = useState<MedicalRecord | null>(null);
    const [mdFilter, setMdFilter] = useState('All');

    // Form states
    const [vaccinationForm, setVaccinationForm] = useState({
        vaccineName: '',
        dateGiven: '',
        nextDueDate: '',
        veterinarian: ''
    });

    const [medicalForm, setMedicalForm] = useState({
        date: '',
        type: 'checkup' as 'checkup' | 'surgery' | 'illness' | 'injury',
        title: '',
        description: '',
        veterinarian: '',
        medications: ''
    });

    const [petEditForm, setPetEditForm] = useState({
        name: '',
        dateOfBirth: '',
        bloodType: '',
        weight: '',
        imageUrl: '',
        allergies: '',
        emergencyNotes: '',
        emergencyContact: ''
    });
    const [imagePreview, setImagePreview] = useState<string>('');

    // Get pet data - MUST be before useEffect
    const pet = pets.find(p => p.id === petId);
    const petVaccinations = vaccinations.filter(v => v.petId === petId);
    const petMedicalRecords = medicalRecords.filter(m => m.petId === petId);

    // Generate QR code when pet data is available
    useEffect(() => {
        const generateQRCode = async () => {
            if (pet?.id) {
                try {
                    // Fetch pet data to get QR code
                    const response = await fetch(`http://localhost:8080/api/pets/${pet.id}`);
                    
                    if (!response.ok) {
                        console.error('Failed to fetch pet data:', response.status);
                        return;
                    }
                    
                    const petData = await response.json();
                    console.log('Pet data:', petData);
                    
                    if (petData.qrCode) {
                        // Generate QR code that links to public pet info page
                        const publicUrl = `${window.location.origin}/pet-info/${petData.qrCode}`;
                        console.log('Generating QR code for URL:', publicUrl);
                        
                        const qrDataUrl = await QRCodeLib.toDataURL(publicUrl, {
                            width: 300,
                            margin: 2,
                            color: {
                                dark: '#000000',
                                light: '#FFFFFF'
                            }
                        });
                        setQrCodeDataUrl(qrDataUrl);
                    } else {
                        console.warn('Pet does not have a QR code. Generating one now...');
                        // Generate QR code for this pet
                        const generateResponse = await fetch(`http://localhost:8080/api/pets/${pet.id}/generate-qr`, {
                            method: 'POST'
                        });
                        
                        if (generateResponse.ok) {
                            const updatedPet = await generateResponse.json();
                            if (updatedPet.qrCode) {
                                const publicUrl = `${window.location.origin}/pet-info/${updatedPet.qrCode}`;
                                const qrDataUrl = await QRCodeLib.toDataURL(publicUrl, {
                                    width: 300,
                                    margin: 2,
                                    color: {
                                        dark: '#000000',
                                        light: '#FFFFFF'
                                    }
                                });
                                setQrCodeDataUrl(qrDataUrl);
                            }
                        }
                    }
                } catch (error) {
                    console.error('Error generating QR code:', error);
                }
            }
        };

        generateQRCode();
    }, [pet?.id]);

    // Redirect to auth if not logged in
    useEffect(() => {
        if (!user) {
            navigate('/auth');
        }
    }, [user, navigate]);

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="size-8 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        );
    }

    if (!pet) {
        return <div className="p-8 text-center">Pet not found</div>;
    }

    // Mock weight history data
    const weightHistory = [
        { date: 'Jan', weight: 28 },
        { date: 'Feb', weight: 28.5 },
        { date: 'Mar', weight: 29 },
        { date: 'Apr', weight: 29.5 },
        { date: 'May', weight: pet.weight },
    ];

    // Mock health risk data
    const healthRiskData = [
        { category: 'Joint Health', risk: 25 },
        { category: 'Dental', risk: 15 },
        { category: 'Allergies', risk: 40 },
        { category: 'Heart', risk: 10 },
    ];

    // Helper to parse "YYYY-MM-DD" local date
    const parseLocalDate = (dateStr: string) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    };

    // Handle vaccination submit
    const handleVaccinationSubmit = () => {
        if (!vaccinationForm.vaccineName || !vaccinationForm.dateGiven || !vaccinationForm.nextDueDate) {
            alert('Please fill in all required fields');
            return;
        }

        // Validate dates using local midnight comparison
        const dateGiven = parseLocalDate(vaccinationForm.dateGiven);
        const nextDue = parseLocalDate(vaccinationForm.nextDueDate);
        
        const todayAtMidnight = new Date();
        todayAtMidnight.setHours(0, 0, 0, 0);

        if (dateGiven > todayAtMidnight) {
            alert('Date given cannot be in the future');
            return;
        }

        if (nextDue <= dateGiven) {
            alert('Next due date must be strictly after the date given');
            return;
        }

        // Warn if next due date is too far in the future (more than 5 years)
        const fiveYearsFromNow = new Date();
        fiveYearsFromNow.setFullYear(new Date().getFullYear() + 5);
        if (nextDue > fiveYearsFromNow) {
            if (!confirm('Next due date is more than 5 years in the future. Is this correct?')) {
                return;
            }
        }

        if (editingVaccination) {
            updateVaccination(editingVaccination.id, {
                ...vaccinationForm
            });
        } else {
            addVaccination(petId!, {
                ...vaccinationForm
            });
        }

        setShowVaccinationDialog(false);
        setEditingVaccination(null);
        setVaccinationForm({
            vaccineName: '',
            dateGiven: '',
            nextDueDate: '',
            veterinarian: ''
        });
    };

    // Handle medical record submit
    const handleMedicalSubmit = () => {
        if (!medicalForm.title || !medicalForm.date) {
            alert('Please fill in all required fields');
            return;
        }

        // Validate date using local midnight comparison
        const recordDate = parseLocalDate(medicalForm.date);
        const todayAtMidnight = new Date();
        todayAtMidnight.setHours(0, 0, 0, 0);

        if (recordDate > todayAtMidnight) {
            alert('Medical record date cannot be in the future');
            return;
        }

        // Validate title length
        if (medicalForm.title.length > 200) {
            alert('Title must be less than 200 characters');
            return;
        }

        // Validate description length
        if (medicalForm.description && medicalForm.description.length > 2000) {
            alert('Description must be less than 2000 characters');
            return;
        }

        const medications = medicalForm.medications
            ? medicalForm.medications.split(',').map(m => m.trim()).filter(m => m)
            : undefined;

        if (editingMedical) {
            updateMedicalRecord(editingMedical.id, {
                date: medicalForm.date,
                type: medicalForm.type,
                title: medicalForm.title,
                description: medicalForm.description,
                veterinarian: medicalForm.veterinarian,
                medications
            });
        } else {
            addMedicalRecord(petId!, {
                date: medicalForm.date,
                type: medicalForm.type,
                title: medicalForm.title,
                description: medicalForm.description,
                veterinarian: medicalForm.veterinarian,
                medications
            });
        }

        setShowMedicalDialog(false);
        setEditingMedical(null);
        setMedicalForm({
            date: '',
            type: 'checkup',
            title: '',
            description: '',
            veterinarian: '',
            medications: ''
        });
    };

    // Handle image file selection
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file type
            const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                alert('Please upload a valid image file (JPG, PNG, GIF, or WebP)');
                e.target.value = '';
                return;
            }

            // Validate file size (max 5MB)
            const maxSize = 5 * 1024 * 1024; // 5MB in bytes
            if (file.size > maxSize) {
                alert('Image file size must be less than 5MB');
                e.target.value = '';
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setImagePreview(result);
                setPetEditForm({ ...petEditForm, imageUrl: result });
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle opening the pet edit dialog with current data
    const handleOpenPetEdit = () => {
        setPetEditForm({
            name: pet.name,
            dateOfBirth: pet.dateOfBirth,
            bloodType: pet.bloodType || '',
            weight: pet.weight.toString(),
            imageUrl: pet.imageUrl,
            allergies: pet.allergies || '',
            emergencyNotes: pet.emergencyNotes || '',
            emergencyContact: pet.emergencyContact || ''
        });
        setImagePreview(pet.imageUrl);
        setShowPetEditDialog(true);
    };

    // Handle pet info update
    const handlePetUpdate = () => {
        // Validate weight if provided
        if (petEditForm.weight) {
            const weight = parseFloat(petEditForm.weight);
            if (isNaN(weight) || weight <= 0) {
                alert('Weight must be a positive number');
                return;
            }
            if (weight > 500) {
                alert('Weight seems unusually high. Please verify the value.');
                return;
            }
        }

        // Validate date of birth if provided
        if (petEditForm.dateOfBirth) {
            const dob = parseLocalDate(petEditForm.dateOfBirth);
            const todayAtMidnight = new Date();
            todayAtMidnight.setHours(0, 0, 0, 0);

            if (dob > todayAtMidnight) {
                alert('Date of birth cannot be in the future');
                return;
            }
            // Check if date is too old (more than 50 years)
            const fiftyYearsAgo = new Date();
            fiftyYearsAgo.setFullYear(new Date().getFullYear() - 50);
            if (dob < fiftyYearsAgo) {
                alert('Date of birth seems too old. Please verify the date.');
                return;
            }
        }

        // Validate emergency contact if provided
        if (petEditForm.emergencyContact && petEditForm.emergencyContact.length > 150) {
            alert('Emergency contact must be less than 150 characters');
            return;
        }

        const updates: any = {};
        if (petEditForm.name) updates.name = petEditForm.name;
        if (petEditForm.dateOfBirth) updates.dateOfBirth = petEditForm.dateOfBirth;
        if (petEditForm.bloodType) updates.bloodType = petEditForm.bloodType;
        if (petEditForm.weight) updates.weight = parseFloat(petEditForm.weight);
        if (petEditForm.imageUrl) updates.imageUrl = petEditForm.imageUrl;
        if (petEditForm.allergies) updates.allergies = petEditForm.allergies;
        if (petEditForm.emergencyNotes) updates.emergencyNotes = petEditForm.emergencyNotes;
        if (petEditForm.emergencyContact) updates.emergencyContact = petEditForm.emergencyContact;

        updatePet(petId!, updates);
        setShowPetEditDialog(false);
        setPetEditForm({ name: '', dateOfBirth: '', bloodType: '', weight: '', imageUrl: '', allergies: '', emergencyNotes: '', emergencyContact: '' });
        setImagePreview('');
    };

    // Handle pet deletion
    const handleDeletePet = () => {
        deletePet(petId!);
        navigate('/owner/dashboard');
    };

    // Open edit vaccination
    const openEditVaccination = (vac: Vaccination) => {
        setEditingVaccination(vac);
        setVaccinationForm({
            vaccineName: vac.vaccineName,
            dateGiven: vac.dateGiven,
            nextDueDate: vac.nextDueDate,
            veterinarian: vac.veterinarian
        });
        setShowVaccinationDialog(true);
    };

    // Open edit medical record
    const openEditMedical = (record: MedicalRecord) => {
        setEditingMedical(record);
        setMedicalForm({
            date: record.date,
            type: record.type,
            title: record.title,
            description: record.description,
            veterinarian: record.veterinarian,
            medications: record.medications?.join(', ') || ''
        });
        setShowMedicalDialog(true);
    };


    // Unified Medical History Timeline
    const [mockAiScan] = useState([
        {
            id: 'mock-ai-1',
            type: 'ai_scan',
            title: 'AI Skin Analysis',
            date: new Date('2023-11-20'),
            subtitle: 'Nov 20, 2023',
            description: 'AI-powered skin condition screening.',
            notes: '',
            tagLabel: 'Ai Scan',
            tagSub: 'mild - 95% confidence',
            iconColor: 'text-purple-500',
            bgIconColor: 'bg-purple-100',
            dotColor: 'bg-purple-500',
            tagColor: 'bg-blue-100 text-blue-700',
            iconType: 'camera'
        }
    ]);

    const timelineEvents = [
        ...petMedicalRecords.map(record => {
            const isCheckup = record.type === 'checkup';
            return {
                id: record.id,
                type: isCheckup ? 'checkup' : 'treatment',
                title: record.title,
                date: new Date(record.date),
                subtitle: `${new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • Dr. ${record.veterinarian}`,
                description: record.description,
                notes: record.medications?.length ? `Notes: ${record.medications.join(', ')}` : '',
                tagLabel: isCheckup ? 'Checkup' : 'Treatment',
                tagSub: '',
                iconColor: isCheckup ? 'text-blue-500' : 'text-orange-500',
                bgIconColor: isCheckup ? 'bg-blue-100' : 'bg-orange-100',
                dotColor: isCheckup ? 'bg-blue-500' : 'bg-orange-500',
                tagColor: isCheckup ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700',
                iconType: isCheckup ? 'user' : 'stethoscope',
                original: record
            };
        }),
        ...petVaccinations.map(vac => {
            const nextDue = new Date(vac.nextDueDate);
            return {
                id: vac.id,
                type: 'vaccination',
                title: vac.vaccineName,
                date: new Date(vac.dateGiven),
                subtitle: `${new Date(vac.dateGiven).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • Dr. ${vac.veterinarian}`,
                description: `Annual ${vac.vaccineName.toLowerCase()} vaccine administered.`,
                notes: `Notes: Next due: ${nextDue.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
                tagLabel: 'Vaccination',
                tagSub: '',
                iconColor: 'text-green-500',
                bgIconColor: 'bg-green-100',
                dotColor: 'bg-green-500',
                tagColor: 'bg-blue-100 text-blue-700',
                iconType: 'calendar',
                original: vac
            };
        }),
        ...mockAiScan
    ].sort((a, b) => b.date.getTime() - a.date.getTime());

    const filteredEvents = timelineEvents.filter(event => {
        if (mdFilter === 'All') return true;
        if (mdFilter === 'Checkups') return event.type === 'checkup';
        if (mdFilter === 'Vaccinations') return event.type === 'vaccination';
        if (mdFilter === 'AI Scans') return event.type === 'ai_scan';
        if (mdFilter === 'Treatments') return event.type === 'treatment';
        return true;
    });

    // Vaccination Stats
    const today = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(today.getDate() + 30);

    let upToDateCount = 0;
    let dueSoonCount = 0;
    let overdueCount = 0;

    petVaccinations.forEach(vac => {
        const nextDue = new Date(vac.nextDueDate);
        if (nextDue < today) {
            overdueCount++;
        } else if (nextDue <= thirtyDaysFromNow) {
            dueSoonCount++;
        } else {
            upToDateCount++;
        }
    });

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="border-b bg-white sticky top-0 z-50">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link to="/owner/dashboard" className="flex items-center gap-1 group">
                        <div className="relative flex items-center">
                            <Heart className="size-8 text-primary" fill="currentColor" />
                            <div className="absolute -right-2 -top-1 flex">
                                <PawPrint className="size-4 text-accent rotate-12" fill="currentColor" />
                                <PawPrint className="size-4 text-accent -rotate-12 mt-2 -ml-1" fill="currentColor" />
                            </div>
                        </div>
                        <span className="text-2xl font-bold text-primary ml-2">PetGuardian</span>
                    </Link>
                    <Link to="/owner/dashboard">
                        <Button variant="outline">
                            <ArrowLeft className="size-4 mr-2" />
                            Back to Dashboard
                        </Button>
                    </Link>
                </div>
            </header>

            {/* Pet Header */}
            <div className="bg-gradient-to-br from-primary/10 to-accent/10 border-b">
                <div className="container mx-auto px-4 py-8 max-w-7xl">
                    <div className="flex flex-col md:flex-row gap-6 items-start">
                        <img
                            src={pet.imageUrl}
                            alt={pet.name}
                            className="w-32 h-32 rounded-2xl object-cover shadow-lg"
                        />
                        <div className="flex-1">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h1 className="text-4xl font-bold mb-2">{pet.name}</h1>
                                    <p className="text-xl text-muted-foreground">{pet.breed} • {pet.species}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Badge className="bg-green-500 hover:bg-green-600">
                                        {pet.status === 'healthy' ? (
                                            <>
                                                <CheckCircle2 className="size-3 mr-1" />
                                                Healthy
                                            </>
                                        ) : (
                                            <>
                                                <Syringe className="size-3 mr-1" />
                                                Vaccine Due
                                            </>
                                        )}
                                    </Badge>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                                <div>
                                    <p className="text-muted-foreground">Date of Birth</p>
                                    <p className="font-semibold">{new Date(pet.dateOfBirth).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Age</p>
                                    <p className="font-semibold">{pet.age} years</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Gender</p>
                                    <p className="font-semibold">{pet.gender === 'MALE' ? '♂ Male' : pet.gender === 'FEMALE' ? '♀ Female' : 'Unknown'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Weight</p>
                                    <p className="font-semibold">{pet.weight} kg</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Blood Type</p>
                                    <p className="font-semibold">{pet.bloodType || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 text-sm mt-4">
                                <div>
                                    <p className="text-muted-foreground">Chip Number</p>
                                    <p className="font-semibold">{pet.chipNumber || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <QrCode className="size-4 mr-2" />
                                        QR Code
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Pet QR Code</DialogTitle>
                                        <DialogDescription>
                                            Scan this QR code to view {pet.name}'s public information including owner contact details.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="flex flex-col items-center py-6">
                                        {qrCodeDataUrl ? (
                                            <>
                                                <div className="bg-white p-4 rounded-lg border-2 border-muted mb-4">
                                                    <img 
                                                        src={qrCodeDataUrl} 
                                                        alt="Pet QR Code" 
                                                        className="w-64 h-64"
                                                    />
                                                </div>
                                                <p className="text-sm text-muted-foreground text-center mb-4">
                                                    Anyone who scans this code can see {pet.name}'s details and your contact information
                                                </p>
                                                <div className="flex gap-2">
                                                    <Button 
                                                        variant="outline"
                                                        onClick={() => {
                                                            const link = document.createElement('a');
                                                            link.download = `${pet.name}-qr-code.png`;
                                                            link.href = qrCodeDataUrl;
                                                            link.click();
                                                        }}
                                                    >
                                                        <Download className="size-4 mr-2" />
                                                        Download
                                                    </Button>
                                                    <Button 
                                                        variant="outline"
                                                        onClick={() => {
                                                            if (navigator.share) {
                                                                navigator.share({
                                                                    title: `${pet.name}'s QR Code`,
                                                                    text: `Scan to view ${pet.name}'s information`,
                                                                });
                                                            }
                                                        }}
                                                    >
                                                        <Share2 className="size-4 mr-2" />
                                                        Share
                                                    </Button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="text-center text-muted-foreground py-8">
                                                <QrCode className="size-16 mx-auto mb-2 opacity-50" />
                                                <p>Generating QR code...</p>
                                            </div>
                                        )}
                                    </div>
                                </DialogContent>
                            </Dialog>


                            <Button variant="outline" onClick={handleOpenPetEdit}>
                                <Edit className="size-4 mr-2" />
                                Edit Info
                            </Button>

                            <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
                                <Trash2 className="size-4 mr-2" />
                                Delete
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="vaccinations">Vaccinations</TabsTrigger>
                        <TabsTrigger value="medical">Medical History</TabsTrigger>
                        <TabsTrigger value="insights">AI Insights</TabsTrigger>
                    </TabsList>

                    {/* Overview Tab */}
                    <TabsContent value="overview" className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Weight className="size-5" />
                                        Weight Tracking
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ResponsiveContainer width="100%" height={200}>
                                        <LineChart data={weightHistory}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="date" />
                                            <YAxis domain={[25, 32]} />
                                            <Tooltip />
                                            <Line type="monotone" dataKey="weight" stroke="var(--primary)" strokeWidth={2} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Hash className="size-5" />
                                        Basic Information
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-muted-foreground">Species</span>
                                        <span className="font-semibold">{pet.species}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-muted-foreground">Breed</span>
                                        <span className="font-semibold">{pet.breed}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-muted-foreground">Microchip</span>
                                        <span className="font-semibold">{pet.chipNumber}</span>
                                    </div>
                                    <div className="flex justify-between py-2 border-b">
                                        <span className="text-muted-foreground">Current Weight</span>
                                        <span className="font-semibold">{pet.weight} kg</span>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <span className="text-muted-foreground">Date of Birth</span>
                                        <span className="font-semibold">{new Date(pet.dateOfBirth).toLocaleDateString()}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Emergency Information Section */}
                        <Card className="border-red-200 bg-red-50/40 shadow-sm overflow-hidden border-2">
                            <div className="bg-red-600 h-1.5 w-full" />
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-red-700 text-xl font-bold">
                                        <AlertCircle className="size-6" />
                                        Emergency Information
                                    </CardTitle>
                                    <CardDescription className="text-red-600/80 font-medium">Critical information for life-saving situations</CardDescription>
                                </div>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="text-red-700 hover:bg-red-100 hover:text-red-800 font-bold gap-1"
                                    onClick={handleOpenPetEdit}
                                >
                                    <Edit className="size-3" />
                                    Edit
                                </Button>
                            </CardHeader>
                            <CardContent className="grid md:grid-cols-2 gap-6 pt-4">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase font-bold tracking-wider">
                                        <User className="size-3" />
                                        Emergency Contact
                                    </div>
                                    <p className="text-base font-semibold text-red-900 bg-white/50 p-2 rounded-lg border border-red-100 min-h-[40px]">
                                        {pet.emergencyContact || 'Not specified'}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase font-bold tracking-wider">
                                        <AlertTriangle className="size-3" />
                                        Known Allergies
                                    </div>
                                    <p className="text-base font-semibold text-red-900 bg-white/50 p-2 rounded-lg border border-red-100 min-h-[40px]">
                                        {pet.allergies || 'None recorded'}
                                    </p>
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase font-bold tracking-wider">
                                        <FileText className="size-3" />
                                        Special Care Instructions
                                    </div>
                                    <div className="text-base font-medium text-red-900 bg-white/50 p-3 rounded-lg border border-red-100 min-h-[60px] whitespace-pre-wrap">
                                        {pet.emergencyNotes || 'No special instructions provided.'}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase font-bold tracking-wider">
                                        <Syringe className="size-3" />
                                        Blood Type
                                    </div>
                                    <p className="text-base font-black text-red-700 bg-white p-2 rounded-lg border border-red-200 w-fit px-4 min-w-[60px] text-center shadow-sm">
                                        {pet.bloodType || 'N/A'}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Vaccinations Tab */}
                    <TabsContent value="vaccinations" className="space-y-4">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3 className="text-2xl font-bold">Vaccination Records</h3>
                                <p className="text-muted-foreground">Track all vaccinations and upcoming due dates</p>
                            </div>
                            <Button className="bg-[#21c55e] hover:bg-green-600 text-white border-0" onClick={() => {
                                setEditingVaccination(null);
                                setVaccinationForm({ vaccineName: '', dateGiven: '', nextDueDate: '', veterinarian: '' });
                                setShowVaccinationDialog(true);
                            }}>
                                <Plus className="size-4 mr-2" />
                                Add Vaccination
                            </Button>
                        </div>

                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
                        >
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                                <Card className="flex flex-col items-center justify-center py-8 border-green-100 shadow-sm hover:shadow-md transition-all duration-300 rounded-xl cursor-default bg-white hover:bg-green-50/50">
                                    <Check className="size-8 text-green-500 mb-2" />
                                    <span className="text-3xl font-bold text-green-600">{upToDateCount}</span>
                                    <span className="text-sm text-green-600 font-medium">Up to Date</span>
                                </Card>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                                <Card className="flex flex-col items-center justify-center py-8 border-yellow-100 bg-[#fffbe6] shadow-sm hover:shadow-md transition-all duration-300 rounded-xl cursor-default hover:bg-[#fff9d6]">
                                    <Clock className="size-8 text-yellow-500 mb-2" />
                                    <span className="text-3xl font-bold text-yellow-600">{dueSoonCount}</span>
                                    <span className="text-sm text-yellow-600 font-medium">Due Soon</span>
                                </Card>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                                <Card className="flex flex-col items-center justify-center py-8 border-red-100 shadow-sm hover:shadow-md transition-all duration-300 rounded-xl cursor-default bg-white hover:bg-red-50/50">
                                    <AlertTriangle className="size-8 text-red-500 mb-2" />
                                    <span className="text-3xl font-bold text-red-600">{overdueCount}</span>
                                    <span className="text-sm text-red-600 font-medium">Overdue</span>
                                </Card>
                            </motion.div>
                        </motion.div>

                        <div className="space-y-4">
                            {petVaccinations.length === 0 ? (
                                <Card>
                                    <CardContent className="py-12 text-center text-muted-foreground">
                                        <Syringe className="size-12 mx-auto mb-4 opacity-50" />
                                        <p>No vaccination records yet. Click "Add Vaccination" to get started.</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                petVaccinations.map((vac, index) => {
                                    const nextDue = new Date(vac.nextDueDate);
                                    const isPastDue = nextDue < new Date();

                                    return (
                                        <motion.div 
                                            key={vac.id}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.3, delay: index * 0.1 }}
                                        >
                                            <Card className={
                                                isPastDue ? "border-l-[6px] border-l-red-500 rounded-xl hover:shadow-md transition-all duration-300 bg-white" :
                                                nextDue <= thirtyDaysFromNow ? "border-l-[6px] border-l-yellow-400 rounded-xl hover:shadow-md transition-all duration-300 bg-white" :
                                                "border-l-[6px] border-l-green-500 rounded-xl hover:shadow-md transition-all duration-300 bg-white"
                                            }>
                                                <CardHeader>
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`size-12 rounded-lg flex items-center justify-center ${
                                                            isPastDue ? 'bg-red-50' : 
                                                            nextDue <= thirtyDaysFromNow ? 'bg-yellow-50' : 
                                                            'bg-green-50'
                                                        }`}>
                                                            <Calendar className={`size-6 ${
                                                                isPastDue ? 'text-red-500' : 
                                                                nextDue <= thirtyDaysFromNow ? 'text-yellow-500' : 
                                                                'text-green-500'
                                                            }`} />
                                                        </div>
                                                        <div>
                                                            <CardTitle>{vac.vaccineName}</CardTitle>
                                                            <CardDescription>
                                                                Administered by {vac.veterinarian}
                                                            </CardDescription>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Badge variant="outline" className={
                                                            isPastDue 
                                                                ? "bg-red-50 text-red-600 border-red-200 px-3 py-1 rounded-full" 
                                                                : nextDue <= thirtyDaysFromNow 
                                                                    ? "bg-yellow-50 text-yellow-600 border-yellow-200 px-3 py-1 rounded-full"
                                                                    : "bg-green-50 text-green-600 border-green-200 px-3 py-1 rounded-full"
                                                        }>
                                                            {isPastDue 
                                                                ? <><AlertTriangle className="size-3 mr-1" /> Overdue</>
                                                                : nextDue <= thirtyDaysFromNow
                                                                    ? <><Clock className="size-3 mr-1" /> Due Soon</>
                                                                    : <><Check className="size-3 mr-1" /> Up to Date</>
                                                            }
                                                        </Badge>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => openEditVaccination(vac)}
                                                        >
                                                            <Edit className="size-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => deleteVaccination(vac.id)}
                                                        >
                                                            <Trash2 className="size-4 text-destructive" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="grid grid-cols-2 gap-4 text-sm">
                                                    <div>
                                                        <p className="text-muted-foreground">Date Given</p>
                                                        <p className="font-semibold">{new Date(vac.dateGiven).toLocaleDateString()}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Next Due Date</p>
                                                        <p className="font-semibold">{nextDue.toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                        </motion.div>
                                    );
                                })
                            )}
                        </div>
                    </TabsContent>

                    {/* Medical History Tab */}
                    <TabsContent value="medical" className="space-y-6">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <h3 className="text-2xl font-bold">Medical History</h3>
                                <p className="text-muted-foreground">Complete health records timeline</p>
                            </div>
                            <Button className="bg-[#21c55e] hover:bg-green-600 text-white border-0" onClick={() => {
                                setEditingMedical(null);
                                setMedicalForm({ date: '', type: 'checkup', title: '', description: '', veterinarian: '', medications: '' });
                                setShowMedicalDialog(true);
                            }}>
                                <Plus className="size-4 mr-2" />
                                Add Record
                            </Button>
                        </div>

                        {/* Filters */}
                        <div className="flex flex-wrap gap-2 mb-6">
                            {['All', 'Checkups', 'Vaccinations', 'AI Scans', 'Treatments'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setMdFilter(f)}
                                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                                        mdFilter === f 
                                        ? 'bg-[#21c55e] text-white shadow-md' 
                                        : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100 shadow-sm'
                                    }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>

                        <div className="relative pl-6 space-y-8 pb-8">
                            {/* Vertical Line */}
                            <div className="absolute left-[7px] top-6 bottom-4 w-[2px] bg-gray-100 rounded-full" />
                            
                            <AnimatePresence mode="popLayout">
                                {filteredEvents.map((evt, idx) => (
                                    <motion.div
                                        key={evt.id}
                                        layout
                                        initial={{ opacity: 0, x: -20, scale: 0.95 }}
                                        animate={{ opacity: 1, x: 0, scale: 1 }}
                                        exit={{ opacity: 0, x: -20, scale: 0.95, transition: { duration: 0.2 } }}
                                        transition={{ duration: 0.4, type: "spring", bounce: 0.3 }}
                                        className="relative"
                                    >
                                        {/* Timeline Dot */}
                                        <div className={`absolute -left-[27px] top-[40px] w-3 h-3 rounded-full ${evt.dotColor} border-[2px] border-white shadow-sm z-10`} />
                                        
                                        <Card className="ml-2 bg-white rounded-[20px] border border-gray-100/50 shadow-sm hover:shadow-md transition-all duration-300">
                                            <CardContent className="p-6">
                                                <div className="flex items-start gap-5">
                                                    {/* Event Icon */}
                                                    <div className={`shrink-0 flex items-center justify-center size-12 rounded-[16px] ${evt.bgIconColor} ${evt.iconColor}`}>
                                                        {evt.iconType === 'user' && <User className="size-6" />}
                                                        {evt.iconType === 'calendar' && <Calendar className="size-6" />}
                                                        {evt.iconType === 'camera' && <Camera className="size-6" />}
                                                        {evt.iconType === 'stethoscope' && <Stethoscope className="size-6" />}
                                                    </div>
                                                    
                                                    {/* Event Details */}
                                                    <div className="flex-1 min-w-0 pt-0.5">
                                                        <div className="flex items-start justify-between gap-4 mb-2">
                                                            <div>
                                                                <h4 className="text-[1.1rem] font-bold text-gray-900 leading-tight mb-1">{evt.title}</h4>
                                                                <p className="text-sm text-gray-500 font-medium">{evt.subtitle}</p>
                                                            </div>
                                                            <div className="flex flex-col items-end gap-2 shrink-0">
                                                                <Badge variant="secondary" className={`px-4 py-1.5 font-semibold border border-blue-50 bg-blue-50 text-blue-500 hover:bg-blue-100 rounded-full shadow-none`}>
                                                                    {evt.tagLabel}
                                                                </Badge>
                                                                {evt.iconType === 'camera' && (
                                                                    <div className="flex items-center gap-1.5 px-3 py-1 mt-1 bg-[#e0f8e9] text-[#21c55e] text-[11px] font-bold rounded-full">
                                                                        {evt.tagSub}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                        
                                                        <p className="text-gray-700 text-[15px] mb-4 mt-3 leading-relaxed">
                                                            {evt.description}
                                                        </p>
                                                        
                                                        {evt.notes && (
                                                            <div className="bg-gray-50/80 rounded-2xl p-4 text-sm text-gray-500 border border-gray-100 flex items-start gap-2">
                                                                <span className="font-semibold text-gray-700">Notes:</span> 
                                                                <span className="leading-snug">{evt.notes.replace('Notes: ', '')}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            
                            {filteredEvents.length === 0 && (
                                <motion.div 
                                    initial={{ opacity: 0 }} 
                                    animate={{ opacity: 1 }} 
                                    className="py-12 text-center text-muted-foreground ml-4"
                                >
                                    <FileText className="size-12 mx-auto mb-4 opacity-50" />
                                    <p>No medical records found for this category.</p>
                                </motion.div>
                            )}
                        </div>
                    </TabsContent>

                    {/* AI Insights Tab */}
                    <TabsContent value="insights" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <TrendingUp className="size-5" />
                                    Health Risk Assessment
                                </CardTitle>
                                <CardDescription>
                                    AI-powered prediction based on breed, age, and medical history
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {healthRiskData.map((item, idx) => (
                                        <div key={idx}>
                                            <div className="flex justify-between mb-2">
                                                <span className="font-medium">{item.category}</span>
                                                <span className="text-sm text-muted-foreground">{item.risk}% risk</span>
                                            </div>
                                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full ${item.risk > 30 ? 'bg-orange-500' : 'bg-green-500'}`}
                                                    style={{ width: `${item.risk}%` }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Health Recommendations</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="p-4 bg-primary/5 rounded-lg">
                                    <h4 className="font-semibold mb-1 flex items-center gap-2">
                                        <Heart className="size-4" />
                                        Joint Care
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                        {pet.breed}s are prone to hip dysplasia. Consider glucosamine supplements and regular low-impact exercise.
                                    </p>
                                </div>
                                <div className="p-4 bg-primary/5 rounded-lg">
                                    <h4 className="font-semibold mb-1 flex items-center gap-2">
                                        <AlertCircle className="size-4" />
                                        Dental Health
                                    </h4>
                                    <p className="text-sm text-muted-foreground">
                                        Schedule dental cleaning every 6-12 months to prevent periodontal disease.
                                    </p>
                                </div>
                                <div className="p-4 bg-primary/5 rounded-lg">
<h4 className="font-semibold mb-1">⚖️ Weight Management</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Current weight is healthy. Maintain with balanced diet and daily exercise (30-60 minutes).
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </main>

            {/* Vaccination Dialog */}
            <Dialog open={showVaccinationDialog} onOpenChange={setShowVaccinationDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingVaccination ? 'Edit' : 'Add'} Vaccination</DialogTitle>
                        <DialogDescription>
                            {editingVaccination ? 'Update' : 'Enter'} vaccination details for {pet.name}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="vaccineName">Vaccine Name *</Label>
                            <Input
                                id="vaccineName"
                                value={vaccinationForm.vaccineName}
                                onChange={(e) => setVaccinationForm({ ...vaccinationForm, vaccineName: e.target.value })}
                                placeholder="e.g., Rabies, DHPP"
                            />
                        </div>
                        <div>
                            <Label htmlFor="dateGiven">Date Given *</Label>
                            <Input
                                id="dateGiven"
                                type="date"
                                value={vaccinationForm.dateGiven}
                                onChange={(e) => setVaccinationForm({ ...vaccinationForm, dateGiven: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label htmlFor="nextDueDate">Next Due Date *</Label>
                            <Input
                                id="nextDueDate"
                                type="date"
                                value={vaccinationForm.nextDueDate}
                                onChange={(e) => setVaccinationForm({ ...vaccinationForm, nextDueDate: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label htmlFor="veterinarian">Veterinarian</Label>
                            <Input
                                id="veterinarian"
                                value={vaccinationForm.veterinarian}
                                onChange={(e) => setVaccinationForm({ ...vaccinationForm, veterinarian: e.target.value })}
                                placeholder="e.g., Dr. Smith"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowVaccinationDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleVaccinationSubmit}>
                            {editingVaccination ? 'Update' : 'Add'} Vaccination
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Medical Record Dialog */}
            <Dialog open={showMedicalDialog} onOpenChange={setShowMedicalDialog}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editingMedical ? 'Edit' : 'Add'} Medical Record</DialogTitle>
                        <DialogDescription>
                            {editingMedical ? 'Update' : 'Enter'} medical record details for {pet.name}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="medDate">Date *</Label>
                                <Input
                                    id="medDate"
                                    type="date"
                                    value={medicalForm.date}
                                    onChange={(e) => setMedicalForm({ ...medicalForm, date: e.target.value })}
                                />
                            </div>
                            <div>
                                <Label htmlFor="medType">Type *</Label>
                                <Select value={medicalForm.type} onValueChange={(value: any) => setMedicalForm({ ...medicalForm, type: value })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="checkup">Checkup</SelectItem>
                                        <SelectItem value="surgery">Surgery</SelectItem>
                                        <SelectItem value="illness">Illness</SelectItem>
                                        <SelectItem value="injury">Injury</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div>
                            <Label htmlFor="medTitle">Title *</Label>
                            <Input
                                id="medTitle"
                                value={medicalForm.title}
                                onChange={(e) => setMedicalForm({ ...medicalForm, title: e.target.value })}
                                placeholder="e.g., Annual Checkup, Dental Cleaning"
                            />
                        </div>
                        <div>
                            <Label htmlFor="medDescription">Description</Label>
                            <Textarea
                                id="medDescription"
                                value={medicalForm.description}
                                onChange={(e) => setMedicalForm({ ...medicalForm, description: e.target.value })}
                                placeholder="Enter notes and observations..."
                                rows={4}
                            />
                        </div>
                        <div>
                            <Label htmlFor="medVet">Veterinarian</Label>
                            <Input
                                id="medVet"
                                value={medicalForm.veterinarian}
                                onChange={(e) => setMedicalForm({ ...medicalForm, veterinarian: e.target.value })}
                                placeholder="e.g., Dr. Smith"
                            />
                        </div>
                        <div>
                            <Label htmlFor="medications">Medications (comma-separated)</Label>
                            <Input
                                id="medications"
                                value={medicalForm.medications}
                                onChange={(e) => setMedicalForm({ ...medicalForm, medications: e.target.value })}
                                placeholder="e.g., Amoxicillin, Pain Relief"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMedicalDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleMedicalSubmit}>
                            {editingMedical ? 'Update' : 'Add'} Record
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Pet Edit Dialog */}
            <Dialog open={showPetEditDialog} onOpenChange={setShowPetEditDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Update Pet Information</DialogTitle>
                        <DialogDescription>
                            Update pet profile and health details for {pet.name}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                        <div>
                            <Label htmlFor="petImage">Pet Image</Label>
                            <div className="flex items-center gap-4 mt-2">
                                <div className="relative size-20 rounded-lg overflow-hidden border-2 border-gray-200">
                                    <img
                                        src={imagePreview || pet.imageUrl}
                                        alt={pet.name}
                                        className="size-full object-cover"
                                    />
                                </div>
                                <div className="flex-1">
                                    <Input
                                        id="petImage"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="cursor-pointer"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Upload a new photo for your pet</p>
                                </div>
                            </div>
                        </div>
                        <div>
                            <Label htmlFor="name">Pet Name</Label>
                            <Input
                                id="name"
                                type="text"
                                value={petEditForm.name}
                                onChange={(e) => setPetEditForm({ ...petEditForm, name: e.target.value })}
                                placeholder={`Current: ${pet.name}`}
                            />
                        </div>
                        <div>
                            <Label htmlFor="dateOfBirth">Date of Birth</Label>
                            <Input
                                id="dateOfBirth"
                                type="date"
                                value={petEditForm.dateOfBirth}
                                onChange={(e) => setPetEditForm({ ...petEditForm, dateOfBirth: e.target.value })}
                                placeholder={pet.dateOfBirth}
                            />
                        </div>
                        <div>
                            <Label htmlFor="bloodType">Blood Type</Label>
                            <Input
                                id="bloodType"
                                type="text"
                                value={petEditForm.bloodType}
                                onChange={(e) => setPetEditForm({ ...petEditForm, bloodType: e.target.value })}
                                placeholder={`Current: ${pet.bloodType || 'Not specified'}`}
                            />
                        </div>
                        <div>
                            <Label htmlFor="weight">Weight (kg)</Label>
                            <Input
                                id="weight"
                                type="number"
                                step="0.1"
                                value={petEditForm.weight}
                                onChange={(e) => setPetEditForm({ ...petEditForm, weight: e.target.value })}
                                placeholder={`Current: ${pet.weight} kg`}
                            />
                        </div>
                        <div>
                            <Label htmlFor="allergies">Allergies</Label>
                            <Textarea
                                id="allergies"
                                value={petEditForm.allergies}
                                onChange={(e) => setPetEditForm({ ...petEditForm, allergies: e.target.value })}
                                placeholder="List any known allergies..."
                                rows={3}
                            />
                        </div>
                        <div>
                            <Label htmlFor="emergencyContact">Emergency Contact</Label>
                            <Input
                                id="emergencyContact"
                                type="text"
                                value={petEditForm.emergencyContact}
                                onChange={(e) => setPetEditForm({ ...petEditForm, emergencyContact: e.target.value })}
                                placeholder={`Current: ${pet.emergencyContact || 'Not specified'}`}
                            />
                        </div>
                        <div>
                            <Label htmlFor="emergencyNotes">Emergency Notes</Label>
                            <Textarea
                                id="emergencyNotes"
                                value={petEditForm.emergencyNotes}
                                onChange={(e) => setPetEditForm({ ...petEditForm, emergencyNotes: e.target.value })}
                                placeholder="Important information for emergencies..."
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowPetEditDialog(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handlePetUpdate}>
                            Update Information
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="size-5" />
                            Delete Pet Health Passport
                        </DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete {pet.name}'s health passport? This will permanently remove all vaccination records, medical history, and health data. This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeletePet}>
                            Delete Permanently
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}


