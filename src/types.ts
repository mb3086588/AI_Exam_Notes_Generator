export interface QuestionAnswer {
  question: string;
  answer: string;
}

export interface Diagram {
  title: string;
  code: string;
}

export interface ExamNote {
  id?: string;
  userId: string;
  topic: string;
  subject: string;
  content: string;
  questions: QuestionAnswer[];
  diagrams: Diagram[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  createdAt: string;
}
