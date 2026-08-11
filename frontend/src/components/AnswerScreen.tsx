import { useState, useMemo } from 'react';

export default function AnswerScreen({ result, onBack }: { result: any, onBack: () => void }) {
    const [activeChunk, setActiveChunk] = useState<any>(null);

    const renderTextWithCitations = () => {
        if (!result.verified_claims || result.verified_claims.length === 0) {
            return <p className="text-xl font-sans leading-relaxed">{result.answer}</p>;
        }

        // We will just render the verified claims sequentially if it's structural
        // Or if we want to render the flowing text, we need to highlight the claims.
        // For raw brutalism, a sequential block approach is cool.

        return (
            <div className="flex flex-col gap-6">
                <h3 className="font-mono font-bold text-sm border-b-3 border-brutal-black pb-2">SYNTHESIS OUTPUT</h3>
                {result.verified_claims.map((claim: any, idx: number) => {
                    let claimStyle = "px-1 transition-colors cursor-pointer ";
                    let marker = null;

                    if (claim.tier === "High") {
                        claimStyle += "hover:bg-gray-200";
                        marker = <span className="inline-block w-3 h-3 bg-brutal-black ml-1 mr-2 align-middle"></span>;
                    } else if (claim.tier === "Medium") {
                        claimStyle += "border-b-3 border-dashed border-brutal-accent hover:bg-[#FCEdeB]";
                    } else {
                        // Low / Unverified
                        claimStyle += "bg-brutal-accent text-white font-mono text-sm px-2 py-1 leading-normal";
                        marker = <span className="font-bold ml-2">[UNVERIFIED]</span>;
                    }

                    return (
                        <div key={idx} className="font-sans text-xl leading-relaxed">
                            <span
                                className={claimStyle}
                                onMouseEnter={() => setActiveChunk(claim)}
                                onClick={() => setActiveChunk(claim)}
                            >
                                {claim.claim_text} {marker}
                            </span>
                            <span className="font-mono text-xs ml-2 text-gray-500">[{claim.cited_chunk_id}]</span>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            {/* Left Panel: Answer */}
            <div className="flex-1 flex flex-col p-8 overflow-y-auto w-full md:w-2/3 border-b-3 md:border-b-0 md:border-r-3 border-brutal-black">
                <button onClick={onBack} className="self-start mb-8 font-mono text-sm font-bold uppercase underline hover:text-brutal-accent tracking-tighter">
                    ← Back to Search
                </button>
                <h1 className="text-4xl md:text-5xl font-serif mb-6 uppercase">Verified Answer</h1>
                {renderTextWithCitations()}
            </div>

            {/* Right Panel: Source Excerpt readout */}
            <div className="w-full md:w-1/3 bg-[#EAE8E2] p-8 flex flex-col overflow-y-auto">
                <h2 className="text-2xl font-serif uppercase border-b-3 border-brutal-black pb-2 mb-6">Source Grounding</h2>

                {activeChunk ? (
                    <div className="flex flex-col gap-6 font-mono text-sm">

                        <div className="border-3 border-brutal-black bg-white p-4">
                            <div className="font-bold opacity-50 mb-2 uppercase text-xs">Citation ID</div>
                            <div className="text-lg">{activeChunk.cited_chunk_id}</div>
                        </div>

                        <div className="border-3 border-brutal-black bg-white p-4">
                            <div className="font-bold opacity-50 mb-2 uppercase text-xs">Entailment Tier</div>
                            <div className={`text-xl font-bold uppercase ${activeChunk.tier === 'Low' ? 'text-brutal-accent' : 'text-brutal-black'}`}>
                                {activeChunk.tier} CONFIDENCE
                            </div>
                            <div className="mt-2 text-xs opacity-75">
                                OVERALL SCORE: {activeChunk.confidence_score}/100<br />
                                VECTOR SIMILARITY: {Math.round(activeChunk.retrieval_score)}/100
                            </div>
                        </div>

                        {activeChunk.nli_results && (
                            <div className="border-3 border-brutal-black bg-brutal-black text-white p-4">
                                <div className="font-bold opacity-50 mb-2 uppercase text-xs">NLI Dist (DeBERTa)</div>
                                <div>ENTAIL: {(activeChunk.nli_results.entailment_prob * 100).toFixed(1)}%</div>
                                <div>NEUTRAL: {(activeChunk.nli_results.neutral_prob * 100).toFixed(1)}%</div>
                                <div>CONTRADICT: {(activeChunk.nli_results.contradiction_prob * 100).toFixed(1)}%</div>
                            </div>
                        )}

                        <div className="border-3 border-brutal-black bg-white p-4 flex-1">
                            <div className="font-bold opacity-50 mb-2 uppercase text-xs">Raw Text Excerpt</div>
                            <div className="whitespace-pre-wrap">{activeChunk.chunk_text_excerpt}</div>
                        </div>
                    </div>
                ) : (
                    <div className="font-mono text-sm opacity-50 border-3 border-dashed border-brutal-black p-8 text-center">
                        HOVER OVER OR CLICK A CLAIM TO REVEAL SOURCE DATA.
                    </div>
                )}
            </div>
        </div>
    );
}
