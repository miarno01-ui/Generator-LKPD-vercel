/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { LKPDData, LKPDSection } from "./types";

// Improved API key loading for compatibility with AI Studio and standard Vite environments (like Vercel)
const apiKey = process.env.GEMINI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY;

if (!apiKey) {
  console.warn(
    "GEMINI_API_KEY is not defined. Content generation will fail.\n" +
    "Please set GEMINI_API_KEY in your environment or VITE_GEMINI_API_KEY for Vite client-side builds."
  );
}

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function generateLKPDContent(data: LKPDData): Promise<Partial<LKPDData>> {
  const prompt = `
    Anda adalah asisten ahli kurikulum pendidikan di Indonesia (Kurikulum Merdeka).
    Buatkan konten LKPD (Lembar Kerja Peserta Didik) yang lengkap dan menarik berdasarkan data berikut:
    
    Nama Sekolah: ${data.schoolName}
    Mata Pelajaran: ${data.subject}
    Fase/Kelas: ${data.phase}
    Semester: ${data.semester}
    Topik: ${data.topic}
    Subtopik: ${data.subTopic}
    Tujuan Pembelajaran: ${data.learningGoal}
    Alokasi Waktu: ${data.timeAllocation}
    Model Pembelajaran: ${data.learningModel}
    Tingkat Kesulitan: ${data.difficulty}
    Jenis Aktivitas: ${data.activityTypes.join(", ")}
    Gaya Bahasa: ${data.languageStyle}
    Jumlah Soal/Latihan: ${data.itemCount}
    
    Instruksi Khusus (Bahasa Inggris):
    - Gunakan Bahasa Inggris (English) yang tepat sesuai dengan Fase/Kelas: ${data.phase}.
    - Sesuaikan tingkat kesulitan kosa kata (vocabulary) dan kompleksitas kalimat dengan level peserta didik.
    - Struktur WAJIB mencakup:
      1. Learning Objectives (Tujuan Pembelajaran).
      2. Study Instructions (Petunjuk Belajar).
      3. Summary of Materials (Ringkasan Materi).
      4. Main Activities: Untuk setiap jenis aktivitas yang dipilih (${data.activityTypes.join(", ")}), buatlah langkah-langkah kerja siswa yang SANGAT TERBIMBING (Step-by-Step).
      5. Exercise/Questions: Berikan ${data.itemCount} soal.
      6. Student Reflection.
    - Pastikan konten mendorong berpikir kritis.
    
    Hasilkan respons dalam format JSON dengan struktur:
    {
      "sections": [
        { "type": "text" | "activity" | "question" | "reflection", "title": "string", "content": "markdown/string" }
      ],
      "imageDescription": "Deskripsi singkat untuk mencari gambar ilustrasi yang relevan"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  title: { type: Type.STRING },
                  content: { type: Type.STRING }
                },
                required: ["type", "title", "content"]
              }
            },
            imageDescription: { type: Type.STRING }
          },
          required: ["sections", "imageDescription"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const sections: LKPDSection[] = (result.sections || []).map((s: any, index: number) => ({
      ...s,
      id: Math.random().toString(36).substr(2, 9)
    }));

    return {
      sections,
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(result.imageDescription || data.topic)}/800/400`
    };
  } catch (error) {
    console.error("Error generating LKPD:", error);
    throw error;
  }
}
