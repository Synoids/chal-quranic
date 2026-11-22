import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { LayoutDashboard, Users, LogOut, BookOpen, Calendar, DollarSign, UsersRound } from "lucide-react";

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
    .select("role")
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
      </div>

      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 md:min-h-screen flex flex-col md:sticky md:top-0 h-auto md:h-screen z-40 relative">
        <div className="hidden md:block p-6 border-b border-slate-100">
          <Link href="/admin" className="font-extrabold text-2xl text-primary">Chal Quranic.</Link>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Admin Panel</p>
        </div>
        
        <nav className="flex-1 p-4 md:p-4 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible">
          <Link 
            href="/admin" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <LayoutDashboard className="w-5 h-5 shrink-0" />
            Dashboard
          </Link>
          <Link 
            href="/admin/registrations" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-5 h-5 shrink-0" />
            Pendaftaran
          </Link>
          <Link 
            href="/admin/students" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-5 h-5 shrink-0 text-emerald-500" />
            Siswa Aktif
          </Link>
          <Link 
            href="/admin/groups" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <UsersRound className="w-5 h-5 shrink-0 text-cyan-500" />
            Kelompok Belajar
          </Link>
          <Link 
            href="/admin/teachers" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Users className="w-5 h-5 shrink-0 text-indigo-500" />
            Data Guru
          </Link>
          <Link 
            href="/admin/sessions" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-5 h-5 shrink-0 text-sky-500" />
            Jurnal Kelas
          </Link>
          <Link 
            href="/admin/schedules" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <Calendar className="w-5 h-5 shrink-0 text-amber-500" />
            Jadwal Mengajar
          </Link>
          <Link 
            href="/admin/payroll" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-600 hover:text-primary hover:bg-rose-50 transition-colors whitespace-nowrap"
          >
            <DollarSign className="w-5 h-5 shrink-0 text-emerald-500" />
            Rekap Gaji
          </Link>
        </nav>

        <div className="p-4 border-t border-slate-100 hidden md:block">
          <Link 
            href="/login" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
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
