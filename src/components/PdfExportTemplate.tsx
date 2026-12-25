import React from 'react';
import { ExamNote } from '../types';
import Markdown from 'react-markdown';
import { Mermaid } from './Mermaid';
import { CheckCircle2 } from 'lucide-react';

interface PdfExportTemplateProps {
  note: ExamNote;
  settings: {
    fontSize: 'small' | 'medium' | 'large';
    showNotes: boolean;
    showQA: boolean;
    showDiagrams: boolean;
    twoColumnQA: boolean;
  };
  id: string;
}

export const PdfExportTemplate: React.FC<PdfExportTemplateProps> = ({ note, settings, id }) => {
  return (
    <div id={id} className={`w-[800px] bg-white p-12 ${
      settings.fontSize === 'small' ? 'text-sm' : settings.fontSize === 'large' ? 'text-xl' : 'text-base'
    }`}>
      <div className="mb-12 border-b border-stone-200 pb-8">
        <span className="text-xs font-mono uppercase tracking-widest text-stone-400 px-3 py-1 bg-stone-50 rounded-full border border-stone-100">
          {note.subject}
        </span>
        <h1 className="text-5xl font-serif italic text-stone-900 mt-6 mb-4">{note.topic}</h1>
        <p className="text-stone-500 font-sans text-lg">Complete Study Guide & Exam Preparation</p>
      </div>

      {settings.showNotes && (
        <section className="mb-16">
          <h2 className="text-3xl font-serif italic text-stone-900 mb-8 border-b border-stone-100 pb-4">I. Study Notes</h2>
          <div className={`prose prose-stone max-w-none prose-headings:font-serif prose-headings:italic prose-p:text-stone-600 prose-p:leading-relaxed ${
            settings.fontSize === 'small' ? 'prose-sm' : settings.fontSize === 'large' ? 'prose-lg' : ''
          }`}>
            <Markdown>{note.content}</Markdown>
          </div>
        </section>
      )}

      {settings.showQA && (
        <section className="mb-16 break-inside-avoid">
          <h2 className="text-3xl font-serif italic text-stone-900 mb-8 border-b border-stone-100 pb-4">II. Q&A Practice</h2>
          <div className={settings.twoColumnQA ? 'grid grid-cols-2 gap-4' : 'space-y-6'}>
            {note.questions.map((qa, idx) => (
              <div key={idx} className={`p-6 bg-stone-50 rounded-2xl border border-stone-100 break-inside-avoid ${settings.fontSize === 'small' ? 'p-4' : ''}`}>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-stone-900 text-white rounded-full flex items-center justify-center text-xs font-mono">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className={`font-medium text-stone-900 mb-3 ${settings.fontSize === 'small' ? 'text-base' : 'text-lg'}`}>{qa.question}</h4>
                    <div className="flex items-start gap-2 text-stone-600">
                      <CheckCircle2 size={18} className="text-emerald-500 mt-1 flex-shrink-0" />
                      <p className="leading-relaxed">{qa.answer}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {settings.showDiagrams && (
        <section className="break-inside-avoid">
          <h2 className="text-3xl font-serif italic text-stone-900 mb-8 border-b border-stone-100 pb-4">III. Visual Aids</h2>
          <div className="space-y-12">
            {note.diagrams.map((diagram, idx) => (
              <div key={idx} className="break-inside-avoid">
                <h3 className="text-2xl font-serif italic text-stone-900 mb-6 text-center">{diagram.title}</h3>
                <Mermaid chart={diagram.code} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
