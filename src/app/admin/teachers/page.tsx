"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Phone, BookOpen, Search, UserCheck, Pencil, Trash2, X } from "lucide-react";
import { createTeacherAction, updateTeacherAction, deleteTeacherAction } from "./actions";

type TeacherProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  role: string;
  teacher_assignments: { id: string }[];
};

export default function AdminTeachers() {
  const supabase = createClient();
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  // Edit & Delete State
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", phone: "" });
  const [deletingTeacher, setDeletingTeacher] = useState<TeacherProfile | null>(null);
  const [transferTeacherId, setTransferTeacherId] = useState<string>("");

  const fetchTeachers = async () => {
    setLoading(true);
    
    // Fetch all profiles with role = TEACHER or ADMIN (Owner who also teaches)
    const { data, error } = await supabase
      .from("profiles")
      .select(`
        id, full_name, phone, role,
        teacher_assignments ( id )
      `)
      .in("role", ["TEACHER", "ADMIN"])
      .order("full_name");

    if (data) {
      setTeachers(data as unknown as TeacherProfile[]);
    } else {
      console.error(error);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTeachers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddTeacher = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const result = await createTeacherAction(formData);
    
    if (result.success) {
      alert("Akun Guru berhasil ditambahkan!");
      setIsAdding(false);
      fetchTeachers();
    } else {
      alert("Gagal menambahkan guru: " + result.error);
    }
    
    setFormLoading(false);
  };

  const openEditModal = (teacher: TeacherProfile) => {
    setEditingTeacher(teacher);
    setEditForm({
      full_name: teacher.full_name || "",
      phone: teacher.phone || ""
    });
  };

  const handleUpdateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setFormLoading(true);

    const formData = new FormData();
    formData.append("id", editingTeacher.id);
    formData.append("full_name", editForm.full_name);
    formData.append("phone", editForm.phone);

    const result = await updateTeacherAction(formData);
    if (result.success) {
      setEditingTeacher(null);
      fetchTeachers();
    } else {
      alert("Gagal memperbarui data: " + result.error);
    }
    setFormLoading(false);
  };

  const openDeleteModal = (teacher: TeacherProfile) => {
    setDeletingTeacher(teacher);
    const otherTeachers = teachers.filter(t => t.id !== teacher.id);
    setTransferTeacherId(otherTeachers[0]?.id || "");
  };

  const handleConfirmDelete = async () => {
    if (!deletingTeacher) return;
    setFormLoading(true);

    const hasStudents = (deletingTeacher.teacher_assignments?.length || 0) > 0;
    const result = await deleteTeacherAction(
      deletingTeacher.id,
      hasStudents && transferTeacherId ? transferTeacherId : undefined
    );

    if (result.success) {
      setDeletingTeacher(null);
      fetchTeachers();
    } else {
      alert("Gagal menghapus akun guru: " + result.error);
    }
    setFormLoading(false);
  };

  const filteredTeachers = teachers.filter(t => 
    t.full_name?.toLowerCase().includes(search.toLowerCase()) || 
    t.phone?.includes(search)
  );

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Manajemen Data Guru</h1>
          <p className="text-slate-500 font-medium mt-1">Kelola akun dan tugas seluruh ustadz/ustadzah.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" /> Tambah Guru
          </button>
        )}
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        {isAdding && (
          <div className="mb-8 p-6 bg-slate-50 border border-slate-200 rounded-2xl">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Buat Akun Guru Baru</h2>
            <form onSubmit={handleAddTeacher} className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Nama Lengkap</label>
                <input required name="full_name" type="text" className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="Contoh: Ustadz Ahmad" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Nomor Telepon/WA</label>
                <input required name="phone" type="text" className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="Contoh: 62812..." />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Email Akun (Untuk Login)</label>
                <input required name="email" type="email" className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="Contoh: ahmad@chalquranic.com" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Password Sementara</label>
                <input required name="password" type="password" minLength={6} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="Minimal 6 karakter" />
              </div>
              <div className="sm:col-span-2 flex gap-3 pt-2">
                <button type="submit" disabled={formLoading} className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50">
                  {formLoading ? "Menyimpan..." : "Simpan & Buat Akun"}
                </button>
                <button type="button" onClick={() => setIsAdding(false)} disabled={formLoading} className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors">
                  Batal
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="relative max-w-md mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari nama guru..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
          />
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <UserCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-600 text-lg">Belum Ada Data Guru</p>
            <p className="text-sm text-slate-400">Silakan tambahkan akun guru baru.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTeachers.map(teacher => (
              <div key={teacher.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group relative">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-extrabold text-xl shrink-0">
                      {teacher.full_name?.charAt(0)?.toUpperCase() || 'G'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-lg text-slate-800 truncate">{teacher.full_name}</h3>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider mt-0.5 ${
                        teacher.role === "ADMIN"
                          ? "bg-rose-50 text-primary border border-rose-200"
                          : "bg-slate-100 text-slate-500"
                      }`}>
                        {teacher.role === "ADMIN" ? "OWNER • ADMIN • PENGAJAR" : "TEACHER"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(teacher)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                      title="Edit Nama & Nomor Telepon"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {teacher.role !== "ADMIN" && (
                      <button
                        type="button"
                        onClick={() => openDeleteModal(teacher)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title="Hapus / Gabungkan Akun Guru"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-medium">{teacher.phone || '-'}</span>
                  </div>
                  
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-medium">Total <b className="text-indigo-600">{teacher.teacher_assignments?.length || 0}</b> Murid Dibimbing</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Teacher / Admin Name & Phone Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">Edit Profil Pengajar</h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Perbarui nama lengkap dan nomor WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeacher} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  placeholder="Contoh: Chaldea Kautsarini"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Nomor Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="Contoh: 083174078864"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  disabled={formLoading}
                  className="w-1/3 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 text-sm disabled:opacity-50"
                >
                  {formLoading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete / Merge Duplicate Teacher Modal */}
      {deletingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-extrabold text-slate-800">Hapus Akun Guru</h2>
              <button
                type="button"
                onClick={() => setDeletingTeacher(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 font-medium mb-4">
              Anda akan menghapus akun <strong>{deletingTeacher.full_name}</strong>.
            </p>

            {(deletingTeacher.teacher_assignments?.length || 0) > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl mb-5 space-y-2">
                <p className="text-xs font-bold text-amber-900">
                  Akun ini sedang membimbing {deletingTeacher.teacher_assignments.length} murid. Pindahkan murid & riwayat mengajarnya ke akun:
                </p>
                <select
                  value={transferTeacherId}
                  onChange={(e) => setTransferTeacherId(e.target.value)}
                  className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm font-bold bg-white text-slate-800"
                >
                  {teachers
                    .filter(t => t.id !== deletingTeacher.id)
                    .map(t => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.role === "ADMIN" ? "Owner / Admin" : "Teacher"})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTeacher(null)}
                disabled={formLoading}
                className="w-1/3 py-2.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={formLoading}
                className="flex-1 py-2.5 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 text-sm disabled:opacity-50"
              >
                {formLoading
                  ? "Memproses..."
                  : (deletingTeacher.teacher_assignments?.length || 0) > 0
                    ? "Pindahkan Murid & Hapus"
                    : "Hapus Akun"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
