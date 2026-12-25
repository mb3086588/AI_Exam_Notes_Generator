import React, { useState } from 'react';
import { ExamNote } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { deleteDoc, doc } from 'firebase/firestore';
import { ArrowLeft, Download, FileText, HelpCircle, Image as ImageIcon, CheckCircle2, Trash2, Settings, X, Check, Share2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { Mermaid } from './Mermaid';
import { PdfExportTemplate } from './PdfExportTemplate';
import { exportToPdf } from '../utils/pdfUtils';

interface NoteViewerProps {
  note: ExamNote;
  onBack: () => void;
}

interface PdfSettings {
  fontSize: 'small' | 'medium' | 'large';
  showNotes: boolean;
  showQA: boolean;
  showDiagrams: boolean;
  twoColumnQA: boolean;
}

export const NoteViewer: React.FC<NoteViewerProps> = ({ note, onBack }) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'qa' | 'diagrams'>('notes');
  const [exporting, setExporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showPdfSettings, setShowPdfSettings] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfSettings, setPdfSettings] = useState<PdfSettings>({
    fontSize: 'medium',
    showNotes: true,
    showQA: true,
    showDiagrams: true,
    twoColumnQA: false
  });

  const handleDelete = async () => {
    if (!note.id) return;
    try {
      await deleteDoc(doc(db, 'notes', note.id));
      onBack();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notes/${note.id}`);
    }
  };

  const exportPDF = async () => {
    setExporting(true);
    try {
      await exportToPdf('full-export-content', note.topic);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}?noteId=${note.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      alert('Failed to copy link to clipboard');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      {/* Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl border border-stone-200">
            <h3 className="text-xl font-serif italic text-stone-900 mb-4">Delete Notes?</h3>
            <p className="text-stone-600 mb-8">This action cannot be undone. Are you sure you want to remove these study materials?</p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-xl font-medium hover:bg-stone-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-3 bg-red-600 text-white rounded-xl font-medium hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors group"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            Back to Library
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 text-stone-400 hover:text-red-600 transition-colors text-sm"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
        <div className="flex flex-col items-end gap-2 relative">
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              className={`flex items-center gap-2 px-4 py-3 border rounded-xl font-medium transition-all shadow-sm ${copied ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'}`}
              title="Share Link"
            >
              {copied ? <Check size={18} /> : <Share2 size={18} />}
              <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
            </button>
            <button
              onClick={() => setShowPdfSettings(!showPdfSettings)}
              className="p-3 bg-white border border-stone-200 text-stone-600 rounded-xl hover:bg-stone-50 transition-colors shadow-sm"
              title="PDF Settings"
            >
              <Settings size={20} className={showPdfSettings ? 'rotate-90 transition-transform' : 'transition-transform'} />
            </button>
            <button
              onClick={exportPDF}
              disabled={exporting}
              className="flex items-center gap-2 px-6 py-3 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-all shadow-lg disabled:opacity-50"
            >
              {exporting ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Download size={18} />
              )}
              {exporting ? 'Exporting...' : 'Download PDF'}
            </button>
          </div>

          {/* PDF Settings Panel */}
          {showPdfSettings && (
            <div className="absolute top-full mt-4 right-0 w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 p-6 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex justify-between items-center mb-6">
                <h4 className="font-serif italic text-lg text-stone-900">PDF Customizer</h4>
                <button onClick={() => setShowPdfSettings(false)} className="text-stone-400 hover:text-stone-600">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-3 block">Font Size</label>
                  <div className="flex bg-stone-50 p-1 rounded-lg border border-stone-100">
                    {(['small', 'medium', 'large'] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => setPdfSettings({ ...pdfSettings, fontSize: size })}
                        className={`flex-1 py-1.5 text-xs rounded-md transition-all ${pdfSettings.fontSize === size ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-400 hover:text-stone-600'}`}
                      >
                        {size.charAt(0).toUpperCase() + size.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-3 block">Include Sections</label>
                  <div className="space-y-2">
                    {[
                      { id: 'showNotes', label: 'Study Notes', icon: FileText },
                      { id: 'showQA', label: 'Q&A Practice', icon: HelpCircle },
                      { id: 'showDiagrams', label: 'Visual Aids', icon: ImageIcon },
                    ].map((section) => (
                      <button
                        key={section.id}
                        onClick={() => setPdfSettings({ ...pdfSettings, [section.id]: !pdfSettings[section.id as keyof PdfSettings] })}
                        className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-stone-50 transition-colors group"
                      >
                        <div className="flex items-center gap-2 text-sm text-stone-600">
                          <section.icon size={16} className="text-stone-400" />
                          {section.label}
                        </div>
                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${pdfSettings[section.id as keyof PdfSettings] ? 'bg-stone-900 border-stone-900 text-white' : 'border-stone-200'}`}>
                          {pdfSettings[section.id as keyof PdfSettings] && <Check size={12} />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {pdfSettings.showQA && (
                  <div>
                    <label className="text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-3 block">Q&A Layout</label>
                    <button
                      onClick={() => setPdfSettings({ ...pdfSettings, twoColumnQA: !pdfSettings.twoColumnQA })}
                      className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-stone-50 transition-colors"
                    >
                      <div className="text-sm text-stone-600">Two Column Layout</div>
                      <div className={`w-10 h-5 rounded-full relative transition-colors ${pdfSettings.twoColumnQA ? 'bg-stone-900' : 'bg-stone-200'}`}>
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${pdfSettings.twoColumnQA ? 'left-6' : 'left-1'}`} />
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden mb-12">
        <div className="p-12 border-b border-stone-100">
          <div className="mb-6">
            <span className="text-xs font-mono uppercase tracking-widest text-stone-400 px-3 py-1 bg-stone-50 rounded-full border border-stone-100">
              {note.subject}
            </span>
          </div>
          <h1 className="text-5xl font-serif italic text-stone-900 mb-4">{note.topic}</h1>
          <p className="text-stone-500 font-sans text-lg">Comprehensive Study Guide & Exam Preparation</p>
        </div>

        <div className="flex border-b border-stone-100 bg-stone-50/50">
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'notes' ? 'bg-white text-stone-900 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
          >
            <FileText size={18} />
            Study Notes
          </button>
          <button
            onClick={() => setActiveTab('qa')}
            className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'qa' ? 'bg-white text-stone-900 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
          >
            <HelpCircle size={18} />
            Q&A Practice
          </button>
          <button
            onClick={() => setActiveTab('diagrams')}
            className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-all ${activeTab === 'diagrams' ? 'bg-white text-stone-900 border-b-2 border-stone-900' : 'text-stone-500 hover:text-stone-700'}`}
          >
            <ImageIcon size={18} />
            Visual Aids
          </button>
        </div>

        <div className="p-12" id="pdf-content">
          {activeTab === 'notes' && (
            <div className="prose prose-stone max-w-none prose-headings:font-serif prose-headings:italic prose-p:text-stone-600 prose-p:leading-relaxed">
              <Markdown>{note.content}</Markdown>
            </div>
          )}

          {activeTab === 'qa' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6">
                {note.questions.map((qa, idx) => (
                  <div key={idx} className="p-6 bg-stone-50 rounded-2xl border border-stone-100 group hover:border-stone-200 transition-all">
                    <div className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 bg-stone-900 text-white rounded-full flex items-center justify-center text-xs font-mono">
                        {idx + 1}
                      </div>
                      <div>
                        <h4 className="text-lg font-medium text-stone-900 mb-3">{qa.question}</h4>
                        <div className="flex items-start gap-2 text-stone-600">
                          <CheckCircle2 size={18} className="text-emerald-500 mt-1 flex-shrink-0" />
                          <p className="leading-relaxed">{qa.answer}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'diagrams' && (
            <div className="space-y-12">
              {note.diagrams.map((diagram, idx) => (
                <div key={idx}>
                  <h3 className="text-2xl font-serif italic text-stone-900 mb-6 text-center">{diagram.title}</h3>
                  <Mermaid chart={diagram.code} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="absolute left-[-9999px] top-[-9999px]">
        <PdfExportTemplate note={note} settings={pdfSettings} id="full-export-content" />
      </div>
    </div>
  );
};
