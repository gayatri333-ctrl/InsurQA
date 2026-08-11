import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Badge } from './ui/Badge';
import { FileText, UploadCloud, RefreshCw } from 'lucide-react';

interface DocumentInfo {
    filename: string;
    chunks: number;
    uploadDate?: string;
    status?: 'indexed' | 'indexing' | 'failed';
}

export const DocumentLibrary: React.FC = () => {
    const [docs, setDocs] = useState<DocumentInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [ingesting, setIngesting] = useState(false);

    const fetchDocs = async () => {
        setLoading(true);
        try {
            const res = await axios.get('http://localhost:8000/documents');
            const data = res.data.map((d: any) => ({
                ...d,
                uploadDate: new Date().toLocaleDateString(), // Mocked since backend doesn't store date
                status: 'indexed'
            }));
            setDocs(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDocs();
    }, []);

    const handleIngest = async () => {
        setIngesting(true);
        try {
            await axios.post('http://localhost:8000/ingest');
            await fetchDocs();
        } catch (e) {
            console.error(e);
        } finally {
            setIngesting(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-semibold mb-2 flex items-center">
                        <FileText className="mr-2 text-primary w-6 h-6" /> Data Sources
                    </h2>
                    <p className="text-muted-foreground text-sm">Manage the policy documents ingested into the RAG pipeline.</p>
                </div>
                <button
                    onClick={handleIngest}
                    disabled={ingesting}
                    className="btn-primary"
                >
                    {ingesting ? <RefreshCw className="mr-2 w-4 h-4 animate-spin" /> : <UploadCloud className="mr-2 w-4 h-4" />}
                    {ingesting ? 'Ingesting...' : 'Sync Documents'}
                </button>
            </div>

            <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-muted text-muted-foreground text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Filename</th>
                                <th className="px-6 py-4">Upload Date</th>
                                <th className="px-6 py-4">Chunks</th>
                                <th className="px-6 py-4">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">Loading documents...</td></tr>
                            ) : docs.length === 0 ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">No documents found. Click Sync to start.</td></tr>
                            ) : (
                                docs.map((doc, idx) => (
                                    <tr key={idx} className="hover:bg-muted/50 transition-colors">
                                        <td className="px-6 py-4 font-medium flex items-center space-x-2">
                                            <FileText className="w-4 h-4 text-primary" />
                                            <span>{doc.filename}</span>
                                        </td>
                                        <td className="px-6 py-4 text-muted-foreground">{doc.uploadDate}</td>
                                        <td className="px-6 py-4">
                                            <Badge variant="default">{doc.chunks} chunks</Badge>
                                        </td>
                                        <td className="px-6 py-4">
                                            <Badge variant={doc.status === 'indexed' ? 'success' : 'warning'}>
                                                {doc.status}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
