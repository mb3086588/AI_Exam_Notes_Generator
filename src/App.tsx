import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Generator } from './components/Generator';
import { NoteViewer } from './components/NoteViewer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamNote } from './types';
import { GraduationCap, Loader2 } from 'lucide-react';

type View = 'dashboard' | 'generator' | 'viewer';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedNote, setSelectedNote] = useState<ExamNote | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      // Handle deep linking if user is logged in
      if (user) {
        const params = new URLSearchParams(window.location.search);
        const noteId = params.get('noteId');
        if (noteId) {
          try {
            const noteDoc = await getDoc(doc(db, 'notes', noteId));
            if (noteDoc.exists()) {
              const noteData = { id: noteDoc.id, ...noteDoc.data() } as ExamNote;
              // Only show if it belongs to the user
              if (noteData.userId === user.uid) {
                setSelectedNote(noteData);
                setCurrentView('viewer');
              }
            }
          } catch (err) {
            console.error('Error fetching shared note:', err);
          }
        }
      }
      
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#E4E3E0]">
        <Loader2 className="animate-spin text-stone-900 mb-4" size={48} />
        <p className="text-stone-600 font-serif italic">Preparing your study hall...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <ErrorBoundary>
        <Auth />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#E4E3E0]">
        <nav className="bg-white border-b border-stone-200 px-6 py-4 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div 
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => {
                setCurrentView('dashboard');
                setSelectedNote(null);
              }}
            >
              <div className="w-10 h-10 bg-stone-900 rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                <GraduationCap className="text-white" size={24} />
              </div>
              <h1 className="text-2xl font-serif italic tracking-tight text-stone-900">ExamNotes AI</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-mono uppercase tracking-widest text-stone-400">Welcome back</p>
                <p className="text-sm font-medium text-stone-900">{user.displayName || user.email}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center overflow-hidden">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Profile" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-stone-500 font-medium">{user.email?.[0].toUpperCase()}</span>
                )}
              </div>
            </div>
          </div>
        </nav>

        <main className="pb-20">
          {currentView === 'dashboard' && (
            <Dashboard 
              onSelectNote={(note) => {
                setSelectedNote(note);
                setCurrentView('viewer');
              }}
              onNewNote={() => setCurrentView('generator')}
            />
          )}

          {currentView === 'generator' && (
            <Generator 
              onBack={() => setCurrentView('dashboard')}
              onSuccess={() => setCurrentView('dashboard')}
            />
          )}

          {currentView === 'viewer' && selectedNote && (
            <NoteViewer 
              note={selectedNote}
              onBack={() => {
                setCurrentView('dashboard');
                setSelectedNote(null);
              }}
            />
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}
