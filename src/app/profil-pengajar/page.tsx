"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Download, 
  ExternalLink, 
  FileText, 
  ArrowLeft, 
  Menu, 
  X, 
  BookOpen, 
  HeartHandshake, 
  GraduationCap
} from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";

const OrganicShapeBlob = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path fill="currentColor" d="M47.7,-60.2C59.9,-51.7,66.6,-35,69.8,-18.2C73,-1.4,72.7,15.6,65.6,29.3C58.4,43.1,44.5,53.6,28.6,61.9C12.8,70.2,-5.1,76.2,-21.8,72.4C-38.5,68.6,-53.9,54.8,-63.9,38.3C-73.8,21.8,-78.3,2.6,-73.4,-13.7C-68.5,-30,-54.3,-43.3,-39.8,-52C-25.2,-60.7,-10.3,-64.8,3.9,-69.5C18.1,-74.2,35.5,-68.7,47.7,-60.2Z" transform="translate(100 100)" />
  </svg>
);

const SquiggleUnderline = () => (
  <svg className="absolute -bottom-2 left-0 w-full h-3 text-primary" viewBox="0 0 100 12" preserveAspectRatio="none">
    <path d="M0,8 C30,15 70,0 100,6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

export default function ProfilPengajarPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pdfUrl = "/profil-pengajar-v2.pdf";
  const pdfDownloadName = "Profil-Pengajar-Chal-Quranic.pdf";

  const navLinks = [
    { id: 'program', label: 'Program Belajar', href: '/#program' },
    { id: 'biaya', label: 'Paket & Biaya', href: '/#biaya' },
    { id: 'profil-pengajar', label: 'Profil Pengajar', href: '/profil-pengajar' },
    { id: 'galeri', label: 'Galeri', href: '/#galeri' },
    { id: 'testimoni', label: 'Testimoni', href: '/#testimoni' }
  ];

  return (
    <div className="min-h-screen bg-background font-sans overflow-x-hidden flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-background/95 backdrop-blur-md shadow-sm py-4 border-b border-slate-100">
        <div className="container mx-auto px-6 lg:px-12 flex items-center justify-between">
          <Link href="/" className="flex items-center shrink-0" aria-label="Chal Quranic - Beranda">
            <Image
              src="/logo.jpeg"
              alt="Logo Chal Quranic"
              width={140}
              height={56}
              className="h-12 w-auto object-contain"
              priority
            />
          </Link>
          
          {/* Desktop Nav */}
          <div className="hidden md:flex gap-4 lg:gap-8 text-sm lg:text-base font-extrabold text-foreground/70">
            {navLinks.map(link => {
              const isActive = link.id === 'profil-pengajar';
              return (
                <Link 
                  key={link.id} 
                  href={link.href} 
                  className={`relative px-4 py-2 transition-colors ${isActive ? 'text-primary' : 'hover:text-primary'}`}
                >
                  {isActive && (
                    <motion.div 
                      layoutId="activeNavBlobProfile"
                      className="absolute inset-0 -z-10 text-primary/10 flex items-center justify-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <OrganicShapeBlob className="w-full h-[180%] scale-150 rotate-12" />
                    </motion.div>
                  )}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <Link 
              href="/login" 
              className="px-3 sm:px-4 py-2 text-foreground font-bold hover:text-primary transition-colors text-xs sm:text-sm"
            >
              Masuk
            </Link>
            <Link 
              href="/daftar" 
              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-primary text-white rounded-full text-xs sm:text-sm font-bold hover:bg-rose-600 hover:scale-105 transition-all shadow-md shadow-primary/20 whitespace-nowrap"
            >
              Daftarkan Anak
            </Link>
            
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label="Menu navigasi"
              className="md:hidden p-2 text-foreground/80 hover:text-primary rounded-xl focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden px-6 pt-3 pb-4 border-t border-slate-100 flex flex-col gap-1 bg-white/95 backdrop-blur-md shadow-lg"
            >
              {navLinks.map(link => {
                const isActive = link.id === 'profil-pengajar';
                return (
                  <Link
                    key={link.id}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                      isActive 
                        ? 'bg-rose-50 text-primary font-extrabold' 
                        : 'text-foreground/80 hover:text-primary hover:bg-slate-50'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="flex-1 pt-28 pb-16 lg:pt-36 lg:pb-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-12 max-w-6xl">
          
          {/* Back link & breadcrumb */}
          <div className="mb-6">
            <Link 
              href="/" 
              className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>

          {/* Hero Header Section */}
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-4">
              Profil Pengajar{" "}
              <span className="relative inline-block text-primary">
                Chal Quranic
                <SquiggleUnderline />
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground font-medium leading-relaxed mb-8">
              Mengenal lebih dekat latar belakang, kompetensi, dan metode pendekatan pembelajaran Al-Qur&apos;an bersama Ustadzah Chaldea Kautsarini untuk mendampingi putra-putri Anda.
            </p>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <a
                href={pdfUrl}
                download={pdfDownloadName}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white rounded-full font-extrabold text-sm sm:text-base hover:bg-rose-600 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/25"
              >
                <Download className="w-5 h-5" />
                <span>Unduh PDF Profil</span>
              </a>

              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white text-foreground border border-slate-200 rounded-full font-extrabold text-sm sm:text-base hover:border-primary hover:text-primary hover:bg-slate-50 transition-all shadow-sm"
              >
                <ExternalLink className="w-5 h-5" />
                <span>Buka Layar Penuh</span>
              </a>
            </div>
          </div>

          {/* PDF Viewer Container */}
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
            {/* Viewer Top Toolbar */}
            <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5 font-bold text-slate-700 min-w-0">
                <FileText className="w-4 h-4 text-primary shrink-0" />
                <span className="truncate">Portofolio Pengajar — Chaldea Kautsarini</span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={pdfUrl}
                  download={pdfDownloadName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-primary hover:text-primary text-xs font-bold text-slate-700 transition-colors shadow-2xs"
                  title="Unduh dokumen PDF ke perangkat Anda"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-primary hover:text-primary text-xs font-bold text-slate-700 transition-colors shadow-2xs"
                  title="Buka dokumen PDF di tab baru peramban"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Layar Penuh</span>
                </a>
              </div>
            </div>

            {/* Embedded Iframe Viewer */}
            <div className="relative w-full h-[65vh] min-h-[500px] md:h-[820px] lg:h-[950px] bg-slate-100">
              <iframe
                src={`${pdfUrl}#toolbar=1&navpanes=0&scrollbar=1&view=FitH`}
                title="Profil Pengajar Chal Quranic"
                className="w-full h-full border-0"
              />
            </div>
          </div>

          {/* Mobile / Reading Notice */}
          <div className="mt-4 p-4 rounded-2xl bg-rose-50/60 border border-rose-100 text-foreground text-xs sm:text-sm flex items-start gap-3">
            <span className="text-base select-none">💡</span>
            <div className="leading-relaxed">
              <strong className="font-bold text-primary">Tips Membaca:</strong> Pada layar ponsel atau tablet, gunakan tombol <strong>Unduh PDF</strong> atau <strong>Buka Layar Penuh</strong> jika ingin memperbesar teks atau membaca dokumen dalam mode tampilan penuh peramban.
            </div>
          </div>

          {/* Key Value Cards */}
          <div className="mt-16 grid sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 lg:p-8 shadow-sm border border-slate-100 flex flex-col items-start">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-primary flex items-center justify-center mb-4">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-foreground mb-2">Pendidikan & Kompetensi</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Berpengalaman dalam membimbing anak-anak membaca Al-Qur&apos;an dari tingkat dasar (Iqro&apos;) hingga tahsin dan kelancaran bacaan.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 lg:p-8 shadow-sm border border-slate-100 flex flex-col items-start">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-foreground mb-2">Metode Ramah Anak</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Mengutamakan pendekatan yang sabar, hangat, dan menyenangkan agar anak merasa nyaman serta termotivasi untuk terus mengaji.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 lg:p-8 shadow-sm border border-slate-100 flex flex-col items-start">
              <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-foreground mb-2">Privat & Fleksibel</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Pilihan belajar langsung ke rumah (Palembang) atau kelas online interaktif dengan jadwal belajar yang dapat disesuaikan.
              </p>
            </div>
          </div>

          {/* Action CTA Card */}
          <div className="mt-16 bg-primary rounded-[2.5rem] p-8 sm:p-12 text-center text-white relative overflow-hidden shadow-2xl shadow-primary/20">
            <OrganicShapeBlob className="absolute top-0 right-0 w-[400px] h-[400px] text-white/10 -translate-y-1/2 translate-x-1/4" />
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-4 leading-tight">
                Mari Mulai Perjalanan Mengaji Buah Hati Bersama Kami
              </h2>
              <p className="text-white/90 text-sm sm:text-base mb-8 font-medium">
                Pendaftaran sangat mudah tanpa perlu membuat akun terlebih dahulu. Konsultasikan kebutuhan belajar ananda bersama kami.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/daftar"
                  className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-3.5 bg-white text-primary rounded-full font-extrabold text-base hover:scale-105 active:scale-95 transition-transform shadow-lg"
                >
                  Daftarkan Anak Sekarang
                </Link>
                <WhatsAppLink className="w-full sm:w-auto text-white hover:text-rose-100 font-bold text-base px-6 py-3.5 opacity-90 hover:opacity-100 transition-opacity border border-white/20 rounded-full justify-center">
                  Tanya via WhatsApp
                </WhatsAppLink>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-background border-t border-slate-200 py-12 text-slate-600 font-medium mt-auto">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="grid md:grid-cols-3 gap-8 items-start">
            <div>
              <Link href="/" className="inline-flex items-center mb-3" aria-label="Chal Quranic - Beranda">
                <Image
                  src="/logo.jpeg"
                  alt="Logo Chal Quranic"
                  width={120}
                  height={48}
                  className="h-10 w-auto object-contain"
                />
              </Link>
              <p className="text-sm text-muted-foreground">
                Mendampingi langkah kecil menuju generasi Qur&apos;ani dengan metode yang hangat dan personal.
              </p>
            </div>
            
            <div className="flex flex-col gap-2 text-sm font-bold">
              <span className="text-foreground font-extrabold text-base mb-1">Navigasi</span>
              <Link href="/#program" className="hover:text-primary transition-colors">Cara Belajar</Link>
              <Link href="/#biaya" className="hover:text-primary transition-colors">Biaya & Paket</Link>
              <Link href="/profil-pengajar" className="text-primary font-extrabold transition-colors">Profil Pengajar</Link>
              <Link href="/#galeri" className="hover:text-primary transition-colors">Galeri Dokumentasi</Link>
              <Link href="/#testimoni" className="hover:text-primary transition-colors">Testimoni</Link>
            </div>

            <div className="space-y-2 flex flex-col md:items-end">
              <span className="text-foreground font-extrabold text-base mb-1">Kontak & Lokasi</span>
              <p className="text-sm">📍 Palembang, Sumatera Selatan</p>
              <WhatsAppLink className="text-sm text-slate-600 hover:text-primary justify-end" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
