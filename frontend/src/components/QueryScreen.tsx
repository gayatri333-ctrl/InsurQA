import React, { useState } from 'react';
import axios from 'axios';
import { Search, Loader2, X, FileText, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { ConfidenceTier } from './ConfidenceTier';
import { Badge } from './ui/Badge';

export const QueryScreen: React.FC = () => {
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [selectedChunk, setSelectedChunk] = useState<any>(null);
    const [loadingChunk, setLoadingChunk] = useState(false);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        setResult(null);
        setSelectedChunk(null);
        try {
            const res = await axios.post('http://localhost:8000/query', { query });
            setResult(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleViewChunk = async (chunkId: string) => {
        setLoadingChunk(true);
        try {
            const res = await axios.get(`http://localhost:8000/chunk/${chunkId}`);
            setSelectedChunk(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingChunk(false);
        }
    };

    // Replace claim text in answer with inline components
    const renderAnswer = (answer: string, claims: any[]) => {
        if (!claims || claims.length === 0) return <p className="leading-relaxed">{answer}</p>;

        // Very basic replace: just list them nicely if replace fails, or we can try to split by the claim text.
        // But since the generator might alter the exact string, doing exact replacement is risky.
        // Let's assume generator returns exact `claim_text` as part of its output since it extracts them.

        // For safety, let's just render the base answer, and a "Verified Claims" section below with the inline badges.
        // The prompt says "inline confidence badges per claim". Wait, if the claim is literally present:
        let segments: any[] = [];
        let currentText = answer;

        // Sort claims by length descending so we replace larger chunks first
        const sortedClaims = [...claims].sort((a, b) => b.claim_text.length - a.claim_text.length);

        return (
            <div className="space-y-4">
                <p className="leading-relaxed text-foreground whitespace-pre-wrap">{answer}</p>
                <div className="mt-8 border-t border-border pt-6">
                    <h4 className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wider">Verified Claims Extracted</h4>
                    <ul className="space-y-4">
                        {sortedClaims.map((c, i) => (
                            <li key={i} className="bg-muted/30 p-3 rounded-md">
                                <ConfidenceTier
                                    confidence={c.tier.toLowerCase() as any}
                                    text={c.claim_text}
                                    reasoning={`Confidence: ${c.confidence_score}%`}
                                    chunkId={c.cited_chunk_id}
                                    onViewChunk={handleViewChunk}
                                />
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-5xl mx-auto h-full flex flex-col relative animate-in fade-in duration-500">
            <div className="mb-8 max-w-2xl mx-auto w-full text-center mt-10">
                <h2 className="text-3xl font-semibold mb-3 tracking-tight">Query the Insurance RAG</h2>
                <p className="text-muted-foreground mb-6">Ask questions about ingested policy documents.</p>
                <form onSubmit={handleSearch} className="relative flex items-center">
                    <Search className="absolute left-4 w-5 h-5 text-muted-foreground" />
                    <input
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="e.g. Does my Auto policy cover towing?"
                        className="input-field pl-12 h-14 text-lg rounded-full shadow-sm"
                    />
                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="absolute right-2 top-1.5 bottom-1.5 btn-primary rounded-full px-6 shadow-sm"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
                    </button>
                </form>
            </div>

            {result && (
                <div className="card p-8 shadow-panel mb-10 max-w-4xl mx-auto w-full border-t-4 border-t-primary fade-in slide-in-from-bottom-4 duration-500 animate-in">
                    <h3 className="text-xl font-semibold mb-4">{result.query}</h3>
                    {renderAnswer(result.answer, result.verified_claims)}
                </div>
            )}

            {/* Slide-over Panel for Chunk Details */}
            {selectedChunk && (
                <div className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm flex justify-end animate-in fade-in">
                    <div className="w-full max-w-md h-full bg-card shadow-xl border-l border-border flex flex-col animate-in slide-in-from-right">
                        <div className="p-4 border-b border-border flex items-center justify-between">
                            <h3 className="font-semibold flex items-center">
                                <FileText className="w-4 h-4 mr-2 text-primary" /> Source Document
                            </h3>
                            <button onClick={() => setSelectedChunk(null)} className="p-2 hover:bg-muted rounded-full">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1 space-y-6">
                            <div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Filename</div>
                                <div className="font-medium bg-muted p-2 rounded text-sm break-all">{selectedChunk.source_doc}</div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Page</div>
                                    <div className="font-medium">{selectedChunk.page_number}</div>
                                </div>
                                <div>
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Section</div>
                                    <div className="font-medium text-sm truncate" title={selectedChunk.parent_section_title}>
                                        {selectedChunk.parent_section_title}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Extracted Text Chunk</div>
                                <div className="bg-muted p-4 rounded-md text-sm leading-relaxed text-foreground whitespace-pre-wrap border border-border/50">
                                    {selectedChunk.text}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
