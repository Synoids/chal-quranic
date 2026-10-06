"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Calendar, MapPin, Clock, UserCheck, Search, BookOpen } from "lucide-react";

type ScheduleRecord = {
  id: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  enrollment_id: string;
  enrollments: {
    status: string;
    learning_mode: string;
    address: string | null;
    address_gmaps_link: string | null;
    learners: { full_name: string } | null;
    teacher_assignments: {
      status: string;
      profiles: { full_name: string } | null;
    }[] | null;
  } | null;
};

const DAYS_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const DAYS_ID: Record<string, string> = {
  MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu', THURSDAY: 'Kamis',
  FRIDAY: 'Jumat', SATURDAY: 'Sabtu', SUNDAY: 'Minggu'
};

export default function AdminSchedules() {
  const supabase = createClient();
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchSchedules = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("schedules")
        .select(`
          id, day_of_week, start_time, end_time, enrollment_id,
          enrollments (
            status, learning_mode, address, address_gmaps_link,
            learners ( full_name ),
            teacher_assignments (
              status,
              profiles ( full_name )
            )
          )
        `);

      if (data) {
        // Filter out inactive enrollments just in case
        const activeSchedules = data.filter((s: any) => s.enrollments?.status === 'ACTIVE');
        setSchedules(activeSchedules as unknown as ScheduleRecord[]);
      } else {
        console.error(error);
      }
      setLoading(false);
    };

    fetchSchedules();
  }, [supabase]);

  // Filter based on search
  const filtered = schedules.filter(sch => {
    const term = search.toLowerCase();
    const learnerName = sch.enrollments?.learners?.full_name?.toLowerCase() || '';
    const activeTeacher = sch.enrollments?.teacher_assignments?.find(ta => ta.status === 'ACTIVE');
    const teacherName = activeTeacher?.profiles?.full_name?.toLowerCase() || '';
    return learnerName.includes(term) || teacherName.includes(term);
  });

  // Group by day of week
  const groupedByDay = filtered.reduce((acc, sch) => {
    const day = sch.day_of_week;
    if (!acc[day]) acc[day] = [];
    acc[day].push(sch);
    return acc;
  }, {} as Record<string, ScheduleRecord[]>);

  // Sort time within each day
  Object.keys(groupedByDay).forEach(day => {
    groupedByDay[day].sort((a, b) => a.start_time.localeCompare(b.start_time));
  });

  const formatTime = (timeStr: string) => timeStr.substring(0, 5);

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Jadwal Mengajar Mingguan</h1>
          <p className="text-slate-500 font-medium mt-1">Pantau seluruh jadwal kelas dan lokasi belajar secara real-time.</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        <div className="flex items-center gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari nama siswa atau nama pengajar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-primary focus:border-primary transition-colors"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-600 text-lg">Tidak Ada Jadwal</p>
            <p className="text-sm text-slate-400">Belum ada kelas yang dijadwalkan.</p>
          </div>
        ) : (
          <div className="space-y-10">
            {DAYS_ORDER.map(day => {
              const daySchedules = groupedByDay[day];
              if (!daySchedules || daySchedules.length === 0) return null;

              return (
                <div key={day} className="relative">
                  <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md pb-4 mb-4 border-b border-slate-100">
                    <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-amber-500" />
                      Hari {DAYS_ID[day]}
                      <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-md ml-2">{daySchedules.length} Kelas</span>
                    </h2>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {daySchedules.map(sch => {
                      const activeTeacher = sch.enrollments?.teacher_assignments?.find(ta => ta.status === 'ACTIVE');
                      
                      return (
                        <div key={sch.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-start mb-3">
                            <span className="bg-slate-100 text-slate-700 font-bold text-xs px-3 py-1 rounded-lg flex items-center gap-1.5 border border-slate-200">
                              <Clock className="w-3.5 h-3.5" />
                              {formatTime(sch.start_time)} - {formatTime(sch.end_time)}
                            </span>
                            <span className={`px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                              sch.enrollments?.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'
                            }`}>
                              {sch.enrollments?.learning_mode}
                            </span>
                          </div>

                          <h3 className="font-extrabold text-lg text-slate-800 mb-4">
                            {sch.enrollments?.learners?.full_name || 'Anak Unknown'}
                          </h3>

                          <div className="space-y-3">
                            <div className="flex items-start gap-2 text-sm">
                              <UserCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pengajar</p>
                                <p className="font-medium text-slate-700">{activeTeacher?.profiles?.full_name || 'Belum Ditugaskan'}</p>
                              </div>
                            </div>

                            {sch.enrollments?.learning_mode === 'OFFLINE' && sch.enrollments?.address && (
                              <div className="flex items-start gap-2 text-sm bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lokasi Belajar</p>
                                  <p className="font-medium text-slate-700 text-xs line-clamp-2">{sch.enrollments.address}</p>
                                  {sch.enrollments.address_gmaps_link && (
                                    <a href={sch.enrollments.address_gmaps_link} target="_blank" rel="noopener noreferrer" className="text-primary text-[10px] font-bold hover:underline mt-1 inline-block">
                                      Buka di Google Maps &rarr;
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  );
}
