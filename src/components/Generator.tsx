import React, { useState } from 'react';
import { generateExamNotes } from '../services/geminiService';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { Sparkles, ArrowLeft, BrainCircuit, BookOpen, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GeneratorProps {
  onBack: () => void;
  onSuccess: () => void;
}

export const Generator: React.FC<GeneratorProps> = ({ onBack, onSuccess }) => {
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic || !subject) return;

    setLoading(true);
    setError(null);
    setStatus('Analyzing topic structure...');
    
    try {
      setStatus('Generating comprehensive notes...');
      const notes = await generateExamNotes(topic, subject);
      
      setStatus('Saving to your library...');
      await addDoc(collection(db, 'notes'), {
        ...notes,
        userId: auth.currentUser?.uid
      });
      
      onSuccess();
    } catch (err: any) {
      console.error("Generation error:", err);
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors mb-8 group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        Back to Library
      </button>

      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden">
        <div className="p-8 bg-stone-900 text-white">
          <h2 className="text-3xl font-serif italic mb-2">Create Study Material</h2>
          <p className="text-stone-400">Enter your topic and let AI craft the perfect exam prep guide.</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleGenerate} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-stone-500 mb-2">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                  placeholder="e.g. Biology, History, CS"
                  required
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-stone-500 mb-2">Topic</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full p-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-stone-900 outline-none transition-all"
                  placeholder="e.g. Photosynthesis, WW2"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="bg-stone-50 rounded-2xl p-6 border border-stone-100">
              <h4 className="text-sm font-medium text-stone-900 mb-4 flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500" />
                What will be generated?
              </h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-sm text-stone-600">
                  <BookOpen size={16} className="text-stone-400" />
                  Detailed multi-page study notes
                </li>
                <li className="flex items-center gap-3 text-sm text-stone-600">
                  <HelpCircle size={16} className="text-stone-400" />
                  50 practice questions and answers
                </li>
                <li className="flex items-center gap-3 text-sm text-stone-600">
                  <BrainCircuit size={16} className="text-stone-400" />
                  5 visual Mermaid.js diagrams
                </li>
              </ul>
            </div>
            
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm flex items-center gap-3">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-stone-900 text-white rounded-2xl font-medium hover:bg-stone-800 transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95 disabled:opacity-50 disabled:active:scale-100"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  {status}
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Generate Exam Notes
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mt-8 text-center"
          >
            <p className="text-stone-500 italic font-serif">"The best way to predict the future is to create it."</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
