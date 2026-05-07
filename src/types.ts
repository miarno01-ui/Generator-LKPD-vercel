/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LKPDDifficulty = 'Mudah' | 'Sedang' | 'Sulit' | 'HOTS';
export type LKPDActivityType = 
  | 'Pilihan Ganda' 
  | 'Isian' 
  | 'Menjodohkan' 
  | 'Uraian' 
  | 'Diskusi' 
  | 'Eksperimen' 
  | 'Proyek' 
  | 'Refleksi';

export type LKPDPurpose = 'Latihan' | 'Asesmen Formatif' | 'Asesmen Sumatif' | 'Proyek';

export interface LKPDSection {
  id: string;
  type: 'text' | 'image' | 'activity' | 'question' | 'reflection' | 'rubric';
  title: string;
  content: string;
  metadata?: any;
}

export interface LKPDData {
  schoolName: string;
  subject: string;
  phase: string;
  semester: string;
  topic: string;
  subTopic: string;
  learningGoal: string;
  achievement: string;
  timeAllocation: string;
  learningModel: string;
  learningMethod: string;
  difficulty: LKPDDifficulty;
  studentCharacteristics: string;
  keywords: string;
  itemCount: number;
  activityTypes: LKPDActivityType[];
  languageStyle: string;
  themeColor: string;
  teacherName: string;
  includeTeacherId: boolean;
  logoUrl?: string;
  sections: LKPDSection[];
  imageUrl?: string;
}

export const DEFAULT_LKPD: LKPDData = {
  schoolName: "",
  subject: "",
  phase: "",
  semester: "Ganjil",
  topic: "",
  subTopic: "",
  learningGoal: "",
  achievement: "",
  timeAllocation: "",
  learningModel: "",
  learningMethod: "",
  difficulty: "Sedang",
  studentCharacteristics: "",
  keywords: "",
  itemCount: 5,
  activityTypes: ["Eksperimen"],
  languageStyle: "Formal",
  themeColor: "#22c55e", // Green-500
  teacherName: "",
  includeTeacherId: true,
  sections: [
    {
      id: "1",
      type: "text",
      title: "I. Learning Objectives",
      content: "[Generated Learning Objectives will appear here]"
    }
  ],
};
