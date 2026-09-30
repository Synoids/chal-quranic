import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Users, Clock, CheckCircle, XCircle } from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();

  // Fetch registration counts
  // For simplicity, we just fetch all and count in memory since the dataset is small.
  // In a real large-scale app, we would use Supabase RPC or count().
  const { data: registrations } = await supabase
    .from("registrations")
    .select("status");
    
  const total = registrations?.length || 0;
  const pending = registrations?.filter(r => r.status === 'PENDING').length || 0;
  const active = registrations?.filter(r => r.status === 'ACTIVE').length || 0;
  const rejected = registrations?.filter(r => r.status === 'REJECTED').length || 0;
  const cancelled = registrations?.filter(r => r.status === 'CANCELLED').length || 0;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-3xl font-extrabold text-foreground mb-2">Dashboard</h1>
      <p className="text-muted-foreground font-medium mb-8">Ringkasan Pendaftaran Publik Chal Quranic.</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8">
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-500 text-sm">Pending</p>
          </div>
          <p className="text-4xl font-extrabold text-foreground">{pending}</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-50 text-green-500 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-500 text-sm">Diterima</p>
          </div>
          <p className="text-4xl font-extrabold text-foreground">{active}</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-red-50 text-red-500 rounded-xl">
              <XCircle className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-500 text-sm">Ditolak/Batal</p>
          </div>
          <p className="text-4xl font-extrabold text-foreground">{rejected + cancelled}</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-50 text-blue-500 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-500 text-sm">Total Peserta</p>
          </div>
          <p className="text-4xl font-extrabold text-foreground">{total}</p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-foreground mb-2">Kelola Pendaftaran</h2>
          <p className="text-muted-foreground font-medium max-w-md">
            Lihat pendaftaran yang masuk, validasi data, hubungi pendaftar via WhatsApp, dan perbarui status pendaftaran.
          </p>
        </div>
        <Link 
          href="/admin/registrations"
          className="px-8 py-4 bg-primary text-white rounded-xl font-bold hover:bg-rose-600 transition-all shrink-0"
        >
          Lihat Pendaftaran
        </Link>
      </div>
    </div>
  );
}
