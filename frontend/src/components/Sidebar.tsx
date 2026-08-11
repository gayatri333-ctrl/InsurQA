import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Plus, Database, BarChart3, Settings, MessageSquare, Search, Pin } from 'lucide-react';

interface SidebarProps {
    conversations: { id: string; title: string; date: string; pinned?: boolean }[];
    onNewChat: () => void;
    activeChatId?: string;
    onTogglePin?: (id: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ conversations, onNewChat, activeChatId, onTogglePin }) => {
    const [search, setSearch] = useState('');

    const filteredList = conversations.filter(c => c.title.toLowerCase().includes(search.toLowerCase()));
    const pinned = filteredList.filter(c => c.pinned);
    const recent = filteredList.filter(c => !c.pinned);

    const renderConv = (c: any) => (
        <NavLink
            key={c.id}
            to={`/chat/${c.id}`}
            className={({ isActive }) =>
                `group flex justify-between items-center px-3 py-2 text-sm rounded-md transition-colors w-full ${isActive || activeChatId === c.id
                    ? 'bg-muted text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                }`
            }
        >
            <div className="flex items-center truncate max-w-[80%]">
                <MessageSquare className="w-4 h-4 mr-3 shrink-0" />
                <span className="truncate">{c.title}</span>
            </div>
            <button
                onClick={(e) => { e.preventDefault(); onTogglePin?.(c.id); }}
                className={`flex-shrink-0 transition-opacity p-1 rounded hover:bg-background ${c.pinned ? 'text-primary opacity-100' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground'}`}
                title={c.pinned ? "Unpin" : "Pin"}
            >
                <Pin className={`w-3.5 h-3.5 ${c.pinned ? 'fill-current' : ''}`} />
            </button>
        </NavLink>
    );

    return (
        <aside className="w-[260px] bg-card border-r border-border h-screen flex flex-col transition-all duration-300">
            {/* Header */}
            <div className="h-14 flex items-center px-4 border-b border-border text-foreground hover:bg-muted cursor-pointer transition-colors" onClick={onNewChat}>
                <img src="/insurqa-logo-mark.svg" alt="InsurQA" className="w-[28px] h-[28px] mr-3" />
                <span className="font-semibold text-[15px]">InsurQA</span>
            </div>

            {/* Nav Body */}
            <div className="flex-1 overflow-y-auto w-full flex flex-col overflow-x-hidden p-3 scrollbar-thin">
                <button
                    onClick={onNewChat}
                    className="flex justify-between items-center w-full bg-primary/90 hover:bg-primary text-white text-sm font-medium py-2.5 px-3 rounded-md mb-6 transition-colors shadow-sm"
                >
                    <div className="flex items-center">
                        <Plus className="w-4 h-4 mr-2" />
                        New Query
                    </div>
                    <span className="text-[10px] text-white/60 bg-black/20 px-1.5 py-0.5 rounded font-mono">⌘K</span>
                </button>

                <div className="relative mb-4 px-2">
                    <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search chats..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-background border border-border rounded-md py-1.5 pl-8 pr-3 text-sm focus:outline-none focus:border-primary/50"
                    />
                </div>

                <nav className="space-y-1 mb-8 overflow-y-auto">
                    {pinned.length > 0 && (
                        <div className="mb-4">
                            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Pinned</div>
                            <div className="space-y-1">{pinned.map(renderConv)}</div>
                        </div>
                    )}

                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Recent</div>
                    {recent.length === 0 && search && (
                        <div className="px-2 text-xs text-muted-foreground italic truncate">No matches</div>
                    )}
                    {recent.length === 0 && !search && pinned.length === 0 ? (
                        <div className="px-2 text-xs text-muted-foreground italic">No history</div>
                    ) : (
                        <div className="space-y-1">{recent.map(renderConv)}</div>
                    )}
                </nav>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-border space-y-1 bg-muted/20">
                {[
                    { id: 'docs', label: 'Document Library', icon: Database, path: '/docs' },
                    { id: 'eval', label: 'Eval Dashboard', icon: BarChart3, path: '/evals' },
                    { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
                ].map((item) => (
                    <NavLink
                        key={item.id}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${isActive
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                            }`
                        }
                    >
                        <item.icon className="w-4 h-4 mr-3" />
                        {item.label}
                    </NavLink>
                ))}
            </div>
        </aside>
    );
};
