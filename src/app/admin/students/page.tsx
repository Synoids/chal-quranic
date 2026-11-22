"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Search, Filter, UserCheck, BookOpen, Plus, Trash2, X, UsersRound } from "lucide-react";

type Enrollment = {
  id: string;
  learner_id: string;
  registration_id: string | null;
  class_group_id: string | null;
  status: string;
  learning_mode: string;
  created_at: string;
  learners: { id: string; full_name: string } | null;
  programs: { id: string; name: string } | null;
  class_groups: { id: string; name: string } | null;
  teacher_assignments: {
    status: string;
    profiles: { full_name: string } | null;
  }[] | null;
};

type Program = {
  id: string;
  name: string;
};

type ClassGroupOption = {
  id: string;
  name: string;
  learning_mode: string;
};

export default function StudentsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [classGroups, setClassGroups] = useState<ClassGroupOption[]>([]);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Student Modal States
  const [isAdding, setIsAdding] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addForm, setAddForm] = useState({
    full_name: "",
    relationship: "CHILD",
    dob: "",
    program_id: "",
    learning_mode: "OFFLINE",
    class_group_id: "",
    current_ability: "",
    address: "",
    address_gmaps_link: "",
    status: "ACTIVE"
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    
    const [enrollRes, progRes, groupRes] = await Promise.all([
      supabase
        .from("enrollments")
        .select(`
          id,
          learner_id,
          registration_id,
          class_group_id,
          status,
          learning_mode,
          created_at,
          learners ( id, full_name ),
          programs ( id, name ),
          class_groups ( id, name ),
          teacher_assignments (
            status,
            profiles ( full_name )
          )
        `)
        .order("created_at", { ascending: false }),
      supabase.from("programs").select("id, name").order("name"),
      supabase.from("class_groups").select("id, name, learning_mode").order("name")
    ]);
      
    if (enrollRes.data) {
      setEnrollments(enrollRes.data as unknown as Enrollment[]);
    } else if (enrollRes.error) {
      console.error("Error fetching enrollments:", enrollRes.error);
    }

    if (progRes.data) {
      setPrograms(progRes.data);
      if (progRes.data.length > 0 && !addForm.program_id) {
        setAddForm(prev => ({ ...prev, program_id: progRes.data[0].id }));
      }
    }

    if (groupRes.data) {
      setClassGroups(groupRes.data as ClassGroupOption[]);
    }
    
    setLoading(false);
  }, [supabase, addForm.program_id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.full_name.trim() || !addForm.program_id) {
      alert("Nama siswa dan program wajib diisi.");
      return;
    }

    setAddLoading(true);
    try {
      // 1. Insert learner
      const { data: learner, error: learnerErr } = await supabase
        .from("learners")
        .insert({
          profile_id: null,
          full_name: addForm.full_name.trim(),
          relationship: addForm.relationship,
          dob: addForm.dob || null
        })
        .select("id")
        .single();

      if (learnerErr) throw learnerErr;

      // 2. Insert enrollment
      const { error: enrollErr } = await supabase
        .from("enrollments")
        .insert({
          learner_id: learner.id,
          program_id: addForm.program_id,
          learning_mode: addForm.learning_mode,
          class_group_id: addForm.class_group_id || null,
          current_ability: addForm.current_ability.trim() || null,
          address: addForm.learning_mode === "OFFLINE" ? (addForm.address.trim() || null) : null,
          address_gmaps_link: addForm.learning_mode === "OFFLINE" ? (addForm.address_gmaps_link.trim() || null) : null,
          status: addForm.status
        });

      if (enrollErr) throw enrollErr;

      setIsAdding(false);
      setAddForm({
        full_name: "",
        relationship: "CHILD",
        dob: "",
        program_id: programs[0]?.id || "",
        learning_mode: "OFFLINE",
        class_group_id: "",
        current_ability: "",
        address: "",
        address_gmaps_link: "",
        status: "ACTIVE"
      });
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menambahkan data siswa: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteStudent = async (enrollment: Enrollment) => {
    const name = getLearnerName(enrollment) || "Siswa ini";
    if (!window.confirm(`Hapus data siswa "${name}" beserta seluruh jadwal dan riwayat sesinya? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    const learnerId = Array.isArray(enrollment.learners) ? enrollment.learners[0]?.id : enrollment.learners?.id;

    try {
      if (learnerId) {
        // Deleting learner cascades to enrollments, schedules, teacher_assignments, teaching_sessions
        const { error } = await supabase.from("learners").delete().eq("id", learnerId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("enrollments").delete().eq("id", enrollment.id);
        if (error) throw error;
      }
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menghapus data siswa: " + ((err as Error)?.message || "Unknown error"));
    }
  };

  const getClassGroupName = (e: Enrollment) => {
    return Array.isArray(e.class_groups) ? e.class_groups[0]?.name : e.class_groups?.name;
  };

  const filteredData = enrollments.filter(e => {
    // Status filter
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;

    // Group filter
    if (groupFilter === "GROUPED" && !e.class_group_id) return false;
    if (groupFilter === "INDIVIDUAL" && e.class_group_id) return false;
    
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const learnerName = Array.isArray(e.learners) ? e.learners[0]?.full_name : e.learners?.full_name;
      const groupName = getClassGroupName(e);
      if (!learnerName?.toLowerCase().includes(q) && !groupName?.toLowerCase().includes(q)) {
        return false;
      }
    }
    
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full border border-amber-200">Pending</span>;
      case 'ACTIVE': return <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full border border-emerald-200">Aktif</span>;
      case 'REJECTED': return <span className="px-3 py-1 bg-rose-100 text-rose-700 text-xs font-bold rounded-full border border-rose-200">Ditolak</span>;
      case 'CANCELLED': return <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-full border border-slate-200">Batal</span>;
      default: return null;
    }
  };

  const getActiveTeacher = (e: Enrollment) => {
    if (!e.teacher_assignments) return null;
    const assignments = Array.isArray(e.teacher_assignments) ? e.teacher_assignments : [e.teacher_assignments];
    const active = assignments.find((a: Record<string, unknown>) => a.status === 'ACTIVE');
    if (!active || !active.profiles) return null;
    return Array.isArray(active.profiles) ? active.profiles[0]?.full_name : active.profiles.full_name;
  };

  const getLearnerName = (e: Enrollment) => {
    return Array.isArray(e.learners) ? e.learners[0]?.full_name : e.learners?.full_name;
  };

  const getProgramName = (e: Enrollment) => {
    return Array.isArray(e.programs) ? e.programs[0]?.name : e.programs?.name;
  };

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Siswa Aktif</h1>
          <p className="text-muted-foreground font-medium mt-1">Kelola data murid, penugasan guru, dan jadwal operasional siswa.</p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Tambah Siswa
        </button>
      </div>

      {/* Add Student Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">Tambah Siswa Baru</h2>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">Masukkan data siswa langsung ke sistem operasional.</p>
              </div>
              <button
                onClick={() => setIsAdding(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Nama Siswa *</label>
                <input
                  type="text"
                  required
                  value={addForm.full_name}
                  onChange={(e) => setAddForm({ ...addForm, full_name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                  placeholder="Contoh: Shofiyah atau Zubair dan Zikra"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Program / Materi *</label>
                  <select
                    required
                    value={addForm.program_id}
                    onChange={(e) => setAddForm({ ...addForm, program_id: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="">-- Pilih Program --</option>
                    {programs.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Metode Belajar *</label>
                  <select
                    value={addForm.learning_mode}
                    onChange={(e) => setAddForm({ ...addForm, learning_mode: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="OFFLINE">OFFLINE (Tatap Muka)</option>
                    <option value="ONLINE">ONLINE (Zoom)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Kategori Peserta</label>
                  <select
                    value={addForm.relationship}
                    onChange={(e) => setAddForm({ ...addForm, relationship: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="CHILD">Anak</option>
                    <option value="SELF">Dewasa / Diri Sendiri</option>
                    <option value="OTHER">Keluarga / Grup</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Status</label>
                  <select
                    value={addForm.status}
                    onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="PENDING">Pending</option>
                    <option value="CANCELLED">Batal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Kelompok Belajar (Opsional)</label>
                <select
                  value={addForm.class_group_id}
                  onChange={(e) => setAddForm({ ...addForm, class_group_id: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                >
                  <option value="">Individual (Belum Tergabung Kelompok)</option>
                  {classGroups.map(g => (
                    <option key={g.id} value={g.id}>{g.name} ({g.learning_mode})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Kemampuan / Catatan Materi</label>
                <input
                  type="text"
                  value={addForm.current_ability}
                  onChange={(e) => setAddForm({ ...addForm, current_ability: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                  placeholder="Contoh: Iqro 3 / Al-Qur'an Juz 1"
                />
              </div>

              {addForm.learning_mode === "OFFLINE" && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Alamat Lengkap Lokasi Belajar</label>
                    <textarea
                      rows={2}
                      value={addForm.address}
                      onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                      placeholder="Contoh: Komp. Kenten Sejahtera 2, Blok C19"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Link Google Maps (Opsional)</label>
                    <input
                      type="url"
                      value={addForm.address_gmaps_link}
                      onChange={(e) => setAddForm({ ...addForm, address_gmaps_link: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                      placeholder="https://maps.app.goo.gl/..."
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  disabled={addLoading}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {addLoading ? "Menyimpan..." : "Simpan Siswa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row gap-4 justify-between bg-slate-50/50">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400 mr-1 shrink-0" />
            {['ALL', 'ACTIVE', 'PENDING', 'CANCELLED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                  statusFilter === status 
                  ? 'bg-foreground text-white shadow-md' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {status === 'ALL' ? 'Semua' : 
                 status === 'PENDING' ? 'Pending' : 
                 status === 'ACTIVE' ? 'Aktif' : 'Batal'}
              </button>
            ))}

            <span className="h-5 w-px bg-slate-200 mx-1 hidden sm:inline-block" />

            {[
              { key: 'ALL', label: 'Semua Tipe' },
              { key: 'GROUPED', label: 'Kelompok' },
              { key: 'INDIVIDUAL', label: 'Individual' }
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setGroupFilter(item.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  groupFilter === item.key
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Cari siswa atau kelompok..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm shadow-sm transition-shadow hover:shadow-md"
            />
          </div>
        </div>

        {/* List */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-16 text-center text-slate-500 font-medium flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
              Memuat data operasional...
            </div>
          ) : filteredData.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <BookOpen className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-700 mb-1">Tidak ada data ditemukan</h3>
              <p className="text-slate-500 font-medium text-sm">Coba sesuaikan filter atau pencarian Anda.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-100">
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Siswa</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Program & Mode</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Kelompok Belajar</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Guru Pengajar</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Tgl Konversi</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 text-right uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((enrollment) => {
                  const teacherName = getActiveTeacher(enrollment);
                  const groupName = getClassGroupName(enrollment);
                  
                  return (
                    <tr key={enrollment.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4">
                        <p className="font-extrabold text-foreground text-base group-hover:text-primary transition-colors">
                          {getLearnerName(enrollment) || "Unknown"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-700 text-sm">{getProgramName(enrollment) || "-"}</p>
                        <span className={`inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded-md border ${
                          enrollment.learning_mode === 'ONLINE' 
                          ? 'bg-blue-50 text-blue-600 border-blue-200' 
                          : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}>
                          {enrollment.learning_mode}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {groupName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs font-bold">
                            <UsersRound className="w-3.5 h-3.5 shrink-0" />
                            {groupName}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                            Individual
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {teacherName ? (
                          <div className="flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-emerald-500" />
                            <p className="text-sm font-bold text-slate-700">{teacherName}</p>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">Belum Ditugaskan</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-slate-600">
                          {format(new Date(enrollment.created_at), "dd MMM yyyy", { locale: localeId })}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(enrollment.status)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link 
                            href={`/admin/students/${enrollment.id}`}
                            className="inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-primary rounded-xl transition-all shadow-sm hover:shadow"
                          >
                            Kelola
                          </Link>
                          <button
                            onClick={() => handleDeleteStudent(enrollment)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                            title="Hapus Siswa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
