"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { BookOpen, MapPin, Clock, Plus, LogOut, Shield, GraduationCap } from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

type Enrollment = {
  id: string;
  learning_mode: string;
  day_preference: string;
  time_preference: string;
  status: string;
  learners: {
    full_name: string;
    relationship: string;
  };
  programs: {
    name: string;
  };
  teacher_assignments: {
    profiles: {
      full_name: string;
    };
  }[];
  schedules: {
    day_of_week: string;
    start_time: string;
    end_time: string;
  }[];
  teaching_sessions: {
    id: string;
    session_date: string;
    topic: string;
    student_progress: string;
    duration_minutes: number;
    payment_status: string;
  }[];
};

const dayMapping: Record<string, string> = {
  MONDAY: "Senin",
  TUESDAY: "Selasa",
  WEDNESDAY: "Rabu",
  THURSDAY: "Kamis",
  FRIDAY: "Jumat",
  SATURDAY: "Sabtu",
  SUNDAY: "Minggu"
};

type Profile = {
  id: string;
  full_name: string;
  role?: string;
};

export default function StudentDashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      
      setProfile(profileData);

      // Fetch enrollments with joined learner and program data
      const { data: enrollsData, error } = await supabase
        .from("enrollments")
        .select(`
          id,
          learning_mode,
          status,
          learners ( full_name, relationship ),
          programs ( name ),
          teacher_assignments ( profiles!teacher_id ( full_name ) ),
          schedules ( day_of_week, start_time, end_time ),
          teaching_sessions ( id, session_date, topic, student_progress, duration_minutes, payment_status )
        `)
        .order('created_at', { ascending: false });
      
      if (!error && enrollsData) {
        // Suppressing typescript error since we know the shape from our query
        setEnrollments(enrollsData as unknown as Enrollment[]);
      }

      setLoading(false);
    };

    fetchData();
  }, [supabase, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="font-extrabold text-xl text-primary">Chal Quranic.</Link>
          <div className="flex items-center gap-3 sm:gap-5">
            {profile?.role === "ADMIN" && (
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold text-slate-700 hover:bg-white hover:text-primary transition-all"
                >
                  <Shield className="w-3.5 h-3.5 text-primary" /> Mode Admin
                </Link>
                <Link
                  href="/teacher"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold text-slate-700 hover:bg-white hover:text-indigo-600 transition-all"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-indigo-500" /> Mode Guru
                </Link>
              </div>
            )}
            <span className="font-bold text-foreground text-sm hidden md:inline-block">Halo, {profile?.full_name}</span>
            <button onClick={handleLogout} className="text-sm font-bold text-red-500 hover:text-red-700 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 max-w-5xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-foreground">Pantau Belajar</h1>
            <p className="text-muted-foreground font-medium mt-1">Selamat datang kembali, {profile?.full_name}. Berikut adalah ringkasan kegiatan belajar anak Anda.</p>
          </div>
          <Link 
            href="/enroll" 
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-full font-bold hover:bg-rose-600 transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" /> Daftar Kelas Baru
          </Link>
        </div>

        {enrollments.length === 0 ? (
          <div className="bg-white rounded-[2rem] border border-slate-200 p-12 text-center shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-extrabold text-foreground mb-2">Belum Ada Pendaftaran</h3>
            <p className="text-muted-foreground mb-6">Anda belum mendaftarkan kelas apapun saat ini.</p>
            <Link href="/enroll" className="text-primary font-bold hover:underline">Mulai Pendaftaran &rarr;</Link>
          </div>
        ) : (
          <div className="space-y-12">
            {enrollments.map((enrollment) => {
              const activeTeacher = enrollment.teacher_assignments && enrollment.teacher_assignments.length > 0 ? enrollment.teacher_assignments[0].profiles.full_name : null;
              const hasSchedule = enrollment.schedules && enrollment.schedules.length > 0;
              const latestSession = enrollment.teaching_sessions?.sort((a,b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime())[0];
              const unpaidSessions = enrollment.teaching_sessions?.filter(s => s.payment_status !== 'PAID') || [];

              return (
                <div key={enrollment.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                  {/* Header Enrollment */}
                  <div className="bg-slate-50 p-6 md:px-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="text-2xl font-extrabold text-foreground">{enrollment.learners?.full_name}</h2>
                        <span className={`px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-full ${
                          enrollment.status === 'PENDING' ? 'bg-orange-100 text-orange-700' : 
                          enrollment.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                          enrollment.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {enrollment.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-500">{enrollment.programs?.name} • {enrollment.learning_mode}</p>
                    </div>
                    {enrollment.status === 'PENDING' && (
                      <WhatsAppLink className="px-4 py-2 bg-slate-800 text-white text-sm font-bold rounded-xl hover:bg-slate-700 transition-colors">
                        Tanya Status Pendaftaran
                      </WhatsAppLink>
                    )}
                  </div>

                  {enrollment.status === 'ACTIVE' && (
                    <div className="p-6 md:p-8 grid md:grid-cols-3 gap-8">
                      {/* B. Jadwal & Pengajar */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                          <Clock className="w-4 h-4" /> Jadwal & Pengajar
                        </h3>
                        {hasSchedule ? (
                          <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-2xl">
                            <div className="space-y-3">
                              {enrollment.schedules.map((sch, idx) => (
                                <div key={idx}>
                                  <p className="font-extrabold text-blue-900">{dayMapping[sch.day_of_week] || sch.day_of_week}</p>
                                  <p className="text-sm font-medium text-blue-700">{sch.start_time.substring(0,5)} - {sch.end_time.substring(0,5)} WIB</p>
                                </div>
                              ))}
                            </div>
                            <div className="mt-4 pt-4 border-t border-blue-100/50">
                              <p className="text-xs font-bold text-blue-400 uppercase mb-1">Pengajar</p>
                              <p className="text-sm font-bold text-blue-900">{activeTeacher ? `Ustadz/ah ${activeTeacher}` : 'Belum Ditugaskan'}</p>
                            </div>
                            {enrollment.learning_mode === 'ONLINE' && (
                              <div className="mt-4">
                                <span className="inline-block px-3 py-1.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-lg w-full text-center">
                                  Link Zoom via Grup WA
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl text-center">
                            <p className="text-sm font-medium text-slate-500 mb-2">Jadwal belum ditentukan oleh admin.</p>
                            <p className="text-xs text-slate-400">Silakan hubungi admin jika jadwal belum muncul.</p>
                          </div>
                        )}
                      </div>

                      {/* C. Perkembangan Belajar */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                          <BookOpen className="w-4 h-4" /> Perkembangan
                        </h3>
                        {latestSession ? (
                          <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-2xl flex flex-col h-full">
                            <div className="mb-3">
                              <p className="text-xs font-bold text-emerald-600 mb-1">
                                Pertemuan Terakhir: {format(new Date(latestSession.session_date), 'dd MMM yyyy', { locale: localeId })}
                              </p>
                              <p className="font-bold text-emerald-900 leading-tight">
                                {latestSession.topic || 'Materi tidak dicatat'}
                              </p>
                            </div>
                            <div className="mb-4">
                              <p className="text-xs font-bold text-emerald-500 uppercase mb-1">Catatan Guru</p>
                              <p className="text-sm font-medium text-emerald-800 line-clamp-3">
                                {latestSession.student_progress || 'Tidak ada catatan perkembangan khusus.'}
                              </p>
                            </div>
                            <div className="mt-auto">
                              <Link href={`/student/history/${enrollment.id}`} className="block w-full text-center py-2 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-200 transition-colors">
                                Lihat Semua Riwayat Belajar &rarr;
                              </Link>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl text-center flex flex-col items-center justify-center h-[180px]">
                            <BookOpen className="w-8 h-8 text-slate-300 mb-2" />
                            <p className="text-sm font-medium text-slate-500">Belum Ada Jurnal</p>
                            <p className="text-xs text-slate-400 mt-1">Laporan akan muncul setelah guru mengisi jurnal pertemuan.</p>
                          </div>
                        )}
                      </div>

                      {/* E. Perlu Ditindaklanjuti */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                          <MapPin className="w-4 h-4" /> Tindak Lanjut
                        </h3>
                        <div className="bg-orange-50/50 border border-orange-100 p-4 rounded-2xl h-full flex flex-col justify-center">
                          {unpaidSessions.length > 0 ? (
                            <div>
                              <p className="text-sm font-bold text-orange-800 mb-2">
                                Terdapat {unpaidSessions.length} pertemuan yang belum lunas.
                              </p>
                              <Link href={`/student/history/${enrollment.id}`} className="inline-block px-4 py-2 bg-orange-100 text-orange-700 text-xs font-bold rounded-lg hover:bg-orange-200 transition-colors">
                                Cek Tagihan
                              </Link>
                            </div>
                          ) : (
                            <div className="text-center py-4">
                              <div className="w-10 h-10 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-2">
                                <span className="font-extrabold text-lg">👍</span>
                              </div>
                              <p className="text-sm font-bold text-orange-800">Semua Terkendali!</p>
                              <p className="text-xs font-medium text-orange-600 mt-1">Tidak ada hal yang perlu ditindaklanjuti saat ini.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
