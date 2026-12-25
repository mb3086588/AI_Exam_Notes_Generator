import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: true,
  theme: 'neutral',
  securityLevel: 'loose',
});

interface MermaidProps {
  chart: string;
}

const cleanMermaidCode = (code: string) => {
  if (!code) return code;
  
  return code.split('\n').map(line => {
    let modified = line;
    
    // Strip markdown list numbers (e.g., "1. ", "1) ", "1 - ", "1 ")
    modified = modified.replace(/^\s*\d+[\.\)\-]?\s+(?=[A-Za-z_"])/, '');
    
    // Strip lines that are just numbers with optional punctuation
    if (/^\s*\d+[\.\)\-]?\s*$/.test(modified)) return '';
    
    // Fix invalid edge labels with arrows: A -- "Label" --> B -> A -->|"Label"| B
    modified = modified.replace(/--\s*"([^"]+)"\s*-->/g, '-->|"$1"|');
    
    // Fix invalid edge labels with dashes: A -- "Label" --- B -> A ---|"Label"| B
    modified = modified.replace(/--\s*"([^"]+)"\s*---/g, '---|"$1"|');
    
    // Fix invalid edge labels missing the arrow: A -- "Label" B -> A -->|"Label"| B
    modified = modified.replace(/--\s*"([^"]+)"\s*(?=[^\s])/g, '-->|"$1"| ');
    
    // Skip node label quoting if the line already has quotes to avoid double quoting
    if (!modified.includes('"')) {
      // Fix NodeID[Label] -> NodeID["Label"]
      modified = modified.replace(/([A-Za-z0-9_]+)\[(.*?)\](?=\s*(?:-->|---|==>|-.->|<--|<==|<\.-|;|$))/g, (match, id, text) => {
        return `${id}["${text.replace(/"/g, "'")}"]`;
      });
      
      // Fix NodeID(Label) -> NodeID("Label")
      modified = modified.replace(/([A-Za-z0-9_]+)\((.*?)\)(?=\s*(?:-->|---|==>|-.->|<--|<==|<\.-|;|$))/g, (match, id, text) => {
        return `${id}("${text.replace(/"/g, "'")}")`;
      });
      
      // Fix NodeID{Label} -> NodeID{"Label"}
      modified = modified.replace(/([A-Za-z0-9_]+)\{(.*?)\}(?=\s*(?:-->|---|==>|-.->|<--|<==|<\.-|;|$))/g, (match, id, text) => {
        return `${id}{"${text.replace(/"/g, "'")}"}`;
      });
    }

    // Fix subgraph titles with special characters
    modified = modified.replace(/^(\s*subgraph\s+)(.+)$/, (match, prefix, title) => {
      // Separate comment if exists
      let actualTitle = title;
      let comment = '';
      const commentIndex = title.indexOf('%%');
      if (commentIndex !== -1) {
        actualTitle = title.substring(0, commentIndex);
        comment = title.substring(commentIndex);
      }
      
      actualTitle = actualTitle.trim();
      
      // If it's already in the format `id [label]`, quote the label
      const bracketMatch = actualTitle.match(/^([A-Za-z0-9_]+)\s*\[(.*?)\]$/);
      if (bracketMatch) {
        let id = bracketMatch[1];
        let label = bracketMatch[2];
        
        // Ensure ID is not just a number
        if (/^\d+$/.test(id)) {
          id = `sg_${id}`;
        }
        
        // Ensure label is quoted
        if (!label.startsWith('"') || !label.endsWith('"')) {
          label = `"${label.replace(/"/g, "'")}"`;
        }
        
        return `${prefix}${id} [${label}] ${comment}`;
      }
      
      // If it's just a title and doesn't have quotes, quote it
      if (!actualTitle.includes('"')) {
        // If it's just a number, prefix it
        if (/^\d+$/.test(actualTitle)) {
          return `${prefix}sg_${actualTitle} ${comment}`;
        }
        return `${prefix}"${actualTitle}" ${comment}`;
      }
      
      return match;
    });

    return modified;
  }).join('\n');
};

let renderQueue = Promise.resolve();

export const Mermaid: React.FC<MermaidProps> = ({ chart }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && chart) {
      const cleanedChart = cleanMermaidCode(chart);
      mermaid.contentLoaded();
      const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      
      const handleError = (err: any) => {
        console.error("Mermaid render error:", err);
        if (ref.current) {
          ref.current.innerHTML = `<div class="p-4 text-red-500 bg-red-50 rounded-md border border-red-200 text-sm">Failed to render diagram. The AI generated invalid Mermaid syntax.</div>`;
        }
        
        // Clean up any orphaned Mermaid error elements from the body
        const errorDiv = document.getElementById('d' + id);
        if (errorDiv) errorDiv.remove();
        const errorSvg = document.getElementById(id);
        if (errorSvg) errorSvg.remove();
        
        // Fallback cleanup for any stuck mermaid error elements in the body
        document.querySelectorAll('body > [id^="dmermaid-"], body > [id^="mermaid-"]').forEach(el => el.remove());
      };

      renderQueue = renderQueue.then(() => {
        return new Promise<void>((resolve) => {
          try {
            mermaid.render(id, cleanedChart).then((result) => {
              if (ref.current) {
                ref.current.innerHTML = result.svg;
              }
              resolve();
            }).catch((err) => {
              handleError(err);
              resolve();
            });
          } catch (err) {
            handleError(err);
            resolve();
          }
        });
      });
    }
  }, [chart]);

  return <div key={chart} ref={ref} className="mermaid flex justify-center my-8 p-4 bg-white rounded-xl border border-stone-200 overflow-x-auto" />;
};
