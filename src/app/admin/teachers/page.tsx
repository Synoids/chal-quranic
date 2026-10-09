"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Phone, BookOpen, Search, UserCheck } from "lucide-react";
import { createTeacherAction } from "./actions";

type TeacherProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  teacher_assignments: { id: string }[];
};

export default function AdminTeachers() {
  const supabase = createClient();
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const fetchTeachers = async () => {
    setLoading(true);
    
    // Admin needs to fetch all profiles with role = TEACHER
    const { data, error } = await supabase
      .from("profiles")
      .select(`
        id, full_name, phone,
        teacher_assignments ( id )
      `)
      .eq("role", "TEACHER");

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
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-extrabold text-xl shrink-0">
                    {teacher.full_name?.charAt(0) || 'G'}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg text-slate-800 line-clamp-1">{teacher.full_name}</h3>
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md uppercase tracking-wider">TEACHER</span>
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
    </div>
  );
}
