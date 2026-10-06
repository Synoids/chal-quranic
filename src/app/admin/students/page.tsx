"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Search, Filter, UserCheck, BookOpen } from "lucide-react";

type Enrollment = {
  id: string;
  status: string;
  learning_mode: string;
  created_at: string;
  learners: { full_name: string } | null;
  programs: { name: string } | null;
  teacher_assignments: {
    status: string;
    profiles: { full_name: string } | null;
  }[] | null;
};

export default function StudentsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      const { data, error } = await supabase
        .from("enrollments")
        .select(`
          id,
          status,
          learning_mode,
          created_at,
          learners ( full_name ),
          programs ( name ),
          teacher_assignments (
            status,
            profiles ( full_name )
          )
        `)
        .order("created_at", { ascending: false });
        
      if (data) {
        setEnrollments(data as unknown as Enrollment[]);
      } else if (error) {
        console.error("Error fetching enrollments:", error);
      }
      
      setLoading(false);
    };

    fetchData();
  }, [supabase]);

  const filteredData = enrollments.filter(e => {
    // Status filter
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
    
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const learnerName = Array.isArray(e.learners) ? e.learners[0]?.full_name : e.learners?.full_name;
      if (!learnerName?.toLowerCase().includes(q)) {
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
          <p className="text-muted-foreground font-medium mt-1">Kelola penugasan guru dan jadwal operasional siswa.</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row gap-4 justify-between bg-slate-50/50">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <Filter className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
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
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Cari nama siswa..." 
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
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Guru Pengajar</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Tgl Konversi</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 text-right uppercase tracking-wider">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((enrollment) => {
                  const teacherName = getActiveTeacher(enrollment);
                  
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
                        <Link 
                          href={`/admin/students/${enrollment.id}`}
                          className="inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-primary rounded-xl transition-all shadow-sm hover:shadow"
                        >
                          Kelola
                        </Link>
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
