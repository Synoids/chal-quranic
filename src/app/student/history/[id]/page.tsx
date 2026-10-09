"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";

type SessionRecord = {
  id: string;
  session_date: string;
  topic: string;
  student_progress: string;
  duration_minutes: number;
  payment_status: string;
};

type EnrollmentDetails = {
  id: string;
  learners: { full_name: string };
  programs: { name: string };
  teaching_sessions: SessionRecord[];
};

export default function StudentHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentDetails | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("enrollments")
        .select(`
          id,
          learners ( full_name ),
          programs ( name ),
          teaching_sessions ( id, session_date, topic, student_progress, duration_minutes, payment_status )
        `)
        .eq("id", unwrappedParams.id)
        .single();

      if (!error && data) {
        setEnrollment(data as unknown as EnrollmentDetails);
      }
      setLoading(false);
    };

    fetchData();
  }, [unwrappedParams.id, supabase, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-xl font-bold text-slate-800 mb-2">Data Tidak Ditemukan</h2>
          <Link href="/student" className="text-primary hover:underline">&larr; Kembali ke Dashboard</Link>
        </div>
      </div>
    );
  }

  const sessions = enrollment.teaching_sessions.sort(
    (a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center">
          <Link href="/student" className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-bold transition-colors">
            <ArrowLeft className="w-5 h-5" /> Kembali
          </Link>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Histori Jurnal & Pembayaran</h1>
          <p className="text-slate-500 font-medium">
            Melihat seluruh catatan pertemuan untuk <b className="text-slate-700">{enrollment.learners.full_name}</b> di {enrollment.programs.name}.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">Belum Ada Pertemuan</h3>
            <p className="text-slate-500">Ustadz/ah belum mencatat jurnal kelas apapun.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {sessions.map((session, index) => (
              <div key={session.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row gap-6">
                <div className="md:w-1/4 shrink-0 border-r border-slate-100 pr-6">
                  <div className="text-2xl font-extrabold text-primary mb-1">Pertemuan {sessions.length - index}</div>
                  <p className="text-sm font-bold text-slate-500 mb-4">
                    {format(new Date(session.session_date), "EEEE, dd MMM yyyy", { locale: localeId })}
                  </p>
                  
                  {session.payment_status === 'PAID' ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200">
                      <CheckCircle className="w-4 h-4" /> SUDAH LUNAS
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold border border-rose-200">
                      BELUM BAYAR
                    </div>
                  )}
                </div>
                
                <div className="flex-1 space-y-4">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-1">Materi yang dipelajari</h4>
                    <p className="font-medium text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {session.topic || "Tidak ada catatan."}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-1">Perkembangan Anak</h4>
                    <p className="font-medium text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {session.student_progress || "Tidak ada catatan perkembangan."}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
