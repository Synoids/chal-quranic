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
    schedules: { day_of_week: string, start_time: string, end_time: string }[];
  } | null;
};

const dayMapping: Record<string, string> = {
  SUNDAY: 'Minggu', MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu', THURSDAY: 'Kamis', FRIDAY: 'Jumat', SATURDAY: 'Sabtu'
};

export default function TeacherDashboard() {
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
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
            programs ( name ),
            schedules ( day_of_week, start_time, end_time )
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
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Dashboard Guru</h1>
        <p className="text-slate-500 font-medium mt-2">Pantau jadwal mengajar Anda hari ini dan kelola jurnal kelas.</p>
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
          <h2 className="text-2xl font-extrabold text-slate-700 mb-2">Belum Ada Jadwal</h2>
          <p className="text-slate-500 font-medium max-w-sm">Anda belum ditugaskan untuk mengajar siswa manapun saat ini.</p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Jadwal Hari Ini */}
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-indigo-500 rounded-full"></span>
              Jadwal Mengajar Hari Ini ({dayMapping[currentDay]})
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classes.filter(c => c.enrollments?.schedules?.some(s => s.day_of_week === currentDay)).length > 0 ? (
                classes.filter(c => c.enrollments?.schedules?.some(s => s.day_of_week === currentDay)).map((cls) => {
                  const enrollment = cls.enrollments;
                  if (!enrollment) return null;
                  const todaySch = enrollment.schedules.find(s => s.day_of_week === currentDay);
                  
                  return (
                    <Link 
                      key={cls.enrollment_id} 
                      href={`/teacher/class/${enrollment.id}`}
                      className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-md border border-slate-200 hover:border-indigo-300 transition-all flex flex-col h-full relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
                      <div className="flex-1 pl-2">
                        <div className="flex justify-between items-start mb-4">
                          <span className={`px-3 py-1 text-xs font-bold rounded-lg border ${
                            enrollment.learning_mode === 'ONLINE' 
                            ? 'bg-blue-50 text-blue-600 border-blue-200' 
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                          }`}>
                            {enrollment.learning_mode}
                          </span>
                          <span className="text-sm font-extrabold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                            {todaySch?.start_time?.substring(0,5)} - {todaySch?.end_time?.substring(0,5)}
                          </span>
                        </div>
                        
                        <h3 className="text-xl font-extrabold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">
                          {getLearnerName(enrollment) || "Unknown"}
                        </h3>
                        
                        <p className="text-sm font-bold text-slate-500 flex items-center gap-2 mt-3">
                          <BookOpen className="w-4 h-4 text-indigo-400" />
                          {getProgramName(enrollment) || "-"}
                        </p>
                        
                        {enrollment.learning_mode === 'OFFLINE' && enrollment.address && (
                          <p className="text-xs font-medium text-slate-500 flex items-start gap-2 mt-3 bg-slate-50 p-3 rounded-xl">
                            <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                            <span className="line-clamp-2">{enrollment.address}</span>
                          </p>
                        )}
                      </div>
                      
                      <div className="mt-6 pt-4 border-t border-slate-100 pl-2">
                        <span className="text-indigo-600 text-sm font-bold flex items-center justify-center bg-indigo-50 py-3 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                          Buka & Isi Jurnal Hari Ini &rarr;
                        </span>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="col-span-full bg-slate-50 border border-slate-100 rounded-3xl p-8 text-center">
                  <p className="text-slate-500 font-medium">Tidak ada jadwal mengajar untuk hari ini.</p>
                </div>
              )}
            </div>
          </div>

          {/* Kelas Lainnya */}
          <div className="pt-8 border-t border-slate-200">
            <h2 className="text-xl font-extrabold text-slate-800 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-slate-300 rounded-full"></span>
              Semua Kelas Saya
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {classes.map((cls) => {
                const enrollment = cls.enrollments;
                if (!enrollment) return null;
                
                return (
                  <Link 
                    key={cls.enrollment_id} 
                    href={`/teacher/class/${enrollment.id}`}
                    className="group bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:border-slate-300 transition-all flex flex-col h-full"
                  >
                    <h3 className="text-lg font-extrabold text-slate-800 mb-1 group-hover:text-indigo-600">
                      {getLearnerName(enrollment) || "Unknown"}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 mb-3">{getProgramName(enrollment)}</p>
                    <div className="mt-auto space-y-2">
                      {enrollment.schedules?.length > 0 ? (
                        enrollment.schedules.map((sch, i) => (
                          <div key={i} className="text-xs font-medium text-slate-600 bg-slate-50 px-2 py-1.5 rounded-md flex justify-between">
                            <span>{dayMapping[sch.day_of_week] || sch.day_of_week}</span>
                            <span>{sch.start_time?.substring(0,5)}</span>
                          </div>
                        ))
                      ) : (
                         <div className="text-xs text-slate-400 italic">Belum ada jadwal</div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
