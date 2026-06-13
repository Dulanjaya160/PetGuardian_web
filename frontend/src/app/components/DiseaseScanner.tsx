import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Bot, Loader2, Sparkles, AlertCircle, ShieldCheck, AlertTriangle, Navigation, Phone, Clock, Activity } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { symptomScanApi } from '../services/api';
import { useNavigate } from 'react-router';

interface Pet {
    id: number;
    name: string;
}

interface ScanResult {
    diseaseName: string;
    probability: number;
    isEmergency: boolean;
    severity: string;
    symptoms: string[];
    treatment: string;
    homeCare: string[];
    urgencyMessage: string;
    alternativeDiagnoses: Array<{ disease: string; probability: number }>;
    confidence: string;
}

interface DiseaseScannerProps {
    pets: Pet[];
    onScanSaved?: () => void;
}

export function DiseaseScanner({ pets, onScanSaved }: DiseaseScannerProps) {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [selectedPet, setSelectedPet] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState<ScanResult | null>(null);
    const [showEmergencyAlert, setShowEmergencyAlert] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            alert('Please upload a valid image file (JPG, PNG, or WebP)');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Image must be less than 5MB');
            return;
        }

        setImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };

    const runAnalysis = async () => {
        if (!imageFile || !selectedPet) {
            alert('Please select a pet and upload an image');
            return;
        }

        setIsAnalyzing(true);
        try {
            const result = await symptomScanApi.diagnoseEnhanced(imageFile);
            setResults(result);
            
            if (result.isEmergency) {
                setShowEmergencyAlert(true);
            }
        } catch (error) {
            console.error('AI Diagnosis failed:', error);
            alert('AI Analysis failed. Please ensure the AI service is running.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const saveScan = async () => {
        if (!selectedPet || !results) return;

        try {
            await symptomScanApi.create({
                petId: Number(selectedPet),
                imageUrl: imagePreview,
                diseaseName: results.diseaseName,
                probability: results.probability,
                severity: results.severity,
                precautionaryAdvice: results.treatment,
                isEmergency: results.isEmergency,
                confidenceLevel: results.confidence,
                homeCare: results.homeCare.join('; '),
                urgencyMessage: results.urgencyMessage
            });
            alert('Scan saved successfully!');
            onScanSaved?.();
            resetScanner();
        } catch (error) {
            console.error('Failed to save scan:', error);
            alert('Failed to save scan');
        }
    };

    const navigateToVet = () => {
        navigate('/vet-search');
    };

    const resetScanner = () => {
        setImageFile(null);
        setImagePreview('');
        setResults(null);
        setShowEmergencyAlert(false);
        setSelectedPet('');
    };

    const getSeverityColor = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return 'bg-red-600';
            case 'severe': return 'bg-red-500';
            case 'moderate': return 'bg-orange-500';
            case 'mild': return 'bg-blue-500';
            default: return 'bg-gray-500';
        }
    };

    const getSeverityWidth = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return '95%';
            case 'severe': return '85%';
            case 'moderate': return '60%';
            case 'mild': return '30%';
            default: return '50%';
        }
    };

    return (
        <>
            <Card
                className="hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 relative overflow-hidden group h-full"
                onClick={() => setOpen(true)}
            >
                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Sparkles className="size-12 text-primary rotate-12" />
                </div>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="size-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
                            <Camera className="size-7" />
                        </div>
                        <div>
                            <CardTitle className="text-lg">AI Disease Scanner</CardTitle>
                            <p className="text-sm font-medium text-primary/70">Emergency detection & treatment</p>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Dialog open={open} onOpenChange={(isOpen: boolean) => {
                setOpen(isOpen);
                if (!isOpen) resetScanner();
            }}>
                <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-2xl">
                            <Activity className="size-6 text-primary" />
                            AI Disease Detection System
                        </DialogTitle>
                        <DialogDescription>
                            Advanced AI-powered disease identification with emergency detection
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid md:grid-cols-2 gap-6 py-4">
                        {/* Upload Section */}
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-base font-semibold">1. Select Pet</Label>
                                <select
                                    className="w-full border rounded-md p-2"
                                    value={selectedPet}
                                    onChange={(e) => setSelectedPet(e.target.value)}
                                >
                                    <option value="">Choose a pet...</option>
                                    {pets.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-base font-semibold">2. Upload Disease Image</Label>
                                <div
                                    className="border-3 border-dashed rounded-2xl p-4 text-center hover:border-primary hover:bg-primary/5 transition-all bg-muted/30 relative overflow-hidden group cursor-pointer"
                                    onClick={() => !isAnalyzing && inputRef.current?.click()}
                                >
                                    {imagePreview ? (
                                        <div className="relative aspect-square rounded-xl overflow-hidden shadow-md">
                                            <img src={imagePreview} alt="Preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />

                                            <AnimatePresence>
                                                {isAnalyzing && (
                                                    <motion.div
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        exit={{ opacity: 0 }}
                                                        className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center text-white"
                                                    >
                                                        <div className="relative">
                                                            <Loader2 className="size-16 animate-spin text-primary" />
                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                                <Bot className="size-6 text-white" />
                                                            </div>
                                                        </div>
                                                        <p className="mt-6 text-lg font-bold animate-pulse">Analyzing disease patterns...</p>
                                                        <p className="text-xs text-white/70 mt-2">Checking emergency indicators</p>

                                                        <motion.div
                                                            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent"
                                                            animate={{ top: ["0%", "100%", "0%"] }}
                                                            transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                                                        />
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ) : (
                                        <div className="py-12 px-4">
                                            <div className="size-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Camera className="size-8 text-primary" />
                                            </div>
                                            <h4 className="text-lg font-bold">Click to upload</h4>
                                            <p className="text-sm text-muted-foreground mt-1">Clear photo of affected area</p>
                                        </div>
                                    )}
                                    <input
                                        ref={inputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                        disabled={isAnalyzing}
                                        className="hidden"
                                    />
                                </div>
                            </div>

                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                <Button
                                    className="w-full h-14 text-lg font-bold rounded-xl shadow-lg"
                                    onClick={runAnalysis}
                                    disabled={!imagePreview || isAnalyzing || !selectedPet}
                                >
                                    {isAnalyzing ? (
                                        <Loader2 className="size-6 animate-spin mr-2" />
                                    ) : (
                                        <Sparkles className="size-6 mr-2" />
                                    )}
                                    Start AI Diagnosis
                                </Button>
                            </motion.div>
                        </div>

                        {/* Results Section */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">3. Diagnosis Report</Label>
                            <AnimatePresence mode="wait">
                                {results ? (
                                    <motion.div
                                        key="results"
                                        initial={{ opacity: 0, x: 30 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -30 }}
                                        className="space-y-4"
                                    >
                                        {/* Emergency Alert */}
                                        {results.isEmergency && (
                                            <motion.div
                                                initial={{ scale: 0.9, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="bg-red-50 border-2 border-red-500 rounded-xl p-4 shadow-lg"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <motion.div
                                                        animate={{ scale: [1, 1.2, 1] }}
                                                        transition={{ duration: 1, repeat: Infinity }}
                                                        className="size-12 bg-red-500 rounded-full flex items-center justify-center shrink-0"
                                                    >
                                                        <AlertTriangle className="size-6 text-white" />
                                                    </motion.div>
                                                    <div className="flex-1">
                                                        <h3 className="text-red-900 font-black text-lg">EMERGENCY DETECTED</h3>
                                                        <p className="text-red-800 text-sm font-semibold mt-1">{results.urgencyMessage}</p>
                                                        <Button
                                                            onClick={navigateToVet}
                                                            className="mt-3 w-full bg-red-600 hover:bg-red-700 font-bold"
                                                        >
                                                            <Navigation className="size-4 mr-2" />
                                                            Find Nearest Vet Now
                                                        </Button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}

                                        {/* Disease Card */}
                                        <Card className={`${results.isEmergency ? 'border-red-300' : 'border-primary/30'} shadow-lg`}>
                                            <div className="absolute top-0 right-0 p-4">
                                                <Badge className={`${getSeverityColor(results.severity)} text-white h-10 px-4 text-lg font-black rounded-full`}>
                                                    {(results.probability * 100).toFixed(0)}%
                                                </Badge>
                                            </div>
                                            <CardHeader className="pb-3">
                                                <div className="flex items-center gap-2 text-primary font-black uppercase text-xs tracking-wider mb-1">
                                                    <ShieldCheck className="size-3" /> AI DIAGNOSIS
                                                </div>
                                                <CardTitle className="text-2xl font-black">{results.diseaseName}</CardTitle>
                                                <div className="flex gap-2 items-center mt-2">
                                                    <Badge className={getSeverityColor(results.severity)}>
                                                        {results.severity} Severity
                                                    </Badge>
                                                    <Badge variant="outline" className="capitalize">
                                                        {results.confidence} Confidence
                                                    </Badge>
                                                </div>
                                                <div className="flex gap-1 h-2 w-full bg-muted rounded-full overflow-hidden mt-2">
                                                    <motion.div
                                                        className={getSeverityColor(results.severity)}
                                                        initial={{ width: 0 }}
                                                        animate={{ width: getSeverityWidth(results.severity) }}
                                                        transition={{ delay: 0.3, duration: 1 }}
                                                    />
                                                </div>
                                            </CardHeader>
                                            <CardContent className="space-y-4">
                                                {/* Symptoms */}
                                                {results.symptoms.length > 0 && (
                                                    <div className="p-3 bg-blue-50 rounded-lg">
                                                        <p className="font-bold text-blue-900 text-sm mb-2">Common Symptoms:</p>
                                                        <ul className="space-y-1">
                                                            {results.symptoms.map((symptom, idx) => (
                                                                <li key={idx} className="text-xs text-blue-800 flex items-start gap-2">
                                                                    <span className="text-blue-500 mt-0.5">•</span>
                                                                    {symptom}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}

                                                {/* Treatment */}
                                                <div className={`p-4 rounded-xl ${results.isEmergency ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
                                                    <p className={`font-bold mb-2 flex items-center gap-2 ${results.isEmergency ? 'text-red-900' : 'text-green-900'}`}>
                                                        <Bot className="size-5" />
                                                        {results.isEmergency ? 'Emergency Action Required:' : 'Treatment Plan:'}
                                                    </p>
                                                    <p className={`text-sm leading-relaxed ${results.isEmergency ? 'text-red-800 font-semibold' : 'text-green-800'}`}>
                                                        {results.treatment}
                                                    </p>
                                                </div>

                                                {/* Home Care (Non-Emergency) */}
                                                {!results.isEmergency && results.homeCare.length > 0 && (
                                                    <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                                                        <p className="font-bold text-purple-900 text-sm mb-2">Home Care Steps:</p>
                                                        <ul className="space-y-1">
                                                            {results.homeCare.map((care, idx) => (
                                                                <li key={idx} className="text-xs text-purple-800 flex items-start gap-2">
                                                                    <span className="text-purple-500 mt-0.5">✓</span>
                                                                    {care}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}

                                                {/* Alternative Diagnoses */}
                                                {results.alternativeDiagnoses.length > 0 && (
                                                    <div className="p-3 bg-gray-50 rounded-lg">
                                                        <p className="font-bold text-gray-700 text-xs mb-2">Alternative Possibilities:</p>
                                                        {results.alternativeDiagnoses.map((alt, idx) => (
                                                            <div key={idx} className="flex justify-between items-center text-xs text-gray-600 py-1">
                                                                <span>{alt.disease}</span>
                                                                <span className="font-semibold">{(alt.probability * 100).toFixed(1)}%</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {/* Disclaimer */}
                                                <div className="flex items-start gap-3 p-3 border border-orange-200 bg-orange-50 rounded-lg">
                                                    <AlertCircle className="size-5 text-orange-600 shrink-0 mt-0.5" />
                                                    <div>
                                                        <p className="text-xs font-bold text-orange-800">Veterinary Disclaimer</p>
                                                        <p className="text-xs text-orange-700 mt-1">AI screening does not replace professional diagnosis. Always consult a veterinarian.</p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>

                                        {/* Action Buttons */}
                                        <div className="space-y-2">
                                            {results.isEmergency ? (
                                                <motion.div
                                                    initial={{ scale: 0.95 }}
                                                    animate={{ scale: 1 }}
                                                    whileHover={{ scale: 1.02 }}
                                                >
                                                    <Button
                                                        onClick={navigateToVet}
                                                        className="w-full h-14 bg-red-600 hover:bg-red-700 text-lg font-black rounded-xl shadow-xl"
                                                    >
                                                        <Phone className="size-5 mr-2" />
                                                        Connect to Emergency Vet
                                                    </Button>
                                                </motion.div>
                                            ) : (
                                                <Button
                                                    onClick={saveScan}
                                                    className="w-full h-14 bg-green-600 hover:bg-green-700 text-lg font-black rounded-xl shadow-xl"
                                                >
                                                    <ShieldCheck className="size-5 mr-2" />
                                                    Save Diagnosis Report
                                                </Button>
                                            )}
                                            
                                            {!results.isEmergency && (
                                                <Button
                                                    onClick={navigateToVet}
                                                    variant="outline"
                                                    className="w-full"
                                                >
                                                    <Navigation className="size-4 mr-2" />
                                                    Find Veterinarian
                                                </Button>
                                            )}
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="empty"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="h-[500px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-muted-foreground bg-muted/10 p-8"
                                    >
                                        <motion.div
                                            animate={{ rotate: [0, 5, -5, 0], scale: [1, 1.05, 1] }}
                                            transition={{ duration: 4, repeat: Infinity }}
                                        >
                                            <Bot className="size-24 opacity-10 mb-6" />
                                        </motion.div>
                                        <h4 className="text-lg font-bold text-foreground mb-2">Ready for Diagnosis</h4>
                                        <p className="text-sm opacity-60">Upload an image to begin AI disease detection</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Emergency Alert Modal */}
            <Dialog open={showEmergencyAlert} onOpenChange={setShowEmergencyAlert}>
                <DialogContent className="sm:max-w-[500px] border-4 border-red-500">
                    <motion.div
                        initial={{ scale: 0.9 }}
                        animate={{ scale: 1 }}
                        className="text-center py-6"
                    >
                        <motion.div
                            animate={{ scale: [1, 1.15, 1] }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="size-24 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6"
                        >
                            <AlertTriangle className="size-12 text-white" />
                        </motion.div>
                        
                        <h2 className="text-3xl font-black text-red-900 mb-3">EMERGENCY DETECTED</h2>
                        <p className="text-red-800 font-bold text-lg mb-6">{results?.urgencyMessage}</p>
                        
                        <div className="space-y-3">
                            <Button
                                onClick={() => {
                                    setShowEmergencyAlert(false);
                                    navigateToVet();
                                }}
                                className="w-full h-16 bg-red-600 hover:bg-red-700 text-xl font-black rounded-xl"
                            >
                                <Phone className="size-6 mr-3" />
                                Find Emergency Vet Now
                            </Button>
                            
                            <Button
                                onClick={() => setShowEmergencyAlert(false)}
                                variant="outline"
                                className="w-full"
                            >
                                I Understand
                            </Button>
                        </div>
                    </motion.div>
                </DialogContent>
            </Dialog>
        </>
    );
}
