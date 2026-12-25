import React, { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { ExamNote } from '../types';
import { Plus, Trash2, FileText, Calendar, BookOpen, LogOut, WifiOff, Download, Loader2 } from 'lucide-react';
import { PdfExportTemplate } from './PdfExportTemplate';
import { exportToPdf } from '../utils/pdfUtils';

interface DashboardProps {
  onSelectNote: (note: ExamNote) => void;
  onNewNote: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectNote, onNewNote }) => {
  const [notes, setNotes] = useState<ExamNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'notes'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ExamNote));
      setNotes(notesData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notes');
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notes', id));
      setNoteToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${id}`);
    }
  };

  const handleDownload = async (e: React.MouseEvent, note: ExamNote) => {
    e.stopPropagation();
    if (exportingId) return;
    
    setExportingId(note.id!);
    try {
      // Use default settings for quick dashboard download
      await exportToPdf(`export-${note.id}`, note.topic);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Confirmation Modal */}
      {noteToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl border border-stone-200">
            <h3 className="text-xl font-serif italic text-stone-900 mb-4">Delete Notes?</h3>
            <p className="text-stone-600 mb-8">This action cannot be undone. Are you sure you want to remove these study materials?</p>
            <div className="flex gap-4">
              <button
                onClick={() => setNoteToDelete(null)}
                className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-xl font-medium hover:bg-stone-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(noteToDelete)}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex justify-between items-end mb-12 border-b border-stone-300 pb-8">
        <div>
          <h2 className="text-4xl font-serif italic text-stone-900 mb-2">Study Library</h2>
          <div className="flex items-center gap-3">
            <p className="text-stone-500 font-sans">Your generated exam materials and study guides.</p>
            {isOffline && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-mono uppercase tracking-wider rounded-full border border-amber-200">
                <WifiOff size={10} />
                Offline Mode
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-4">
          <button
            onClick={onNewNote}
            className="flex items-center gap-2 px-6 py-3 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-all shadow-lg hover:shadow-xl active:scale-95"
          >
            <Plus size={20} />
            Generate New
          </button>
          <button
            onClick={() => auth.signOut()}
            className="p-3 bg-white border border-stone-200 text-stone-600 rounded-xl hover:bg-stone-50 transition-colors"
            title="Sign Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-stone-900"></div>
        </div>
      ) : notes.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-stone-200">
          <BookOpen size={48} className="mx-auto text-stone-300 mb-4" />
          <h3 className="text-xl font-medium text-stone-900 mb-2">No notes yet</h3>
          <p className="text-stone-500 mb-8 max-w-xs mx-auto">Start by generating your first set of AI-powered exam notes.</p>
          <button
            onClick={onNewNote}
            className="px-8 py-3 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-all"
          >
            Create First Note
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {notes.map((note) => (
            <div
              key={note.id}
              onClick={() => onSelectNote(note)}
              className="group bg-white rounded-2xl border border-stone-200 p-6 cursor-pointer hover:border-stone-900 transition-all hover:shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 sm:opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <button
                  onClick={(e) => handleDownload(e, note)}
                  disabled={!!exportingId}
                  className="p-2 text-stone-400 hover:text-stone-900 transition-colors bg-white/80 backdrop-blur-sm rounded-lg shadow-sm disabled:opacity-50"
                  title="Download PDF"
                >
                  {exportingId === note.id ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Download size={18} />
                  )}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setNoteToDelete(note.id!);
                  }}
                  className="p-2 text-stone-400 hover:text-red-600 transition-colors bg-white/80 backdrop-blur-sm rounded-lg shadow-sm"
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              
              {/* Hidden template for export */}
              <div className="absolute left-[-9999px] top-[-9999px]">
                <PdfExportTemplate 
                  note={note} 
                  id={`export-${note.id}`}
                  settings={{
                    fontSize: 'medium',
                    showNotes: true,
                    showQA: true,
                    showDiagrams: true,
                    twoColumnQA: false
                  }}
                />
              </div>
              
              <div className="mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400 px-2 py-1 bg-stone-50 rounded border border-stone-100">
                  {note.subject}
                </span>
              </div>
              
              <h3 className="text-xl font-serif font-medium text-stone-900 mb-4 line-clamp-2">
                {note.topic}
              </h3>
              
              <div className="flex items-center gap-4 text-stone-400 text-xs font-mono mt-auto">
                <div className="flex items-center gap-1">
                  <FileText size={14} />
                  {note.questions.length} Q&A
                </div>
                <div className="flex items-center gap-1">
                  <Calendar size={14} />
                  {new Date(note.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
