"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, MapPin, Globe, CheckCircle2, Quote, Menu, X, BookOpen, Sparkles, Calculator, Languages, Download, ExternalLink, Info, CalendarCheck, ShieldCheck } from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";

type DurationOption = 1 | 2 | 3;

const LEARNING_PACKAGES = [
  {
    id: 1,
    number: "01",
    category: "SINGLE",
    name: "Tahsin Al-Qur'an",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp300.000", 2: "Rp580.000", 3: "Rp840.000" },
    materials: [
      "Tahsin atau perbaikan bacaan Al-Qur'an.",
      "Pengenalan dan penerapan ilmu Tajwid.",
      "Latihan membaca dan koreksi bacaan."
    ],
    note: "Tahsin sudah mencakup Tajwid. Paket ini tidak mewajibkan hafalan."
  },
  {
    id: 2,
    number: "02",
    category: "SINGLE",
    name: "Tahfiz Al-Qur'an",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp340.000", 2: "Rp660.000", 3: "Rp960.000" },
    materials: [
      "Tahsin dan Tajwid sebagai dasar.",
      "Pendampingan hafalan ayat atau surah.",
      "Murojaah atau pengulangan hafalan.",
      "Penyimakan hafalan secara intensif oleh guru."
    ],
    note: "Setiap program Tahfiz wajib mencakup Tahsin dan Tajwid sebagai dasar. Guru memberikan perhatian lebih untuk menyimak hafalan sampai anak benar-benar hafal."
  },
  {
    id: 3,
    number: "03",
    category: "SINGLE",
    name: "Calistung",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp300.000", 2: "Rp580.000", 3: "Rp840.000" },
    materials: [
      "Belajar membaca.",
      "Belajar menulis.",
      "Berhitung dasar.",
      "Latihan sesuai kemampuan dan perkembangan anak."
    ],
    note: null
  },
  {
    id: 4,
    number: "04",
    category: "SINGLE",
    name: "Bahasa Arab Dasar",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp300.000", 2: "Rp580.000", 3: "Rp840.000" },
    materials: [
      "Pengenalan kosakata Bahasa Arab sehari-hari.",
      "Pengucapan dan percakapan sederhana.",
      "Membaca kata atau kalimat sederhana.",
      "Latihan penggunaan kosakata dalam kehidupan sehari-hari."
    ],
    note: null
  },
  {
    id: 5,
    number: "05",
    category: "COMBO",
    name: "Quranic Plus",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp350.000", 2: "Rp680.000", 3: "Rp990.000" },
    materials: [
      "Tahsin dan Tajwid.",
      "Kosakata Bahasa Arab.",
      "Percakapan sederhana.",
      "Latihan membaca dan penerapan materi."
    ],
    note: "Tidak mewajibkan hafalan.",
    distribution: [
      "Pertemuan 1: Tahsin dan Tajwid.",
      "Pertemuan 2: Kosakata atau percakapan Bahasa Arab.",
      "Pertemuan 3: Tahsin dan latihan bacaan.",
      "Pertemuan 4: Membaca Bahasa Arab atau evaluasi pembelajaran."
    ]
  },
  {
    id: 6,
    number: "06",
    category: "COMBO",
    name: "Quranic Tahfiz Plus",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp390.000", 2: "Rp760.000", 3: "Rp1.110.000" },
    materials: [
      "Tahsin dan Tajwid.",
      "Tahfiz atau pendampingan hafalan.",
      "Murojaah.",
      "Kosakata dan percakapan Bahasa Arab."
    ],
    note: null,
    distribution: [
      "Pertemuan 1: Tahsin, Tajwid, dan hafalan.",
      "Pertemuan 2: Bahasa Arab.",
      "Pertemuan 3: Tahfiz dan Murojaah.",
      "Pertemuan 4: Bahasa Arab dan evaluasi pembelajaran."
    ]
  },
  {
    id: 7,
    number: "07",
    category: "COMBO",
    name: "Calistung Quranic",
    durationPerSession: "Minimal 1 jam / pertemuan",
    prices: { 1: "Rp350.000", 2: "Rp680.000", 3: "Rp990.000" },
    materials: [
      "Membaca, menulis, dan berhitung dasar.",
      "Tahsin dan Tajwid.",
      "Latihan membaca Al-Qur'an.",
      "Penguatan materi sesuai kemampuan anak."
    ],
    note: null,
    distribution: [
      "Pertemuan 1: Membaca dan menulis.",
      "Pertemuan 2: Tahsin dan Tajwid.",
      "Pertemuan 3: Berhitung atau membaca.",
      "Pertemuan 4: Tahsin dan evaluasi pembelajaran."
    ]
  },
  {
    id: 8,
    number: "08",
    category: "COMBO",
    name: "Complete Learning",
    durationPerSession: "Khusus: 1 jam 30 menit / pertemuan",
    isSpecialDuration: true,
    prices: { 1: "Rp450.000", 2: "Rp880.000", 3: "Rp1.290.000" },
    materials: [
      "Tahsin dan Tajwid.",
      "Tahfiz dan Murojaah.",
      "Calistung.",
      "Bahasa Arab Dasar."
    ],
    note: "Paket dengan cakupan materi paling lengkap. Durasi khusus: 1 jam 30 menit per pertemuan.",
    distribution: [
      "Pertemuan 1: Tahsin, Tajwid, dan Tahfiz.",
      "Pertemuan 2: Calistung.",
      "Pertemuan 3: Tahfiz dan Murojaah.",
      "Pertemuan 4: Bahasa Arab dan evaluasi pembelajaran."
    ]
  }
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8 } }
};

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

// A tasteful hand-drawn underline SVG component
const SquiggleUnderline = () => (
  <svg className="absolute -bottom-2 left-0 w-full h-3 text-primary" viewBox="0 0 100 12" preserveAspectRatio="none">
    <path d="M0,8 C30,15 70,0 100,6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

// Organic shape SVG mask/path component
const OrganicShapeBlob = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path fill="currentColor" d="M47.7,-60.2C59.9,-51.7,66.6,-35,69.8,-18.2C73,-1.4,72.7,15.6,65.6,29.3C58.4,43.1,44.5,53.6,28.6,61.9C12.8,70.2,-5.1,76.2,-21.8,72.4C-38.5,68.6,-53.9,54.8,-63.9,38.3C-73.8,21.8,-78.3,2.6,-73.4,-13.7C-68.5,-30,-54.3,-43.3,-39.8,-52C-25.2,-60.7,-10.3,-64.8,3.9,-69.5C18.1,-74.2,35.5,-68.7,47.7,-60.2Z" transform="translate(100 100)" />
  </svg>
);

export default function Home() {
  const [showMoreGallery, setShowMoreGallery] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>(1);
  const [packageFilter, setPackageFilter] = useState<"ALL" | "SINGLE" | "COMBO">("ALL");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);

      const sections = ['program', 'biaya', 'galeri', 'testimoni'];
      let current = "";
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          // Adjust threshold so that when a section is roughly in the middle of the viewport it becomes active
          if (rect.top <= 200 && rect.bottom >= 200) {
            current = section;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { id: 'program', label: 'Program Belajar', href: '#program' },
    { id: 'biaya', label: 'Paket & Biaya', href: '#biaya' },
    { id: 'profil-pengajar', label: 'Profil Pengajar', href: '/profil-pengajar' },
    { id: 'galeri', label: 'Galeri', href: '#galeri' },
    { id: 'testimoni', label: 'Testimoni', href: '#testimoni' }
  ];

  return (
    <div className="min-h-screen bg-background font-sans overflow-x-hidden">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-background shadow-md py-4' : 'bg-transparent py-6'}`}>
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
          <div className="hidden md:flex gap-4 lg:gap-8 text-sm lg:text-base font-extrabold text-foreground/70">
            {navLinks.map(link => (
              <Link 
                key={link.id} 
                href={link.href} 
                className={`relative px-4 py-2 transition-colors ${activeSection === link.id ? 'text-primary' : 'hover:text-primary'}`}
              >
                {activeSection === link.id && (
                  <motion.div 
                    layoutId="activeNavBlob"
                    className="absolute inset-0 -z-10 text-primary/10 flex items-center justify-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <OrganicShapeBlob className="w-full h-[180%] scale-150 rotate-12" />
                  </motion.div>
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            ))}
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

            {/* Mobile Hamburger Toggle */}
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
              {navLinks.map(link => (
                <Link
                  key={link.id}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                    activeSection === link.id 
                      ? 'bg-rose-50 text-primary font-extrabold' 
                      : 'text-foreground/80 hover:text-primary hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main>
        {/* HERO SECTION */}
        <section className="relative pt-32 pb-12 lg:pt-40 lg:pb-16">
          <div className="container mx-auto px-6 lg:px-12 relative z-10">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              
              <motion.div 
                className="lg:col-span-6 max-w-2xl"
                initial="hidden"
                animate="visible"
                variants={stagger}
              >
                <motion.h1 
                  variants={fadeUp} 
                  className="text-4xl md:text-5xl lg:text-[3.5rem] font-extrabold text-foreground leading-[1.1] mb-5"
                >
                  Bantu anak tumbuh <br className="hidden md:block"/>
                  dekat dengan <br className="hidden md:block"/>
                  <span className="relative inline-block text-primary">
                    Al-Qur&apos;an.
                    <SquiggleUnderline />
                  </span>
                </motion.h1>
                
                <motion.p variants={fadeUp} className="text-lg lg:text-xl text-muted-foreground mb-6 font-medium leading-relaxed">
                  Les ngaji privat untuk anak. Waktu belajar bebas disesuaikan dengan rutinitas keluarga, di Palembang maupun online.
                </motion.p>
                
                <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2.5 text-xs lg:text-sm font-extrabold text-foreground/60 mb-8">
                  <span>Online dari mana saja</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                  <span>Privat ke Palembang</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                  <span>Fleksibel</span>
                </motion.div>

                <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <Link 
                    href="/daftar" 
                    className="inline-flex justify-center items-center px-8 py-4 bg-primary text-white rounded-full font-extrabold text-lg hover:bg-rose-600 hover:-translate-y-1 transition-all shadow-xl shadow-primary/30"
                  >
                    Daftarkan Anak
                  </Link>
                  <Link href="#program" className="text-foreground hover:text-primary px-4 py-2 font-bold text-base transition-colors">
                    Pelajari Program
                  </Link>
                </motion.div>
              </motion.div>

              <motion.div 
                className="lg:col-span-6 relative mt-10 lg:mt-0"
                initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 1 }}
              >
                {/* Organic Blue Frame Visual Signature */}
                <div className="absolute inset-0 bg-secondary rounded-[2.5rem] rotate-3 scale-[1.05]" />
                
                <div className="relative h-[360px] lg:h-[420px] w-full rounded-[2.5rem] overflow-hidden border-[8px] border-white shadow-2xl">
                  <Image 
                    src="/images/learning/WhatsApp Image 2026-09-25 at 07.07.23.jpeg"
                    alt="Pengajar mendampingi anak belajar Al-Quran"
                    fill
                    className="object-cover"
                    priority
                  />
                  {/* Subtle warm overlay to blend with theme */}
                  <div className="absolute inset-0 bg-primary/5 mix-blend-multiply" />
                </div>
                
                {/* Floating Trust Element */}
                <motion.div 
                  className="absolute -bottom-8 -left-4 lg:-left-12 bg-white px-6 py-4 rounded-3xl shadow-2xl flex items-center gap-4 border border-slate-100"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.8, type: "spring", stiffness: 100 }}
                >
                  <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center shrink-0">
                    <Clock className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <p className="font-extrabold text-foreground text-lg">Jadwal Fleksibel</p>
                    <p className="text-muted-foreground font-medium text-sm">Ayah Bunda yang tentukan</p>
                  </div>
                </motion.div>
                
                {/* Decorative blob */}
                <OrganicShapeBlob className="absolute -top-16 -right-16 w-48 h-48 text-accent/50 -z-10 rotate-45" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* STORYTELLING: THE PARENT'S REALITY */}
        <section className="py-24 lg:py-32 relative">
          <div className="container mx-auto px-6 lg:px-12">
            <motion.div 
              className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={stagger}
            >
              <div className="relative order-2 lg:order-1 h-[400px] lg:h-[500px] w-full lg:w-[90%] bg-white rounded-[3rem] shadow-2xl shadow-primary/10 border border-slate-100 flex flex-col items-center justify-center p-8 overflow-hidden">
                <OrganicShapeBlob className="absolute -top-10 -left-10 w-64 h-64 text-secondary/10 -z-10 rotate-45" />
                <OrganicShapeBlob className="absolute -bottom-20 -right-10 w-80 h-80 text-primary/10 -z-10" />
                
                {/* Visual: Calendar / Flexible Schedule */}
                <div className="relative w-full max-w-sm">
                  {/* Main Calendar Card */}
                  <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 relative z-10">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="font-extrabold text-lg text-foreground">Jadwal Mengaji</h4>
                      <div className="w-8 h-4 bg-primary/20 rounded-full flex items-center p-0.5">
                        <div className="w-3 h-3 bg-primary rounded-full translate-x-4"></div>
                      </div>
                    </div>
                    
                    {/* Days Row */}
                    <div className="grid grid-cols-7 gap-2 mb-6">
                      {['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((day, i) => (
                        <div key={i} className={`aspect-square rounded-xl flex items-center justify-center font-bold text-xs ${i === 3 ? 'bg-primary text-white shadow-md shadow-primary/30 scale-110' : 'bg-slate-50 text-slate-400'}`}>
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Time slots */}
                    <div className="space-y-3">
                      <div className="h-12 bg-slate-50 rounded-xl flex items-center px-4 border border-slate-100">
                        <div className="w-2 h-2 rounded-full bg-slate-300 mr-3"></div>
                        <div className="h-2.5 w-24 bg-slate-200 rounded-full"></div>
                      </div>
                      <div className="h-12 bg-rose-50/50 rounded-xl flex items-center px-4 border border-rose-100 relative overflow-hidden">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
                        <div className="w-2 h-2 rounded-full bg-primary mr-3"></div>
                        <div className="h-2.5 w-32 bg-rose-200 rounded-full"></div>
                      </div>
                    </div>
                  </div>

                  {/* Floating Badge 1 */}
                  <motion.div 
                    className="absolute -right-6 -top-6 bg-white px-5 py-3 rounded-2xl shadow-xl border border-slate-100 flex items-center gap-3 z-20"
                    animate={{ y: [0, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                  >
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-extrabold text-sm">✓</div>
                    <p className="font-extrabold text-sm">Bebas Atur Waktu</p>
                  </motion.div>

                  {/* Floating Badge 2 */}
                  <motion.div 
                    className="absolute -left-8 -bottom-6 bg-secondary text-secondary-foreground px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 z-20 rotate-[-5deg]"
                    animate={{ y: [0, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 1 }}
                  >
                    <p className="font-extrabold text-sm">Fleksibel</p>
                  </motion.div>
                </div>
              </div>

              <div className="order-1 lg:order-2">
                <motion.h2 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-8">
                  Ayah Bunda punya kesibukan. <br/>
                  <span className="text-muted-foreground">Waktu belajar anak tetap bisa terjaga.</span>
                </motion.h2>
                <motion.p variants={fadeUp} className="text-xl text-foreground/80 font-medium leading-relaxed">
                  Kami mengerti rutinitas harian keluarga bisa sangat padat. Anak ada les lain, tugas sekolah, atau waktu istirahat yang tidak menentu.
                </motion.p>
                <motion.p variants={fadeUp} className="text-xl text-foreground/80 font-medium leading-relaxed mt-6">
                  Itulah mengapa Chal Quranic dirancang menyesuaikan dengan jadwal Anda, bukan sebaliknya. Membantu keluarga menghidupkan kembali kebiasaan baik tanpa tekanan.
                </motion.p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ONLINE & OFFLINE EXPERIENCES + 4 BIDANG PEMBELAJARAN */}
        <section id="program" className="py-24 lg:py-32 bg-slate-50 relative">
          <div className="absolute top-0 right-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5" />
          
          <div className="container mx-auto px-6 lg:px-12 relative z-10">
            {/* 4 Bidang Pembelajaran & Keunggulan Pendampingan (Dari Katalog Bagian 1 & 3) */}
            <motion.div
              className="mb-24 lg:mb-32"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={stagger}
            >
              <div className="text-center max-w-3xl mx-auto mb-14">
                <motion.span variants={fadeUp} className="inline-block px-4 py-1.5 rounded-full bg-secondary/15 text-secondary font-extrabold text-xs uppercase tracking-widest mb-4">
                  Mengenal Program Chal Quranic
                </motion.span>
                <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-4">
                  Empat Bidang Pembelajaran yang Ramah & Terarah
                </motion.h2>
                <motion.p variants={fadeUp} className="text-lg text-muted-foreground font-medium leading-relaxed">
                  Menemani proses belajar Al-Qur&apos;an, Calistung, dan Bahasa Arab Dasar dengan metode yang hangat, bertahap, serta menyesuaikan kemampuan masing-masing anak.
                </motion.p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                {[
                  {
                    icon: BookOpen,
                    color: "bg-teal-100 text-teal-700",
                    title: "Tahsin & Tajwid",
                    desc: "Perbaikan bacaan Al-Qur'an, pengenalan makharijul huruf, dan penerapan ilmu Tajwid secara bertahap."
                  },
                  {
                    icon: Sparkles,
                    color: "bg-amber-100 text-amber-700",
                    title: "Tahfiz Al-Qur'an",
                    desc: "Pendampingan hafalan ayat/surah, murojaah rutin, dan penyimakan intensif oleh guru."
                  },
                  {
                    icon: Calculator,
                    color: "bg-rose-100 text-primary",
                    title: "Calistung",
                    desc: "Membaca, menulis, dan berhitung dasar dengan latihan yang menyesuaikan ritme perkembangan anak."
                  },
                  {
                    icon: Languages,
                    color: "bg-blue-100 text-blue-700",
                    title: "Bahasa Arab Dasar",
                    desc: "Pengenalan kosakata sehari-hari, pengucapan, membaca kalimat, dan percakapan sederhana."
                  }
                ].map((field, idx) => {
                  const IconComp = field.icon;
                  return (
                    <motion.div
                      key={idx}
                      variants={fadeUp}
                      className="bg-white rounded-[2rem] p-6 lg:p-7 border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className={`w-14 h-14 rounded-2xl ${field.color} flex items-center justify-center mb-5`}>
                          <IconComp className="w-7 h-7" />
                        </div>
                        <h3 className="text-xl font-extrabold text-foreground mb-2">{field.title}</h3>
                        <p className="text-sm text-muted-foreground font-medium leading-relaxed">{field.desc}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Nilai Tambah Pendampingan & Guru Sesuai Keahlian */}
              <motion.div
                variants={fadeUp}
                className="grid lg:grid-cols-12 gap-6 items-stretch"
              >
                <div className="lg:col-span-7 bg-[#0F6E84] text-white rounded-[2.5rem] p-7 sm:p-9 shadow-lg relative overflow-hidden flex flex-col justify-between">
                  <div className="relative z-10">
                    <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-white text-xs font-extrabold uppercase tracking-wider mb-3">
                      Nilai Tambah Pendampingan (Khususnya Tahfiz)
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold leading-snug mb-4">
                      Bukan sekadar lebih banyak materi, tetapi pendampingan yang lebih intensif.
                    </h3>
                    <ul className="space-y-2.5 text-sm sm:text-base text-white/90 font-medium">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                        <span>Guru lebih fokus menyimak dan mendampingi anak ketika mengalami kesulitan menghafal.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                        <span>Memberikan kesempatan mengulang hafalan (murojaah) sesuai ritme masing-masing anak.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                        <span>Targetnya membantu anak benar-benar hafal dan semakin mudah memahami materi.</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-[2.5rem] p-7 sm:p-9 border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase tracking-wider mb-3">
                      Guru Sesuai Bidang Keahlian
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-foreground mb-3">
                      Ditangani Pengajar yang Tepat
                    </h3>
                    <p className="text-sm text-muted-foreground font-medium leading-relaxed mb-5">
                      Chal Quranic memungkinkan penugasan guru berdasarkan bidang keahlian, sehingga tidak semua materi harus diajarkan oleh satu guru yang sama:
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="font-extrabold text-sm text-foreground">Guru Al-Qur&apos;an</span>
                      <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">Tahsin & Tahfiz</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="font-extrabold text-sm text-foreground">Guru Calistung</span>
                      <span className="text-xs font-bold text-primary bg-rose-50 px-2.5 py-1 rounded-lg">Baca, Tulis, Hitung</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="font-extrabold text-sm text-foreground">Guru Bahasa Arab</span>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">Bahasa Arab Dasar</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            {/* Online Experience (Highlighted for wide reach) */}
            <motion.div 
              className="mb-24 lg:mb-40"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={stagger}
            >
              <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">
                <div className="lg:col-span-5">
                  <motion.div variants={fadeUp} className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                      <Globe className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-blue-900 tracking-wide">ONLINE</h3>
                  </motion.div>
                  <motion.h4 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-foreground leading-[1.1] mb-6">
                    Belajar online interaktif dari mana saja.
                  </motion.h4>
                  <motion.p variants={fadeUp} className="text-xl text-muted-foreground font-medium leading-relaxed mb-8">
                    Tidak berada di Palembang? Tidak masalah. Anak bisa mengaji menggunakan video interaktif yang didesain agar mereka tetap fokus, ceria, dan termotivasi seolah guru ada di samping mereka.
                  </motion.p>
                  <motion.div variants={fadeUp}>
                    <Link href="/register?type=online" className="text-blue-600 font-extrabold text-xl hover:underline decoration-4 underline-offset-4">
                      Daftar Kelas Online &rarr;
                    </Link>
                  </motion.div>
                </div>
                <motion.div variants={fadeUp} className="lg:col-span-7 relative">
                  <div className="relative h-[400px] lg:h-[500px] w-full rounded-[2.5rem] overflow-hidden group bg-[#1B2735]">
                    <Image 
                      src="/images/learning/WhatsApp Image 2026-09-25 at 07.08.52.jpeg"
                      alt="Anak belajar online"
                      fill
                      className="object-contain transition-transform duration-1000 group-hover:scale-105"
                    />
                  </div>
                </motion.div>
              </div>
            </motion.div>

            {/* Offline Experience */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={stagger}
            >
              <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">
                <motion.div variants={fadeUp} className="lg:col-span-7 relative order-2 lg:order-1 flex items-center justify-center">
                  <div className="absolute inset-0 bg-accent/40 rounded-[2.5rem] -rotate-3 scale-[1.02]" />
                  <div className="relative h-[400px] lg:h-[600px] w-full rounded-[2.5rem] bg-white border border-slate-100 flex flex-col items-center justify-center p-8 overflow-hidden z-10 shadow-xl">
                    <OrganicShapeBlob className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] text-slate-50 -z-10 rotate-12" />
                    
                    {/* Visual: Teacher going to house */}
                    <div className="flex items-center justify-between w-full max-w-sm relative">
                      {/* Dashed Path */}
                      <div className="absolute top-1/2 left-10 right-10 -translate-y-1/2 border-t-4 border-dashed border-slate-200 -z-10" />
                      
                      {/* Teacher Node */}
                      <div className="relative group">
                        <div className="w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center shadow-lg border-4 border-white relative z-10 group-hover:scale-110 transition-transform">
                          <CheckCircle2 className="w-10 h-10 text-primary" />
                        </div>
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 font-extrabold text-sm text-slate-400 whitespace-nowrap">Pengajar</div>
                      </div>

                      {/* Moving Car/Pin (Animated) */}
                      <motion.div 
                        className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-primary rounded-full shadow-md flex items-center justify-center z-10"
                        initial={{ left: "20%" }}
                        animate={{ left: "70%" }}
                        transition={{ repeat: Infinity, duration: 3, repeatType: "reverse", ease: "easeInOut" }}
                      >
                        <div className="w-3 h-3 bg-white rounded-full" />
                      </motion.div>

                      {/* Home Node */}
                      <div className="relative group">
                        <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center shadow-lg border-4 border-white relative z-10 group-hover:scale-110 transition-transform">
                          <MapPin className="w-12 h-12 text-blue-600" />
                        </div>
                        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 font-extrabold text-sm text-foreground whitespace-nowrap">Rumah Anda</div>
                      </div>
                    </div>
                    
                    <div className="mt-16 bg-slate-50 px-6 py-3 rounded-full border border-slate-100 shadow-sm text-sm font-extrabold text-slate-500">
                      Cakupan Area: Kota Palembang
                    </div>
                  </div>
                </motion.div>
                <div className="lg:col-span-5 order-1 lg:order-2">
                  <motion.div variants={fadeUp} className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center text-primary">
                      <MapPin className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-extrabold text-rose-900 tracking-wide">OFFLINE</h3>
                  </motion.div>
                  <motion.h4 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-foreground leading-[1.1] mb-6">
                    Privat langsung ke rumah di Palembang.
                  </motion.h4>
                  <motion.p variants={fadeUp} className="text-xl text-muted-foreground font-medium leading-relaxed mb-8">
                    Anak belajar lebih tenang dan fokus di lingkungan yang familiar. Pengajar kami akan datang ke rumah Anda, menciptakan suasana kondusif tanpa Ayah Bunda repot mengantar-jemput.
                  </motion.p>
                  <motion.div variants={fadeUp}>
                    <Link href="/register?type=offline" className="text-primary font-extrabold text-xl hover:underline decoration-4 underline-offset-4">
                      Daftar Kelas Tatap Muka &rarr;
                    </Link>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* PARENT VISIBILITY (The System Preview) */}
        <section id="pantau" className="py-24 lg:py-32 bg-secondary/10">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <motion.div 
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-100px" }}
                variants={stagger}
              >
                <motion.h2 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-8">
                  Ayah Bunda tetap tahu hari ini anak belajar apa.
                </motion.h2>
                <motion.p variants={fadeUp} className="text-xl text-muted-foreground font-medium leading-relaxed mb-10">
                  Kapanpun Anda butuh, sistem pencatatan kami memudahkan Anda melihat riwayat absen, materi hafalan, dan evaluasi pengajar langsung dari layar HP Anda. 
                  Tidak ada lagi yang terlewat, meski Anda sedang di kantor.
                </motion.p>
                <motion.div variants={fadeUp}>
                  <ul className="space-y-6">
                    <li className="flex items-start gap-4">
                      <CheckCircle2 className="w-7 h-7 text-secondary mt-1 shrink-0" />
                      <div>
                        <strong className="text-xl font-extrabold block text-foreground">Jadwal Berikutnya</strong>
                        <span className="text-lg text-muted-foreground font-medium">Pengingat kelas agar anak siap lebih awal.</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-4">
                      <CheckCircle2 className="w-7 h-7 text-secondary mt-1 shrink-0" />
                      <div>
                        <strong className="text-xl font-extrabold block text-foreground">Materi Terakhir</strong>
                        <span className="text-lg text-muted-foreground font-medium">Batas bacaan Iqra/Al-Qur&apos;an secara real-time.</span>
                      </div>
                    </li>
                    <li className="flex items-start gap-4">
                      <CheckCircle2 className="w-7 h-7 text-secondary mt-1 shrink-0" />
                      <div>
                        <strong className="text-xl font-extrabold block text-foreground">Catatan Guru</strong>
                        <span className="text-lg text-muted-foreground font-medium">Pesan dari pengajar tentang perkembangan anak.</span>
                      </div>
                    </li>
                  </ul>
                </motion.div>
              </motion.div>

              {/* Digital Preview (Paper-like widget) */}
              <motion.div 
                className="relative mx-auto w-full max-w-md perspective-1000"
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 1 }}
              >
                <div className="bg-white rounded-[2rem] shadow-2xl p-8 border border-slate-100 rotate-2 hover:rotate-0 transition-transform duration-500">
                  <div className="flex items-center gap-4 mb-8 pb-8 border-b border-slate-100">
                    <div className="w-14 h-14 bg-accent/20 rounded-full flex items-center justify-center font-extrabold text-2xl text-accent-foreground">A</div>
                    <div>
                      <h4 className="font-extrabold text-xl">Aisyah Putri</h4>
                      <p className="text-slate-500 font-medium">Tahsin & Tahfidz</p>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="bg-slate-50 rounded-2xl p-5">
                      <p className="text-sm font-extrabold text-slate-400 uppercase tracking-widest mb-2">Pelajaran Terakhir</p>
                      <p className="text-xl font-extrabold text-foreground">Surat Al-Baqarah: 1-5</p>
                      <p className="text-slate-500 font-medium mt-1">Tajwid sudah membaik, perlu ulang hafalan.</p>
                    </div>
                    
                    <div className="bg-rose-50 rounded-2xl p-5">
                      <p className="text-sm font-extrabold text-rose-400 uppercase tracking-widest mb-2">Jadwal Berikutnya</p>
                      <p className="text-xl font-extrabold text-rose-900">Jumat, 16:00 WIB</p>
                      <p className="text-rose-700 font-medium mt-1">Ustadzah Nisa (Online)</p>
                    </div>
                  </div>
                </div>
                <OrganicShapeBlob className="absolute -bottom-10 -left-10 w-40 h-40 text-primary/20 -z-10" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* LEARNING FLOW */}
        <section className="py-24 lg:py-32">
          <div className="container mx-auto px-6 lg:px-12 text-center">
            <motion.h2 
              className="text-4xl lg:text-5xl font-extrabold text-foreground mb-20"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              Mulainya gampang.
            </motion.h2>

            <div className="flex flex-col lg:flex-row justify-center items-start gap-12 lg:gap-8 max-w-5xl mx-auto text-left lg:text-center">
              {[
                { step: "01", title: "Isi Formulir Pendaftaran", desc: "Lengkapi data diri atau anak, pilih program, dan waktu belajar. Tidak perlu membuat akun terlebih dahulu." },
                { step: "02", title: "Kami Hubungi via WhatsApp", desc: "Tim Chal Quranic akan menghubungi nomor WhatsApp Anda untuk mengonfirmasi kebutuhan belajar dan jadwal." },
                { step: "03", title: "Mulai Belajar", desc: "Setelah jadwal disepakati, peserta dapat mulai belajar bersama pengajar Chal Quranic." },
                { step: "04", title: "Pantau Pembelajaran", desc: "Setelah mendapatkan akses akun, Anda dapat masuk ke Student Area untuk mengakses informasi pembelajaran." }
              ].map((item, i) => (
                <motion.div 
                  key={item.step}
                  className="flex-1 relative group"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.15, duration: 0.8 }}
                >
                  {/* Visual connector line for desktop */}
                  {i < 3 && <div className="hidden lg:block absolute top-12 left-[60%] w-full h-1 border-t-2 border-dashed border-slate-200 -z-10" />}
                  
                  <div className="relative w-fit lg:mx-auto mb-6">
                    {/* Organic blob behind number */}
                    <OrganicShapeBlob className={`absolute -inset-4 -z-10 transition-transform duration-700 opacity-50 ${i % 2 === 0 ? 'text-secondary rotate-12 group-hover:rotate-45' : 'text-primary/20 -rotate-12 group-hover:-rotate-45'} w-[150%] h-[150%] left-[-25%] top-[-25%]`} />
                    <div className="text-6xl lg:text-7xl font-extrabold text-foreground group-hover:text-primary transition-colors duration-500">
                      {item.step}
                    </div>
                  </div>
                  <h3 className="text-xl lg:text-2xl font-extrabold text-foreground mb-3">{item.title}</h3>
                  <p className="text-muted-foreground font-medium text-base lg:text-lg leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>

            <motion.div 
              className="mt-20 flex flex-col items-center justify-center gap-5"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h3 className="text-2xl md:text-3xl font-extrabold text-foreground">Siap mulai belajar bersama Chal Quranic?</h3>
              <Link 
                href="/daftar" 
                className="px-8 py-4 bg-primary text-white rounded-full text-lg font-bold hover:bg-rose-600 hover:-translate-y-1 transition-all shadow-xl shadow-primary/30"
              >
                Daftarkan Anak
              </Link>
              <p className="text-sm font-bold text-slate-500">Pendaftaran tidak memerlukan akun.</p>
            </motion.div>
          </div>
        </section>

        {/* PRICING & LEARNING PACKAGES CATALOG */}
        <section id="biaya" className="py-20 lg:py-28 bg-slate-50 border-y border-slate-100">
          <div className="container mx-auto px-6 lg:px-12 max-w-6xl">
            {/* Section Header + PDF Download Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
              <div className="max-w-2xl">
                <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary font-extrabold text-xs uppercase tracking-widest mb-4">
                  Katalog untuk Orang Tua
                </span>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight mb-4">
                  Pilihan Belajar & Paket Harga
                </h2>
                <p className="text-base sm:text-lg text-muted-foreground font-medium leading-relaxed">
                  Ayah dan Bunda bebas memilih <strong>Pembelajaran Reguler</strong> per pertemuan atau <strong>Paket Belajar</strong> (opsional) jika membutuhkan program kombinasi yang lebih terarah dan pendampingan intensif.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="/katalog-paket-belajar.pdf"
                  download="Katalog_Lengkap_Paket_Belajar_Chal_Quranic.pdf"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-full font-extrabold text-xs sm:text-sm hover:bg-rose-600 transition-all shadow-md shadow-primary/20"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Katalog PDF</span>
                </a>
                <a
                  href="/katalog-paket-belajar.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white text-foreground border border-slate-200 rounded-full font-extrabold text-xs sm:text-sm hover:border-primary hover:text-primary transition-all shadow-xs"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Lihat Versi PDF</span>
                </a>
              </div>
            </div>

            {/* Dua Pilihan Belajar: Reguler vs Paket */}
            <div className="grid md:grid-cols-2 gap-6 lg:gap-8 mb-14">
              {/* Pilihan 1: Pembelajaran Reguler */}
              <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
                <div>
                  <div className="bg-[#0F7690] px-7 py-4 text-white text-xs font-extrabold uppercase tracking-widest">
                    Pilihan 1 • Fleksibel Kapan Pun
                  </div>
                  <div className="p-7 sm:p-9">
                    <h3 className="text-2xl font-extrabold text-foreground mb-2">Pembelajaran Reguler</h3>
                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="text-4xl sm:text-5xl font-extrabold text-[#0F7690]">Rp80.000</span>
                      <span className="text-sm font-bold text-muted-foreground">/ pertemuan</span>
                    </div>
                    <ul className="space-y-3 text-sm sm:text-base font-medium text-slate-700">
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-[#0F7690] shrink-0 mt-0.5" />
                        <span>Durasi <strong>1 jam</strong> per pertemuan.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-[#0F7690] shrink-0 mt-0.5" />
                        <span>Berisi materi pengajaran seperti biasa sesuai kebutuhan anak.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-[#0F7690] shrink-0 mt-0.5" />
                        <span>Tetap tersedia kapan pun orang tua memilihnya tanpa terikat paket bulanan.</span>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="px-7 pb-7 sm:px-9 sm:pb-9 pt-2">
                  <Link
                    href="/daftar"
                    className="inline-flex w-full items-center justify-center py-3.5 px-6 rounded-2xl bg-slate-100 hover:bg-[#0F7690] text-slate-800 hover:text-white font-extrabold text-sm transition-colors"
                  >
                    Daftar Pembelajaran Reguler
                  </Link>
                </div>
              </div>

              {/* Pilihan 2: Paket Belajar (Opsional) */}
              <div className="bg-[#FDF3E7] rounded-[2.5rem] border border-amber-200/80 overflow-hidden shadow-sm flex flex-col justify-between">
                <div>
                  <div className="bg-primary px-7 py-4 text-white text-xs font-extrabold uppercase tracking-widest">
                    Pilihan 2 • Opsional & Lebih Terarah
                  </div>
                  <div className="p-7 sm:p-9">
                    <h3 className="text-2xl font-extrabold text-foreground mb-2">Paket Belajar</h3>
                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="text-4xl sm:text-5xl font-extrabold text-primary">8 Paket</span>
                      <span className="text-sm font-bold text-slate-600">pilih sesuai kebutuhan anak</span>
                    </div>
                    <ul className="space-y-3 text-sm sm:text-base font-medium text-slate-800">
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <span>Program pembelajaran lebih terarah (pilihan masa 1, 2, atau 3 bulan).</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <span>Tersedia <strong>paket fokus 1 bidang</strong> maupun <strong>kombinasi beberapa bidang</strong>.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                        <span>Pendampingan guru lebih intensif dengan waktu tambahan sesuai kemampuan anak.</span>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="px-7 pb-7 sm:px-9 sm:pb-9 pt-2">
                  <a
                    href="#daftar-paket"
                    className="inline-flex w-full items-center justify-center py-3.5 px-6 rounded-2xl bg-primary hover:bg-rose-600 text-white font-extrabold text-sm transition-colors shadow-sm"
                  >
                    Lihat 8 Pilihan Paket di Bawah &darr;
                  </a>
                </div>
              </div>
            </div>

            {/* Ringkasan Informasi Umum Paket (4 Kotak Metrik) */}
            <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 lg:p-10 border border-slate-200/80 shadow-xs mb-16">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-foreground">Informasi Umum Paket Belajar</h3>
                  <p className="text-sm text-muted-foreground font-medium mt-1">
                    Gambaran singkat frekuensi, jumlah pertemuan, dan durasi belajar pada paket Chal Quranic.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F7690] bg-teal-50 border border-teal-200 px-3.5 py-1.5 rounded-full self-start md:self-auto">
                  <CalendarCheck className="w-4 h-4" /> Online maupun Offline
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-[#0F7690] text-white rounded-2xl p-5 text-center">
                  <div className="text-3xl sm:text-4xl font-extrabold mb-1">1&times;</div>
                  <div className="text-xs sm:text-sm font-medium text-white/90">pertemuan per minggu</div>
                </div>
                <div className="bg-primary text-white rounded-2xl p-5 text-center">
                  <div className="text-3xl sm:text-4xl font-extrabold mb-1">4</div>
                  <div className="text-xs sm:text-sm font-medium text-white/90">pertemuan per bulan</div>
                </div>
                <div className="bg-[#0F7690] text-white rounded-2xl p-5 text-center">
                  <div className="text-2xl sm:text-3xl font-extrabold mb-1">Min. 1 Jam</div>
                  <div className="text-xs sm:text-sm font-medium text-white/90">durasi per pertemuan*</div>
                </div>
                <div className="bg-primary text-white rounded-2xl p-5 text-center">
                  <div className="text-3xl sm:text-4xl font-extrabold mb-1">1–3</div>
                  <div className="text-xs sm:text-sm font-medium text-white/90">bulan pilihan masa paket</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 mb-4">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-xs font-bold text-slate-500">Paket 1 Bulan</p>
                  <p className="text-base font-extrabold text-foreground mt-0.5">4 Pertemuan</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-xs font-bold text-slate-500">Paket 2 Bulan</p>
                  <p className="text-base font-extrabold text-foreground mt-0.5">8 Pertemuan</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-xs font-bold text-slate-500">Paket 3 Bulan</p>
                  <p className="text-base font-extrabold text-foreground mt-0.5">12 Pertemuan</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground font-medium italic">
                * Khusus paket <strong>Complete Learning</strong>, durasi setiap pertemuan adalah <strong>1 jam 30 menit</strong>.
              </p>
            </div>

            {/* Interactive 8 Learning Packages Grid */}
            <div id="daftar-paket" className="scroll-mt-28 mb-16">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                    Detail 8 Paket Belajar Chal Quranic
                  </h3>
                  <p className="text-sm sm:text-base text-muted-foreground font-medium mt-1">
                    Klik masa paket (1, 2, atau 3 bulan) untuk melihat harga yang sesuai. Makin lama masa paket, biaya per bulan makin hemat.
                  </p>
                </div>

                {/* Duration Selector Toggle */}
                <div className="inline-flex p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs self-start">
                  {([
                    { months: 1 as DurationOption, label: "1 Bulan", sub: "4 Pertemuan" },
                    { months: 2 as DurationOption, label: "2 Bulan", sub: "8 Pertemuan" },
                    { months: 3 as DurationOption, label: "3 Bulan", sub: "12 Pertemuan" }
                  ]).map(opt => (
                    <button
                      key={opt.months}
                      type="button"
                      onClick={() => setSelectedDuration(opt.months)}
                      className={`px-4 py-2 rounded-xl text-left transition-all ${
                        selectedDuration === opt.months
                          ? "bg-primary text-white shadow-sm"
                          : "text-slate-600 hover:text-foreground hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-extrabold leading-tight">{opt.label}</div>
                      <div className={`text-[10px] font-bold ${selectedDuration === opt.months ? "text-white/85" : "text-slate-400"}`}>
                        {opt.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 mb-8">
                <button
                  type="button"
                  onClick={() => setPackageFilter("ALL")}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-colors ${
                    packageFilter === "ALL"
                      ? "bg-slate-800 text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Semua Paket (8)
                </button>
                <button
                  type="button"
                  onClick={() => setPackageFilter("SINGLE")}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-colors ${
                    packageFilter === "SINGLE"
                      ? "bg-[#0F7690] text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Paket Fokus 1 Bidang (Paket 1–4)
                </button>
                <button
                  type="button"
                  onClick={() => setPackageFilter("COMBO")}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-colors ${
                    packageFilter === "COMBO"
                      ? "bg-primary text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  Paket Kombinasi Terpadu (Paket 5–8)
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {LEARNING_PACKAGES.filter(pkg => packageFilter === "ALL" || pkg.category === packageFilter).map(pkg => (
                  <div
                    key={pkg.id}
                    className={`bg-white rounded-[2rem] p-6 sm:p-8 border transition-all flex flex-col justify-between ${
                      pkg.isSpecialDuration
                        ? "border-primary/40 ring-2 ring-primary/10 shadow-md"
                        : "border-slate-200/80 shadow-xs hover:shadow-md"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div className="flex items-center gap-3">
                          <span className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm text-white ${
                            pkg.isSpecialDuration ? "bg-primary" : "bg-[#0F7690]"
                          }`}>
                            {pkg.id}
                          </span>
                          <div>
                            <h4 className="text-xl font-extrabold text-foreground">{pkg.name}</h4>
                            <p className={`text-xs font-bold ${pkg.isSpecialDuration ? "text-primary" : "text-slate-500"}`}>
                              {pkg.durationPerSession}
                            </p>
                          </div>
                        </div>

                        {pkg.isSpecialDuration ? (
                          <span className="px-3 py-1 rounded-full bg-primary text-white text-[11px] font-extrabold">
                            Paling Lengkap • 1 Jam 30 Menit
                          </span>
                        ) : pkg.category === "COMBO" ? (
                          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                            Paket Kombinasi
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-teal-50 text-[#0F7690] text-[11px] font-extrabold">
                            Fokus 1 Bidang
                          </span>
                        )}
                      </div>

                      {/* Price Highlight Box */}
                      <div className={`rounded-2xl p-4 mb-5 flex items-center justify-between ${
                        pkg.isSpecialDuration ? "bg-[#FDF3E7] border border-amber-200/70" : "bg-teal-50/60 border border-teal-100"
                      }`}>
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                            Harga Paket {selectedDuration} Bulan ({selectedDuration * 4} Pertemuan)
                          </p>
                          <p className="text-2xl sm:text-3xl font-extrabold text-foreground mt-0.5">
                            {pkg.prices[selectedDuration]}
                          </p>
                        </div>
                        <div className="text-right text-xs text-slate-600 font-bold space-y-0.5">
                          <div className={selectedDuration === 1 ? "text-foreground font-extrabold" : ""}>1 bln: {pkg.prices[1]}</div>
                          <div className={selectedDuration === 2 ? "text-foreground font-extrabold" : ""}>2 bln: {pkg.prices[2]}</div>
                          <div className={selectedDuration === 3 ? "text-foreground font-extrabold" : ""}>3 bln: {pkg.prices[3]}</div>
                        </div>
                      </div>

                      {/* Materials */}
                      <div className="mb-4">
                        <p className="text-xs font-extrabold text-[#0F7690] uppercase tracking-wider mb-2">Cakupan Materi</p>
                        <ul className="space-y-1.5 text-sm font-medium text-slate-700">
                          {pkg.materials.map((mat, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#0F7690] mt-2 shrink-0" />
                              <span>{mat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Distribution for Combo Packages (Bagian 5 Katalog) */}
                      {pkg.distribution && (
                        <div className="mb-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                          <p className="text-xs font-extrabold text-slate-700 mb-2">
                            Contoh Pembagian 4 Pertemuan / Bulan:
                          </p>
                          <div className="grid sm:grid-cols-2 gap-2">
                            {pkg.distribution.map((dist, idx) => (
                              <div key={idx} className="text-xs font-medium text-slate-600 bg-white p-2.5 rounded-xl border border-slate-100">
                                {dist}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {pkg.note && (
                        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/60 text-xs font-medium text-amber-950 mb-4">
                          <strong className="font-extrabold text-primary uppercase tracking-wider mr-1.5">Catatan:</strong>
                          {pkg.note}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <Link
                        href="/daftar"
                        className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-primary text-white text-xs sm:text-sm font-extrabold text-center transition-colors"
                      >
                        Pilih Paket {pkg.name}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs sm:text-sm font-medium text-amber-900 flex items-start gap-3">
                <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong>Penting untuk Paket Kombinasi (Paket 5–8):</strong> Total pertemuan tetap <strong>4 pertemuan per bulan</strong> secara keseluruhan (bukan 4 pertemuan untuk setiap bidang). Materi dari beberapa bidang dibagi secara terarah ke dalam 4 pertemuan tersebut dan dapat disesuaikan oleh guru mengikuti kemampuan anak.
                </div>
              </div>
            </div>

            {/* Tabel Ringkasan Harga (Bagian 6 Katalog) */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-xs mb-16">
              <div className="p-6 sm:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-foreground">Tabel Ringkasan Harga Paket Belajar</h3>
                  <p className="text-sm text-muted-foreground font-medium mt-0.5">
                    Perbandingan langsung seluruh paket untuk masa 1, 2, dan 3 bulan.
                  </p>
                </div>
                <span className="text-xs font-extrabold text-[#0F7690] bg-teal-50 px-3.5 py-1.5 rounded-full self-start sm:self-auto">
                  Reguler: Rp80.000 / pertemuan (1 jam)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0F7690] text-white text-xs sm:text-sm">
                      <th className="py-4 px-6 font-extrabold">Nama Paket</th>
                      <th className="py-4 px-5 font-extrabold text-center">
                        <div>1 Bulan</div>
                        <div className="text-[11px] font-medium text-white/80">4 pertemuan</div>
                      </th>
                      <th className="py-4 px-5 font-extrabold text-center">
                        <div>2 Bulan</div>
                        <div className="text-[11px] font-medium text-white/80">8 pertemuan</div>
                      </th>
                      <th className="py-4 px-6 font-extrabold text-center">
                        <div>3 Bulan</div>
                        <div className="text-[11px] font-medium text-white/80">12 pertemuan</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {LEARNING_PACKAGES.map((pkg, idx) => (
                      <tr key={pkg.id} className={idx % 2 === 1 ? "bg-[#FDF3E7]/50" : "bg-white"}>
                        <td className="py-4 px-6">
                          <div className="font-extrabold text-foreground">{pkg.name}</div>
                          <div className={`text-xs font-medium ${pkg.isSpecialDuration ? "text-primary font-bold" : "text-slate-500"}`}>
                            {pkg.durationPerSession}
                          </div>
                        </td>
                        <td className="py-4 px-5 text-center font-extrabold text-slate-800">{pkg.prices[1]}</td>
                        <td className="py-4 px-5 text-center font-extrabold text-slate-800">{pkg.prices[2]}</td>
                        <td className="py-4 px-6 text-center font-extrabold text-primary">{pkg.prices[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Perbandingan Reguler vs Paket & Ketentuan Pembelajaran (Bagian 7 & 8 Katalog) */}
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Tabel Perbandingan Reguler & Paket */}
              <div className="lg:col-span-6 bg-white rounded-[2.5rem] p-6 sm:p-8 border border-slate-200/80 shadow-xs">
                <h3 className="text-xl sm:text-2xl font-extrabold text-foreground mb-2">
                  Perbandingan Reguler & Paket
                </h3>
                <p className="text-sm text-muted-foreground font-medium mb-6">
                  Keduanya bisa dipilih sesuai kebutuhan. Tidak ada pilihan yang wajib.
                </p>

                <div className="space-y-3 text-xs sm:text-sm">
                  {[
                    {
                      aspect: "Sifat",
                      reguler: "Pembelajaran seperti biasa.",
                      paket: "Pilihan tambahan (opsional) bagi orang tua."
                    },
                    {
                      aspect: "Tarif",
                      reguler: "Rp80.000 per pertemuan.",
                      paket: "Sesuai paket & lama belajar (1, 2, atau 3 bulan)."
                    },
                    {
                      aspect: "Durasi",
                      reguler: "1 jam per pertemuan.",
                      paket: "Min. 1 jam / pertemuan (Complete Learning 1,5 jam)."
                    },
                    {
                      aspect: "Materi",
                      reguler: "Materi pengajaran seperti biasa.",
                      paket: "8 pilihan paket (termasuk kombinasi bidang)."
                    },
                    {
                      aspect: "Pendampingan",
                      reguler: "Sesuai pembelajaran reguler.",
                      paket: "Lebih intensif dengan waktu tambahan sesuai kemampuan anak."
                    }
                  ].map((row, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="font-extrabold text-foreground mb-1.5">{row.aspect}</div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                          <span className="block text-[10px] font-extrabold uppercase text-[#0F7690] mb-0.5">Reguler</span>
                          <span className="text-slate-700 font-medium">{row.reguler}</span>
                        </div>
                        <div className="bg-[#FDF3E7]/70 p-2.5 rounded-xl border border-amber-200/60">
                          <span className="block text-[10px] font-extrabold uppercase text-primary mb-0.5">Paket Belajar</span>
                          <span className="text-slate-800 font-medium">{row.paket}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ketentuan Pembelajaran (Kehadiran & Jadwal) */}
              <div className="lg:col-span-6 bg-white rounded-[2.5rem] p-6 sm:p-8 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5 mb-2">
                  <ShieldCheck className="w-6 h-6 text-[#0F7690]" />
                  <h3 className="text-xl sm:text-2xl font-extrabold text-foreground">
                    Ketentuan Pembelajaran
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground font-medium mb-6">
                  Disusun agar proses belajar berjalan nyaman bagi anak, orang tua, dan guru.
                </p>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#0F7690] text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <div>
                      <p className="font-extrabold text-foreground">Siswa Berhalangan</p>
                      <p className="text-muted-foreground font-medium mt-0.5">
                        Jika siswa tidak hadir atau membatalkan pertemuan karena alasan dari pihak siswa dalam minggu berjalan, pertemuan pada minggu tersebut dianggap hangus dan tidak otomatis diakumulasikan ke minggu berikutnya.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-primary text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <div>
                      <p className="font-extrabold text-foreground">Guru Berhalangan</p>
                      <p className="text-muted-foreground font-medium mt-0.5">
                        Jika guru berhalangan hadir, pertemuan akan dijadwalkan ulang (reschedule) dan tidak dianggap hangus.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#0F7690] text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <div>
                      <p className="font-extrabold text-foreground">Perubahan Jadwal & Masa Berlaku</p>
                      <p className="text-muted-foreground font-medium mt-0.5">
                        Perubahan jadwal perlu dikomunikasikan dan dikonfirmasi bersama guru. Masa berlaku paket mengikuti durasi yang dipilih (1, 2, atau 3 bulan).
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/70 text-teal-950 font-medium">
                    <strong className="font-extrabold block text-[#0F7690] mb-0.5">Biaya Transportasi Pembelajaran Offline</strong>
                    Apabila diperlukan, biaya transportasi untuk pembelajaran tatap muka (offline) dibicarakan dan disepakati secara terpisah.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GALLERY / REAL ACTIVITY */}
        <section id="galeri" className="py-16 lg:py-24 relative overflow-hidden">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="mb-12 max-w-2xl text-center lg:text-left mx-auto lg:mx-0">
              <motion.h2 
                className="text-3xl lg:text-4xl font-extrabold text-foreground leading-tight mb-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                Potret dari ruang belajar.
              </motion.h2>
              <motion.p 
                className="text-lg text-muted-foreground font-medium"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                Momen hangat kebersamaan pengajar Chal Quranic mendampingi ananda belajar Al-Qur&apos;an dan Iqro&apos;, baik privat di rumah maupun kelas online.
              </motion.p>
            </div>

            {/* Asymmetric Curated Editorial Mosaic */}
            <motion.div 
              className="relative max-w-6xl mx-auto"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              variants={stagger}
            >
              <OrganicShapeBlob className="absolute -top-12 -left-12 w-64 h-64 text-secondary/20 -z-10" />
              <OrganicShapeBlob className="absolute -bottom-16 -right-16 w-80 h-80 text-primary/10 -z-10 rotate-180" />

              <div className="grid grid-cols-2 md:grid-cols-12 gap-4 lg:gap-6 items-center">
                
                {/* Left Column: Primary Portrait - Pengajar bersama murid */}
                <motion.div variants={fadeUp} className="col-span-2 md:col-span-5 relative h-[360px] md:h-[480px] lg:h-[540px] rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                  <Image 
                    src="/images/learning/kegiatan-bersama-ustadzah.jpeg"
                    alt="Kebersamaan pengajar Chal Quranic mendampingi anak-anak belajar mengaji"
                    fill
                    className="object-cover object-[center_25%] transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute bottom-4 left-4">
                    <div className="bg-white/90 backdrop-blur-sm text-foreground font-bold px-3.5 py-1.5 rounded-full text-xs shadow-xs">
                      Pendampingan Ramah & Hangat
                    </div>
                  </div>
                </motion.div>
                
                {/* Middle Column: Two Focused Photos (Bimbingan Iqro & Kelas Interaktif) */}
                <div className="col-span-1 md:col-span-4 flex flex-col gap-4 lg:gap-6">
                  <motion.div variants={fadeUp} className="relative h-[160px] md:h-[220px] lg:h-[240px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/baca-iqro-anak.jpeg"
                      alt="Anak fokus membaca buku Iqro dengan bimbingan telaten"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 left-3">
                      <div className="bg-white/90 backdrop-blur-sm text-foreground font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
                        Iqro&apos; Dasar
                      </div>
                    </div>
                  </motion.div>
                  <motion.div variants={fadeUp} className="relative h-[150px] md:h-[200px] lg:h-[240px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/tahsin-al-quran-anak.jpeg"
                      alt="Anak menyimak dan membaca ayat Al-Quran dengan tartil"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 left-3">
                      <div className="bg-white/90 backdrop-blur-sm text-foreground font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
                        Tahsin & Tilawah
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Right Column: Privat Rumah & Online */}
                <div className="col-span-1 md:col-span-3 flex flex-col gap-4 lg:gap-6 md:-mt-6">
                  <motion.div variants={fadeUp} className="relative h-[150px] md:h-[210px] lg:h-[230px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/mengaji-remaja.jpeg"
                      alt="Santri remaja tekun tadarus dan mengkaji Al-Quran"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 left-3">
                      <div className="bg-white/90 backdrop-blur-sm text-foreground font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
                        Tadarus Al-Qur&apos;an
                      </div>
                    </div>
                  </motion.div>
                  <motion.div variants={fadeUp} className="relative h-[160px] md:h-[210px] lg:h-[250px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/online-1.jpeg"
                      alt="Kelas mengaji online interaktif via video call"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 left-3">
                      <div className="bg-white/90 backdrop-blur-sm text-foreground font-bold px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">
                        Kelas Online
                      </div>
                    </div>
                  </motion.div>
                </div>

              </div>
            </motion.div>

            {/* Expanded Gallery */}
            {showMoreGallery && (
              <motion.div 
                className="relative max-w-6xl mx-auto mt-6"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.5 }}
              >
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 lg:gap-6">
                  <div className="relative h-[200px] md:h-[250px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/offline-1.jpeg"
                      alt="Suasana bimbingan mengaji tatap muka"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="relative h-[200px] md:h-[250px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm bg-slate-100">
                    <Image 
                      src="/images/learning/online-2.jpeg"
                      alt="Bimbingan online membaca Al-Quran"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="relative h-[200px] md:h-[250px] rounded-[1.5rem] lg:rounded-[2rem] overflow-hidden group shadow-sm col-span-2 md:col-span-1 bg-slate-100">
                    <Image 
                      src="/images/learning/WhatsApp Image 2026-09-25 at 07.08.16 (1).jpeg"
                      alt="Pendampingan membaca Iqro dengan buku panduan"
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Expandable Action */}
            <motion.div 
              className="mt-12 lg:mt-16 text-center"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
            >
              <button 
                onClick={() => setShowMoreGallery(!showMoreGallery)}
                className="inline-flex items-center gap-2 text-primary font-extrabold text-lg hover:text-rose-600 transition-colors group"
              >
                <span>{showMoreGallery ? "Tutup sebagian momen" : "Lihat momen lainnya"}</span>
                <span className={`w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-rose-100 transition-transform duration-300 ${showMoreGallery ? "rotate-45" : ""}`}>
                  <span className="text-xl leading-none -mt-1">+</span>
                </span>
              </button>
            </motion.div>
          </div>
        </section>

        {/* REAL TESTIMONIAL */}
        <section id="testimoni" className="py-24 lg:py-32 bg-secondary/10">
          <div className="container mx-auto px-6 lg:px-12 max-w-6xl">
            <div className="text-center mb-16">
              <OrganicShapeBlob className="w-24 h-24 text-secondary/30 mx-auto mb-6" />
              <motion.h2 
                className="text-4xl lg:text-5xl font-extrabold text-foreground"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                Cerita dari Ayah & Bunda
              </motion.h2>
              <motion.p 
                className="text-lg text-muted-foreground font-medium mt-3 max-w-2xl mx-auto"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                Umpan balik langsung dari orang tua yang mempercayakan pendampingan mengaji ananda di Chal Quranic.
              </motion.p>
            </div>
            
            <div className="grid lg:grid-cols-2 gap-8 items-stretch">
              {/* Testimoni 1: Bunda Khansa */}
              <motion.div 
                className="bg-white rounded-[2.5rem] p-7 sm:p-10 shadow-xl shadow-primary/5 border border-slate-100 flex flex-col justify-between relative overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                <div className="space-y-5 relative z-10">
                  <Quote className="w-10 h-10 text-primary/30" />
                  <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">
                    &ldquo;Alhamdulillah.. perkembangan anak-anak kelihatan dlm 1 th ini. Ilmu tajwid bertambah, cara membaca alquran membaik, hapalan bertambah.
                    <br/><br/>
                    Bagi anak-anak pembelajaran di Chal Quranic menyenangkan, tdk membosankan karna mereka merasa mendapatkan ustazah yg memang benar-benar bisa mengajar 😊&rdquo;
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-100 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                  <div>
                    <p className="font-extrabold text-base text-foreground">Bunda Khansa</p>
                    <p className="text-muted-foreground text-xs font-medium">Orang tua murid Chal Quranic (SD Muhammadiyah)</p>
                  </div>
                  <div className="relative h-44 sm:h-48 w-full sm:w-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                    <Image 
                      src="/images/testimonials/whatsapp-feedback-new.jpeg" 
                      alt="Tangkapan layar WhatsApp testimoni asli dari Bunda Khansa" 
                      fill 
                      className="object-contain object-top" 
                    />
                  </div>
                </div>
                <OrganicShapeBlob className="absolute -bottom-20 -right-20 w-64 h-64 text-secondary/10 -z-0" />
              </motion.div>

              {/* Testimoni 2: Bunda Dhia */}
              <motion.div 
                className="bg-white rounded-[2.5rem] p-7 sm:p-10 shadow-xl shadow-primary/5 border border-slate-100 flex flex-col justify-between relative overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
              >
                <div className="space-y-5 relative z-10">
                  <Quote className="w-10 h-10 text-primary/30" />
                  <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">
                    &ldquo;Terimakasih ya miss. I don&apos;t have complain from your way to teach him. Terimakasih sudah sabar ya miss.&rdquo;
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Apresiasi atas kesabaran dan metode mengajar privat yang telaten dalam membimbing ananda.
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-100 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                  <div>
                    <p className="font-extrabold text-base text-foreground">Bunda Dhia</p>
                    <p className="text-muted-foreground text-xs font-medium">Orang tua murid Chal Quranic (Al-Azhar Cairo Palembang)</p>
                  </div>
                  <div className="relative h-44 sm:h-48 w-full sm:w-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                    <Image 
                      src="/images/testimonials/whatsapp-feedback-bunda-dhia.jpeg" 
                      alt="Tangkapan layar WhatsApp umpan balik asli dari Bunda Dhia" 
                      fill 
                      className="object-contain object-top" 
                    />
                  </div>
                </div>
                <OrganicShapeBlob className="absolute -bottom-20 -right-20 w-64 h-64 text-primary/10 -z-0" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-24 lg:py-32 bg-slate-50">
          <div className="container mx-auto px-6 lg:px-12 max-w-4xl">
            <div className="text-center mb-16">
              <motion.h2 
                className="text-4xl lg:text-5xl font-extrabold text-foreground"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                Masih ada yang ingin ditanyakan?
              </motion.h2>
            </div>
            
            <motion.div 
              className="space-y-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              {[
                { q: "Apakah harus punya akun untuk mendaftar?", a: "Tidak. Anda dapat langsung mengisi formulir pendaftaran tanpa membuat akun terlebih dahulu." },
                { q: "Apa yang terjadi setelah saya mendaftar?", a: "Tim Chal Quranic akan menghubungi nomor WhatsApp yang dicantumkan untuk mengonfirmasi kebutuhan belajar dan jadwal." },
                { q: "Bisa mendaftarkan lebih dari satu anak?", a: "Bisa. Dalam satu formulir, Anda dapat menambahkan lebih dari satu anak dan memilih kebutuhan belajar masing-masing." },
                { q: "Apakah tersedia belajar online dan offline?", a: "Ya. Pilihan metode belajar dapat disesuaikan pada saat pendaftaran." },
                { q: "Saya sudah memiliki akun, bagaimana cara masuk?", a: "Gunakan menu \"Masuk\" pada bagian atas halaman untuk mengakses akun Chal Quranic Anda." },
                { q: "Kalau saya masih bingung sebelum mendaftar?", a: "Anda dapat menghubungi tim Chal Quranic melalui WhatsApp dengan menekan tombol bantuan." }
              ].map((faq, i) => (
                <div key={i} className="bg-white rounded-3xl p-6 lg:p-8 shadow-sm border border-slate-100">
                  <h3 className="text-xl font-extrabold text-foreground mb-3">{faq.q}</h3>
                  <p className="text-muted-foreground font-medium text-base lg:text-lg leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-24 lg:py-32 bg-white">
          <div className="container mx-auto px-6 lg:px-12">
            <motion.div 
              className="bg-primary rounded-[3rem] lg:rounded-[4rem] p-12 lg:p-24 text-center relative overflow-hidden max-w-6xl mx-auto shadow-2xl shadow-primary/20"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1 }}
            >
              <OrganicShapeBlob className="absolute top-0 right-0 w-[600px] h-[600px] text-white/10 -translate-y-1/2 translate-x-1/4" />
              
              <div className="relative z-10 max-w-3xl mx-auto">
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-8 leading-tight">
                  Yuk, temukan waktu belajar yang pas untuk buah hati.
                </h2>
                <p className="text-xl lg:text-2xl text-white/90 mb-12 font-medium">
                  Online dari mana saja atau privat ke rumah di Palembang.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                  <Link 
                    href="/daftar" 
                    className="inline-flex justify-center items-center px-12 py-5 bg-white text-primary rounded-full font-extrabold text-xl lg:text-2xl hover:scale-105 active:scale-95 transition-transform shadow-xl"
                  >
                    Daftarkan Anak
                  </Link>
                  <WhatsAppLink className="text-white hover:text-slate-100 font-bold text-lg lg:text-xl px-4 py-2 opacity-90 hover:opacity-100 transition-opacity">
                    Tanya via WhatsApp
                  </WhatsAppLink>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-background border-t border-slate-200 py-16 text-slate-600 font-medium">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="grid md:grid-cols-3 gap-8 items-start">
            <div>
              <Link href="/" className="inline-flex items-center mb-4" aria-label="Chal Quranic - Beranda">
                <Image
                  src="/logo.jpeg"
                  alt="Logo Chal Quranic"
                  width={120}
                  height={48}
                  className="h-10 w-auto object-contain"
                />
              </Link>
              <p className="text-base text-muted-foreground">Mendampingi langkah kecil menuju generasi Qur&apos;ani dengan metode yang hangat dan personal.</p>
            </div>
            <div className="flex flex-col gap-2 text-sm font-bold">
              <span className="text-foreground font-extrabold text-base mb-1">Navigasi</span>
              <Link href="#program" className="hover:text-primary transition-colors">Cara Belajar</Link>
              <Link href="#biaya" className="hover:text-primary transition-colors">Biaya & Paket</Link>
              <Link href="/profil-pengajar" className="hover:text-primary text-primary transition-colors font-extrabold">Profil Pengajar</Link>
              <Link href="#galeri" className="hover:text-primary transition-colors">Galeri Dokumentasi</Link>
              <Link href="#testimoni" className="hover:text-primary transition-colors">Testimoni</Link>
            </div>
            <div className="space-y-2 flex flex-col md:items-end">
              <span className="text-foreground font-extrabold text-base mb-1">Kontak & Lokasi</span>
              <p className="text-base">📍 Palembang, Sumatera Selatan</p>
              <WhatsAppLink className="text-base text-slate-600 hover:text-primary justify-end" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
