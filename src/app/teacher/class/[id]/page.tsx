"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ArrowLeft, Calendar, BookOpen, Clock, MapPin, CheckCircle, FileText, User, Pencil } from "lucide-react";

type EnrollmentDetail = {
  id: string;
  status: string;
  learning_mode: string;
  address: string | null;
  address_gmaps_link: string | null;
  current_ability: string | null;
  learners: { full_name: string } | null;
  programs: { name: string } | null;
  schedules: {
    id: string;
    day_of_week: string;
    start_time: string;
    end_time: string;
  }[] | null;
  teaching_sessions: {
    id: string;
    session_date: string;
    attendance: string;
    topic: string | null;
    student_progress: string | null;
    teacher_notes: string | null;
    duration_minutes: number;
  }[] | null;
};

export default function TeacherClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentDetail | null>(null);
  const [teacherId, setTeacherId] = useState("");
  
  // Form State
  const [isAddingSession, setIsAddingSession] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    session_date: format(new Date(), 'yyyy-MM-dd'),
    duration_minutes: 60,
    topic: '',
    student_progress: '',
    teacher_notes: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchData = async () => {
    setLoading(true);
    if (typeof id !== 'string') return;

    // Get current user id
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }
    setTeacherId(session.user.id);

    // Fetch enrollment with schedules and sessions
    // RLS protects teaching_sessions to only allow the teacher to see their own
    const { data: enrollData, error } = await supabase
      .from("enrollments")
      .select(`
        id, status, learning_mode, address, address_gmaps_link, current_ability,
        learners ( full_name ),
        programs ( name ),
        schedules ( id, day_of_week, start_time, end_time ),
        teaching_sessions ( id, session_date, attendance, topic, student_progress, teacher_notes, duration_minutes )
      `)
      .eq("id", id)
      .single();

    if (enrollData) {
      setEnrollment(enrollData as unknown as EnrollmentDetail);
    } else if (error) {
      console.error(error);
    }

    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmitSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment || !teacherId) return;
    setFormLoading(true);

    const payload = {
      session_date: sessionForm.session_date,
      topic: sessionForm.topic || null,
      student_progress: sessionForm.student_progress || null,
      teacher_notes: sessionForm.teacher_notes || null,
      duration_minutes: sessionForm.duration_minutes
    };

    if (editingSessionId) {
      const { error } = await supabase
        .from("teaching_sessions")
        .update(payload)
        .eq("id", editingSessionId);
      
      if (!error) {
        alert("Jurnal Kelas berhasil diperbarui!");
      } else {
        alert("Gagal memperbarui Jurnal Kelas.");
        console.error(error);
      }
    } else {
      const { error } = await supabase
        .from("teaching_sessions")
        .insert({
          ...payload,
          enrollment_id: enrollment.id,
          teacher_id: teacherId,
          attendance: 'PRESENT',
          schedule_id: null
        });

      if (!error) {
        alert("Jurnal Kelas berhasil disimpan!");
      } else {
        alert("Gagal menyimpan Jurnal Kelas.");
        console.error(error);
      }
    }

    setIsAddingSession(false);
    setEditingSessionId(null);
    setSessionForm({
      session_date: format(new Date(), 'yyyy-MM-dd'),
      duration_minutes: 60,
      topic: '',
      student_progress: '',
      teacher_notes: ''
    });
    fetchData();
    setFormLoading(false);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleEditSession = (session: any) => {
    setEditingSessionId(session.id);
    setSessionForm({
      session_date: format(new Date(session.session_date), 'yyyy-MM-dd'),
      duration_minutes: session.duration_minutes,
      topic: session.topic || '',
      student_progress: session.student_progress || '',
      teacher_notes: session.teacher_notes || ''
    });
    setIsAddingSession(true);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleCancelSession = () => {
    setIsAddingSession(false);
    setEditingSessionId(null);
    setSessionForm({
      session_date: format(new Date(), 'yyyy-MM-dd'),
      duration_minutes: 60,
      topic: '',
      student_progress: '',
      teacher_notes: ''
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-4">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="font-medium">Memuat data kelas...</p>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Data tidak ditemukan</h2>
        <p className="text-slate-500 mb-4">Mungkin Anda tidak ditugaskan untuk kelas ini.</p>
        <Link href="/teacher" className="text-indigo-600 font-bold hover:underline">Kembali ke Dashboard</Link>
      </div>
    );
  }

  const getLearnerName = () => Array.isArray(enrollment.learners) ? enrollment.learners[0]?.full_name : enrollment.learners?.full_name;
  const getProgramName = () => Array.isArray(enrollment.programs) ? enrollment.programs[0]?.name : enrollment.programs?.name;
  
  const schedules = Array.isArray(enrollment.schedules) ? enrollment.schedules : (enrollment.schedules ? [enrollment.schedules] : []);
  const sessions = Array.isArray(enrollment.teaching_sessions) ? enrollment.teaching_sessions : (enrollment.teaching_sessions ? [enrollment.teaching_sessions] : []);
  // Sort sessions newest first
  sessions.sort((a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime());

  const formatTime = (timeStr: string) => timeStr.substring(0, 5);

  const getDayName = (day: string) => {
    const map: Record<string, string> = {
      MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu', THURSDAY: 'Kamis',
      FRIDAY: 'Jumat', SATURDAY: 'Sabtu', SUNDAY: 'Minggu'
    };
    return map[day] || day;
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Link href="/teacher" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Kelas Saya
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800">{getLearnerName()}</h1>
          <p className="text-slate-500 font-medium mt-2 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-slate-200 text-sm">
              <BookOpen className="w-4 h-4 text-indigo-500" /> {getProgramName()}
            </span>
            <span className={`px-3 py-1 text-xs font-bold rounded-full border ${
              enrollment.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}>
              {enrollment.learning_mode}
            </span>
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Info & Jadwal */}
        <div className="space-y-6 md:col-span-1">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-500" /> Detail Siswa
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Kemampuan Awal</p>
                <p className="font-medium text-slate-700 text-sm">{enrollment.current_ability || 'Belum ada data'}</p>
              </div>
              {enrollment.learning_mode === 'OFFLINE' && enrollment.address && (
                <div>
                  <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Lokasi Belajar</p>
                  <div className="bg-slate-50 p-3 rounded-xl flex items-start gap-2 border border-slate-100">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-slate-600 text-sm">{enrollment.address}</p>
                      {enrollment.address_gmaps_link && (
                        <a href={enrollment.address_gmaps_link} target="_blank" rel="noopener noreferrer" className="text-indigo-500 text-xs font-bold hover:underline mt-1 inline-flex items-center gap-1">
                          Buka di Google Maps &rarr;
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" /> Jadwal Rutin
            </h2>
            {schedules.length > 0 ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {schedules.map((sch: any) => (
                  <div key={sch.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-slate-200 text-indigo-600 font-bold text-xs shadow-sm uppercase">
                      {getDayName(sch.day_of_week).substring(0,3)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 text-sm">{getDayName(sch.day_of_week)}</p>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatTime(sch.start_time)} - {formatTime(sch.end_time)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center p-4 bg-slate-50 rounded-xl border border-slate-100 border-dashed">Belum ada jadwal rutin.</p>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Jurnal Kelas */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                <FileText className="w-6 h-6 text-indigo-500" /> Jurnal Kelas
              </h2>
              {!isAddingSession && (
                <button 
                  onClick={() => setIsAddingSession(true)}
                  className="px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Isi Jurnal Baru
                </button>
              )}
            </div>

            {isAddingSession && (
              <form onSubmit={handleSubmitSession} className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-6 mb-8">
                <h3 className="font-extrabold text-indigo-900 mb-4">{editingSessionId ? 'Edit Sesi Mengajar' : 'Input Sesi Mengajar'}</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-xs font-bold text-slate-600 mb-1 block">Tanggal Kelas <span className="text-rose-500">*</span></label>
                    <input 
                      type="date" 
                      required
                      value={sessionForm.session_date}
                      onChange={(e) => setSessionForm({...sessionForm, session_date: e.target.value})}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 mb-1 block">Durasi Belajar <span className="text-rose-500">*</span></label>
                    <select 
                      required
                      value={sessionForm.duration_minutes}
                      onChange={(e) => setSessionForm({...sessionForm, duration_minutes: Number(e.target.value)})}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    >
                      <option value="60">1 Jam (60 Menit)</option>
                      <option value="90">1.5 Jam (90 Menit)</option>
                      <option value="120">2 Jam (120 Menit)</option>
                      <option value="150">2.5 Jam (150 Menit)</option>
                      <option value="180">3 Jam (180 Menit)</option>
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-xs font-bold text-slate-600 mb-1 block">Materi yang Diajarkan</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: Iqra Jilid 5 Halaman 20-22"
                    value={sessionForm.topic}
                    onChange={(e) => setSessionForm({...sessionForm, topic: e.target.value})}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  />
                </div>

                <div className="mb-4">
                  <label className="text-xs font-bold text-slate-600 mb-1 block">Progress / Catatan Siswa</label>
                  <textarea 
                    rows={2}
                    placeholder="Contoh: Tajwid sudah membaik, perlu latihan panjang pendek."
                    value={sessionForm.student_progress}
                    onChange={(e) => setSessionForm({...sessionForm, student_progress: e.target.value})}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white resize-none"
                  ></textarea>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="submit"
                    disabled={formLoading}
                    className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {formLoading ? 'Menyimpan...' : 'Simpan Jurnal'}
                  </button>
                  <button 
                    type="button"
                    onClick={handleCancelSession}
                    disabled={formLoading}
                    className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {sessions.length > 0 ? (
              <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {sessions.map((session: any) => (
                  <div key={session.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    {/* Icon */}
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-indigo-100 text-indigo-600 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10 ml-0 md:ml-0">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    {/* Card */}
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-5 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md">
                            {format(new Date(session.session_date), "dd MMM yyyy", { locale: localeId })}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider bg-slate-100 text-slate-600">
                            {session.duration_minutes} Menit
                          </span>
                        </div>
                        <button 
                          onClick={() => handleEditSession(session)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit Jurnal"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm mb-1">{session.topic || 'Tanpa Keterangan Materi'}</h4>
                      {session.student_progress && (
                        <p className="text-xs font-medium text-slate-500 bg-slate-50 p-2 rounded-lg mt-2 border border-slate-100">
                          <span className="font-bold text-slate-600 block mb-0.5">Progress:</span>
                          {session.student_progress}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !isAddingSession && (
                <div className="text-center py-12 bg-slate-50 border border-slate-100 border-dashed rounded-3xl">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="font-bold text-slate-600 text-lg">Belum Ada Sesi</p>
                  <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">Mulai isi jurnal kelas untuk memantau kehadiran dan perkembangan belajar siswa.</p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
