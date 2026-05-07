/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Sparkles, 
  Download, 
  Printer, 
  Share2, 
  Plus, 
  Trash2, 
  Layout, 
  Palette, 
  History, 
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Save,
  Copy,
  Info,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LKPDData, DEFAULT_LKPD, LKPDSection, LKPDDifficulty, LKPDActivityType } from './types';
import { generateLKPDContent } from './geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [data, setData] = useState<LKPDData>(DEFAULT_LKPD);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'form' | 'preview'>('form');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [history, setHistory] = useState<LKPDData[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const printableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load history from localStorage
    const saved = localStorage.getItem('lkpd_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setData(prev => ({ ...prev, [name]: value }));
  };

  const toggleActivityType = (type: LKPDActivityType) => {
    setData(prev => {
      const types = prev.activityTypes.includes(type)
        ? prev.activityTypes.filter(t => t !== type)
        : [...prev.activityTypes, type];
      return { ...prev, activityTypes: types };
    });
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateLKPDContent(data);
      const newData = { ...data, ...result };
      setData(newData);
      setHistory(prev => [newData, ...prev].slice(0, 10));
      localStorage.setItem('lkpd_history', JSON.stringify([newData, ...history].slice(0, 10)));
      setActiveTab('preview');
    } catch (error) {
      alert("Terjadi kesalahan saat membuat modul. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    const element = document.getElementById('lkpd-document');
    if (!element) return;

    // Show generating state or toast if needed
    setIsGenerating(true);

    try {
      // Temporarily hide elements that shouldn't be in the PDF
      const printHiddenElements = element.querySelectorAll('.print-hidden');
      printHiddenElements.forEach(el => (el as HTMLElement).style.display = 'none');

      const canvas = await html2canvas(element, {
        scale: 2, // Higher scale for better quality
        useCORS: true, // Allow cross-origin images
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${data.topic.replace(/\s+/g, '_')}_LKPD.pdf`);

      // Restore elements
      printHiddenElements.forEach(el => (el as HTMLElement).style.display = '');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. You can try using the Print button instead.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportDOCX = () => {
    const content = document.getElementById('lkpd-document')?.innerHTML;
    if (!content) return;

    const header = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' 
            xmlns:w='urn:schemas-microsoft-com:office:word' 
            xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Export DOCX</title>
      <style>
        body { font-family: 'Arial', sans-serif; }
        .print-hidden { display: none; }
        img { max-width: 100%; height: auto; }
      </style>
      </head><body>
    `;
    const footer = "</body></html>";
    const sourceHTML = header + content + footer;
    
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `${data.topic || 'LKPD'}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const handleLogoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setData(prev => ({ ...prev, logoUrl: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleSectionEdit = (id: string, content: string) => {
    setData(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === id ? { ...s, content } : s)
    }));
  };

  const addSection = () => {
    const newSection: LKPDSection = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'text',
      title: 'Bagian Baru',
      content: 'Tulis isi konten baru di sini...'
    };
    setData(prev => ({ ...prev, sections: [...prev.sections, newSection] }));
  };

  const removeSection = (id: string) => {
    setData(prev => ({ ...prev, sections: prev.sections.filter(s => s.id !== id) }));
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col">
      {/* Header */}
      <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-50 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
            <FileText size={24} />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">LKPD Generator AI</h1>
            <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">Modul Ajar Digital</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 hover:bg-neutral-100 rounded-full transition-colors relative"
            title="Riwayat"
          >
            <History size={20} />
            {history.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white"></span>
            )}
          </button>
          <div className="h-6 w-[1px] bg-neutral-200 mx-2"></div>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 bg-white border border-neutral-200 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-neutral-50 transition-all active:scale-95"
          >
            <Printer size={18} />
            <span>Cetak</span>
          </button>
          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-2 bg-neutral-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-neutral-800 transition-all active:scale-95 shadow-sm"
          >
            <Download size={18} />
            <span>Unduh PDF</span>
          </button>
          <button 
            onClick={handleExportDOCX}
            className="flex items-center gap-2 bg-white border border-neutral-200 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-neutral-50 transition-all active:scale-95 focus:ring-2 focus:ring-emerald-500"
            title="Unduh format Word"
          >
            <FileText size={18} />
            <span>DOCX</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row h-[calc(100vh-64px)] overflow-hidden">
        {/* Left Panel: Inputs */}
        <aside 
          className={cn(
            "md:w-[400px] bg-white border-r h-full flex flex-col transition-all duration-300 print:hidden shrink-0",
            !isSidebarOpen && "md:w-0 overflow-hidden border-r-0"
          )}
        >
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
            <div className="space-y-6">
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Layout size={18} className="text-emerald-600" />
                  <h2 className="font-bold text-sm uppercase tracking-widest text-neutral-500">Identitas Sekolah</h2>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Nama Sekolah</label>
                    <input 
                      type="text" 
                      name="schoolName"
                      value={data.schoolName}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Mata Pelajaran</label>
                      <input 
                        type="text" 
                        name="subject"
                        value={data.subject}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Fase / Kelas</label>
                      <input 
                        type="text" 
                        name="phase"
                        value={data.phase}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Semester</label>
                      <select 
                        name="semester"
                        value={data.semester}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Alokasi Waktu</label>
                      <input 
                        type="text" 
                        name="timeAllocation"
                        value={data.timeAllocation}
                        onChange={handleInputChange}
                        placeholder="Contoh: 2 x 35 Menit"
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <div className="h-[1px] bg-neutral-100"></div>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={18} className="text-emerald-600" />
                  <h2 className="font-bold text-sm uppercase tracking-widest text-neutral-500">Detail Materi & Model</h2>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Topik / Materi Utama</label>
                    <input 
                      type="text" 
                      name="topic"
                      value={data.topic}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none hover:border-emerald-200 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Subtopik</label>
                    <input 
                      type="text" 
                      name="subTopic"
                      value={data.subTopic}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Model Pembelajaran</label>
                      <select 
                        name="learningModel"
                        value={data.learningModel}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option value="">Pilih Model</option>
                        <option value="Project Based Learning (PjBL)">PjBL</option>
                        <option value="Problem Based Learning (PBL)">PBL</option>
                        <option value="Discovery Learning">Discovery Learning</option>
                        <option value="Inquiry Learning">Inquiry Learning</option>
                        <option value="Cooperative Learning">Cooperative Learning</option>
                        <option value="Contextual Teaching & Learning">CTL</option>
                        <option value="Direct Instruction">Direct Instruction</option>
                        <option value="TPACK">TPACK</option>
                        <option value="STEAM">STEAM</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-neutral-600">Kesulitan</label>
                      <select 
                        name="difficulty"
                        value={data.difficulty}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option value="Mudah">Mudah</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Sulit">Sulit</option>
                        <option value="HOTS">HOTS</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Tujuan Pembelajaran</label>
                    <textarea 
                      name="learningGoal"
                      rows={3}
                      value={data.learningGoal}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Karakteristik & Kata Kunci</label>
                    <div className="grid grid-cols-2 gap-3">
                      <input 
                        type="text" 
                        name="studentCharacteristics"
                        placeholder="Karakteristik Siswa"
                        value={data.studentCharacteristics}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                      <input 
                        type="text" 
                        name="keywords"
                        placeholder="Kata Kunci"
                        value={data.keywords}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Jumlah Aktivitas/Soal</label>
                    <input 
                      type="number" 
                      name="itemCount"
                      value={data.itemCount}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Gaya Bahasa</label>
                    <select 
                      name="languageStyle"
                      value={data.languageStyle}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="Formal Berwibawa">Formal Berwibawa</option>
                      <option value="Formal tapi Ramah">Formal tapi Ramah</option>
                      <option value="Ceria & Interaktif (SD)">Ceria & Interaktif (SD)</option>
                      <option value="Ringkas & Padat">Ringkas & Padat</option>
                      <option value="Siswa Lanjutan (High School)">Siswa Lanjutan (High School)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Opsi Aktivitas</label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {['Pilihan Ganda', 'Isian', 'Uraian', 'Diskusi', 'Eksperimen', 'Proyek', 'Refleksi'].map((type) => (
                        <button
                          key={type}
                          onClick={() => toggleActivityType(type as LKPDActivityType)}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                            data.activityTypes.includes(type as LKPDActivityType)
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-white text-neutral-600 border-neutral-200 hover:border-emerald-300"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <div className="h-[1px] bg-neutral-100"></div>

              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Palette size={18} className="text-emerald-600" />
                  <h2 className="font-bold text-sm uppercase tracking-widest text-neutral-500">Visual & Guru</h2>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Logo Sekolah (Drag image here)</label>
                    <div 
                      className={cn(
                        "flex items-center gap-3 p-2 rounded-xl border-2 border-dashed transition-all",
                        data.logoUrl ? "border-emerald-200 bg-[#f9fefc]" : "border-neutral-200 bg-[#fafafa] hover:border-emerald-300"
                      )}
                      onDragOver={handleDragOver}
                      onDrop={handleLogoDrop}
                    >
                      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center text-neutral-400 border border-neutral-100 shadow-sm shrink-0">
                        {data.logoUrl ? <img src={data.logoUrl} className="w-full h-full object-contain rounded-lg" /> : <Plus size={16} />}
                      </div>
                      <input 
                        type="text" 
                        name="logoUrl"
                        placeholder="Paste URL or drag image..."
                        value={data.logoUrl || ''}
                        onChange={handleInputChange}
                        className="flex-1 bg-transparent border-none text-sm outline-none placeholder:text-neutral-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Warna Tema</label>
                    <div className="flex gap-3">
                      {['#059669', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#171717'].map(color => (
                        <button
                          key={color}
                          onClick={() => setData(prev => ({ ...prev, themeColor: color }))}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-transform",
                            data.themeColor === color ? "scale-110 border-neutral-900 shadow-md" : "border-transparent"
                          )}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1.5 text-neutral-600">Identitas Guru</label>
                    <div className="space-y-3">
                      <input 
                        type="text" 
                        name="teacherName"
                        value={data.teacherName}
                        onChange={handleInputChange}
                        placeholder="Nama Lengkap & Gelar"
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={data.includeTeacherId}
                          onChange={(e) => setData(prev => ({ ...prev, includeTeacherId: e.target.checked }))}
                          className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-neutral-300"
                        />
                        <span className="text-xs font-medium text-neutral-600">Tampilkan Tanda Tangan</span>
                      </label>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
          
          <div className="p-6 border-t bg-neutral-50">
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full bg-emerald-600 text-white h-12 rounded-xl flex items-center justify-center gap-2 font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-lg shadow-emerald-200 active:scale-95"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="animate-spin" size={20} />
                  <span>Membuat Modul...</span>
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  <span>Generate LKPD</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Toggle Sidebar Button */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 w-4 h-12 bg-white border border-l-0 rounded-r-lg items-center justify-center hover:bg-neutral-50 transition-colors z-[60] print:hidden"
          style={{ left: isSidebarOpen ? '400px' : '0' }}
        >
          {isSidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Right Panel: Preview */}
        <div className={cn(
          "flex-1 flex flex-col h-full bg-neutral-100 overflow-y-auto custom-scrollbar p-6 md:p-10",
          "print:bg-white print:p-0 print:overflow-visible"
        )}>
          {/* Paper Container */}
          <div id="lkpd-document" className="max-w-[800px] w-full mx-auto shadow-2xl bg-white min-h-[1100px] flex flex-col print:shadow-none print:min-h-0 relative mb-10 print:mb-0">
            
            {/* Subject Indicator (Decorative) */}
            <div 
              className="h-2 w-full shrink-0"
              style={{ backgroundColor: data.themeColor }}
            />

            <div className="p-8 md:p-12 flex-1 flex flex-col">
              {/* Professional Letterhead (KOP SURAT) */}
              <div className="flex items-center gap-6 pb-6 mb-8 border-b-4 border-double border-neutral-900">
                {data.logoUrl ? (
                  <div className="w-24 h-24 rounded-xl overflow-hidden flex items-center justify-center bg-white shrink-0">
                    <img src={data.logoUrl} alt="Logo Sekolah" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                ) : (
                  <div className="w-24 h-24 bg-neutral-50 border-2 border-dashed border-neutral-200 rounded-xl flex items-center justify-center text-neutral-300 print:hidden shrink-0">
                    <ImageIcon size={40} />
                  </div>
                )}
                <div className="flex-1 text-center pr-12 md:pr-24">
                  <h2 className="text-xl font-bold uppercase tracking-tight leading-tight">{data.schoolName}</h2>
                  <p className="text-sm font-medium text-neutral-600 uppercase tracking-wide">Pemerintah Kota/Kabupaten Dinas Pendidikan</p>
                  <p className="text-xs text-neutral-500 mt-1 italic">Membangun Karakter Melalui Pendidikan Berkualitas</p>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1">
                {/* Title & Badge */}
                <div className="flex justify-between items-end mb-8">
                  <div>
                    <span 
                      className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-white mb-2"
                      style={{ backgroundColor: data.themeColor }}
                    >
                      Lembar Kerja Peserta Didik (LKPD)
                    </span>
                    <h1 className="text-3xl font-black leading-tight uppercase" style={{ color: data.themeColor }}>{data.topic}</h1>
                    <p className="text-lg font-bold text-neutral-500">{data.subTopic}</p>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <div className="flex items-center gap-2 bg-neutral-50 px-3 py-1 rounded-lg border border-neutral-100">
                      <Layout size={14} className="text-neutral-400" />
                      <span className="text-xs font-bold text-neutral-600 uppercase tracking-tighter">{data.phase}</span>
                    </div>
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{data.semester}</span>
                  </div>
                </div>

                {/* Info Bar */}
                <div className="grid grid-cols-4 gap-4 p-4 rounded-xl bg-neutral-50 border border-neutral-100 mb-8">
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-neutral-400">Mapel</span>
                    <p className="text-xs font-bold text-neutral-700 truncate">{data.subject}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-neutral-400">Guru</span>
                    <p className="text-xs font-bold text-neutral-700 truncate">{data.teacherName}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-neutral-400">Model</span>
                    <p className="text-xs font-bold text-neutral-700 truncate">{data.learningModel}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase font-bold text-neutral-400">Waktu</span>
                    <p className="text-xs font-bold text-neutral-700 truncate">{data.timeAllocation}</p>
                  </div>
                </div>

                {/* Identity Box for Student */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="border-2 border-neutral-200 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-400 uppercase">Nama Peserta Didik:</span>
                    <div className="h-4 border-b-2 border-neutral-100 flex-1 ml-3 border-dotted"></div>
                  </div>
                  <div className="border-2 border-neutral-200 rounded-xl p-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-400 uppercase">Kelas / No. Absen:</span>
                    <div className="h-4 border-b-2 border-neutral-100 flex-1 ml-3 border-dotted"></div>
                  </div>
                </div>

              {/* Illustration */}
              {data.imageUrl && (
                <div className="mb-10 rounded-3xl overflow-hidden shadow-lg border-4 border-white group relative">
                  <img src={data.imageUrl} alt="Ilustrasi Materi" className="w-full h-auto object-cover" referrerPolicy="no-referrer" />
                  <button 
                    onClick={() => setData(prev => ({ ...prev, imageUrl: `${prev.imageUrl?.split('?')[0]}?random=${Math.random()}` }))}
                    className="absolute top-4 right-4 bg-white border border-neutral-100 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm print:hidden print-hidden"
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
              )}

              {/* Main Content Sections */}
              <div className="space-y-12">
                {data.sections.map((section, idx) => (
                  <div key={section.id} className="group relative">
                    <div className="flex items-center gap-3 mb-4">
                      <div 
                        className="w-1.5 h-6 rounded-full" 
                        style={{ backgroundColor: data.themeColor }}
                      />
                      <h3 className="text-xl font-bold tracking-tight">{section.title}</h3>
                      <button 
                        onClick={() => removeSection(section.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all print:hidden print-hidden"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div 
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => handleSectionEdit(section.id, e.currentTarget.innerText)}
                      className="text-neutral-700 leading-relaxed whitespace-pre-wrap outline-none p-4 hover:bg-neutral-50 rounded-xl transition-colors border-2 border-transparent focus:border-emerald-500/10"
                    >
                      {section.content}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Section Button */}
              <button 
                onClick={addSection}
                className="mt-10 py-4 border-2 border-dashed border-neutral-200 rounded-3xl flex items-center justify-center gap-3 text-neutral-400 hover:text-emerald-600 hover:border-emerald-200 transition-all group print:hidden print-hidden"
              >
                <div className="w-8 h-8 rounded-full bg-neutral-50 group-hover:bg-emerald-50 flex items-center justify-center">
                  <Plus size={20} />
                </div>
                <span className="font-bold">Tambah Bagian Baru</span>
              </button>
            </div>

            {/* Footer Identitas */}
            <div className="mt-20 pt-10 border-t border-neutral-100 flex justify-between items-end italic text-neutral-400 text-sm">
                <div>
                  <p>Diunduh via LKPD Generator AI</p>
                  <p>© {new Date().getFullYear()} Guru Profesional</p>
                </div>
                {data.includeTeacherId && (
                  <div className="text-right not-italic">
                    <p className="text-neutral-400">Tanda Tangan Guru</p>
                    <div className="h-16 w-44 border-b border-neutral-200 border-dotted mb-2 relative">
                      {/* Signature placeholder for teacher */}
                    </div>
                    <p className="font-bold text-neutral-800 text-base">{data.teacherName}</p>
                    <p className="text-xs text-neutral-500">NIP. ....................................</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* History Slide-over */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-neutral-900/20 backdrop-blur-sm z-[100] print:hidden"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed right-0 top-0 bottom-0 w-80 bg-white shadow-2xl z-[110] p-6 flex flex-col print:hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="font-bold text-xl">Riwayat LKPD</h2>
                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-neutral-100 rounded-full transition-colors">
                  <ChevronRight size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4">
                {history.length === 0 ? (
                  <div className="text-center py-20 text-neutral-400">
                    <History size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Belum ada riwayat</p>
                  </div>
                ) : (
                  history.map((h, i) => (
                    <button 
                      key={i}
                      onClick={() => { setData(h); setShowHistory(false); }}
                      className="w-full text-left p-4 rounded-2xl hover:bg-neutral-50 border border-neutral-100 transition-all group"
                    >
                      <p className="font-bold text-neutral-800 line-clamp-1">{h.topic}</p>
                      <p className="text-xs text-neutral-500">{h.subject} • {h.phase}</p>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e7e5; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #d1d5db; }

        @media print {
          @page {
            margin: 20mm;
            size: A4;
          }
          body { overflow: visible !important; height: auto !important; }
          .min-h-screen { min-height: 0 !important; }
          main { height: auto !important; overflow: visible !important; }
        }
      `}</style>
    </div>
  );
}

function MetadataField({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 w-28 shrink-0">{label}:</span>
      <span className="text-sm font-semibold text-neutral-800 border-b border-neutral-100 flex-1">{value}</span>
    </div>
  );
}
