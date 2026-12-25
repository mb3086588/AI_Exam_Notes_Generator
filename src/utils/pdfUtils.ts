import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
// @ts-ignore
import html2pdf from 'html2pdf.js';

// Polyfill for html2pdf which often expects these on the window object
if (typeof window !== 'undefined') {
  (window as any).html2canvas = html2canvas;
  (window as any).jsPDF = jsPDF;
}

export const exportToPdf = async (elementId: string, filename: string) => {
  const element = document.getElementById(elementId);
  if (!element) return;

  // Wait for Mermaid diagrams to fully render
  await new Promise(resolve => setTimeout(resolve, 1500));

  const opt = {
    margin: 15,
    filename: `${filename.replace(/\s+/g, '_')}_Study_Guide.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true, 
      letterRendering: true,
      backgroundColor: '#ffffff',
      logging: true,
      scrollY: 0,
      windowWidth: 800
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  } as any;

  try {
    // Handle potential ESM/CommonJS import variations
    const html2pdfFunc = (html2pdf as any).default || html2pdf;
    const exporter = typeof html2pdfFunc === 'function' ? html2pdfFunc() : null;
    
    if (!exporter) {
      throw new Error('html2pdf library not initialized correctly. Please check if the library is installed.');
    }
    await exporter.set(opt).from(element).save();
  } catch (error: any) {
    console.error('Detailed PDF Export Error:', error);
    const errorMessage = error?.message || 'Unknown error';
    throw new Error(`PDF Export failed: ${errorMessage}. Please try again or check the console for details.`);
  }
};
