import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { BookOpen, LogOut, GraduationCap } from "lucide-react";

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

  // Check role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", session.user.id)
    .single();

  if (!profile || profile.role !== "TEACHER") {
    // Redirect based on actual role
    if (profile?.role === "ADMIN") redirect("/admin");
    else redirect("/student");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-indigo-600 text-white p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-6 h-6" />
          <Link href="/teacher" className="font-extrabold text-xl">Ruang Guru</Link>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 md:min-h-screen flex flex-col md:sticky md:top-0 h-auto md:h-screen z-40 relative">
        <div className="hidden md:block p-6 border-b border-slate-100 bg-indigo-600">
          <Link href="/teacher" className="flex items-center gap-3 text-white">
            <GraduationCap className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="font-extrabold text-xl tracking-tight">Ruang Guru</h1>
              <p className="text-[10px] font-medium opacity-80 uppercase tracking-widest mt-0.5">Chal Quranic</p>
            </div>
          </Link>
        </div>
        
        <nav className="flex-1 p-4 md:p-4 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible">
          <Link 
            href="/teacher" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-indigo-700 bg-indigo-50 transition-colors whitespace-nowrap border border-indigo-100"
          >
            <BookOpen className="w-5 h-5 shrink-0" />
            Kelas Saya
          </Link>
        </nav>

        <div className="p-4 border-t border-slate-100 hidden md:block">
          <Link 
            href="/login" 
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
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
