"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ArrowLeft, CheckCircle, XCircle, Ban, Clock, MapPin, UserCircle, Calendar, MessageCircle, FileText, Users, BookOpen } from "lucide-react";

type Registration = {
  id: string;
  contact_name: string;
  whatsapp_number: string;
  learner_name: string;
  birth_date: string;
  relationship: string;
  program_id: string;
  learning_mode: string;
  current_ability: string;
  day_preference: string;
  time_preference: string;
  address: string;
  address_gmaps_link: string | null;
  optional_notes: string;
  status: string;
  created_at: string;
  submission_group_id: string;
};

export default function RegistrationDetail() {
  const { id } = useParams();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [reg, setReg] = useState<Registration | null>(null);
  const [groupRegs, setGroupRegs] = useState<Registration[]>([]);
  const [programName, setProgramName] = useState("Memuat...");
  const [actionLoading, setActionLoading] = useState(false);
  const [enrollment, setEnrollment] = useState<{
    id: string;
    status: string;
    learning_mode: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    learners: any;
  } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      if (typeof id !== 'string') return;

      // 1. Fetch current reg
      const { data: currentReg, error } = await supabase
        .from("registrations")
        .select("*")
        .eq("id", id)
        .single();
        
      if (error || !currentReg) {
        setLoading(false);
        return;
      }
      
      setReg(currentReg);

      // 2. Fetch program
      const { data: prog } = await supabase.from("programs").select("name").eq("id", currentReg.program_id).single();
      if (prog) setProgramName(prog.name);

      // 3. Fetch group (if multiple)
      const { data: group } = await supabase
        .from("registrations")
        .select("*")
        .eq("submission_group_id", currentReg.submission_group_id)
        .neq("id", currentReg.id);
        
      if (group) setGroupRegs(group);

      // 4. Check if already converted
      const { data: enrollmentData } = await supabase
        .from("enrollments")
        .select(`id, status, learning_mode, learners(full_name)`)
        .eq("registration_id", currentReg.id)
        .maybeSingle();
      
      if (enrollmentData) {
        setEnrollment(enrollmentData);
      }

      setLoading(false);
    };

    fetchData();
  }, [id, supabase]);

  const updateStatus = async (newStatus: string) => {
    if (!reg) return;
    
    let confirmMsg = "";
    if (newStatus === 'ACTIVE') confirmMsg = "Terima pendaftaran ini secara administratif?";
    if (newStatus === 'REJECTED') confirmMsg = "Tolak pendaftaran ini?";
    if (newStatus === 'CANCELLED') confirmMsg = "Tandai pendaftaran ini sebagai batal?";
    
    if (!window.confirm(confirmMsg)) return;

    setActionLoading(true);
    const { error } = await supabase
      .from("registrations")
      .update({ status: newStatus })
      .eq("id", reg.id);

    if (!error) {
      setReg({ ...reg, status: newStatus });
    } else {
      alert("Terjadi kesalahan saat mengupdate status.");
    }
    setActionLoading(false);
  };

  const convertToOperational = async () => {
    if (!reg) return;
    if (enrollment) {
      alert("Pendaftaran ini sudah dikonversi sebelumnya.");
      return;
    }
    if (!window.confirm("Konversi pendaftaran ini menjadi data siswa dan enrollment?")) return;

    setActionLoading(true);

    try {
      console.log("[Conversion] registration fetched", reg.id);
      console.log("[Conversion] existing enrollment checked, proceeding...");
      
      // Create Learner
      const { data: learner, error: learnerErr } = await supabase
        .from("learners")
        .insert({
          profile_id: null,
          relationship: reg.relationship,
          full_name: reg.learner_name,
          dob: reg.birth_date || null
        })
        .select()
        .single();
      
      if (learnerErr) throw learnerErr;
      
      console.log("[Conversion] learner created:", learner.id);

      // Create Enrollment
      const { data: newEnrollment, error: enrollErr } = await supabase
        .from("enrollments")
        .insert({
          learner_id: learner.id,
          registration_id: reg.id,
          program_id: reg.program_id,
          learning_mode: reg.learning_mode,
          current_ability: reg.current_ability,
          address: reg.address,
          address_gmaps_link: reg.address_gmaps_link,
          status: 'ACTIVE'
        })
        .select(`id, status, learning_mode, learners(full_name)`)
        .single();
        
        if (enrollErr) throw enrollErr;

      console.log("[Conversion] enrollment created:", newEnrollment.id);

      setEnrollment(newEnrollment);
      alert("Berhasil dikonversi menjadi data operasional.");
    } catch (err: unknown) {
      const e = err as Record<string, unknown>;
      console.error("Conversion error:", {
        message: e?.message,
        code: e?.code,
        details: e?.details,
        hint: e?.hint,
        raw: err
      });
      if (e?.code === '23505') {
        alert("Pendaftaran ini sudah dikonversi sebelumnya (Duplicate).");
      } else {
        alert(`Terjadi kesalahan saat mengkonversi: ${e?.message || 'Unknown error'}`);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return <span className="px-4 py-2 bg-amber-100 text-amber-700 font-extrabold rounded-xl flex items-center gap-2"><Clock className="w-5 h-5"/> Pending</span>;
      case 'ACTIVE': return <span className="px-4 py-2 bg-green-100 text-green-700 font-extrabold rounded-xl flex items-center gap-2"><CheckCircle className="w-5 h-5"/> Diterima</span>;
      case 'REJECTED': return <span className="px-4 py-2 bg-red-100 text-red-700 font-extrabold rounded-xl flex items-center gap-2"><XCircle className="w-5 h-5"/> Ditolak</span>;
      case 'CANCELLED': return <span className="px-4 py-2 bg-slate-200 text-slate-700 font-extrabold rounded-xl flex items-center gap-2"><Ban className="w-5 h-5"/> Batal</span>;
      default: return null;
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium">Memuat detail pendaftaran...</div>;
  }

  if (!reg) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Pendaftaran tidak ditemukan</h2>
        <Link href="/admin/registrations" className="text-primary font-bold hover:underline">Kembali ke Daftar</Link>
      </div>
    );
  }

  // Pre-filled WhatsApp message
  const waMessage = encodeURIComponent(`Assalamu'alaikum, Kak. Saya dari Chal Quranic terkait pendaftaran atas nama ${reg.learner_name}.`);
  const waLink = `https://wa.me/${reg.whatsapp_number}?text=${waMessage}`;

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Link href="/admin/registrations" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Daftar Pendaftaran
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground">{reg.learner_name}</h1>
          <p className="text-muted-foreground font-medium mt-1">
            Mendaftar pada {format(new Date(reg.created_at), "d MMMM yyyy, HH:mm", { locale: localeId })} WIB
          </p>
        </div>
        <div>
          {getStatusBadge(reg.status)}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Data Peserta */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3">
              <UserCircle className="w-6 h-6 text-primary" /> Data Peserta
            </h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Nama Lengkap</p>
                <p className="font-bold text-slate-700">{reg.learner_name}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Hubungan dgn Pendaftar</p>
                <p className="font-bold text-slate-700">
                  {reg.relationship === 'SELF' ? 'Diri Sendiri' : reg.relationship === 'CHILD' ? 'Anak' : 'Anggota Keluarga'}
                </p>
              </div>
              {reg.birth_date && (
                <div>
                  <p className="text-sm font-bold text-slate-400 mb-1">Tanggal Lahir</p>
                  <p className="font-bold text-slate-700">
                    {format(new Date(reg.birth_date), "dd MMMM yyyy", { locale: localeId })}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Kebutuhan Belajar */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-primary" /> Kebutuhan Belajar
            </h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="sm:col-span-2">
                <p className="text-sm font-bold text-slate-400 mb-1">Program</p>
                <p className="font-extrabold text-lg text-primary">{programName}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Metode</p>
                <span className={`inline-block px-3 py-1 text-sm font-bold rounded-lg ${reg.learning_mode === 'ONLINE' ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'}`}>
                  {reg.learning_mode}
                </span>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Kemampuan Saat Ini</p>
                <p className="font-bold text-slate-700">{reg.current_ability || '-'}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Preferensi Hari</p>
                <p className="font-bold text-slate-700 flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-400"/> {reg.day_preference || '-'}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Preferensi Waktu</p>
                <p className="font-bold text-slate-700 flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400"/> {reg.time_preference || '-'}</p>
              </div>
              {reg.learning_mode === 'OFFLINE' && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-bold text-slate-400 mb-1">Alamat Belajar</p>
                  <div className="bg-slate-50 p-4 rounded-xl flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-700">{reg.address}</p>
                      {reg.address_gmaps_link && (
                        <a href={reg.address_gmaps_link} target="_blank" rel="noopener noreferrer" className="text-primary text-sm font-bold hover:underline mt-1 inline-block">
                          Buka di Google Maps &rarr;
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {reg.optional_notes && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-bold text-slate-400 mb-1">Catatan Tambahan</p>
                  <p className="font-medium text-slate-600 bg-amber-50/50 p-4 rounded-xl border border-amber-100 flex items-start gap-3">
                    <FileText className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    {reg.optional_notes}
                  </p>
                </div>
              )}
            </div>
          </div>
          
          {/* Action Area for Pending */}
          {reg.status === 'PENDING' && (
            <div className="bg-slate-800 rounded-[2rem] shadow-sm p-8 text-white">
              <h2 className="text-xl font-bold mb-2">Tindakan Admin</h2>
              <p className="text-slate-300 text-sm mb-6 max-w-md">Perbarui status pendaftaran ini setelah mengonfirmasi jadwal dan pembayaran dengan calon peserta.</p>
              
              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => updateStatus('ACTIVE')}
                  disabled={actionLoading}
                  className="px-6 py-3 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  Terima Pendaftaran
                </button>
                <button 
                  onClick={() => updateStatus('REJECTED')}
                  disabled={actionLoading}
                  className="px-6 py-3 bg-slate-700 text-slate-200 font-bold rounded-xl hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50"
                >
                  Tolak
                </button>
                <button 
                  onClick={() => updateStatus('CANCELLED')}
                  disabled={actionLoading}
                  className="px-6 py-3 bg-slate-700 text-slate-200 font-bold rounded-xl hover:bg-slate-600 hover:text-white transition-colors disabled:opacity-50"
                >
                  Tandai Batal
                </button>
              </div>
            </div>
          )}

          {/* Action Area for Active (Conversion) */}
          {reg.status === 'ACTIVE' && (
            <div className="bg-primary/10 rounded-[2rem] shadow-sm p-8 border border-primary/20">
              <h2 className="text-xl font-bold text-primary mb-2 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" /> Operational Conversion
              </h2>
              
              {!enrollment ? (
                <>
                  <p className="text-slate-700 text-sm mb-6 max-w-md">Pendaftaran ini telah diterima secara administratif. Lakukan konversi agar peserta dapat dijadwalkan.</p>
                  <button 
                    onClick={convertToOperational}
                    disabled={actionLoading}
                    className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                  >
                    {actionLoading ? 'Memproses...' : 'Convert to Operational'}
                  </button>
                </>
              ) : (
                <div className="bg-white rounded-xl p-6 mt-4 border border-primary/20">
                  <p className="text-sm font-bold text-green-600 flex items-center gap-2 mb-4">
                    <CheckCircle className="w-5 h-5" /> Sudah dikonversi
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-400">Learner Name</p>
                      <p className="font-bold text-slate-700">{Array.isArray(enrollment.learners) ? enrollment.learners[0]?.full_name : enrollment.learners?.full_name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400">Program</p>
                      <p className="font-bold text-slate-700">{programName}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400">Learning Mode</p>
                      <p className="font-bold text-slate-700">{enrollment.learning_mode}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400">Enrollment Status</p>
                      <p className="font-bold text-slate-700">{enrollment.status}</p>
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-slate-500 font-medium">
                      {groupRegs.length > 0
                        ? "Catatan: Peserta yang didaftarkan bersama tidak otomatis digabung. Anda dapat mengatur Kelompok Belajar di halaman detail siswa."
                        : "Atur penugasan guru, jadwal, atau kelompok belajar di halaman detail siswa."}
                    </p>
                    <Link
                      href={`/admin/students/${enrollment.id}`}
                      className="inline-flex items-center justify-center px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg hover:bg-slate-700 transition-colors shrink-0"
                    >
                      Buka Detail Siswa &rarr;
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Data Kontak */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-lg font-bold text-foreground mb-6">Data Pendaftar / Kontak</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Nama Pendaftar</p>
                <p className="font-bold text-slate-700">{reg.contact_name}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-400 mb-1">Nomor WhatsApp</p>
                <p className="font-bold text-slate-700">{reg.whatsapp_number}</p>
              </div>
              <a 
                href={waLink} 
                target="_blank" 
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center w-full py-3 bg-[#25D366] text-white rounded-xl font-bold hover:bg-[#20b858] transition-all shadow-md shadow-[#25D366]/20"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                Hubungi via WhatsApp
              </a>
            </div>
          </div>

          {/* Grouping */}
          {groupRegs.length > 0 && (
            <div className="bg-blue-50 rounded-[2rem] shadow-sm border border-blue-100 p-8">
              <div className="flex items-center gap-3 mb-6">
                <Users className="w-6 h-6 text-blue-500" />
                <h2 className="text-lg font-bold text-blue-900">Didaftarkan Bersama</h2>
              </div>
              <p className="text-sm text-blue-700 font-medium mb-4">
                Pendaftaran ini dikirim bersamaan dengan {groupRegs.length} peserta lainnya:
              </p>
              <div className="space-y-3">
                {groupRegs.map(sibling => (
                  <Link 
                    key={sibling.id} 
                    href={`/admin/registrations/${sibling.id}`}
                    className="block bg-white p-4 rounded-xl border border-blue-100 hover:border-blue-300 transition-colors shadow-sm"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800">{sibling.learner_name}</p>
                        <p className="text-xs font-bold text-slate-500 mt-1">{sibling.learning_mode}</p>
                      </div>
                      <div className="text-blue-500">
                        <ArrowLeft className="w-4 h-4 rotate-180" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
