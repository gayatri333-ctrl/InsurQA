import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Play, TrendingUp, AlertTriangle, ShieldCheck, Activity } from 'lucide-react';
// Simple div structures used for cards instead.

export const EvalDashboard: React.FC = () => {
    const [report, setReport] = useState<any>(null);
    const [running, setRunning] = useState(false);

    // Initial load: we can just try to fetch the report or wait for user to run

    const handleRunEval = async () => {
        setRunning(true);
        try {
            const res = await axios.get('http://localhost:8000/eval/run');
            setReport(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setRunning(false);
        }
    };

    const computeMetrics = () => {
        if (!report || !report.results) return { avgConf: 0, chartData: [] };

        let stCount = 0, stScore = 0;
        let synCount = 0, synScore = 0;
        let trapCount = 0, trapScore = 0;

        let totalClaims = 0;
        let totalScore = 0;

        report.results.forEach((r: any) => {
            const isSt = r.id.includes('st_');
            const isSyn = r.id.includes('syn_');
            const isTrap = r.id.includes('trap_');

            let rowScore = 0;
            let rowClaims = r.claims_confidence.length || 1; // if 0 claims, conf is maybe 0?

            r.claims_confidence.forEach((tier: string) => {
                const val = tier === 'High' ? 100 : tier === 'Medium' ? 50 : 0;
                rowScore += val;
                totalScore += val;
                totalClaims += 1;
            });

            const avgRowConf = r.claims_confidence.length ? (rowScore / rowClaims) : 0;

            if (isSt) { stCount++; stScore += avgRowConf; }
            if (isSyn) { synCount++; synScore += avgRowConf; }
            if (isTrap) { trapCount++; trapScore += avgRowConf; }
        });

        const overallAvg = totalClaims > 0 ? Math.round(totalScore / totalClaims) : 0;

        const chartData = [
            { category: 'Straightforward', avgConfidence: stCount ? Math.round(stScore / stCount) : 0 },
            { category: 'Synthesis', avgConfidence: synCount ? Math.round(synScore / synCount) : 0 },
            { category: 'Trap', avgConfidence: trapCount ? Math.round(trapScore / trapCount) : 0 },
        ];

        return { avgConf: overallAvg, chartData };
    };

    const metrics = computeMetrics();

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-semibold mb-2 flex items-center">
                        <Activity className="mr-2 text-primary w-6 h-6" /> Evaluation Dashboard
                    </h2>
                    <p className="text-muted-foreground text-sm">Monitor RAG performance, hallucination rates, and confidence metrics.</p>
                </div>
                <button
                    onClick={handleRunEval}
                    disabled={running}
                    className="btn-primary"
                >
                    {running ? <Activity className="mr-2 w-4 h-4 animate-spin" /> : <Play className="mr-2 w-4 h-4" />}
                    {running ? 'Running Eval (Takes 1-2 mins)...' : 'Run Full Evaluation'}
                </button>
            </div>

            {report ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="card p-6 flex flex-col items-center text-center justify-center space-y-2">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase">Total Evals</h3>
                            <div className="text-4xl font-bold">{report.total_evals}</div>
                        </div>
                        <div className="card p-6 flex flex-col items-center text-center justify-center space-y-2">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase flex items-center">
                                <ShieldCheck className="w-4 h-4 mr-1 text-success" /> Trap Detect Rate
                            </h3>
                            <div className="text-4xl font-bold text-success">
                                {Math.round((report.trap_detection_hit_rate || 0) * 100)}%
                            </div>
                        </div>
                        <div className="card p-6 flex flex-col items-center text-center justify-center space-y-2">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase flex items-center">
                                <TrendingUp className="w-4 h-4 mr-1 text-primary" /> Avg Confidence
                            </h3>
                            <div className="text-4xl font-bold text-primary">
                                {metrics.avgConf}%
                            </div>
                        </div>
                    </div>

                    <div className="card p-8">
                        <h3 className="text-lg font-semibold mb-6">Average Confidence by Query Category</h3>
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={metrics.chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                    <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                    <Tooltip
                                        cursor={{ fill: '#F3F4F6' }}
                                        contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}
                                    />
                                    <Bar dataKey="avgConfidence" fill="#2954E5" radius={[4, 4, 0, 0]} maxBarSize={60} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </>
            ) : (
                <div className="card p-12 text-center text-muted-foreground flex flex-col items-center justify-center min-h-[400px]">
                    <img src="/insurqa-logo-mark.svg" alt="InsurQA Logo" className="w-16 h-16 mb-4 opacity-30 grayscale" />
                    <p>No evaluation report loaded.</p>
                    <p className="text-sm mt-2">Click "Run Full Evaluation" to execute the test suite (requires backend running).</p>
                </div>
            )}
        </div>
    );
};
