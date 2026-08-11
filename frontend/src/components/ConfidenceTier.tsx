import React from 'react';
import { Badge } from './ui/Badge';
import { Search } from 'lucide-react';

type Confidence = 'high' | 'medium' | 'low';

interface ConfidenceTierProps {
    confidence: Confidence;
    text: string;
    reasoning?: string;
    chunkId?: string;
    onViewChunk?: (chunkId: string) => void;
}

export const ConfidenceTier: React.FC<ConfidenceTierProps> = ({ confidence, text, reasoning, chunkId, onViewChunk }) => {
    if (confidence === 'high') {
        return (
            <span className="inline-flex items-center leading-relaxed">
                {text}
                <Badge variant="success" className="ml-2 font-normal">Verified</Badge>
            </span>
        );
    }

    if (confidence === 'medium') {
        return (
            <span className="inline-flex items-center leading-relaxed group relative">
                <span className="border-b-2 border-warning/40">{text}</span>
                <Badge variant="warning" className="ml-2 font-normal cursor-help">Check</Badge>
                {reasoning && (
                    <div className="absolute top-full left-0 mt-1 hidden group-hover:block w-64 p-2 bg-foreground text-background text-xs rounded-md shadow-panel z-10">
                        {reasoning}
                    </div>
                )}
            </span>
        );
    }

    return (
        <span className="inline-flex flex-wrap items-center bg-destructive-light/40 rounded px-1 -ml-1 leading-relaxed ring-1 ring-inset ring-destructive/10">
            <span>{text}</span>
            <Badge variant="destructive" className="mx-2 font-normal">Unverified — not fully supported by source</Badge>
            {chunkId && onViewChunk && (
                <button
                    onClick={() => onViewChunk(chunkId)}
                    className="inline-flex items-center text-xs text-primary hover:text-primary-hover font-medium ml-1"
                >
                    <Search className="w-3 h-3 mr-1" /> View Source
                </button>
            )}
        </span>
    );
};
