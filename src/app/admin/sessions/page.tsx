"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { BookOpen, Search, MessageCircle, Clock, User, UserCheck, ChevronDown, ChevronUp, DollarSign, X, CheckCircle } from "lucide-react";

type SessionRecord = {
  id: string;
  session_date: string;
  topic: string | null;
  student_progress: string | null;
  duration_minutes: number;
  payment_status: string;
  profiles: { full_name: string } | null; // Teacher
  enrollments: {
    learners: {
      full_name: string;
      relationship: string | null;
      profiles: { full_name: string; phone: string | null } | null; // Parent/Self
    } | null;
    registrations: { contact_name: string; whatsapp_number: string } | null;
  } | null;
};

export default function AdminSessions() {
  const supabase = createClient();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  
  // Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("TRANSFER");
  const [receiptUrl, setReceiptUrl] = useState("");

  const fetchSessions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("teaching_sessions")
      .select(`
        id, enrollment_id, session_date, topic, student_progress, duration_minutes, payment_status,
        profiles!teacher_id ( full_name ),
        enrollments (
          registrations ( contact_name, whatsapp_number ),
          learners ( 
            full_name, relationship,
            profiles ( full_name, phone )
          )
        )
      `)
      .order("session_date", { ascending: false });

    if (data) {
      setSessions(data as unknown as SessionRecord[]);
    } else {
      console.error(error);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendWA = (session: SessionRecord) => {
    const profile = session.enrollments?.learners?.profiles;
    const registration = session.enrollments?.registrations;
    const learnerName = session.enrollments?.learners?.full_name;
    const teacherName = session.profiles?.full_name;
    
    // Priority: profile phone -> registration whatsapp
    const phoneNum = profile?.phone || registration?.whatsapp_number;
    const parentName = profile?.full_name || registration?.contact_name || 'Ayah/Bunda';
    
    // Fallback if no phone
    if (!phoneNum) {
      alert("Nomor WA orang tua tidak ditemukan di database!");
      return;
    }

    // Format phone (replace leading 0 with 62)
    let phone = phoneNum.replace(/[^0-9]/g, '');
    if (phone.startsWith('0')) {
      phone = '62' + phone.substring(1);
    }

    const dateStr = format(new Date(session.session_date), "EEEE, dd MMMM yyyy", { locale: localeId });
    
    const isSelf = session.enrollments?.learners?.relationship === 'SELF';
    
    // Create a polite greeting based on relationship
    let greetingName = parentName;
    if (isSelf) {
       greetingName = `Bapak/Ibu/Sdr ${parentName}`;
    } else {
       greetingName = parentName === 'Ayah/Bunda' ? parentName : `Ayah/Bunda ${parentName}`;
    }
    
    const message = `Assalamu'alaikum, ${greetingName}.
Semoga ${greetingName} senantiasa dalam keadaan sehat dan selalu dalam lindungan Allah SWT. Aamiin. 🤲

Berikut kami sampaikan *Progress Report* mengaji ${isSelf ? 'Anda' : `ananda *${learnerName}*`} bersama Chal Quranic:

📅 *Tanggal:* ${dateStr}
⏱️ *Durasi:* ${session.duration_minutes} Menit
👤 *Pengajar:* Ustadz/ah ${teacherName}

📖 *Materi:*
${session.topic || '-'}

📈 *Perkembangan:*
${session.student_progress || '-'}

Terima kasih atas kepercayaannya. Semoga ${isSelf ? 'Anda' : 'ananda'} semakin lancar dan berkah belajarnya! Aamiin. 🤲

Salam hangat,
*Admin Chal Quranic*`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${phone}?text=${encodedMessage}`, "_blank");
  };

  const filteredSessions = sessions.filter(s => {
    const term = search.toLowerCase();
    const learnerName = s.enrollments?.learners?.full_name?.toLowerCase() || '';
    const teacherName = s.profiles?.full_name?.toLowerCase() || '';
    return learnerName.includes(term) || teacherName.includes(term);
  });

  const confirmPayment = async () => {
    if (!selectedSession) return;
    
    // Optimistic UI update
    setSessions(prev => prev.map(s => 
      s.id === selectedSession.id ? { ...s, payment_status: 'PAID' } : s
    ));

    await supabase
      .from("teaching_sessions")
      .update({ 
        payment_status: 'PAID',
        payment_method: paymentMethod,
        payment_date: new Date().toISOString(),
        receipt_url: receiptUrl || null
      })
      .eq("id", selectedSession.id);
      
    setPaymentModalOpen(false);
    setSelectedSession(null);
    setReceiptUrl("");
  };

  // Group by enrollment (Student)
  const groupedSessions = filteredSessions.reduce((acc, session) => {
    // @ts-ignore - added enrollment_id in query
    const eid = session.enrollment_id as string;
    if (!acc[eid]) {
      acc[eid] = {
        learner: session.enrollments?.learners,
        sessions: []
      };
    }
    acc[eid].sessions.push(session);
    return acc;
  }, {} as Record<string, { learner: any, sessions: SessionRecord[] }>);

  const toggleExpand = (eid: string) => {
    setExpanded(prev => ({
      ...prev,
      [eid]: !prev[eid]
    }));
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 relative">
      {/* Payment Modal */}
      {paymentModalOpen && selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl relative">
            <button 
              onClick={() => setPaymentModalOpen(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
              <DollarSign className="w-8 h-8" />
            </div>
            
            <h2 className="text-2xl font-extrabold text-slate-800 mb-2">Konfirmasi Pembayaran</h2>
            <p className="text-slate-500 font-medium mb-6">
              Tandai sesi pertemuan ini sebagai Lunas.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6">
              <p className="text-sm font-bold text-slate-700 mb-1">
                {selectedSession.enrollments?.learners?.full_name}
              </p>
              <p className="text-xs font-medium text-slate-500">
                {format(new Date(selectedSession.session_date), "EEEE, dd MMMM yyyy", { locale: localeId })}
              </p>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-bold text-slate-700 mb-3">Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setPaymentMethod("TRANSFER")}
                  className={`px-4 py-3 rounded-xl font-bold text-sm border-2 transition-colors ${
                    paymentMethod === "TRANSFER" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  Transfer Bank
                </button>
                <button 
                  onClick={() => setPaymentMethod("CASH")}
                  className={`px-4 py-3 rounded-xl font-bold text-sm border-2 transition-colors ${
                    paymentMethod === "CASH" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  Tunai (Cash)
                </button>
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-sm font-bold text-slate-700 mb-2">Link Bukti Transfer (Opsional)</label>
              <input 
                type="url" 
                value={receiptUrl}
                onChange={(e) => setReceiptUrl(e.target.value)}
                placeholder="Contoh: https://upload.ee/... atau GDrive"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                Anda bisa menggunakan layanan gratis seperti upload.ee lalu tempelkan link fotonya di sini.
              </p>
            </div>

            <button 
              onClick={confirmPayment}
              className="w-full py-4 bg-blue-600 text-white font-extrabold rounded-2xl hover:bg-blue-700 transition-colors shadow-sm"
            >
              Ya, Konfirmasi Lunas
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Pantau Jurnal Kelas</h1>
          <p className="text-slate-500 font-medium mt-1">Laporan harian dari pengajar dan kirim *progress* ke WhatsApp ortu.</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama anak atau nama pengajar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-primary focus:border-primary transition-colors"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : Object.keys(groupedSessions).length === 0 ? (
          <div className="text-center p-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-600 text-lg">Belum Ada Jurnal</p>
            <p className="text-sm text-slate-400">Jurnal yang diisi oleh guru akan muncul di sini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8">
            {Object.entries(groupedSessions).map(([eid, group]) => (
              <div key={eid} className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
                <div 
                  className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => toggleExpand(eid)}
                >
                  <div>
                    <h3 className="font-extrabold text-xl text-slate-800">
                      {group.learner?.full_name || 'Anak Unknown'}
                    </h3>
                    <p className="text-sm font-medium text-slate-500 mt-0.5">
                      {group.learner?.relationship === 'SELF' ? 'Kontak Pribadi: ' : 'Ortu: '}
                      {group.sessions[0]?.enrollments?.learners?.profiles?.full_name || group.sessions[0]?.enrollments?.registrations?.contact_name || '?'} 
                      ({group.sessions[0]?.enrollments?.learners?.profiles?.phone || group.sessions[0]?.enrollments?.registrations?.whatsapp_number || 'No WA Kosong'})
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="bg-white px-3 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 shadow-sm">
                      {group.sessions.length} Pertemuan
                    </div>
                    <div className="text-slate-400">
                      {expanded[eid] ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>
                
                {expanded[eid] && (
                  <div className="p-6">
                  <div className="space-y-6">
                    {group.sessions.map(session => (
                      <div key={session.id} className="relative pl-6 before:absolute before:left-0 before:top-2 before:w-2 before:h-2 before:bg-primary before:rounded-full after:absolute after:left-1 after:top-4 after:w-px after:h-[calc(100%+1.5rem)] after:bg-slate-100 last:after:hidden">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-3">
                          <div>
                            <p className="text-sm font-bold text-primary mb-1">
                              {format(new Date(session.session_date), "EEEE, dd MMM yyyy", { locale: localeId })}
                            </p>
                            <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5" /> Ustadz/ah {session.profiles?.full_name || '-'}
                            </p>
                          </div>
                          <span className="bg-slate-50 border border-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 self-start">
                            <Clock className="w-3.5 h-3.5" /> {session.duration_minutes} Menit
                          </span>
                        </div>

                        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-3">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                                <BookOpen className="w-3 h-3" /> Materi
                              </p>
                              <p className="font-medium text-slate-700 text-sm">
                                {session.topic || 'Tidak ada catatan'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                                <User className="w-3 h-3" /> Progress Anak
                              </p>
                              <p className="font-medium text-slate-700 text-sm">
                                {session.student_progress || 'Tidak ada catatan'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button 
                            onClick={() => handleSendWA(session)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-xl font-bold text-xs transition-colors border border-emerald-200 hover:border-emerald-500"
                          >
                            <MessageCircle className="w-4 h-4" /> Kirim Report Ini ke WA
                          </button>
                          {session.payment_status === 'PAID' ? (
                            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-4 py-2 rounded-xl">
                              <CheckCircle className="w-4 h-4 text-blue-600" />
                              <span className="text-xs font-bold text-blue-600">SUDAH LUNAS</span>
                            </div>
                          ) : (
                            <button 
                              onClick={() => {
                                setSelectedSession(session);
                                setPaymentModalOpen(true);
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs transition-colors shadow-sm"
                            >
                              <DollarSign className="w-4 h-4 text-slate-400" /> Catat Pembayaran
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
