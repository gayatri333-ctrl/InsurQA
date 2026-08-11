import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { DocumentLibrary } from './components/DocumentLibrary';
import { EvalDashboard } from './components/EvalDashboard';
import { Sidebar } from './components/Sidebar';
import { ChatDashboard } from './components/ChatDashboard';

const AppLayout = ({ children }: { children: React.ReactNode }) => {
    const [conversations, setConversations] = useState<{ id: string, title: string, date: string }[]>([]);
    const navigate = useNavigate();
    const location = useLocation();

    // Poll or sync local storage periodically to update sidebar
    useEffect(() => {
        const load = () => {
            const h = JSON.parse(localStorage.getItem('chat_history') || '[]');
            setConversations(h);
        };
        load();
        const interval = setInterval(load, 2000); // quick hack for cross-component sync
        return () => clearInterval(interval);
    }, []);

    const handleNewChat = () => {
        navigate(`/chat/${Date.now()}`);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                handleNewChat();
            } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
                e.preventDefault();
                if (!location.pathname.startsWith('/chat/')) {
                    handleNewChat();
                } else {
                    document.getElementById('chat-input')?.focus();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [location.pathname]);

    const handleTogglePin = (id: string) => {
        const h = JSON.parse(localStorage.getItem('chat_history') || '[]');
        const idx = h.findIndex((c: any) => c.id === id);
        if (idx !== -1) {
            h[idx].pinned = !h[idx].pinned;
            localStorage.setItem('chat_history', JSON.stringify(h));
            setConversations(h);
        }
    };

    // Extract ID from pathname
    let activeChatId = undefined;
    if (location.pathname.startsWith('/chat/')) {
        activeChatId = location.pathname.split('/')[2];
    }

    return (
        <div className="min-h-screen flex bg-background w-full overflow-hidden">
            <Sidebar
                conversations={conversations}
                onNewChat={handleNewChat}
                activeChatId={activeChatId}
                onTogglePin={handleTogglePin}
            />
            <main className="flex-1 h-screen overflow-y-auto">
                {children}
            </main>
        </div>
    );
};

function App() {
    return (
        <BrowserRouter>
            <AppLayout>
                <Routes>
                    <Route path="/" element={<Navigate to={`/chat/${Date.now()}`} replace />} />
                    <Route path="/chat/:id" element={<ChatDashboard />} />
                    <Route path="/docs" element={<div className="p-8"><DocumentLibrary /></div>} />
                    <Route path="/evals" element={<div className="p-8"><EvalDashboard /></div>} />
                </Routes>
            </AppLayout>
        </BrowserRouter>
    );
}

export default App;
