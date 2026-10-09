"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserCheck, Calendar, BookOpen, Clock, MapPin, CheckCircle, Plus, Trash2, Copy } from "lucide-react";

type EnrollmentDetail = {
  id: string;
  status: string;
  learning_mode: string;
  address: string | null;
  current_ability: string | null;
  learners: { id: string; full_name: string; profile_id: string | null } | null;
  programs: { name: string } | null;
  teacher_assignments: {
    id: string;
    status: string;
    profiles: { id: string; full_name: string } | null;
  }[] | null;
  schedules: {
    id: string;
    day_of_week: string;
    start_time: string;
    end_time: string;
  }[] | null;
};

type Teacher = {
  id: string;
  full_name: string;
};

export default function StudentDetailPage() {
  const { id } = useParams();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentDetail | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  
  // UI States
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  
  // Account Creation States
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{email: string, password: string, name: string} | null>(null);
  const [parentAccount, setParentAccount] = useState<{email: string, phone: string} | null>(null);

  const fetchData = async () => {
    setLoading(true);
    if (typeof id !== 'string') return;

    // Fetch enrollment with relations
    const { data: enrollData } = await supabase
      .from("enrollments")
      .select(`
        id, status, learning_mode, address, current_ability,
        learners ( id, full_name, profile_id ),
        programs ( name ),
        teacher_assignments ( id, status, profiles ( id, full_name ) ),
        schedules ( id, day_of_week, start_time, end_time )
      `)
      .eq("id", id)
      .single();

    if (enrollData) {
      setEnrollment(enrollData as unknown as EnrollmentDetail);
    }

    // Fetch teachers (Profiles where role = TEACHER)
    const { data: teacherData } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "TEACHER")
      .order("full_name");
      
    if (teacherData) {
      setTeachers(teacherData);
    }

    if (enrollData && enrollData.learners) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const learnerData = Array.isArray(enrollData.learners) ? enrollData.learners[0] : (enrollData.learners as any);
      if (learnerData && learnerData.profile_id) {
        const { getParentAccountAction } = await import('../actions');
        const accountResult = await getParentAccountAction(learnerData.profile_id);
        if (accountResult.success) {
          setParentAccount({ email: accountResult.email || "", phone: accountResult.phone || "" });
        }
      }
    }

    setLoading(false);
  };

  // Schedule States
  const [isAddingSchedule, setIsAddingSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    day_of_week: 'MONDAY',
    start_time: '16:00',
    end_time: '17:30'
  });
  const [scheduleLoading, setScheduleLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, supabase]);

  const handleAssignTeacher = async () => {
    if (!selectedTeacherId || !enrollment) return;
    
    setActionLoading(true);
    // 1. Mark existing ACTIVE assignment as COMPLETED
    const activeAssignment = getActiveAssignment();
    if (activeAssignment) {
      await supabase
        .from("teacher_assignments")
        .update({ status: 'COMPLETED' })
        .eq("id", activeAssignment.id);
    }

    // 2. Insert new Assignment
    const { error } = await supabase
      .from("teacher_assignments")
      .insert({
        enrollment_id: enrollment.id,
        teacher_id: selectedTeacherId,
        status: 'ACTIVE'
      });

    if (!error) {
      alert("Guru berhasil ditugaskan!");
      setIsAssigning(false);
      setSelectedTeacherId("");
      fetchData(); // Refresh data
    } else {
      alert("Gagal menugaskan guru.");
      console.error(error);
    }
    setActionLoading(false);
  };

  const handleCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!enrollment || !enrollment.learners) return;

    setAccountError("");
    setActionLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.append("learner_id", enrollment.learners.id);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const parentName = formData.get("full_name") as string || enrollment.learners.full_name;

    // Call the server action
    const { createStudentAccountAction } = await import('../actions');
    const result = await createStudentAccountAction(formData);

    if (result.success) {
      setCreatedCredentials({ email, password, name: parentName });
      setIsCreatingAccount(false);
      fetchData();
    } else {
      setAccountError(result.error || "Terjadi kesalahan.");
    }
    setActionLoading(false);
  };

  const handleResetPassword = async () => {
    if (!enrollment?.learners?.profile_id) return;
    const newPassword = prompt("Masukkan password sementara baru untuk wali murid ini:");
    if (!newPassword) return;

    setActionLoading(true);
    const { resetParentPasswordAction } = await import('../actions');
    const result = await resetParentPasswordAction(enrollment.learners.profile_id, newPassword);
    if (result.success) {
      setCreatedCredentials({ 
        email: parentAccount?.email || "", 
        password: newPassword, 
        name: `Wali dari ${getLearnerName()}` 
      });
      alert("Password berhasil di-reset!");
    } else {
      alert("Gagal mereset password: " + result.error);
    }
    setActionLoading(false);
  };

  const copyCredentials = () => {
    if (!createdCredentials) return;
    const text = `Assalamu'alaikum.\nBerikut adalah detail akun akses Portal Murid Chal Quranic untuk Ananda ${createdCredentials.name}:\n\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\n\nSilakan login di portal kami. Terima kasih!`;
    navigator.clipboard.writeText(text);
    alert("Berhasil disalin ke clipboard!");
  };

  const handleAddSchedule = async () => {
    if (!enrollment) return;
    setScheduleLoading(true);
    
    // Convert HH:mm to HH:mm:ss for postgres TIME type
    const startTime = `${scheduleForm.start_time}:00`;
    const endTime = `${scheduleForm.end_time}:00`;

    const { error } = await supabase
      .from("schedules")
      .insert({
        enrollment_id: enrollment.id,
        day_of_week: scheduleForm.day_of_week,
        start_time: startTime,
        end_time: endTime
      });

    if (!error) {
      alert("Jadwal berhasil ditambahkan!");
      setIsAddingSchedule(false);
      fetchData(); // Refresh data
    } else {
      alert("Gagal menambahkan jadwal.");
      console.error(error);
    }
    setScheduleLoading(false);
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!confirm("Hapus jadwal ini?")) return;
    
    const { error } = await supabase
      .from("schedules")
      .delete()
      .eq("id", scheduleId);
      
    if (!error) {
      fetchData();
    } else {
      alert("Gagal menghapus jadwal.");
      console.error(error);
    }
  };

  const getActiveAssignment = () => {
    if (!enrollment?.teacher_assignments) return null;
    const assignments = Array.isArray(enrollment.teacher_assignments) ? enrollment.teacher_assignments : [enrollment.teacher_assignments];
    return assignments.find((a: Record<string, unknown>) => a.status === 'ACTIVE');
  };

  const getLearnerName = () => {
    return Array.isArray(enrollment?.learners) ? enrollment?.learners[0]?.full_name : enrollment?.learners?.full_name;
  };

  const getProgramName = () => {
    return Array.isArray(enrollment?.programs) ? enrollment?.programs[0]?.name : enrollment?.programs?.name;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-4">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        <p className="font-medium">Memuat detail operasional...</p>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Siswa tidak ditemukan</h2>
        <Link href="/admin/students" className="text-primary font-bold hover:underline">Kembali ke Daftar</Link>
      </div>
    );
  }

  const activeAssignment = getActiveAssignment();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activeTeacherName = activeAssignment?.profiles ? (Array.isArray(activeAssignment.profiles) ? (activeAssignment.profiles[0] as Record<string, any>)?.full_name : (activeAssignment.profiles as Record<string, any>)?.full_name) : null;
  const schedules = Array.isArray(enrollment.schedules) ? enrollment.schedules : (enrollment.schedules ? [enrollment.schedules] : []);

  const formatTime = (timeStr: string) => {
    return timeStr.substring(0, 5); // "16:00:00" -> "16:00"
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Link href="/admin/students" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Daftar Siswa
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground">{getLearnerName()}</h1>
          <p className="text-muted-foreground font-medium mt-1 flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> {getProgramName()} 
            <span className="mx-2">•</span>
            <span className={`px-2 py-0.5 text-xs font-bold rounded-md border ${
              enrollment.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}>
              {enrollment.learning_mode}
            </span>
          </p>
        </div>
        
        {/* Account Management */}
        {enrollment.learners && !Array.isArray(enrollment.learners) && (
          !enrollment.learners.profile_id ? (
            <button 
              onClick={() => setIsCreatingAccount(true)}
              className="px-6 py-3 bg-foreground text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
            >
              Buatkan Akun Login
            </button>
          ) : (
            <div className="flex flex-col items-end gap-2">
              <div className="bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-lg flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                <div className="text-right">
                  <p className="text-xs font-bold text-emerald-700">Akun Wali Aktif</p>
                  <p className="text-sm font-medium text-emerald-600 mt-0.5">{parentAccount ? parentAccount.email : 'Memuat email...'}</p>
                </div>
              </div>
              <button 
                onClick={handleResetPassword}
                disabled={actionLoading}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 underline underline-offset-2 disabled:opacity-50"
              >
                Reset Password (Bila Lupa)
              </button>
            </div>
          )
        )}
      </div>

      {/* Account Creation Modal */}
      {isCreatingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <h2 className="text-2xl font-extrabold text-foreground mb-2">Buat Akun Login</h2>
            <p className="text-muted-foreground font-medium mb-6">Akun ini digunakan orang tua untuk memantau jurnal dan jadwal kelas.</p>

            {accountError && (
              <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl text-sm font-bold border border-rose-200">
                {accountError}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Nama Pemilik Akun (Wali Murid)</label>
                <input 
                  type="text" 
                  name="full_name"
                  required
                  defaultValue={`Wali dari ${getLearnerName()}`}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Contoh: Budi Santoso"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Email</label>
                <input 
                  type="email" 
                  name="email"
                  required
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Contoh: wali@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Password Login</label>
                <input 
                  type="text" 
                  name="password"
                  required
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Minimal 6 karakter"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">No. WhatsApp</label>
                <input 
                  type="tel" 
                  name="phone"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Opsional"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsCreatingAccount(false)}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Menyimpan..." : "Buat Akun & Kaitkan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credentials Success Modal */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-extrabold text-foreground mb-2">Akun Berhasil Dibuat!</h2>
            <p className="text-muted-foreground font-medium mb-6 text-sm">
              Silakan *screenshot* layar ini atau *copy* detail akun di bawah untuk dikirimkan kepada orang tua murid.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 mb-6 text-left space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Portal Login</p>
                <p className="font-bold text-slate-700 font-mono text-sm">chal-quranic.vercel.app/login</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Email Akses</p>
                <p className="font-bold text-primary font-mono text-sm break-all">{createdCredentials.email}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Password Sementara</p>
                <p className="font-bold text-primary font-mono text-sm">{createdCredentials.password}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={copyCredentials}
                className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-colors shadow-sm"
              >
                <Copy className="w-4 h-4" /> Copy Format Pesan WhatsApp
              </button>
              <button 
                onClick={() => setCreatedCredentials(null)}
                className="w-full py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Kolom Kiri: Info & Guru */}
        <div className="space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3">
              <UserCheck className="w-6 h-6 text-emerald-500" /> Penugasan Guru
            </h2>
            
            {activeAssignment ? (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-5 mb-6">
                <div className="flex items-center gap-3 mb-1">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                  <p className="text-sm font-bold text-emerald-700 uppercase tracking-wider">Guru Aktif</p>
                </div>
                <p className="text-xl font-extrabold text-emerald-900 mt-2">{activeTeacherName}</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 mb-6">
                <p className="font-bold text-amber-800">Belum ada guru yang ditugaskan</p>
                <p className="text-sm text-amber-700 mt-1">Siswa ini belum bisa memulai kelas.</p>
              </div>
            )}

            {!isAssigning ? (
              <button 
                onClick={() => setIsAssigning(true)}
                className="w-full py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-colors shadow-sm"
              >
                {activeAssignment ? 'Ganti Guru Pengajar' : 'Tugaskan Guru Sekarang'}
              </button>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                <h3 className="font-bold text-slate-700 mb-3">Pilih Ustadz/Ustadzah:</h3>
                <select 
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-lg mb-4 bg-white font-medium focus:ring-primary focus:border-primary"
                >
                  <option value="">-- Pilih Guru --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.full_name}</option>
                  ))}
                </select>
                <div className="flex gap-3">
                  <button 
                    onClick={handleAssignTeacher}
                    disabled={!selectedTeacherId || actionLoading}
                    className="flex-1 py-2 bg-primary text-white font-bold rounded-lg hover:bg-rose-600 transition-colors disabled:opacity-50"
                  >
                    Simpan
                  </button>
                  <button 
                    onClick={() => setIsAssigning(false)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-lg font-bold text-foreground mb-4">Informasi Operasional</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Kemampuan Awal</p>
                <p className="font-bold text-slate-700">{enrollment.current_ability || '-'}</p>
              </div>
              {enrollment.learning_mode === 'OFFLINE' && enrollment.address && (
                <div>
                  <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Alamat Mengajar</p>
                  <p className="font-medium text-slate-600 bg-slate-50 p-3 rounded-lg flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    {enrollment.address}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Jadwal */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 h-fit">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-3">
              <Calendar className="w-6 h-6 text-blue-500" /> Jadwal Rutin
            </h2>
            {!isAddingSchedule && (
              <button 
                onClick={() => setIsAddingSchedule(true)}
                className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" 
                title="Tambah Jadwal"
              >
                <Plus className="w-5 h-5" />
              </button>
            )}
          </div>

          {isAddingSchedule && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6">
              <h3 className="font-bold text-slate-700 mb-3 text-sm">Tambah Jadwal Baru:</h3>
              <div className="grid grid-cols-1 gap-3 mb-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Hari</label>
                  <select 
                    value={scheduleForm.day_of_week}
                    onChange={(e) => setScheduleForm({...scheduleForm, day_of_week: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-medium focus:ring-primary focus:border-primary"
                  >
                    <option value="MONDAY">Senin</option>
                    <option value="TUESDAY">Selasa</option>
                    <option value="WEDNESDAY">Rabu</option>
                    <option value="THURSDAY">Kamis</option>
                    <option value="FRIDAY">Jumat</option>
                    <option value="SATURDAY">Sabtu</option>
                    <option value="SUNDAY">Minggu</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Mulai</label>
                    <input 
                      type="time" 
                      value={scheduleForm.start_time}
                      onChange={(e) => setScheduleForm({...scheduleForm, start_time: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-primary focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Selesai</label>
                    <input 
                      type="time" 
                      value={scheduleForm.end_time}
                      onChange={(e) => setScheduleForm({...scheduleForm, end_time: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-primary focus:border-primary"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={handleAddSchedule}
                  disabled={scheduleLoading || !scheduleForm.start_time || !scheduleForm.end_time}
                  className="flex-1 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  Simpan Jadwal
                </button>
                <button 
                  onClick={() => setIsAddingSchedule(false)}
                  disabled={scheduleLoading}
                  className="px-3 py-2 bg-slate-200 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-300 transition-colors"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {schedules.length > 0 ? (
            <div className="space-y-3">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {schedules.map((sch: Record<string, any>) => {
                const dayOfWeek = String(sch.day_of_week);
                const dayName = dayOfWeek === 'MONDAY' ? 'Senin' :
                               dayOfWeek === 'TUESDAY' ? 'Selasa' :
                               dayOfWeek === 'WEDNESDAY' ? 'Rabu' :
                               dayOfWeek === 'THURSDAY' ? 'Kamis' :
                               dayOfWeek === 'FRIDAY' ? 'Jumat' :
                               dayOfWeek === 'SATURDAY' ? 'Sabtu' : 'Minggu';
                
                return (
                  <div key={sch.id} className="group flex items-center justify-between p-4 border border-slate-100 bg-slate-50 rounded-xl hover:border-slate-200 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-lg shadow-sm flex flex-col items-center justify-center border border-slate-100 text-blue-600">
                        <span className="text-[10px] font-bold uppercase">{dayName.substring(0,3)}</span>
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-800">{dayName}</p>
                        <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatTime(String(sch.start_time))} - {formatTime(String(sch.end_time))}
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDeleteSchedule(String(sch.id))}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            !isAddingSchedule && (
              <div className="text-center p-8 bg-slate-50 border border-slate-100 border-dashed rounded-2xl">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-600">Belum Ada Jadwal</p>
                <p className="text-sm text-slate-400 mt-1 mb-4">Tambahkan jadwal belajar rutin agar guru dapat membuat Sesi Mengajar.</p>
                <button 
                  onClick={() => setIsAddingSchedule(true)}
                  className="px-4 py-2 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                >
                  Buat Jadwal Pertama
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
