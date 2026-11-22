"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Search, Filter, Eye, Users, Trash2 } from "lucide-react";

type Registration = {
  id: string;
  learner_name: string;
  contact_name: string;
  whatsapp_number: string;
  program_id: string;
  learning_mode: string;
  day_preference: string;
  time_preference: string;
  status: string;
  created_at: string;
  submission_group_id: string;
};

export default function RegistrationsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [programs, setPrograms] = useState<Record<string, string>>({});
  const [convertedRegs, setConvertedRegs] = useState<Set<string>>(new Set());
  
  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      // Fetch programs
      const { data: progData } = await supabase.from("programs").select("id, name");
      if (progData) {
        const progMap: Record<string, string> = {};
        progData.forEach(p => progMap[p.id] = p.name);
        setPrograms(progMap);
      }

      // Fetch registrations
      const { data: regData } = await supabase
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });
        
      if (regData) {
        setRegistrations(regData);
      }

      // Fetch conversion status
      const { data: enrollData } = await supabase
        .from("enrollments")
        .select("registration_id")
        .not("registration_id", "is", null);
      
      if (enrollData) {
        const converted = new Set(enrollData.map(e => e.registration_id));
        setConvertedRegs(converted as Set<string>);
      }

      setLoading(false);
    };

    fetchData();
  }, [supabase]);

  // Group counts to identify multi-participants
  const groupCounts = registrations.reduce((acc, curr) => {
    acc[curr.submission_group_id] = (acc[curr.submission_group_id] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const filteredData = registrations.filter(reg => {
    // Status filter
    if (statusFilter !== "ALL" && reg.status !== statusFilter) return false;
    
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!reg.learner_name.toLowerCase().includes(q) && !reg.contact_name.toLowerCase().includes(q)) {
        return false;
      }
    }
    
    return true;
  });

  const handleDeleteRegistration = async (reg: Registration) => {
    if (!window.confirm(`Hapus data pendaftaran "${reg.learner_name}"?`)) return;
    try {
      // Unlink enrollment if exists so FK doesn't block deletion
      await supabase
        .from("enrollments")
        .update({ registration_id: null })
        .eq("registration_id", reg.id);

      const { error } = await supabase
        .from("registrations")
        .delete()
        .eq("id", reg.id);

      if (error) throw error;
      setRegistrations(prev => prev.filter(r => r.id !== reg.id));
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menghapus pendaftaran: " + ((err as Error)?.message || "Pastikan RLS DELETE sudah diaktifkan."));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">Pending</span>;
      case 'ACTIVE': return <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">Diterima</span>;
      case 'REJECTED': return <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">Ditolak</span>;
      case 'CANCELLED': return <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-full">Batal</span>;
      default: return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground">Pendaftaran Peserta</h1>
          <p className="text-muted-foreground font-medium mt-1">Daftar calon peserta didik Chal Quranic.</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row gap-4 justify-between bg-slate-50/50">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <Filter className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
            {['ALL', 'PENDING', 'ACTIVE', 'REJECTED', 'CANCELLED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                  statusFilter === status 
                  ? 'bg-foreground text-white' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                }`}
              >
                {status === 'ALL' ? 'Semua' : 
                 status === 'PENDING' ? 'Pending' : 
                 status === 'ACTIVE' ? 'Diterima' : 
                 status === 'REJECTED' ? 'Ditolak' : 'Batal'}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Cari nama peserta/pendaftar..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
            />
          </div>
        </div>

        {/* List */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500 font-medium">Memuat data...</div>
          ) : filteredData.length === 0 ? (
            <div className="p-12 text-center text-slate-500 font-medium">Tidak ada data pendaftaran ditemukan.</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-100">
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Peserta</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Pendaftar/Wali</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Program</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Jadwal</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Tanggal</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500">Status</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-500 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-bold text-foreground">{reg.learner_name}</p>
                      {groupCounts[reg.submission_group_id] > 1 && (
                        <div className="flex items-center gap-1 mt-1 text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full w-fit">
                          <Users className="w-3 h-3" />
                          Grup ({groupCounts[reg.submission_group_id]} anak)
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-700">{reg.contact_name}</p>
                      <p className="text-xs text-slate-500 font-medium">{reg.whatsapp_number}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-700 text-sm">{programs[reg.program_id] || "Program..."}</p>
                      <p className="text-xs font-bold mt-1">
                        <span className={reg.learning_mode === 'ONLINE' ? 'text-blue-500' : 'text-rose-500'}>
                          {reg.learning_mode}
                        </span>
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-700 truncate max-w-[150px]">{reg.day_preference || "-"}</p>
                      <p className="text-xs text-slate-500 truncate max-w-[150px]">{reg.time_preference || "-"}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {format(new Date(reg.created_at), "dd MMM yyyy", { locale: localeId })}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(reg.status)}
                      {reg.status === 'ACTIVE' && (
                        <div className="mt-2">
                          {convertedRegs.has(reg.id) ? (
                            <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                              Sudah dikonversi
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                              Belum dikonversi
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Link 
                          href={`/admin/registrations/${reg.id}`}
                          className="inline-flex items-center justify-center p-2 text-slate-400 hover:text-primary hover:bg-rose-50 rounded-lg transition-colors"
                          title="Lihat Detail"
                        >
                          <Eye className="w-5 h-5" />
                        </Link>
                        <button
                          onClick={() => handleDeleteRegistration(reg)}
                          className="inline-flex items-center justify-center p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Hapus Pendaftaran"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
