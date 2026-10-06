"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { DollarSign, Search, Calendar as CalendarIcon, FileText, CheckCircle, Printer } from "lucide-react";

type SessionRecord = {
  id: string;
  duration_minutes: number;
  payment_status: string;
  session_date: string;
  enrollment_id: string;
  teacher_id: string;
  enrollments: {
    learning_mode: string;
    learners: { full_name: string } | null;
  } | null;
};

type TeacherProfile = {
  id: string;
  full_name: string;
};

type TeacherPayroll = {
  teacher: TeacherProfile;
  total_online_minutes: number;
  total_offline_minutes: number;
  total_salary: number;
  sessions: SessionRecord[];
};

export default function AdminPayroll() {
  const supabase = createClient();
  const [payrolls, setPayrolls] = useState<TeacherPayroll[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  // By default select current month
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const fetchPayroll = async () => {
    setLoading(true);
    
    // Get all teachers
    const { data: teachersData } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "TEACHER");

    // Get all sessions for the selected month
    const startDate = new Date(selectedYear, selectedMonth, 1).toISOString();
    const endDate = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59).toISOString();

    const { data: sessionsData, error } = await supabase
      .from("teaching_sessions")
      .select(`
        id, duration_minutes, payment_status, session_date, teacher_id, enrollment_id,
        enrollments (
          learning_mode,
          learners ( full_name )
        )
      `)
      .gte("session_date", startDate)
      .lte("session_date", endDate);

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    const rates = {
      ONLINE: 35000 / 60, // Per minute rate
      OFFLINE: 65000 / 60
    };

    const payrollMap: Record<string, TeacherPayroll> = {};

    if (teachersData) {
      teachersData.forEach(t => {
        payrollMap[t.id] = {
          teacher: t,
          total_online_minutes: 0,
          total_offline_minutes: 0,
          total_salary: 0,
          sessions: []
        };
      });
    }

    if (sessionsData) {
      sessionsData.forEach((s: any) => {
        const tid = s.teacher_id;
        if (!payrollMap[tid]) return;

        payrollMap[tid].sessions.push(s);
        
        const mode = s.enrollments?.learning_mode;
        const mins = s.duration_minutes || 0;
        
        if (mode === 'ONLINE') {
          payrollMap[tid].total_online_minutes += mins;
          payrollMap[tid].total_salary += mins * rates.ONLINE;
        } else if (mode === 'OFFLINE') {
          payrollMap[tid].total_offline_minutes += mins;
          payrollMap[tid].total_salary += mins * rates.OFFLINE;
        }
      });
    }

    setPayrolls(Object.values(payrollMap));
    setLoading(false);
  };

  useEffect(() => {
    fetchPayroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, selectedYear]);

  const togglePaymentStatus = async (sessionId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'PAID' ? 'UNPAID' : 'PAID';
    
    // Optimistic UI update
    setPayrolls(prev => prev.map(p => ({
      ...p,
      sessions: p.sessions.map(s => s.id === sessionId ? { ...s, payment_status: newStatus } : s)
    })));

    await supabase
      .from("teaching_sessions")
      .update({ payment_status: newStatus })
      .eq("id", sessionId);
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  const filtered = payrolls.filter(p => 
    p.teacher.full_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Rekap Gaji & Pembayaran</h1>
          <p className="text-slate-500 font-medium mt-1">Hitung gaji guru otomatis dan pantau status pembayaran murid tiap sesi.</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        <div className="flex flex-col md:flex-row items-center gap-4 mb-8">
          <div className="relative flex-1 w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama guru..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
            />
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-emerald-500 focus:border-emerald-500 flex-1 md:w-40"
            >
              {Array.from({length: 12}).map((_, i) => (
                <option key={i} value={i}>
                  {format(new Date(2026, i, 1), 'MMMM', { locale: localeId })}
                </option>
              ))}
            </select>
            <select 
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-emerald-500 focus:border-emerald-500 flex-1 md:w-32"
            >
              {[2026, 2027, 2028].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-600 text-lg">Belum Ada Data</p>
            <p className="text-sm text-slate-400">Tidak ada sesi mengajar di bulan ini.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map(payroll => (
              <div key={payroll.teacher.id} className="border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                <div className="bg-emerald-50/50 p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">{payroll.teacher.full_name}</h2>
                    <p className="text-sm font-bold text-slate-500 mt-1 flex items-center gap-2">
                      <CalendarIcon className="w-4 h-4" /> 
                      {payroll.sessions.length} Sesi Terlaksana
                    </p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm md:text-right flex flex-col justify-center">
                    <p className="text-xs font-extrabold text-emerald-600 uppercase tracking-widest mb-1">Total Honor</p>
                    <p className="text-2xl font-black text-slate-800 mb-2">{formatRupiah(payroll.total_salary)}</p>
                    <button 
                      onClick={() => window.print()}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" /> Cetak Slip Gaji
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  {payroll.sessions.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">Belum ada sesi yang diajarkan bulan ini.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Tanggal</th>
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Murid</th>
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Metode</th>
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Durasi</th>
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest">Est. Honor</th>
                            <th className="pb-3 text-xs font-extrabold text-slate-400 uppercase tracking-widest text-center">Status Bayar Murid</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {payroll.sessions.map(session => {
                            const mode = session.enrollments?.learning_mode;
                            const rate = mode === 'ONLINE' ? (35000/60) : (65000/60);
                            const honor = session.duration_minutes * rate;
                            const isPaid = session.payment_status === 'PAID';

                            return (
                              <tr key={session.id} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3 pr-4 text-sm font-bold text-slate-700">
                                  {format(new Date(session.session_date), 'dd MMM yyyy', { locale: localeId })}
                                </td>
                                <td className="py-3 pr-4 text-sm font-medium text-slate-600">
                                  {session.enrollments?.learners?.full_name || '-'}
                                </td>
                                <td className="py-3 pr-4">
                                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                                    mode === 'ONLINE' ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'
                                  }`}>
                                    {mode}
                                  </span>
                                </td>
                                <td className="py-3 pr-4 text-sm font-medium text-slate-600">
                                  {session.duration_minutes}m
                                </td>
                                <td className="py-3 pr-4 text-sm font-bold text-slate-800">
                                  {formatRupiah(honor)}
                                </td>
                                <td className="py-3 text-center">
                                  <button 
                                    onClick={() => togglePaymentStatus(session.id, session.payment_status || 'UNPAID')}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                      isPaid ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                    }`}
                                  >
                                    {isPaid ? <><CheckCircle className="w-3.5 h-3.5" /> LUNAS</> : 'BELUM BAYAR'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
