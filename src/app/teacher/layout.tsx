import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { BookOpen, LogOut, GraduationCap, Shield, UserCheck } from "lucide-react";

export default async function TeacherLayout({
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

  // Check role (Allow both TEACHER and ADMIN/Owner to access Ruang Guru)
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", session.user.id)
    .single();

  if (!profile || (profile.role !== "TEACHER" && profile.role !== "ADMIN")) {
    redirect("/student");
  }

  const isAdmin = profile.role === "ADMIN";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-indigo-600 text-white p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-6 h-6" />
          <Link href="/teacher" className="font-extrabold text-xl">Ruang Guru</Link>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-1.5">
            <Link
              href="/admin"
              className="px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-extrabold flex items-center gap-1"
            >
              <Shield className="w-3.5 h-3.5" /> Mode Admin
            </Link>
            <Link
              href="/student"
              className="px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-extrabold flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5" /> Mode Wali
            </Link>
          </div>
        )}
      </div>

      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 md:h-screen flex flex-col md:sticky md:top-0 z-40 relative shrink-0 md:overflow-y-auto">
        <div className="hidden md:block p-5 border-b border-slate-100 bg-indigo-600 shrink-0">
          <Link href="/teacher" className="flex items-center gap-3 text-white">
            <GraduationCap className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="font-extrabold text-xl tracking-tight">Ruang Guru</h1>
              <p className="text-[10px] font-medium opacity-80 uppercase tracking-widest mt-0.5">Chal Quranic</p>
            </div>
          </Link>
        </div>
        
        <nav className="flex-1 p-3.5 md:p-4 flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto min-h-0">
          <Link 
            href="/teacher" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-indigo-700 bg-indigo-50 transition-colors whitespace-nowrap border border-indigo-100"
          >
            <BookOpen className="w-5 h-5 shrink-0" />
            Kelas Saya
          </Link>
        </nav>

        <div className="p-3.5 border-t border-slate-100 hidden md:block space-y-2 shrink-0">
          {isAdmin && (
            <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-200/80">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 px-1">
                Ganti Mode Tampilan
              </p>
              <div className="space-y-1">
                <Link
                  href="/admin"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-primary hover:bg-rose-50 text-xs font-bold transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0 text-primary" />
                  <span>Mode Admin</span>
                </Link>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold shadow-xs">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  <span>Mode Ruang Guru (Aktif)</span>
                </div>
                <Link
                  href="/student"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 text-xs font-bold transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                  <span>Mode Portal Wali</span>
                </Link>
              </div>
            </div>
          )}

          <Link 
            href="/login" 
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl font-bold text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors text-xs"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Keluar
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
