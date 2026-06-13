import React from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { AlertTriangle, Trash2, Calendar, Activity } from 'lucide-react';

interface ScanHistoryItem {
    id: number;
    diseaseName: string;
    probability: number;
    severity: string;
    isEmergency?: boolean;
    confidenceLevel?: string;
    createdAt: string;
    imageUrl?: string;
}

interface ScanHistoryCardProps {
    scan: ScanHistoryItem;
    onDelete: (id: number) => void;
}

export function ScanHistoryCard({ scan, onDelete }: ScanHistoryCardProps) {
    const getSeverityColor = (severity: string) => {
        switch (severity?.toLowerCase()) {
            case 'critical': return 'bg-red-600';
            case 'severe': return 'bg-red-500';
            case 'moderate': return 'bg-orange-500';
            case 'mild': return 'bg-blue-500';
            default: return 'bg-gray-500';
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
        >
            <Card className={`${scan.isEmergency ? 'border-red-300 bg-red-50/30' : 'border-gray-200'} hover:shadow-md transition-all`}>
                <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                {scan.isEmergency && (
                                    <AlertTriangle className="size-5 text-red-600" />
                                )}
                                <CardTitle className="text-lg">{scan.diseaseName}</CardTitle>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Badge className={`${getSeverityColor(scan.severity)} text-white`}>
                                    {scan.severity}
                                </Badge>
                                <Badge variant="outline">
                                    {(scan.probability * 100).toFixed(0)}% Match
                                </Badge>
                                {scan.confidenceLevel && (
                                    <Badge variant="secondary" className="capitalize">
                                        {scan.confidenceLevel} Confidence
                                    </Badge>
                                )}
                                {scan.isEmergency && (
                                    <Badge className="bg-red-600 text-white">
                                        EMERGENCY
                                    </Badge>
                                )}
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(scan.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="size-4" />
                        <span>{formatDate(scan.createdAt)}</span>
                    </div>
                    {scan.imageUrl && (
                        <div className="mt-3 rounded-lg overflow-hidden border">
                            <img 
                                src={scan.imageUrl} 
                                alt="Scan" 
                                className="w-full h-32 object-cover"
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
