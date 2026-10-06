"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Users, BookOpen, MapPin, ChevronRight } from "lucide-react";

type MyClass = {
  enrollment_id: string;
  status: string;
  enrollments: {
    id: string;
    learning_mode: string;
    address: string | null;
    learners: { full_name: string } | null;
    programs: { name: string } | null;
  } | null;
};

export default function TeacherDashboard() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<MyClass[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      // RLS automatically filters only assignments belonging to the logged in teacher
      const { data, error } = await supabase
        .from("teacher_assignments")
        .select(`
          enrollment_id,
          status,
          enrollments (
            id,
            learning_mode,
            address,
            learners ( full_name ),
            programs ( name )
          )
        `)
        .eq("status", "ACTIVE");
        
      if (data) {
        setClasses(data as unknown as MyClass[]);
      } else if (error) {
        console.error("Error fetching classes:", error.message, error.details, error.hint);
      }
      
      setLoading(false);
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getLearnerName = (e: MyClass['enrollments']) => {
    return Array.isArray(e?.learners) ? e?.learners[0]?.full_name : e?.learners?.full_name;
  };

  const getProgramName = (e: MyClass['enrollments']) => {
    return Array.isArray(e?.programs) ? e?.programs[0]?.name : e?.programs?.name;
  };

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Kelas Saya</h1>
        <p className="text-slate-500 font-medium mt-2">Daftar siswa yang saat ini aktif belajar dengan Anda.</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-4">
          <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          <p className="font-medium">Memuat data kelas...</p>
        </div>
      ) : classes.length === 0 ? (
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-16 text-center flex flex-col items-center justify-center">
          <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-5">
            <Users className="w-10 h-10 text-indigo-300" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-700 mb-2">Belum Ada Siswa</h2>
          <p className="text-slate-500 font-medium max-w-sm">Anda belum ditugaskan untuk mengajar siswa manapun saat ini. Hubungi Admin jika ini adalah kesalahan.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls) => {
            const enrollment = cls.enrollments;
            if (!enrollment) return null;

            return (
              <Link 
                key={cls.enrollment_id} 
                href={`/teacher/class/${enrollment.id}`}
                className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-md border border-slate-100 hover:border-indigo-100 transition-all flex flex-col h-full"
              >
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <span className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                      enrollment.learning_mode === 'ONLINE' 
                      ? 'bg-blue-50 text-blue-600 border-blue-200' 
                      : 'bg-rose-50 text-rose-600 border-rose-200'
                    }`}>
                      {enrollment.learning_mode}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center transition-colors">
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-extrabold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">
                    {getLearnerName(enrollment) || "Unknown"}
                  </h3>
                  
                  <p className="text-sm font-bold text-slate-500 flex items-center gap-2 mt-3">
                    <BookOpen className="w-4 h-4 text-indigo-400" />
                    {getProgramName(enrollment) || "-"}
                  </p>
                  
                  {enrollment.learning_mode === 'OFFLINE' && enrollment.address && (
                    <p className="text-xs font-medium text-slate-500 flex items-start gap-2 mt-2 bg-slate-50 p-2 rounded-lg">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{enrollment.address}</span>
                    </p>
                  )}
                </div>
                
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <span className="text-indigo-600 text-sm font-bold flex items-center justify-center bg-indigo-50 py-2 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    Buka Jurnal Kelas
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
