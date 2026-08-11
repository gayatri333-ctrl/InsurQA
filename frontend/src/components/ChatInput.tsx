import React, { useRef, useState, useEffect } from 'react';
import { ArrowUp, Square, Mic, MicOff, AlertCircle } from 'lucide-react';

interface ChatInputProps {
    input: string;
    setInput: (val: string) => void;
    onSend: () => void;
    onStop: () => void;
    isStreaming: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ input, setInput, onSend, onStop, isStreaming }) => {
    const [isListening, setIsListening] = useState(false);
    const [speechError, setSpeechError] = useState('');
    const supportsSpeech = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (!isStreaming) {
            textareaRef.current?.focus();
        }
    }, [isStreaming]);

    const startListening = () => {
        setSpeechError('');
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        try {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;

            const originalInput = input;

            recognition.onstart = () => setIsListening(true);
            recognition.onend = () => setIsListening(false);
            recognition.onerror = (e: any) => {
                if (e.error === 'not-allowed') {
                    setSpeechError('Microphone access denied — check your browser permissions');
                } else if (e.error !== 'no-speech') {
                    setSpeechError('Speech recognition failed: ' + e.error);
                }
                setIsListening(false);
            };

            recognition.onresult = (e: any) => {
                let combined = '';
                for (let i = 0; i < e.results.length; i++) {
                    combined += e.results[i][0].transcript;
                }
                const newText = originalInput ? originalInput + ' ' + combined : combined;
                setInput(newText);

                // Trigger auto-resize natively since React stat won't resize inline style instantly
                if (textareaRef.current) {
                    textareaRef.current.style.height = '1.5rem';
                    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
                }
            };

            recognition.start();
            (window as any)._recognition = recognition;
        } catch (e) {
            console.error("Speech recognition error:", e);
            setIsListening(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (input.trim() && !isStreaming) {
                onSend();
            }
        }
    };

    return (
        <div className="relative w-full shadow-sm rounded-[24px] bg-background border border-border focus-within:ring-2 focus-within:ring-primary/20 focus-within:shadow-md transition-all flex items-end p-2 px-3">
            {speechError && (
                <div className="absolute -top-12 left-0 bg-destructive/10 text-destructive text-sm px-3 py-1.5 rounded-full flex items-center shadow-sm fade-in animate-in">
                    <AlertCircle className="w-4 h-4 mr-2" /> {speechError}
                </div>
            )}

            <textarea
                id="chat-input"
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = '1.5rem';
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Message InsurQA..."
                disabled={isStreaming || isListening}
                className="w-full bg-transparent resize-none focus:outline-none placeholder:text-muted-foreground ml-2 my-2 py-0 text-[15px] leading-[1.5rem] max-h-[200px] scrollbar-thin overflow-y-auto"
                style={{ height: '1.5rem', minHeight: '1.5rem' }}
                autoFocus
            />

            <div className="flex items-center space-x-1 ml-2 mb-1 flex-shrink-0">
                {supportsSpeech ? (
                    <button
                        type="button"
                        onClick={() => isListening ? (window as any)._recognition?.stop() : startListening()}
                        disabled={isStreaming}
                        title={isListening ? "Stop listening" : "Use microphone"}
                        className={`p-2 rounded-full transition-colors flex-shrink-0 ${isListening
                            ? 'text-primary animate-pulse bg-primary/10'
                            : 'text-muted-foreground hover:bg-muted disabled:opacity-50'
                            }`}
                    >
                        {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                ) : (
                    <button type="button" disabled title="Voice input not supported in this browser" className="p-2 text-muted-foreground opacity-50 cursor-not-allowed">
                        <Mic className="w-5 h-5" />
                    </button>
                )}

                {isStreaming ? (
                    <button
                        onClick={onStop}
                        title="Stop generation"
                        className="w-9 h-9 flex items-center justify-center bg-foreground text-background rounded-full hover:opacity-80 transition-opacity flex-shrink-0"
                    >
                        <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                ) : (
                    <button
                        onClick={onSend}
                        disabled={!input.trim()}
                        className={`w-9 h-9 flex items-center justify-center rounded-full transition-all flex-shrink-0 ${input.trim()
                            ? 'bg-primary text-white shadow-sm hover:bg-primary/90'
                            : 'bg-muted text-muted-foreground cursor-not-allowed'
                            }`}
                    >
                        <ArrowUp className="w-4 h-4 stroke-[3]" />
                    </button>
                )}
            </div>
        </div>
    );
};
