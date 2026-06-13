import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePets } from '../contexts/PetContext';
import { Link, useNavigate } from 'react-router';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Heart, PawPrint, Bot, Settings, LogOut, Plus, Calendar, Activity, Camera, Trash2, Edit3, Loader2, Sparkles, AlertCircle, ShieldCheck, ArrowRight, ArrowLeft, CheckCircle2, User } from 'lucide-react';
import { symptomScanApi } from '../../services/api';
import { motion, AnimatePresence } from 'motion/react';
import { NotificationCenter } from '../NotificationCenter';
import { DiseaseScanner } from '../DiseaseScanner';

export default function OwnerDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { pets, vaccinations, addPet } = usePets();

    // Redirect to auth if not logged in
    useEffect(() => {
        if (!user) {
            navigate('/auth');
        }
    }, [user, navigate]);

    // Regular states
    const [showAddPetDialog, setShowAddPetDialog] = useState(false);

    // AI Symptom Scanner states
    const [showScannerDialog, setShowScannerDialog] = useState(false);
    const [scannerImageFile, setScannerImageFile] = useState<File | null>(null);
    const [scannerImagePreview, setScannerImagePreview] = useState<string>('');
    const [isScannerAnalyzing, setIsScannerAnalyzing] = useState(false);
    const [scannerResults, setScannerResults] = useState<any>(null);
    const [scanHistory, setScanHistory] = useState<any[]>([]);
    const [selectedPetForScan, setSelectedPetForScan] = useState<string>('');
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const scannerInputRef = useRef<HTMLInputElement>(null);

    // Existing "Add Pet" AI variables
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState<{
        species?: string;
        breed?: string;
        confidence?: number;
        top3Predictions?: Array<{ species: string; breed: string; confidence: number }>;
    } | null>(null);

    // Load Scan History
    const loadScanHistory = async (petId: string) => {
        if (!petId) return;
        setIsLoadingHistory(true);
        try {
            const data = await symptomScanApi.getByPetId(Number(petId));
            setScanHistory(data);
        } catch (error) {
            console.error('Failed to load scan history:', error);
        } finally {
            setIsLoadingHistory(false);
        }
    };
    const [formStep, setFormStep] = useState(1);
    const [newPetForm, setNewPetForm] = useState({
        name: '',
        species: '',
        breed: '',
        dateOfBirth: '',
        gender: '' as 'MALE' | 'FEMALE' | '',
        bloodType: '',
        weight: '',
        chipNumber: '',
        imageUrl: '',
        emergencyContact: '',
        knownAllergies: '',
        specialInstructions: ''
    });

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    // Get upcoming reminders
    const upcomingReminders = vaccinations
        .filter(v => {
            const dueDate = new Date(v.nextDueDate);
            const today = new Date();
            const diffTime = dueDate.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays <= 30 && diffDays >= 0;
        })
        .map(v => ({
            ...v,
            pet: pets.find(p => p.id === v.petId)
        }));

    // Helper to parse "YYYY-MM-DD" local date
    const parseLocalDate = (dateStr: string) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    };

    const handleNextStep = () => {
        // Validation check for each required field in Step 1
        if (!newPetForm.name) {
            alert('Please enter a Name for your pet');
            return;
        }
        if (!newPetForm.species) {
            alert('Please enter a Species (e.g., Dog, Cat)');
            return;
        }
        if (!newPetForm.breed) {
            alert('Please enter a Breed');
            return;
        }
        if (!newPetForm.dateOfBirth) {
            alert('Please select a Birth Date');
            return;
        }
        if (!newPetForm.weight) {
            alert('Please enter a Weight');
            return;
        }
        if (!newPetForm.gender) {
            alert('Please select a Gender (Male or Female)');
            return;
        }

        // Validate weight is a positive number
        const weight = parseFloat(newPetForm.weight);
        if (isNaN(weight) || weight <= 0) {
            alert('Weight must be a positive number');
            return;
        }
        if (weight > 500) {
            alert('Weight seems unusually high (over 500 kg). Please verify the value.');
            return;
        }

        // Validate date of birth is not in the future using local midnight
        const selectedDate = parseLocalDate(newPetForm.dateOfBirth);
        const todayAtMidnight = new Date();
        todayAtMidnight.setHours(0, 0, 0, 0);

        if (selectedDate > todayAtMidnight) {
            alert('Birth date cannot be in the future');
            return;
        }

        setFormStep(2);
    };

    const handleAddPet = async () => {
        // Final sanity check (all Step 1 fields + Step 2 defaults)
        if (!newPetForm.name || !newPetForm.species || !newPetForm.breed || !newPetForm.dateOfBirth || !newPetForm.weight || !newPetForm.gender) {
            setFormStep(1);
            alert('Please complete all required fields on the first page');
            return;
        }

        const dateOfBirth = new Date(newPetForm.dateOfBirth);
        const age = new Date().getFullYear() - dateOfBirth.getFullYear();
        const generatedChipNumber = `CH${Math.random().toString().slice(2, 11)}`;

        const petData = {
            name: newPetForm.name,
            species: newPetForm.species,
            breed: newPetForm.breed,
            dateOfBirth: newPetForm.dateOfBirth,
            age: age,
            gender: newPetForm.gender as 'MALE' | 'FEMALE',
            bloodType: newPetForm.bloodType || undefined,
            weight: parseFloat(newPetForm.weight),
            chipNumber: generatedChipNumber,
            imageUrl: imagePreview || newPetForm.imageUrl || '/placeholder-dog.svg',
            status: 'healthy',
            ownerId: (user?.id || 1).toString(),
            emergencyContact: newPetForm.emergencyContact || undefined,
            allergies: newPetForm.knownAllergies || undefined,
            emergencyNotes: newPetForm.specialInstructions || undefined
        };

        console.log('Creating pet with data:', petData);

        try {
            await addPet(petData);

            // Reset form
            setShowAddPetDialog(false);
            setFormStep(1);
            setNewPetForm({
                name: '',
                species: '',
                breed: '',
                dateOfBirth: '',
                gender: '' as 'MALE' | 'FEMALE' | '',
                bloodType: '',
                weight: '',
                chipNumber: '',
                imageUrl: '',
                emergencyContact: '',
                knownAllergies: '',
                specialInstructions: ''
            });
            setImageFile(null);
            setImagePreview('');
            setAiSuggestions(null);
        } catch (error) {
            console.error('Failed to add pet:', error);
            alert('Failed to add pet. Please try again.');
        }
    };

    // Handle Scanner image upload
    const handleScannerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file');
            return;
        }

        setScannerImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setScannerImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    // Run AI Symptom Scanner Analysis
    const runScannerAnalysis = async () => {
        if (!scannerImageFile) {
            alert('Please upload an image first');
            return;
        }

        setIsScannerAnalyzing(true);
        try {
            // Call the real AI service on port 5000
            const result = await symptomScanApi.diagnose(scannerImageFile);

            // Map result to frontend advice & severity
            const diseaseLookup: Record<string, { severity: string, advice: string }> = {
                'Mange (Sarcoptic)': { severity: 'Moderate', advice: 'Isolate pet and consult vet for anti-parasitic treatment.' },
                'Ringworm': { severity: 'Mild', advice: 'Antifungal creams and regular bathing with medicated shampoo.' },
                'Allergic Dermatitis': { severity: 'Mild', advice: 'Identify and remove allergen. Consult vet for antihistamines.' },
                'Hot Spots (Pyotraumatic Dermatitis)': { severity: 'Moderate', advice: 'Clip hair around area and use antiseptic spray. Prevent licking.' },
                'Flea Allergy Dermatitis': { severity: 'Mild', advice: 'Strict flea control for all pets in the household.' }
            };

            const lookup = diseaseLookup[result.diseaseName] || {
                severity: result.probability > 0.7 ? 'Moderate' : 'Mild',
                advice: 'Consult a veterinarian for a professional diagnosis and treatment plan.'
            };

            setScannerResults({
                diseaseName: result.diseaseName,
                probability: result.probability,
                severity: lookup.severity,
                precautionaryAdvice: lookup.advice
            });
        } catch (error) {
            console.error('AI Diagnosis failed:', error);
            alert('AI Analysis failed. Make sure the AI service is running on port 5000.');
        } finally {
            setIsScannerAnalyzing(false);
        }
    };

    // Save Scan to Database
    const saveScanResult = async () => {
        if (!selectedPetForScan || !scannerResults) {
            alert('Please select a pet and run analysis first');
            return;
        }

        try {
            await symptomScanApi.create({
                petId: Number(selectedPetForScan),
                imageUrl: scannerImagePreview,
                diseaseName: scannerResults.diseaseName,
                probability: scannerResults.probability,
                severity: scannerResults.severity,
                precautionaryAdvice: scannerResults.precautionaryAdvice
            });
            alert('Scan record saved successfully!');
            loadScanHistory(selectedPetForScan);
            setScannerResults(null);
            setScannerImagePreview('');
            setScannerImageFile(null);
        } catch (error) {
            console.error('Failed to save scan:', error);
            alert('Failed to save scan record');
        }
    };

    // Delete Scan Record
    const deleteScanRecord = async (id: number) => {
        if (!confirm('Are you sure you want to delete this scan record?')) return;
        try {
            await symptomScanApi.delete(id);
            setScanHistory(prev => prev.filter(s => s.id !== id));
        } catch (error) {
            console.error('Failed to delete scan:', error);
        }
    };

    // Update Severity
    const updateScanSeverity = async (id: number, newSeverity: string) => {
        try {
            await symptomScanApi.updateSeverity(id, newSeverity);
            setScanHistory(prev => prev.map(s => s.id === id ? { ...s, severity: newSeverity } : s));
        } catch (error) {
            console.error('Failed to update severity:', error);
        }
    };

    // Handle image upload and AI analysis for new pet
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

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

        setImageFile(file);

        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);

        // Run AI breed classification
        setIsAnalyzing(true);

        try {
            console.log('Calling breed classification AI...');
            const result = await symptomScanApi.predictBreed(file);
            console.log('AI Breed Prediction Result:', result);

            // Auto-fill form with AI predictions
            setNewPetForm(prev => ({
                ...prev,
                species: result.species || prev.species,
                breed: result.breed || prev.breed,
                emergencyContact: prev.emergencyContact || '',
                knownAllergies: prev.knownAllergies || '',
                specialInstructions: prev.specialInstructions || ''
            }));

            setAiSuggestions({
                species: result.species,
                breed: result.breed,
                confidence: result.confidence,
                top3Predictions: result.top3Predictions
            });

        } catch (error) {
            console.error('AI breed prediction failed:', error);
            // Fallback to mock predictions if AI service is not available
            const predictions = simulateAIPrediction();
            setAiSuggestions(predictions);

            setNewPetForm(prev => ({
                ...prev,
                species: predictions.species || prev.species,
                breed: predictions.breed || prev.breed,
                emergencyContact: prev.emergencyContact || '',
                knownAllergies: prev.knownAllergies || '',
                specialInstructions: prev.specialInstructions || ''
            }));
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Simulate AI prediction (mock function) - fallback only
    const simulateAIPrediction = () => {
        const dogBreeds = ['Golden Retriever', 'Labrador Retriever', 'German Shepherd', 'Beagle', 'Bulldog', 'Poodle'];
        const catBreeds = ['Persian', 'Siamese', 'Maine Coon', 'British Shorthair', 'Ragdoll', 'Bengal'];

        // Randomly decide if it's a dog or cat (70% dog, 30% cat)
        const isDog = Math.random() > 0.3;
        const breeds = isDog ? dogBreeds : catBreeds;
        const randomBreed = breeds[Math.floor(Math.random() * breeds.length)];

        return {
            species: isDog ? 'Dog' : 'Cat',
            breed: randomBreed,
            confidence: 0.75 + Math.random() * 0.2 // Random confidence between 75-95%
        };
    };

    // Reset form when dialog opens
    const handleDialogOpen = (open: boolean) => {
        setShowAddPetDialog(open);
        if (!open) {
            // Reset everything when closing
            setNewPetForm({
                name: '',
                species: '',
                breed: '',
                dateOfBirth: '',
                gender: '' as 'MALE' | 'FEMALE' | '',
                bloodType: '',
                weight: '',
                chipNumber: '',
                imageUrl: '',
                emergencyContact: '',
                knownAllergies: '',
                specialInstructions: ''
            });
            setImageFile(null);
            setImagePreview('');
            setAiSuggestions(null);
        }
    };

    // Show loading while checking auth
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
                    <nav className="flex items-center gap-4">
                        {user?.role === 'admin' && (
                            <Link to="/admin/dashboard">
                                <Button variant="ghost" className="text-violet-600 font-bold border border-violet-200 bg-violet-50 hover:bg-violet-100">
                                    <ShieldCheck className="size-4 mr-2" />
                                    Admin Dashboard
                                </Button>
                            </Link>
                        )}
                        <Link to="/">
                            <Button variant="ghost">Home</Button>
                        </Link>
                        <Link to="/owner/community">
                            <Button variant="ghost">Community</Button>
                        </Link>
                        <Link to="/owner/ai-chat">
                            <Button variant="ghost">
                                <Bot className="size-4 mr-2" />
                                AI Assistant
                            </Button>
                        </Link>
                        <NotificationCenter />
                        <Button variant="ghost" size="icon">
                            <Settings className="size-5" />
                        </Button>
                        {/* User profile badge */}
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-bold border ${user?.role === 'admin' ? 'bg-violet-100 border-violet-300 text-violet-700' : 'bg-primary/10 border-primary/20 text-primary'}`}>
                            {user?.role === 'admin' ? (
                                <>
                                    <ShieldCheck className="size-4" />
                                    ADMIN
                                </>
                            ) : (
                                <>
                                    <User className="size-4" />
                                    {user?.name}
                                </>
                            )}
                        </div>
                        <Button variant="outline" onClick={handleLogout}>
                            <LogOut className="size-4 mr-2" />
                            Logout
                        </Button>
                    </nav>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Welcome Section */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold mb-2">Welcome back, {user?.name}!</h1>
                    <p className="text-muted-foreground">Here's what's happening with your pets today</p>
                </div>

                {/* My Pets Section */}
                <section className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-bold">My Pets</h2>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {pets.map(pet => (
                            <Link key={pet.id} to={`/owner/pet/${pet.id}`}>
                                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                                    <CardHeader className="pb-3">
                                        <div className="relative aspect-square rounded-lg overflow-hidden mb-3">
                                            <img
                                                src={pet.imageUrl}
                                                alt={pet.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <CardTitle className="text-xl">{pet.name}</CardTitle>
                                                <CardDescription>{pet.breed}</CardDescription>
                                            </div>
                                            {pet.status === 'healthy' && (
                                                <Badge className="bg-green-500 hover:bg-green-600 flex items-center gap-1">
                                                    <CheckCircle2 className="size-3" />
                                                    Healthy
                                                </Badge>
                                            )}
                                            {pet.status === 'vaccine-due' && (
                                                <Badge variant="secondary" className="bg-orange-500 text-white hover:bg-orange-600 flex items-center gap-1">
                                                    <AlertCircle className="size-3" />
                                                    Vaccine Due
                                                </Badge>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-1 text-sm text-muted-foreground">
                                            <div className="flex justify-between">
                                                <span>Age:</span>
                                                <span className="font-medium text-foreground">{pet.age} years</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Weight:</span>
                                                <span className="font-medium text-foreground">{pet.weight} kg</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}

                        {/* Add Pet Card */}
                        <Card
                            className="border-2 border-dashed hover:border-primary hover:bg-primary/5 transition-all cursor-pointer flex items-center justify-center min-h-[300px]"
                            onClick={() => setShowAddPetDialog(true)}
                        >
                            <CardContent className="flex flex-col items-center justify-center py-8">
                                <div className="size-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                                    <Plus className="size-8 text-primary" />
                                </div>
                                <h3 className="font-semibold text-lg">Add New Pet</h3>
                                <p className="text-sm text-muted-foreground text-center mt-2">
                                    Create a health profile for your pet
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                {/* Upcoming Reminders */}
                <section>
                    <h2 className="text-2xl font-bold mb-4">Upcoming Reminders</h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        {upcomingReminders.length > 0 ? (
                            upcomingReminders.map(reminder => {
                                const dueDate = new Date(reminder.nextDueDate);
                                const today = new Date();
                                const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

                                return (
                                    <Card key={reminder.id}>
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <Calendar className="size-5 text-primary" />
                                                    <div>
                                                        <CardTitle className="text-lg">{reminder.vaccineName}</CardTitle>
                                                        <CardDescription>
                                                            {reminder.pet?.name} â€¢ Due in {diffDays} day{diffDays !== 1 ? 's' : ''}
                                                        </CardDescription>
                                                    </div>
                                                </div>
                                                <Badge variant="outline">{dueDate.toLocaleDateString()}</Badge>
                                            </div>
                                        </CardHeader>
                                    </Card>
                                );
                            })
                        ) : (
                            <Card className="md:col-span-2">
                                <CardContent className="py-8 text-center text-muted-foreground">
                                    <PawPrint className="size-12 mx-auto mb-2 opacity-50" />
                                    <p>No upcoming reminders. All vaccinations are up to date!</p>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </section>

                {/* Quick Actions */}
                <section className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <motion.div
                        whileHover={{ scale: 1.02, translateY: -5 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <div className="h-full">
                            <DiseaseScanner 
                                pets={pets.map(p => ({ id: Number(p.id), name: p.name }))} 
                                onScanSaved={() => {
                                    if (selectedPetForScan) {
                                        loadScanHistory(selectedPetForScan);
                                    }
                                }}
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        whileHover={{ scale: 1.02, translateY: -5 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                    >
                        <Link to="/owner/ai-chat" className="block h-full">
                            <Card className="hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20 relative overflow-hidden group h-full">
                                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <Bot className="size-12 text-accent -rotate-12" />
                                </div>
                                <CardHeader>
                                    <div className="flex items-center gap-4">
                                        <div className="size-14 bg-accent text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
                                            <Bot className="size-7" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-lg">AI Health Chat</CardTitle>
                                            <CardDescription className="font-medium text-accent/70">Instant vet-approved advice</CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                            </Card>
                        </Link>
                    </motion.div>

                    <motion.div
                        whileHover={{ scale: 1.02, translateY: -5 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                    >
                        <Card className="hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 relative overflow-hidden group h-full">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Calendar className="size-12 text-primary rotate-12" />
                            </div>
                            <CardHeader>
                                <div className="flex items-center gap-4">
                                    <div className="size-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:-rotate-6 transition-transform">
                                        <Calendar className="size-7" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">Schedule Checkup</CardTitle>
                                        <CardDescription className="font-medium text-primary/70">Book expert care</CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                        </Card>
                    </motion.div>

                    <motion.div
                        whileHover={{ scale: 1.02, translateY: -5 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.3 }}
                    >
                        <Link to="/owner/community" className="block h-full">
                            <Card className="hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20 relative overflow-hidden group h-full">
                                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <Heart className="size-12 text-accent rotate-12" />
                                </div>
                                <CardHeader>
                                    <div className="flex items-center gap-4">
                                        <div className="size-14 bg-accent text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                            <Heart className="size-7" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-lg">Community</CardTitle>
                                            <CardDescription className="font-medium text-accent/70">Join fellow pet parents</CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                            </Card>
                        </Link>
                    </motion.div>
                </section>

                {/* AI Symptom Scan History */}
                <section className="mt-8">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            <Activity className="size-6 text-primary" />
                            AI Skin Scan History
                        </h2>
                        <div className="flex items-center gap-2">
                            <Label htmlFor="petFilter" className="text-sm">Filter by Pet:</Label>
                            <select
                                id="petFilter"
                                className="text-sm border rounded p-1"
                                value={selectedPetForScan}
                                onChange={(e) => {
                                    setSelectedPetForScan(e.target.value);
                                    loadScanHistory(e.target.value);
                                }}
                            >
                                <option value="">Select a pet</option>
                                {pets.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {selectedPetForScan ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <AnimatePresence>
                                {isLoadingHistory ? (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="col-span-full py-12 text-center"
                                    >
                                        <Loader2 className="size-12 animate-spin mx-auto text-primary opacity-50" />
                                        <p className="mt-4 text-muted-foreground font-medium">Retrieving scan history...</p>
                                    </motion.div>
                                ) : scanHistory.length > 0 ? (
                                    scanHistory.map((scan, index) => (
                                        <motion.div
                                            key={scan.id}
                                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                            layout
                                        >
                                            <Card className="hover:shadow-xl transition-all border-l-4 border-l-primary group">
                                                <CardHeader className="pb-2">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <CardTitle className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">{scan.diseaseName}</CardTitle>
                                                            <CardDescription className="flex items-center gap-1 mt-1">
                                                                <Calendar className="size-3" />
                                                                {new Date(scan.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                            </CardDescription>
                                                        </div>
                                                        <Badge
                                                            variant={scan.probability > 0.8 ? "destructive" : "secondary"}
                                                            className="px-2 py-1"
                                                        >
                                                            {(scan.probability * 100).toFixed(0)}% Match
                                                        </Badge>
                                                    </div>
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                    <div className="relative aspect-video rounded-xl overflow-hidden bg-muted shadow-inner group">
                                                        <img src={scan.imageUrl} alt="Scan" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                                                            <span className="text-white text-xs font-medium">View original image</span>
                                                        </div>
                                                    </div>
                                                    <div className="bg-primary/5 p-3 rounded-lg border border-primary/10">
                                                        <div className="flex items-center gap-2 mb-1 text-primary font-bold text-xs uppercase tracking-wider">
                                                            <ShieldCheck className="size-3" /> Recommended Action
                                                        </div>
                                                        <p className="text-sm text-foreground/80 leading-relaxed italic line-clamp-2">
                                                            "{scan.precautionaryAdvice}"
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center justify-between pt-2 border-t">
                                                        <Badge className={
                                                            scan.severity === 'Severe' ? 'bg-red-500 hover:bg-red-600' :
                                                                scan.severity === 'Moderate' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-500 hover:bg-blue-600'
                                                        }>
                                                            {scan.severity}
                                                        </Badge>
                                                        <div className="flex gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                                                                onClick={() => {
                                                                    const newSev = scan.severity === 'Mild' ? 'Moderate' : scan.severity === 'Moderate' ? 'Severe' : 'Mild';
                                                                    updateScanSeverity(scan.id, newSev);
                                                                }}
                                                            >
                                                                <Edit3 className="size-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                                                onClick={() => deleteScanRecord(scan.id)}
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </motion.div>
                                    ))
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="col-span-full py-16 text-center border-2 border-dashed rounded-2xl bg-muted/20"
                                    >
                                        <div className="bg-muted size-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Camera className="size-8 text-muted-foreground opacity-40" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-foreground">No scans yet</h3>
                                        <p className="text-muted-foreground mt-1 max-w-xs mx-auto">Start your first skin screening to see results here.</p>
                                        <Button
                                            variant="outline"
                                            className="mt-6 border-primary text-primary hover:bg-primary/5"
                                            onClick={() => setShowScannerDialog(true)}
                                        >
                                            New Skin Screening
                                        </Button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <Card className="bg-muted/30 border-dashed">
                            <CardContent className="py-8 text-center text-muted-foreground">
                                <Bot className="size-12 mx-auto mb-2 opacity-50" />
                                <p>Select a pet to view their AI Skin Scan history</p>
                            </CardContent>
                        </Card>
                    )}
                </section>
            </main>

            {/* Add Pet Dialog */}
            <Dialog open={showAddPetDialog} onOpenChange={handleDialogOpen}>
                <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Bot className="size-5 text-accent" />
                            Add New Pet with AI
                        </DialogTitle>
                        <DialogDescription>
                            Upload a photo and let AI predict your pet's details
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4">
                        {/* Animated Progress Bar */}
                        <div className="mb-6 px-1">
                            <div className="flex justify-between items-center mb-2">
                                <span className={`text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${formStep === 1 ? 'text-primary' : 'text-muted-foreground'}`}>Step 1: Basics</span>
                                <span className={`text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${formStep === 2 ? 'text-primary' : 'text-muted-foreground'}`}>Step 2: Additional</span>
                            </div>
                            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                <motion.div 
                                    className="h-full bg-primary"
                                    initial={{ width: "50%" }}
                                    animate={{ width: formStep === 1 ? "50%" : "100%" }}
                                    transition={{ duration: 0.5, ease: "anticipate" }}
                                />
                            </div>
                        </div>

                        <AnimatePresence mode="wait">
                            {formStep === 1 ? (
                                <motion.div
                                    key="step1"
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    {/* Image Upload Section */}
                                    <div className="space-y-3">
                                        <Label className="text-base font-semibold flex items-center gap-2">
                                            <Camera className="size-4 text-primary" />
                                            Pet Photo
                                        </Label>
                                        <div className="border-2 border-dashed border-muted rounded-xl p-4 hover:border-primary transition-all bg-muted/10 group">
                                            <div className="flex flex-col items-center gap-3">
                                                {imagePreview ? (
                                                    <div className="relative group/preview">
                                                        <img
                                                            src={imagePreview}
                                                            alt="Pet preview"
                                                            className="w-40 h-40 object-cover rounded-lg shadow-md transition-transform group-hover/preview:scale-[1.02]"
                                                        />
                                                        {isAnalyzing && (
                                                            <div className="absolute inset-0 bg-black/60 rounded-lg flex items-center justify-center backdrop-blur-[2px]">
                                                                <div className="text-white text-center">
                                                                    <Bot className="size-8 animate-pulse mx-auto mb-2 text-primary" />
                                                                    <p className="text-xs font-medium">Scanning...</p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4">
                                                        <div className="bg-primary/10 p-3 rounded-full mb-2 mx-auto w-fit">
                                                            <Plus className="size-6 text-primary" />
                                                        </div>
                                                        <p className="text-sm text-muted-foreground">Select a photo for AI prediction</p>
                                                    </div>
                                                )}
                                                <Input
                                                    id="imageFile"
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleImageUpload}
                                                    className="cursor-pointer file:bg-primary file:text-white file:border-0 file:rounded-md file:px-3 file:py-1 file:mr-4 file:hover:bg-primary/90"
                                                />
                                            </div>
                                        </div>

                                        {aiSuggestions && !isAnalyzing && (
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                            >
                                                <Card className="border-accent/40 bg-accent/5 overflow-hidden border-l-4 shadow-sm">
                                                    <CardContent className="p-3">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <Sparkles className="size-4 text-accent animate-pulse" />
                                                            <span className="text-sm font-bold text-accent italic">AI Insight Results</span>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                                            <div className="bg-white/50 p-2 rounded-md">
                                                                <p className="text-[10px] uppercase text-muted-foreground font-bold leading-tight">Species</p>
                                                                <p className="font-semibold text-primary">{aiSuggestions.species}</p>
                                                            </div>
                                                            <div className="bg-white/50 p-2 rounded-md">
                                                                <p className="text-[10px] uppercase text-muted-foreground font-bold leading-tight">Breed</p>
                                                                <p className="font-semibold text-primary truncate">{aiSuggestions.breed}</p>
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            </motion.div>
                                        )}
                                    </div>

                                    <div className="grid gap-4 bg-muted/5 p-4 rounded-xl border border-muted/20">
                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="name" className="text-right font-medium">Name *</Label>
                                            <Input
                                                id="name"
                                                value={newPetForm.name}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, name: e.target.value })}
                                                placeholder="e.g., Bella"
                                                className="col-span-3 h-10 shadow-sm"
                                            />
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="species" className="text-right font-medium">Species *</Label>
                                            <div className="col-span-3 relative">
                                                <Input
                                                    id="species"
                                                    value={newPetForm.species}
                                                    onChange={(e) => setNewPetForm({ ...newPetForm, species: e.target.value })}
                                                    placeholder="e.g., Dog"
                                                    className={`h-10 ${aiSuggestions ? 'border-accent/40 focus-visible:ring-accent' : 'shadow-sm'}`}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="breed" className="text-right font-medium">Breed *</Label>
                                            <div className="col-span-3 relative">
                                                <Input
                                                    id="breed"
                                                    value={newPetForm.breed}
                                                    onChange={(e) => setNewPetForm({ ...newPetForm, breed: e.target.value })}
                                                    placeholder="e.g., Russian Blue"
                                                    className={`h-10 ${aiSuggestions ? 'border-accent/40 focus-visible:ring-accent' : 'shadow-sm'}`}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="dateOfBirth" className="text-right font-medium">Birth Date *</Label>
                                            <Input
                                                id="dateOfBirth"
                                                type="date"
                                                value={newPetForm.dateOfBirth}
                                                max={new Date().toISOString().split('T')[0]}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, dateOfBirth: e.target.value })}
                                                className="col-span-3 h-10 shadow-sm"
                                            />
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="gender" className="text-right font-medium">Gender *</Label>
                                            <select
                                                id="gender"
                                                value={newPetForm.gender}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, gender: e.target.value as 'MALE' | 'FEMALE' | '' })}
                                                className="col-span-3 w-full border rounded-md px-3 h-10 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm"
                                            >
                                                <option value="">Select gender...</option>
                                                <option value="MALE">Male</option>
                                                <option value="FEMALE">Female</option>
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="weight" className="text-right font-medium">Weight *</Label>
                                            <div className="col-span-3 relative">
                                                <Input
                                                    id="weight"
                                                    type="number"
                                                    step="0.1"
                                                    value={newPetForm.weight}
                                                    onChange={(e) => setNewPetForm({ ...newPetForm, weight: e.target.value })}
                                                    placeholder="Weight in kg"
                                                    className="h-10 pr-10 shadow-sm"
                                                />
                                                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                                                    <span className="text-xs text-muted-foreground font-medium">kg</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="step2"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    transition={{ duration: 0.3, ease: "easeOut" }}
                                    className="space-y-6"
                                >
                                    <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/20 p-2 rounded-lg">
                                                <ShieldCheck className="size-5 text-primary" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-sm text-primary">Advanced Health Details</h4>
                                                <p className="text-xs text-muted-foreground">Optional information to help us provide better care.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="emergencyContact" className="font-semibold text-sm">Emergency Contact</Label>
                                            <Input
                                                id="emergencyContact"
                                                value={newPetForm.emergencyContact}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, emergencyContact: e.target.value })}
                                                placeholder="Name & Emergency Contact Number"
                                                className="h-11 bg-muted/10 border-muted-foreground/10 rounded-xl"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="knownAllergies" className="font-semibold text-sm">Known Allergies</Label>
                                            <Textarea
                                                id="knownAllergies"
                                                value={newPetForm.knownAllergies}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, knownAllergies: e.target.value })}
                                                placeholder="List any known food or medicine allergies..."
                                                className="min-h-[90px] bg-muted/10 border-muted-foreground/10 rounded-xl resize-none shadow-inner"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="specialInstructions" className="font-semibold text-sm">Health Notes / Instructions</Label>
                                            <Textarea
                                                id="specialInstructions"
                                                value={newPetForm.specialInstructions}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, specialInstructions: e.target.value })}
                                                placeholder="Any special diet, medical notes, or behavior instructions?"
                                                className="min-h-[90px] bg-muted/10 border-muted-foreground/10 rounded-xl resize-none shadow-inner"
                                            />
                                        </div>

                                        <div className="grid grid-cols-4 items-center gap-4">
                                            <Label htmlFor="bloodType" className="text-right font-medium text-xs">Blood Type</Label>
                                            <Input
                                                id="bloodType"
                                                value={newPetForm.bloodType}
                                                onChange={(e) => setNewPetForm({ ...newPetForm, bloodType: e.target.value })}
                                                placeholder="Optional"
                                                className="col-span-3 h-10 border-muted-foreground/20 rounded-lg"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <DialogFooter className="flex-row gap-3 sm:justify-between border-t border-muted pt-6 mt-2">
                        {formStep === 2 ? (
                            <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => setFormStep(1)} 
                                className="flex-1 h-12 rounded-xl font-bold border-2 hover:bg-muted/50"
                            >
                                <ArrowLeft className="size-4 mr-2" />
                                Basic Details
                            </Button>
                        ) : (
                            <Button 
                                type="button" 
                                variant="ghost" 
                                onClick={() => handleDialogOpen(false)}
                                className="px-6 text-muted-foreground hover:text-foreground"
                            >
                                Cancel
                            </Button>
                        )}
                        
                        {formStep === 1 ? (
                            <Button 
                                type="button"
                                onClick={handleNextStep} 
                                className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold shadow-lg shadow-primary/20 transition-all active:scale-95"
                            >
                                Next: Extra Info
                                <ArrowRight className="size-4 ml-2" />
                            </Button>
                        ) : (
                            <Button 
                                type="button"
                                onClick={handleAddPet} 
                                className="flex-1 h-12 rounded-xl bg-accent hover:bg-accent/90 text-white font-bold shadow-lg shadow-accent/20 transition-all active:scale-95"
                            >
                                Create Profile
                                <CheckCircle2 className="size-4 ml-2" />
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* AI Symptom Scanner Dialog */}
            <Dialog open={showScannerDialog} onOpenChange={(open) => {
                setShowScannerDialog(open);
                if (!open) {
                    setScannerImageFile(null);
                    setScannerImagePreview('');
                    setScannerResults(null);
                }
            }}>
                <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-2xl">
                            <Bot className="size-6 text-primary" />
                            AI Skin Symptom Scanner
                        </DialogTitle>
                        <DialogDescription>
                            Identify common pet skin diseases using image recognition
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid md:grid-cols-2 gap-6 py-4">
                        {/* Upload Side */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-base font-semibold">1. Select Pet</Label>
                                <select
                                    className="w-full border rounded-md p-2"
                                    value={selectedPetForScan}
                                    onChange={(e) => setSelectedPetForScan(e.target.value)}
                                >
                                    <option value="">Choose a pet...</option>
                                    {pets.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-base font-semibold">2. Upload Photo</Label>
                                <div
                                    className="border-3 border-dashed rounded-2xl p-4 text-center hover:border-primary hover:bg-primary/5 transition-all bg-muted/30 relative overflow-hidden group cursor-pointer"
                                    onClick={() => !isScannerAnalyzing && scannerInputRef.current?.click()}
                                >
                                    {scannerImagePreview ? (
                                        <div className="relative aspect-square rounded-xl overflow-hidden shadow-md">
                                            <img src={scannerImagePreview} alt="Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />

                                            <AnimatePresence>
                                                {isScannerAnalyzing && (
                                                    <motion.div
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-6"
                                                    >
                                                        <div className="relative">
                                                            <Loader2 className="size-16 animate-spin-slow text-primary drop-shadow-[0_0_10px_rgba(var(--primary),0.8)]" />
                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                                <Bot className="size-6 text-white" />
                                                            </div>
                                                        </div>
                                                        <p className="mt-6 text-lg font-bold tracking-tight animate-pulse text-center">AI analyzing patterns...</p>
                                                        <p className="text-xs text-white/70 mt-2 text-center max-w-[180px]">Comparing with thousands of dermatological symptoms</p>

                                                        {/* Scanning Beam Animation */}
                                                        <motion.div
                                                            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/80 to-transparent shadow-[0_0_15px_rgba(var(--primary),1)]"
                                                            animate={{
                                                                top: ["0%", "100%", "0%"]
                                                            }}
                                                            transition={{
                                                                duration: 2.5,
                                                                repeat: Infinity,
                                                                ease: "linear"
                                                            }}
                                                        />
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ) : (
                                        <div className="py-12 px-4 group-hover:translate-y-[-5px] transition-transform">
                                            <div className="size-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-inner">
                                                <Camera className="size-8 text-primary" />
                                            </div>
                                            <h4 className="text-lg font-bold text-foreground">Click to upload</h4>
                                            <p className="text-sm text-muted-foreground mt-1 px-4">Ensure the skin area is clear and well-lit for best results</p>
                                        </div>
                                    )}
                                    <input
                                        ref={scannerInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleScannerImageUpload}
                                        disabled={isScannerAnalyzing}
                                        className="hidden"
                                    />
                                </div>
                            </div>

                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                <Button
                                    className="w-full h-14 text-lg font-bold rounded-xl shadow-lg bg-primary hover:bg-primary/90 group"
                                    onClick={runScannerAnalysis}
                                    disabled={!scannerImagePreview || isScannerAnalyzing || !selectedPetForScan}
                                >
                                    {isScannerAnalyzing ? (
                                        <Loader2 className="size-6 animate-spin mr-2" />
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Sparkles className="size-6 group-hover:text-yellow-400 transition-colors" />
                                            Start AI Diagnosis
                                        </div>
                                    )}
                                </Button>
                            </motion.div>
                        </div>

                        {/* Result Side */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">3. Diagnosis Reports</Label>
                            <AnimatePresence mode="wait">
                                {scannerResults ? (
                                    <motion.div
                                        key="results"
                                        initial={{ opacity: 0, x: 30 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -30 }}
                                        className="space-y-4"
                                    >
                                        <Card className="bg-gradient-to-br from-primary/5 to-white border-primary/30 shadow-lg relative overflow-hidden">
                                            <div className="absolute top-0 right-0 p-4">
                                                <Badge className="bg-primary/20 text-primary border-primary/30 h-10 px-4 text-lg font-black rounded-full">
                                                    {(scannerResults.probability * 100).toFixed(0)}%
                                                </Badge>
                                            </div>
                                            <CardHeader className="pb-2">
                                                <div className="flex items-center gap-2 text-primary font-black uppercase text-xs tracking-[0.2em] mb-1">
                                                    <ShieldCheck className="size-3" /> Preliminary Match
                                                </div>
                                                <CardTitle className="text-3xl font-black text-foreground drop-shadow-sm">{scannerResults.diseaseName}</CardTitle>
                                                <div className="flex gap-2 items-center mt-2">
                                                    <Badge className={
                                                        scannerResults.severity === 'Severe' ? 'bg-red-500' :
                                                            scannerResults.severity === 'Moderate' ? 'bg-orange-500' : 'bg-blue-500'
                                                    }>
                                                        {scannerResults.severity} Severity
                                                    </Badge>
                                                    <div className="flex gap-1 h-2 w-24 bg-muted rounded-full overflow-hidden ml-2 shadow-inner">
                                                        <motion.div
                                                            className={`h-full ${scannerResults.severity === 'Severe' ? 'bg-red-500' :
                                                                scannerResults.severity === 'Moderate' ? 'bg-orange-500' : 'bg-blue-500'
                                                                }`}
                                                            initial={{ width: 0 }}
                                                            animate={{ width: scannerResults.severity === 'Severe' ? '90%' : scannerResults.severity === 'Moderate' ? '50%' : '25%' }}
                                                            transition={{ delay: 0.5, duration: 1 }}
                                                        />
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent className="space-y-5">
                                                <div className="p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-primary/10 shadow-sm">
                                                    <p className="font-bold text-primary mb-2 flex items-center gap-2">
                                                        <Bot className="size-5" /> Precautionary Care Plan:
                                                    </p>
                                                    <p className="text-foreground/90 leading-relaxed font-medium">"{scannerResults.precautionaryAdvice}"</p>
                                                </div>

                                                <div className="flex items-start gap-4 p-4 border border-orange-200 bg-orange-50/50 rounded-2xl">
                                                    <div className="size-10 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center shrink-0 border border-orange-200">
                                                        <AlertCircle className="size-6" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-orange-800">Veterinary Disclaimer</p>
                                                        <p className="text-xs text-orange-700 leading-tight mt-1 opacity-80">This screening is powered by AI and should not replace a professional clinical diagnosis. Consult your vet immediately for confirmation.</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>

                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.8 }}
                                        >
                                            <Button
                                                variant="default"
                                                className="w-full h-14 bg-green-600 hover:bg-green-700 shadow-xl shadow-green-200 text-lg font-black rounded-xl"
                                                onClick={saveScanResult}
                                            >
                                                <ShieldCheck className="size-5 mr-3" />
                                                Finalize & Save Report
                                            </Button>
                                        </motion.div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="empty"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="h-[400px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-muted-foreground bg-muted/10 border-muted/50 p-12 text-center"
                                    >
                                        <motion.div
                                            animate={{
                                                rotate: [0, 5, -5, 0],
                                                scale: [1, 1.05, 1]
                                            }}
                                            transition={{ duration: 4, repeat: Infinity }}
                                        >
                                            <Bot className="size-24 opacity-10 mb-6 drop-shadow-sm" />
                                        </motion.div>
                                        <h4 className="text-lg font-bold text-foreground mb-2">Ready for Diagnosis</h4>
                                        <p className="text-sm opacity-60 leading-relaxed">Select a pet and upload an image to generate your first AI skin screening report.</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    <DialogFooter className="border-t pt-4">
                        <Button variant="outline" onClick={() => setShowScannerDialog(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
