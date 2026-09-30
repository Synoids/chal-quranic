"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { BookOpen, MapPin, Clock, Plus, LogOut } from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";

type Enrollment = {
  id: string;
  learning_mode: string;
  day_preference: string;
  time_preference: string;
  status: string;
  learners: {
    full_name: string;
    relationship: string;
  };
  programs: {
    name: string;
  };
};

type Profile = {
  id: string;
  full_name: string;
};

export default function StudentDashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      
      setProfile(profileData);

      // Fetch enrollments with joined learner and program data
      const { data: enrollsData, error } = await supabase
        .from("enrollments")
        .select(`
          id,
          learning_mode,
          day_preference,
          time_preference,
          status,
          learners ( full_name, relationship ),
          programs ( name )
        `)
        .order('created_at', { ascending: false });
      
      if (!error && enrollsData) {
        // Suppressing typescript error since we know the shape from our query
        setEnrollments(enrollsData as unknown as Enrollment[]);
      }

      setLoading(false);
    };

    fetchData();
  }, [supabase, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-extrabold text-xl text-primary">Chal Quranic.</Link>
          <div className="flex items-center gap-6">
            <span className="font-bold text-foreground text-sm hidden md:inline-block">Halo, {profile?.full_name}</span>
            <button onClick={handleLogout} className="text-sm font-bold text-red-500 hover:text-red-700 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-foreground">Dashboard Anda</h1>
            <p className="text-muted-foreground font-medium mt-1">Pantau status pendaftaran dan kegiatan belajar.</p>
          </div>
          <Link 
            href="/enroll" 
            className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-full font-bold hover:bg-rose-600 transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" /> Daftar Kelas Baru
          </Link>
        </div>

        {enrollments.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-extrabold text-foreground mb-2">Belum Ada Pendaftaran</h3>
            <p className="text-muted-foreground mb-6">Anda belum mendaftarkan kelas apapun saat ini.</p>
            <Link href="/enroll" className="text-primary font-bold hover:underline">Mulai Pendaftaran &rarr;</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrollments.map((enrollment) => (
              <div key={enrollment.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 text-xs font-extrabold rounded-full ${
                    enrollment.status === 'PENDING' ? 'bg-orange-100 text-orange-700' : 
                    enrollment.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                    enrollment.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {enrollment.status}
                  </span>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {enrollment.learning_mode}
                  </span>
                </div>
                
                <h3 className="text-xl font-extrabold text-foreground mb-1">{enrollment.learners?.full_name}</h3>
                <p className="text-sm font-medium text-primary mb-6">{enrollment.programs?.name}</p>

                <div className="mt-auto space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600">{enrollment.day_preference || '-'} • {enrollment.time_preference || '-'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600">{enrollment.learning_mode === 'ONLINE' ? 'Zoom Meeting' : 'Di Rumah (Offline)'}</span>
                  </div>
                </div>

                {enrollment.status === 'PENDING' && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">Punya pertanyaan tentang pendaftaran?</p>
                    <WhatsAppLink className="text-xs font-bold text-slate-600 hover:text-green-600">
                      Hubungi Chal Quranic
                    </WhatsAppLink>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
