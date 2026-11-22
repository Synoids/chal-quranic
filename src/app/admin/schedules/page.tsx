"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Calendar, MapPin, Clock, UserCheck, Search, BookOpen, UsersRound } from "lucide-react";

type ScheduleRecord = {
  id: string;
  schedule_group_id: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  enrollment_id: string;
  enrollments: {
    id: string;
    status: string;
    learning_mode: string;
    address: string | null;
    address_gmaps_link: string | null;
    class_group_id: string | null;
    learners: { full_name: string } | null;
    programs: { name: string } | null;
    class_groups: {
      id: string;
      name: string;
      address: string | null;
      address_gmaps_link: string | null;
    } | null;
    teacher_assignments: {
      status: string;
      teacher_id: string;
      profiles: { full_name: string } | null;
    }[] | null;
  } | null;
};

type ScheduleVisitStudent = {
  schedule_id: string;
  enrollment_id: string;
  learner_name: string;
  program_name: string;
};

type ScheduleVisitCard = {
  visit_key: string;
  is_group_visit: boolean;
  schedule_group_id: string | null;
  class_group_id: string | null;
  class_group_name: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
  learning_mode: string;
  teacher_name: string | null;
  effective_address: string | null;
  effective_gmaps_link: string | null;
  students: ScheduleVisitStudent[];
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
  const [filterMode, setFilterMode] = useState<"ALL" | "GROUP" | "INDIVIDUAL">("ALL");

  useEffect(() => {
    const fetchSchedules = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("schedules")
        .select(`
          id, schedule_group_id, day_of_week, start_time, end_time, enrollment_id,
          enrollments (
            id, status, learning_mode, address, address_gmaps_link, class_group_id,
            learners ( full_name ),
            programs ( name ),
            class_groups ( id, name, address, address_gmaps_link ),
            teacher_assignments (
              status,
              teacher_id,
              profiles ( full_name )
            )
          )
        `);

      if (data) {
        // Filter out inactive enrollments just in case
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const activeSchedules = data.filter((s: any) => s.enrollments?.status === 'ACTIVE');
        setSchedules(activeSchedules as unknown as ScheduleRecord[]);
      } else {
        console.error(error);
      }
      setLoading(false);
    };

    fetchSchedules();
  }, [supabase]);

  // Build visit cards ensuring schedules are ONLY combined when they have the same
  // schedule_group_id AND matching day, time, teacher, and effective location.
  // Never merge schedules simply because they share class_group_id with different times/teachers/locations.
  const visitCardsMap = new Map<string, ScheduleVisitCard>();

  schedules.forEach(sch => {
    const enroll = sch.enrollments;
    if (!enroll) return;

    const learnerObj = Array.isArray(enroll.learners) ? enroll.learners[0] : enroll.learners;
    const progObj = Array.isArray(enroll.programs) ? enroll.programs[0] : enroll.programs;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const groupObj = Array.isArray(enroll.class_groups) ? enroll.class_groups[0] : (enroll.class_groups as any);
    const assignments = Array.isArray(enroll.teacher_assignments)
      ? enroll.teacher_assignments
      : enroll.teacher_assignments
        ? [enroll.teacher_assignments]
        : [];
    const activeTeacher = assignments.find(ta => ta.status === 'ACTIVE');
    const teacherProfile = activeTeacher?.profiles
      ? (Array.isArray(activeTeacher.profiles) ? activeTeacher.profiles[0] : activeTeacher.profiles)
      : null;

    const teacherId = activeTeacher?.teacher_id || "UNASSIGNED";
    const teacherName = teacherProfile?.full_name || null;

    // Effective location: prefer class_groups.address when student belongs to a group, fallback to enrollments.address
    const effectiveAddress = (groupObj?.address || enroll.address || "").trim() || null;
    const effectiveGmapsLink = (groupObj?.address_gmaps_link || enroll.address_gmaps_link || "").trim() || null;
    const normalizedLocationKey = enroll.learning_mode === "ONLINE"
      ? "ONLINE"
      : (effectiveAddress || "").toLowerCase();

    // Only combine schedules when schedule_group_id is explicitly set AND day, start_time, end_time, teacher, and location match
    const visitKey = sch.schedule_group_id
      ? `GRP::${sch.schedule_group_id}::${sch.day_of_week}::${sch.start_time}::${sch.end_time}::${teacherId}::${normalizedLocationKey}`
      : `IND::${sch.id}`;

    const existingCard = visitCardsMap.get(visitKey);
    if (existingCard) {
      existingCard.students.push({
        schedule_id: sch.id,
        enrollment_id: sch.enrollment_id,
        learner_name: learnerObj?.full_name || "Siswa",
        program_name: progObj?.name || "-"
      });
      existingCard.is_group_visit = existingCard.students.length > 1 || Boolean(sch.schedule_group_id);
    } else {
      visitCardsMap.set(visitKey, {
        visit_key: visitKey,
        is_group_visit: Boolean(sch.schedule_group_id),
        schedule_group_id: sch.schedule_group_id || null,
        class_group_id: enroll.class_group_id || null,
        class_group_name: groupObj?.name || null,
        day_of_week: sch.day_of_week,
        start_time: sch.start_time,
        end_time: sch.end_time,
        learning_mode: enroll.learning_mode,
        teacher_name: teacherName,
        effective_address: effectiveAddress,
        effective_gmaps_link: effectiveGmapsLink,
        students: [
          {
            schedule_id: sch.id,
            enrollment_id: sch.enrollment_id,
            learner_name: learnerObj?.full_name || "Siswa",
            program_name: progObj?.name || "-"
          }
        ]
      });
    }
  });

  const allVisitCards = Array.from(visitCardsMap.values());

  // Filter based on search and filterMode
  const filteredCards = allVisitCards.filter(card => {
    if (filterMode === "GROUP" && !card.is_group_visit && !card.class_group_id) return false;
    if (filterMode === "INDIVIDUAL" && (card.is_group_visit || card.class_group_id)) return false;

    const term = search.toLowerCase().trim();
    if (!term) return true;

    const matchesStudent = card.students.some(
      st => st.learner_name.toLowerCase().includes(term) || st.program_name.toLowerCase().includes(term)
    );
    const matchesTeacher = (card.teacher_name || "").toLowerCase().includes(term);
    const matchesGroup = (card.class_group_name || "").toLowerCase().includes(term);
    const matchesAddress = (card.effective_address || "").toLowerCase().includes(term);

    return matchesStudent || matchesTeacher || matchesGroup || matchesAddress;
  });

  // Group by day of week
  const groupedByDay = filteredCards.reduce((acc, card) => {
    const day = card.day_of_week;
    if (!acc[day]) acc[day] = [];
    acc[day].push(card);
    return acc;
  }, {} as Record<string, ScheduleVisitCard[]>);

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
          <p className="text-slate-500 font-medium mt-1">
            Pantau jadwal kunjungan mengajar (individual maupun kelompok belajar) secara real-time.
          </p>
        </div>
        <Link
          href="/admin/groups"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-violet-50 border border-violet-200 text-violet-700 font-bold rounded-xl hover:bg-violet-100 transition-colors text-sm self-start md:self-auto"
        >
          <UsersRound className="w-4 h-4" /> Kelola Kelompok Belajar
        </Link>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Cari siswa, kelompok, guru, atau alamat..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-primary focus:border-primary transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterMode("ALL")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                filterMode === "ALL"
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua Kunjungan ({allVisitCards.length})
            </button>
            <button
              onClick={() => setFilterMode("GROUP")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                filterMode === "GROUP"
                  ? "bg-violet-600 text-white"
                  : "bg-violet-50 text-violet-700 hover:bg-violet-100"
              }`}
            >
              <UsersRound className="w-3.5 h-3.5" /> Kelompok
            </button>
            <button
              onClick={() => setFilterMode("INDIVIDUAL")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                filterMode === "INDIVIDUAL"
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Individual
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="text-center p-12 border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-600 text-lg">Tidak Ada Jadwal</p>
            <p className="text-sm text-slate-400">Belum ada kelas yang sesuai dengan filter pencarian.</p>
          </div>
        ) : (
          <div className="space-y-10">
            {DAYS_ORDER.map(day => {
              const dayCards = groupedByDay[day];
              if (!dayCards || dayCards.length === 0) return null;

              return (
                <div key={day} className="relative">
                  <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md pb-4 mb-4 border-b border-slate-100">
                    <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-amber-500" />
                      Hari {DAYS_ID[day]}
                      <span className="bg-amber-100 text-amber-700 text-xs px-2.5 py-0.5 rounded-md ml-2">
                        {dayCards.length} Kunjungan
                      </span>
                    </h2>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dayCards.map(card => {
                      const isMultiStudent = card.students.length > 1 || card.is_group_visit;

                      return (
                        <div
                          key={card.visit_key}
                          className={`bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between ${
                            isMultiStudent ? "border-violet-200 ring-1 ring-violet-100" : "border-slate-200"
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2 mb-3">
                              <span className="bg-slate-100 text-slate-700 font-bold text-xs px-3 py-1 rounded-lg flex items-center gap-1.5 border border-slate-200">
                                <Clock className="w-3.5 h-3.5" />
                                {formatTime(card.start_time)} - {formatTime(card.end_time)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {card.class_group_name && (
                                  <span className="px-2 py-1 text-[10px] font-bold rounded-md bg-violet-100 text-violet-700 flex items-center gap-1">
                                    <UsersRound className="w-3 h-3" />
                                    {card.students.length > 1 ? `${card.students.length} Siswa` : "Kelompok"}
                                  </span>
                                )}
                                <span className={`px-2 py-1 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                                  card.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'
                                }`}>
                                  {card.learning_mode}
                                </span>
                              </div>
                            </div>

                            {card.class_group_name && (
                              <p className="text-xs font-extrabold text-violet-700 mb-2 flex items-center gap-1.5">
                                <UsersRound className="w-3.5 h-3.5 shrink-0" />
                                {card.class_group_name}
                              </p>
                            )}

                            {/* Students in this visit */}
                            {card.students.length === 1 ? (
                              <div className="mb-4">
                                <Link
                                  href={`/admin/students/${card.students[0].enrollment_id}`}
                                  className="font-extrabold text-lg text-slate-800 hover:text-primary transition-colors block"
                                >
                                  {card.students[0].learner_name}
                                </Link>
                                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
                                  <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                                  {card.students[0].program_name}
                                </p>
                              </div>
                            ) : (
                              <div className="mb-4 space-y-1.5 bg-violet-50/60 border border-violet-100 rounded-xl p-3">
                                <p className="text-[10px] font-bold text-violet-700 uppercase tracking-wider mb-1">
                                  Daftar Siswa Kunjungan ({card.students.length} Anak)
                                </p>
                                {card.students.map(st => (
                                  <Link
                                    key={st.schedule_id}
                                    href={`/admin/students/${st.enrollment_id}`}
                                    className="flex items-center justify-between gap-2 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-violet-100 hover:border-violet-300 transition-colors"
                                  >
                                    <span className="font-bold text-slate-800 hover:text-violet-700">{st.learner_name}</span>
                                    <span className="text-[11px] font-semibold text-slate-500">{st.program_name}</span>
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="space-y-3 pt-2 border-t border-slate-100">
                            <div className="flex items-start gap-2 text-sm">
                              <UserCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pengajar</p>
                                <p className="font-medium text-slate-700">{card.teacher_name || 'Belum Ditugaskan'}</p>
                              </div>
                            </div>

                            {card.learning_mode === 'OFFLINE' && card.effective_address && (
                              <div className="flex items-start gap-2 text-sm bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                    {card.class_group_name ? 'Lokasi Kunjungan Kelompok' : 'Lokasi Belajar'}
                                  </p>
                                  <p className="font-medium text-slate-700 text-xs line-clamp-2">{card.effective_address}</p>
                                  {card.effective_gmaps_link && (
                                    <a href={card.effective_gmaps_link} target="_blank" rel="noopener noreferrer" className="text-primary text-[10px] font-bold hover:underline mt-1 inline-block">
                                      Buka di Google Maps &rarr;
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
