import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { LayoutDashboard, Users, LogOut, BookOpen, Calendar, DollarSign, UsersRound, GraduationCap, UserCheck, Shield } from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  // Check auth
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    redirect("/login");
  }

  // Check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", session.user.id)
    .single();

  if (!profile || profile.role !== "ADMIN") {
    if (profile?.role === "TEACHER") redirect("/teacher");
    else redirect("/student");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-primary text-white p-4 flex justify-between items-center sticky top-0 z-50">
        <Link href="/admin" className="font-extrabold text-xl">Chal Quranic Admin</Link>
        <div className="flex items-center gap-1.5">
          <Link
            href="/teacher"
            className="px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-extrabold flex items-center gap-1"
            title="Pindah ke Mode Ruang Guru"
          >
            <GraduationCap className="w-3.5 h-3.5" /> Mode Guru
          </Link>
          <Link
            href="/student"
            className="px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-extrabold flex items-center gap-1"
            title="Pindah ke Mode Portal Wali"
          >
            <UserCheck className="w-3.5 h-3.5" /> Mode Wali
          </Link>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 md:h-screen flex flex-col md:sticky md:top-0 z-40 relative shrink-0 md:overflow-y-auto">
        <div className="hidden md:block p-5 border-b border-slate-100 shrink-0">
          <Link href="/admin" className="font-extrabold text-2xl text-primary">Chal Quranic.</Link>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">Admin Panel</p>
        </div>
        
        <nav className="flex-1 p-3 md:p-3.5 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto min-h-0">
          <Link 
            href="/admin" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            Dashboard
          </Link>
          <Link 
            href="/admin/registrations" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 shrink-0" />
            Pendaftaran
          </Link>
          <Link 
            href="/admin/students" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 shrink-0 text-emerald-500" />
            Siswa Aktif
          </Link>
          <Link 
            href="/admin/groups" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <UsersRound className="w-4 h-4 shrink-0 text-cyan-500" />
            Kelompok Belajar
          </Link>
          <Link 
            href="/admin/teachers" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4 shrink-0 text-indigo-500" />
            Data Guru
          </Link>
          <Link 
            href="/admin/sessions" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-sky-500" />
            Jurnal Kelas
          </Link>
          <Link 
            href="/admin/schedules" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 shrink-0 text-amber-500" />
            Jadwal Mengajar
          </Link>
          <Link 
            href="/admin/payroll" 
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <DollarSign className="w-4 h-4 shrink-0 text-emerald-500" />
            Rekap Gaji
          </Link>
        </nav>

        {/* Multi-Role Mode Switcher (Admin / Owner / Teacher / Parent View) */}
        <div className="p-3.5 border-t border-slate-100 hidden md:block space-y-2 shrink-0">
          <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200/80">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 px-1">
              Ganti Mode Tampilan
            </p>
            <div className="space-y-1">
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-primary text-white text-xs font-extrabold shadow-xs">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Mode Admin (Aktif)</span>
              </div>
              <Link
                href="/teacher"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 text-xs font-bold transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                <span>Mode Ruang Guru</span>
              </Link>
              <Link
                href="/student"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-xs font-bold transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                <span>Mode Portal Wali</span>
              </Link>
            </div>
          </div>

          <Link 
            href="/login" 
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl font-bold text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors text-xs"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Logout
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-w-[100vw] overflow-hidden">
        {children}
      </main>
    </div>
  );
}
