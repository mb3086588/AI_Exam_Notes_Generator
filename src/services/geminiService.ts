import { GoogleGenAI, Type } from "@google/genai";
import { ExamNote, QuestionAnswer, Diagram } from "../types";

const getApiKey = () => {
  // Try multiple common naming conventions
  const key = process.env.GEMINI_API_KEY || 
              (import.meta as any).env?.VITE_GEMINI_API_KEY || 
              (window as any).process?.env?.GEMINI_API_KEY;

  if (!key || key === "undefined" || key === "null") {
    throw new Error("API Key Missing: Please ensure GEMINI_API_KEY is set in your environment variables or .env file.");
  }
  return key;
};

export async function generateExamNotes(topic: string, subject: string): Promise<Partial<ExamNote>> {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  
  // Using gemini-2.5-flash for better availability and speed
  const model = "gemini-2.5-flash";
  
  const prompt = `Generate comprehensive exam notes for the topic "${topic}" in the subject "${subject}".
  The notes should be extremely detailed, covering all key concepts, theories, and practical applications.
  
  Requirements:
  1. Detailed Markdown content (aim for a very long, structured explanation).
  2. Exactly 50 questions and answers for practice.
  3. Exactly 5 Mermaid.js diagrams (flowcharts, sequence diagrams, or class diagrams) that illustrate key concepts.
     CRITICAL MERMAID RULES:
     - You MUST wrap all node labels and subgraph titles in double quotes (e.g., A["Initial List: [1, 2, 3]"] and \`subgraph "My Subgraph"\`).
     - For edge labels, you MUST use the syntax \`A -->|"Label Text"| B\`. DO NOT use \`A -- "Label Text" B\` or \`A -- "Label Text" --> B\`.
     - Do NOT use numbers as subgraph names. Use valid alphanumeric IDs (e.g., \`subgraph sg1 ["Start Here"]\`).
  
  Return the response in JSON format.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "Detailed markdown notes" },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING }
                },
                required: ["question", "answer"]
              }
            },
            diagrams: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  code: { type: Type.STRING, description: "Mermaid.js code" }
                },
                required: ["title", "code"]
              }
            }
          },
          required: ["content", "questions", "diagrams"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
      topic,
      subject,
      content: data.content,
      questions: data.questions,
      diagrams: data.diagrams,
      createdAt: new Date().toISOString()
    };
  } catch (err: any) {
    console.error("Gemini API Error:", err);
    
    // Provide specific guidance based on common error messages
    const msg = err.message || "";
    if (msg.includes("API_KEY_INVALID")) {
      throw new Error("Invalid API Key: The key you provided is not valid. Please check it in AI Studio.");
    } else if (msg.includes("429") || msg.includes("quota")) {
      throw new Error("Quota Exceeded: You have reached your Gemini API limit. Please try again later.");
    } else if (msg.includes("location") || msg.includes("not available")) {
      throw new Error("Region Restricted: This model is not available in your current region.");
    }
    
    throw new Error(`AI Generation Failed: ${err.message || "Unknown error"}`);
  }
}
