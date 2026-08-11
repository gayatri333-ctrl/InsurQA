import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Copy, Check, ThumbsUp, ThumbsDown } from 'lucide-react';
import { ConfidenceTier } from './ConfidenceTier';
import { ChatInput } from './ChatInput';
import { getGreeting } from '../utils/greeting';
import axios from 'axios';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    badges?: Record<string, any>;
    feedback?: 'up' | 'down';
}

export const ChatDashboard: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isStreaming, setIsStreaming] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [selectedChunk, setSelectedChunk] = useState<any>(null);
    const [greeting] = useState(getGreeting());
    const abortControllerRef = useRef<AbortController | null>(null);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    const [availableDocs, setAvailableDocs] = useState<string[]>([]);
    const [activeScope, setActiveScope] = useState("All documents");
    const [scopeDropdownOpen, setScopeDropdownOpen] = useState(false);

    useEffect(() => {
        axios.get('http://localhost:8000/documents').then(res => {
            if (res.data) setAvailableDocs(res.data.map((d: any) => d.filename));
        }).catch(e => console.error(e));
    }, []);

    // Save and load logic
    useEffect(() => {
        if (id) {
            const saved = localStorage.getItem(`chat_${id}`);
            if (saved) {
                setMessages(JSON.parse(saved));
            } else {
                setMessages([]);
            }
        }
    }, [id]);

    useEffect(() => {
        if (id && messages.length > 0) {
            localStorage.setItem(`chat_${id}`, JSON.stringify(messages));
            // update history index
            const h = JSON.parse(localStorage.getItem('chat_history') || '[]');
            const idx = h.findIndex((c: any) => c.id === id);
            if (idx === -1) {
                h.unshift({ id, title: messages[0].content.slice(0, 30) + '...', date: new Date().toISOString() });
            } else {
                h[idx].title = messages[0].content.slice(0, 30) + '...';
            }
            localStorage.setItem('chat_history', JSON.stringify(h));
        }
    }, [messages, id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isStreaming]);

    const handleSend = async () => {
        if (!input.trim() || isStreaming) return;

        let chatId = id;
        if (!chatId) {
            chatId = Date.now().toString();
            navigate(`/chat/${chatId}`, { replace: true });
        }

        const newMessages = [...messages, { role: 'user' as const, content: input }];
        setMessages(newMessages);
        setInput('');
        setIsStreaming(true);

        abortControllerRef.current = new AbortController();

        try {
            const response = await fetch('http://localhost:8000/chat/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: input,
                    history: messages.map(m => ({ role: m.role, content: m.content })),
                    scope: activeScope
                }),
                signal: abortControllerRef.current.signal
            });

            if (!response.body) throw new Error("No body");

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            let assistantText = "";
            let currentBadges: Record<string, any> = {};

            // Add empty assistant message skeleton
            setMessages([...newMessages, { role: 'assistant', content: "", badges: {} }]);

            let buffer = "";

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n\n');
                buffer = lines.pop() || "";

                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        const dataStr = line.replace("data: ", "");
                        try {
                            const event = JSON.parse(dataStr);
                            if (event.type === 'text') {
                                assistantText += event.content;
                                setMessages(prev => {
                                    const next = [...prev];
                                    next[next.length - 1].content = assistantText;
                                    return next;
                                });
                            } else if (event.type === 'badge') {
                                currentBadges[event.data.match_index] = event.data;
                                setMessages(prev => {
                                    const next = [...prev];
                                    next[next.length - 1].badges = { ...currentBadges };
                                    return next;
                                });
                            } else if (event.type === 'error') {
                                assistantText += `\n\n**Error:** ${event.content}`;
                            }
                        } catch (e) { }
                    }
                }
            }
        } catch (e: any) {
            if (e.name === 'AbortError') {
                console.log('Stream aborted');
            } else {
                console.error(e);
            }
        } finally {
            setIsStreaming(false);
        }
    };

    const handleCopy = (msg: Message, i: number) => {
        const textToCopy = msg.content.replace(/\[chunk_[a-zA-Z0-9\-]+\]/g, '').trim();
        navigator.clipboard.writeText(textToCopy);
        setCopiedIndex(i);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handleFeedback = (i: number, val: 'up' | 'down') => {
        setMessages(prev => {
            const next = [...prev];
            next[i].feedback = next[i].feedback === val ? undefined : val;
            return next;
        });
    };

    const handleStop = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        setIsStreaming(false);
    };

    const fetchChunk = async (chunkId: string, badgeData?: any) => {
        try {
            const res = await axios.get(`http://localhost:8000/chunk/${chunkId}`);
            setSelectedChunk({ ...res.data, badgeData });
        } catch (e) { console.error(e); }
    };

    // Replace [chunk_XXX] with Badge component
    const renderContent = (msg: Message) => {
        if (msg.role === 'user') return msg.content;

        let out = [];
        let r = /(.*?)(\[chunk_[a-zA-Z0-9\-]+\])/g;
        let lastIdx = 0;
        let match;
        let count = 0;

        let text = msg.content;

        while ((match = r.exec(text)) !== null) {
            out.push(<span key={`text-${count}`}>{match[1]}</span>);

            const badgeData = msg.badges?.[count];
            if (badgeData) {
                out.push(
                    <span key={`badge-${count}`} className="inline-block mx-1 align-middle">
                        <ConfidenceTier
                            confidence={badgeData.tier.toLowerCase() as any}
                            text=""
                            reasoning={`Confidence: ${badgeData.confidence_score}%`}
                            chunkId={badgeData.cited_chunk_id}
                            onViewChunk={(id) => fetchChunk(id, badgeData)}
                        />
                    </span>
                );
            } else {
                out.push(<span key={`raw-${count}`} className="text-muted-foreground animate-pulse">[checking...]</span>);
            }
            lastIdx = r.lastIndex;
            count++;
        }

        out.push(<span key="tail">{text.slice(lastIdx)}</span>);
        return <div className="whitespace-pre-wrap leading-relaxed">{out}</div>;
    };

    const renderTrustScore = (badges?: Record<string, any>) => {
        if (!badges) return null;
        const badgeValues = Object.values(badges);
        if (badgeValues.length === 0) return null;

        const avg = badgeValues.reduce((sum, b) => sum + (b.confidence_score || 0), 0) / badgeValues.length;
        let colorClass = "bg-destructive";
        if (avg >= 75) colorClass = "bg-green-500";
        else if (avg >= 40) colorClass = "bg-amber-500"; // fallback if amber not in tailwind config natively, usually yellow-500 or amber-500 works.

        return (
            <div className="flex items-center space-x-2 mb-3 px-3 py-1 bg-background/60 w-fit rounded-full border border-border/50 shadow-sm">
                <span className={`w-2 h-2 rounded-full ${colorClass} animate-in fade-in`}></span>
                <span className="text-xs font-semibold text-muted-foreground">{Math.round(avg)}% Grounded</span>
            </div>
        );
    };

    return (
        <div className="flex-1 flex flex-col bg-background h-screen w-full relative">
            {/* Top Bar */}
            <div className="h-14 flex items-center justify-between px-6 border-b border-border bg-background">
                <span className="font-semibold text-lg text-foreground opacity-90 truncate max-w-sm">
                    {messages.length > 0 ? messages[0].content : "New Conversation"}
                </span>

                <div className="relative">
                    <button
                        onClick={() => setScopeDropdownOpen(!scopeDropdownOpen)}
                        className="text-xs text-muted-foreground hover:text-foreground font-medium uppercase tracking-widest bg-muted hover:bg-muted/80 px-2 py-1 rounded transition-colors"
                    >
                        {activeScope === "All documents" ? "Global Set" : activeScope}
                    </button>
                    {scopeDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-64 max-h-[300px] overflow-y-auto bg-card border border-border rounded-md shadow-lg z-50 py-1 scrollbar-thin">
                            <button
                                onClick={() => { setActiveScope("All documents"); setScopeDropdownOpen(false); }}
                                className={`w-full text-left px-4 py-2 text-sm ${activeScope === "All documents" ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted'}`}
                            >
                                All documents (Global)
                            </button>
                            {availableDocs.map(doc => (
                                <button
                                    key={doc}
                                    onClick={() => { setActiveScope(doc); setScopeDropdownOpen(false); }}
                                    className={`w-full text-left px-4 py-2 text-sm truncate ${activeScope === doc ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted'}`}
                                    title={doc}
                                >
                                    {doc}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto px-4 pt-8">
                <div className="max-w-[768px] mx-auto space-y-8 pb-10">
                    {messages.length === 0 ? (
                        <div className="text-center text-muted-foreground mt-[15vh] space-y-4">
                            <img src="/insurqa-logo-mark.svg" alt="InsurQA" className="w-16 h-16 mx-auto opacity-90 drop-shadow-sm mb-4" />
                            <h3 className="text-2xl font-semibold text-foreground tracking-tight">{greeting}</h3>
                            <p className="text-[15px]">Ask a question about your insurance policies.</p>

                            <div className="flex flex-wrap justify-center gap-2 pt-6 max-w-lg mx-auto fade-in animate-in duration-500">
                                {[
                                    "What is my deductible for water damage?",
                                    "Does my policy cover towing services?",
                                    "Is earthquake damage covered by default?",
                                    "How do I file a claim for a stolen vehicle?"
                                ].map((q, i) => (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            setInput(q);
                                        }}
                                        className="text-[13px] bg-card hover:bg-muted text-foreground border border-border px-4 py-2 rounded-full transition-colors font-medium shadow-sm"
                                    >
                                        {q}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        messages.map((m, i) => (
                            <div key={i} className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] rounded-[24px] px-6 py-5 shadow-sm ${m.role === 'user' ? 'bg-primary border border-primary/20 text-white rounded-br-sm' : 'bg-card border border-border text-foreground rounded-bl-sm'}`}>
                                    {m.role === 'user' ? (
                                        renderContent(m)
                                    ) : m.content === "" ? (
                                        <div className="space-y-3 w-64 animate-pulse pt-1">
                                            <div className="h-5 bg-muted/60 rounded-full w-24 mb-4"></div>
                                            <div className="h-4 bg-muted/60 rounded w-full"></div>
                                            <div className="h-4 bg-muted/60 rounded w-[85%]"></div>
                                            <div className="h-4 bg-muted/60 rounded w-[60%]"></div>
                                        </div>
                                    ) : (
                                        <>
                                            {renderTrustScore(m.badges)}
                                            {renderContent(m)}
                                            <div className="flex items-center space-x-3 mt-4 pt-4 border-t border-border/70">
                                                <button onClick={() => handleCopy(m, i)} className="text-muted-foreground hover:text-foreground p-1 transition-colors flex items-center gap-1.5" title="Copy text">
                                                    {copiedIndex === i ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                                    {copiedIndex === i && <span className="text-xs text-green-500 font-medium fade-in animate-in">Copied</span>}
                                                </button>
                                                <div className="flex items-center space-x-1">
                                                    <button onClick={() => handleFeedback(i, 'up')} className={`p-1.5 rounded transition-colors ${m.feedback === 'up' ? 'text-green-500 bg-green-500/10' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`} title="Helpful">
                                                        <ThumbsUp className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => handleFeedback(i, 'down')} className={`p-1.5 rounded transition-colors ${m.feedback === 'down' ? 'text-destructive bg-destructive/10' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`} title="Not helpful">
                                                        <ThumbsDown className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={messagesEndRef} className="h-32" />
                </div>
            </div>

            {/* Input Bar */}
            <div className="p-4 bg-gradient-to-t from-background via-background/90 to-transparent pt-10 absolute bottom-0 w-full left-0">
                <div className="max-w-[768px] mx-auto pt-4 relative">
                    <ChatInput
                        input={input}
                        setInput={setInput}
                        onSend={handleSend}
                        onStop={handleStop}
                        isStreaming={isStreaming}
                    />
                    <div className="text-center text-xs text-muted-foreground mt-3 pb-2">
                        InsurQA can make mistakes. Verify important facts with source documents.
                    </div>
                </div>
            </div>

            {/* Slide-over panel */}
            {selectedChunk && (
                <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card shadow-2xl border-l border-border flex flex-col transform transition-transform duration-300">
                    <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
                        <h3 className="font-semibold text-sm">Source Document</h3>
                        <button onClick={() => setSelectedChunk(null)} className="text-muted-foreground hover:text-foreground">
                            Close
                        </button>
                    </div>
                    <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm bg-card">
                        <div className="space-y-1">
                            <div className="text-xs font-semibold text-muted-foreground uppercase">File</div>
                            <div className="p-2 bg-muted rounded font-medium">{selectedChunk.source_doc} (Page {selectedChunk.page_number})</div>
                        </div>
                        {selectedChunk.section && (
                            <div className="space-y-1">
                                <div className="text-xs font-semibold text-muted-foreground uppercase">Section</div>
                                <div className="p-2 bg-muted rounded font-medium">{selectedChunk.section}</div>
                            </div>
                        )}
                        {selectedChunk.badgeData && (
                            <div className="space-x-4 flex">
                                <div className="space-y-1 flex-1">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase">Similarity</div>
                                    <div className="p-2 bg-muted rounded font-medium border border-border/50 bg-background shadow-sm truncate">{selectedChunk.badgeData.retrieval_score?.toFixed(4) || 'N/A'}</div>
                                </div>
                                <div className="space-y-1 flex-1">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase">Entailment</div>
                                    <div className="p-2 bg-muted rounded font-medium border border-border/50 bg-background shadow-sm truncate capitalize">{selectedChunk.badgeData.tier} ({selectedChunk.badgeData.confidence_score}%)</div>
                                </div>
                            </div>
                        )}
                        <div className="space-y-1">
                            <div className="text-xs font-semibold text-muted-foreground uppercase">Context</div>
                            <div className="p-4 bg-background border border-border rounded leading-relaxed shadow-sm">
                                {selectedChunk.text}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
