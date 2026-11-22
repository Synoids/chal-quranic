"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Users, BookOpen, MapPin, UsersRound, Clock, Calendar } from "lucide-react";

type MyClass = {
  enrollment_id: string;
  status: string;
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
      learning_mode: string;
      address: string | null;
      address_gmaps_link: string | null;
    } | null;
    schedules: {
      id: string;
      schedule_group_id: string | null;
      day_of_week: string;
      start_time: string;
      end_time: string;
    }[];
  } | null;
};

type TodayVisitItem = {
  visit_key: string;
  primary_enrollment_id: string;
  is_group_visit: boolean;
  class_group_id: string | null;
  class_group_name: string | null;
  learning_mode: string;
  start_time: string;
  end_time: string;
  effective_address: string | null;
  effective_gmaps_link: string | null;
  students: {
    enrollment_id: string;
    learner_name: string;
    program_name: string;
  }[];
};

type ClassCardItem = {
  card_key: string;
  primary_enrollment_id: string;
  is_group: boolean;
  class_group_id: string | null;
  class_group_name: string | null;
  learning_mode: string;
  effective_address: string | null;
  students: {
    enrollment_id: string;
    learner_name: string;
    program_name: string;
  }[];
  schedule_slots: {
    day_of_week: string;
    start_time: string;
    end_time: string;
  }[];
};

const dayMapping: Record<string, string> = {
  SUNDAY: 'Minggu', MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu', THURSDAY: 'Kamis', FRIDAY: 'Jumat', SATURDAY: 'Sabtu'
};

const dayOrder: Record<string, number> = {
  MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5, SATURDAY: 6, SUNDAY: 7
};

export default function TeacherDashboard() {
  const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<MyClass[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setLoading(false);
        return;
      }

      // Filter explicitly by session.user.id so when an ADMIN/Owner switches to Teacher Mode,
      // they see the classes assigned specifically to them as a teacher.
      const { data, error } = await supabase
        .from("teacher_assignments")
        .select(`
          enrollment_id,
          status,
          enrollments (
            id,
            status,
            learning_mode,
            address,
            address_gmaps_link,
            class_group_id,
            learners ( full_name ),
            programs ( name ),
            class_groups ( id, name, learning_mode, address, address_gmaps_link ),
            schedules ( id, schedule_group_id, day_of_week, start_time, end_time )
          )
        `)
        .eq("teacher_id", session.user.id)
        .eq("status", "ACTIVE");
        
      if (data) {
        // Filter only active enrollments
        const activeList = (data as unknown as MyClass[]).filter(
          item => item.enrollments && item.enrollments.status === "ACTIVE"
        );
        setClasses(activeList);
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

  const getGroupObj = (e: MyClass['enrollments']) => {
    if (!e?.class_groups) return null;
    return Array.isArray(e.class_groups) ? e.class_groups[0] : e.class_groups;
  };

  // 1. Build Today's Visits (Grouped by shared visit slot so teacher sees ONE card per group visit)
  const todayVisitsMap = new Map<string, TodayVisitItem>();

  classes.forEach(cls => {
    const enroll = cls.enrollments;
    if (!enroll || !enroll.schedules) return;

    const groupObj = getGroupObj(enroll);
    const learnerName = getLearnerName(enroll) || "Siswa";
    const programName = getProgramName(enroll) || "-";
    const effectiveAddress = (groupObj?.address || enroll.address || "").trim() || null;
    const effectiveGmapsLink = (groupObj?.address_gmaps_link || enroll.address_gmaps_link || "").trim() || null;
    const normalizedLoc = enroll.learning_mode === "ONLINE" ? "ONLINE" : (effectiveAddress || "").toLowerCase();

    const todaySchedules = enroll.schedules.filter(s => s.day_of_week === currentDay);

    todaySchedules.forEach(sch => {
      // Combine into a single visit if they share schedule_group_id (with same time & location)
      // OR if they share the same class_group_id AND exact same day, start_time, end_time, and location
      let visitKey = `IND::${enroll.id}::${sch.id}`;
      if (sch.schedule_group_id) {
        visitKey = `SCHGRP::${sch.schedule_group_id}::${sch.start_time}::${sch.end_time}::${normalizedLoc}`;
      } else if (enroll.class_group_id) {
        visitKey = `CLSGRP::${enroll.class_group_id}::${sch.start_time}::${sch.end_time}::${normalizedLoc}`;
      }

      const existing = todayVisitsMap.get(visitKey);
      if (existing) {
        if (!existing.students.some(st => st.enrollment_id === enroll.id)) {
          existing.students.push({
            enrollment_id: enroll.id,
            learner_name: learnerName,
            program_name: programName
          });
        }
        existing.is_group_visit = existing.students.length > 1 || Boolean(enroll.class_group_id);
      } else {
        todayVisitsMap.set(visitKey, {
          visit_key: visitKey,
          primary_enrollment_id: enroll.id,
          is_group_visit: Boolean(enroll.class_group_id || sch.schedule_group_id),
          class_group_id: enroll.class_group_id || null,
          class_group_name: groupObj?.name || null,
          learning_mode: groupObj?.learning_mode || enroll.learning_mode,
          start_time: sch.start_time,
          end_time: sch.end_time,
          effective_address: effectiveAddress,
          effective_gmaps_link: effectiveGmapsLink,
          students: [
            {
              enrollment_id: enroll.id,
              learner_name: learnerName,
              program_name: programName
            }
          ]
        });
      }
    });
  });

  const todayVisits = Array.from(todayVisitsMap.values()).sort((a, b) =>
    a.start_time.localeCompare(b.start_time)
  );

  // 2. Build "Semua Kelas & Kelompok Saya" (Group enrollments sharing class_group_id into a single group card, while keeping individual students as individual cards)
  const allClassCardsMap = new Map<string, ClassCardItem>();

  classes.forEach(cls => {
    const enroll = cls.enrollments;
    if (!enroll) return;

    const groupObj = getGroupObj(enroll);
    const learnerName = getLearnerName(enroll) || "Siswa";
    const programName = getProgramName(enroll) || "-";
    const effectiveAddress = (groupObj?.address || enroll.address || "").trim() || null;

    const cardKey = enroll.class_group_id ? `GROUP::${enroll.class_group_id}` : `IND::${enroll.id}`;
    const existing = allClassCardsMap.get(cardKey);

    if (existing) {
      if (!existing.students.some(s => s.enrollment_id === enroll.id)) {
        existing.students.push({
          enrollment_id: enroll.id,
          learner_name: learnerName,
          program_name: programName
        });
      }
      (enroll.schedules || []).forEach(sch => {
        const dup = existing.schedule_slots.some(
          slot =>
            slot.day_of_week === sch.day_of_week &&
            slot.start_time === sch.start_time &&
            slot.end_time === sch.end_time
        );
        if (!dup) {
          existing.schedule_slots.push({
            day_of_week: sch.day_of_week,
            start_time: sch.start_time,
            end_time: sch.end_time
          });
        }
      });
    } else {
      allClassCardsMap.set(cardKey, {
        card_key: cardKey,
        primary_enrollment_id: enroll.id,
        is_group: Boolean(enroll.class_group_id),
        class_group_id: enroll.class_group_id || null,
        class_group_name: groupObj?.name || null,
        learning_mode: groupObj?.learning_mode || enroll.learning_mode,
        effective_address: effectiveAddress,
        students: [
          {
            enrollment_id: enroll.id,
            learner_name: learnerName,
            program_name: programName
          }
        ],
        schedule_slots: (enroll.schedules || []).map(sch => ({
          day_of_week: sch.day_of_week,
          start_time: sch.start_time,
          end_time: sch.end_time
        }))
      });
    }
  });

  const allClassCards = Array.from(allClassCardsMap.values());
  allClassCards.forEach(card => {
    card.schedule_slots.sort((a, b) => {
      const dayDiff = (dayOrder[a.day_of_week] || 99) - (dayOrder[b.day_of_week] || 99);
      if (dayDiff !== 0) return dayDiff;
      return a.start_time.localeCompare(b.start_time);
    });
  });

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Dashboard Guru</h1>
        <p className="text-slate-500 font-medium mt-2">
          Pantau jadwal kunjungan mengajar Anda hari ini dan kelola jurnal perkembangan setiap siswa.
        </p>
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
          {/* Jadwal Kunjungan Hari Ini */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                <span className="w-2 h-6 bg-indigo-500 rounded-full"></span>
                Jadwal Kunjungan Hari Ini ({dayMapping[currentDay]})
              </h2>
              {todayVisits.length > 0 && (
                <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                  {todayVisits.length} Kunjungan Mengajar
                </span>
              )}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {todayVisits.length > 0 ? (
                todayVisits.map(visit => {
                  const isMulti = visit.students.length > 1 || Boolean(visit.class_group_name);

                  return (
                    <Link 
                      key={visit.visit_key} 
                      href={`/teacher/class/${visit.primary_enrollment_id}`}
                      className={`group bg-white rounded-3xl p-6 shadow-sm hover:shadow-md border transition-all flex flex-col h-full relative overflow-hidden ${
                        isMulti
                          ? "border-violet-200 hover:border-violet-400"
                          : "border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      <div className={`absolute top-0 left-0 w-2 h-full ${isMulti ? "bg-violet-600" : "bg-indigo-500"}`}></div>
                      <div className="flex-1 pl-2">
                        <div className="flex justify-between items-start gap-2 mb-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${
                              visit.learning_mode === 'ONLINE' 
                                ? 'bg-blue-50 text-blue-600 border-blue-200' 
                                : 'bg-rose-50 text-rose-600 border-rose-200'
                            }`}>
                              {visit.learning_mode}
                            </span>
                            {isMulti && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
                                <UsersRound className="w-3.5 h-3.5" />
                                {visit.students.length} Siswa
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-extrabold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full flex items-center gap-1 shrink-0">
                            <Clock className="w-3 h-3" />
                            {visit.start_time.substring(0, 5)} - {visit.end_time.substring(0, 5)}
                          </span>
                        </div>

                        {visit.class_group_name && (
                          <p className="text-xs font-extrabold text-violet-700 uppercase tracking-wider mb-1">
                            {visit.class_group_name}
                          </p>
                        )}

                        {visit.students.length === 1 ? (
                          <>
                            <h3 className="text-xl font-extrabold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">
                              {visit.students[0].learner_name}
                            </h3>
                            <p className="text-sm font-bold text-slate-500 flex items-center gap-2 mt-2">
                              <BookOpen className="w-4 h-4 text-indigo-400" />
                              {visit.students[0].program_name}
                            </p>
                          </>
                        ) : (
                          <div>
                            <h3 className="text-lg font-extrabold text-slate-800 mb-2 group-hover:text-violet-700 transition-colors">
                              {visit.students.map(s => s.learner_name).join(", ")}
                            </h3>
                            <div className="space-y-1.5 bg-violet-50/60 border border-violet-100 rounded-2xl p-3">
                              {visit.students.map(st => (
                                <div key={st.enrollment_id} className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-slate-800">{st.learner_name}</span>
                                  <span className="font-semibold text-violet-700 bg-white px-2 py-0.5 rounded-md border border-violet-100">
                                    {st.program_name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {visit.learning_mode === 'OFFLINE' && visit.effective_address && (
                          <p className="text-xs font-medium text-slate-600 flex items-start gap-2 mt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{visit.effective_address}</span>
                          </p>
                        )}
                      </div>
                      
                      <div className="mt-6 pt-4 border-t border-slate-100 pl-2">
                        <span className={`text-sm font-bold flex items-center justify-center py-3 rounded-xl transition-colors ${
                          isMulti
                            ? "text-violet-700 bg-violet-50 group-hover:bg-violet-600 group-hover:text-white"
                            : "text-indigo-600 bg-indigo-50 group-hover:bg-indigo-600 group-hover:text-white"
                        }`}>
                          {isMulti ? "Buka & Isi Jurnal Kunjungan Kelompok →" : "Buka & Isi Jurnal Hari Ini →"}
                        </span>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="col-span-full bg-slate-50 border border-slate-100 rounded-3xl p-8 text-center">
                  <p className="text-slate-500 font-medium">Tidak ada jadwal kunjungan mengajar untuk hari ini.</p>
                </div>
              )}
            </div>
          </div>

          {/* Semua Kelas & Kelompok Saya */}
          <div className="pt-8 border-t border-slate-200">
            <h2 className="text-xl font-extrabold text-slate-800 mb-6 flex items-center gap-2">
              <span className="w-2 h-6 bg-slate-300 rounded-full"></span>
              Semua Kelas & Kelompok Belajar Saya
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {allClassCards.map((card) => {
                const isGroup = card.is_group && card.students.length > 1;

                return (
                  <div
                    key={card.card_key}
                    className={`bg-white rounded-2xl p-5 shadow-sm border transition-all flex flex-col justify-between h-full ${
                      card.is_group ? "border-violet-200/90" : "border-slate-100 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-md border ${
                          card.learning_mode === "ONLINE"
                            ? "bg-blue-50 text-blue-600 border-blue-200"
                            : "bg-rose-50 text-rose-600 border-rose-200"
                        }`}>
                          {card.learning_mode}
                        </span>
                        {card.is_group ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-violet-50 text-violet-700 border border-violet-200">
                            <UsersRound className="w-3 h-3" />
                            Kelompok ({card.students.length} Siswa)
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-slate-100 text-slate-600">
                            Individual
                          </span>
                        )}
                      </div>

                      {card.class_group_name && (
                        <p className="text-xs font-extrabold text-violet-700 mb-1">
                          {card.class_group_name}
                        </p>
                      )}

                      {card.students.length === 1 ? (
                        <div className="mb-4">
                          <Link
                            href={`/teacher/class/${card.students[0].enrollment_id}`}
                            className="text-lg font-extrabold text-slate-800 hover:text-indigo-600 transition-colors block"
                          >
                            {card.students[0].learner_name}
                          </Link>
                          <p className="text-xs font-bold text-slate-500 mt-0.5">
                            {card.students[0].program_name}
                          </p>
                        </div>
                      ) : (
                        <div className="mb-4">
                          <h3 className="text-base font-extrabold text-slate-800 mb-2">
                            {card.students.map(s => s.learner_name).join(", ")}
                          </h3>
                          <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                            {card.students.map(st => (
                              <Link
                                key={st.enrollment_id}
                                href={`/teacher/class/${st.enrollment_id}`}
                                className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-white hover:bg-indigo-50/50 border border-slate-100 transition-colors"
                              >
                                <span className="font-bold text-slate-800 hover:text-indigo-600">{st.learner_name}</span>
                                <span className="text-[11px] font-semibold text-slate-500">{st.program_name}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {card.learning_mode === "OFFLINE" && card.effective_address && (
                        <p className="text-xs text-slate-500 flex items-start gap-1.5 mb-4 line-clamp-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <span>{card.effective_address}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="space-y-1.5">
                        {card.schedule_slots.length > 0 ? (
                          card.schedule_slots.map((sch, i) => (
                            <div key={i} className="text-xs font-semibold text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                                {dayMapping[sch.day_of_week] || sch.day_of_week}
                              </span>
                              <span>{sch.start_time.substring(0, 5)} - {sch.end_time.substring(0, 5)}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-slate-400 italic">Belum ada jadwal rutin</div>
                        )}
                      </div>

                      <Link
                        href={`/teacher/class/${card.primary_enrollment_id}`}
                        className={`block w-full text-center py-2.5 px-4 rounded-xl text-xs font-extrabold transition-colors ${
                          isGroup
                            ? "bg-violet-600 text-white hover:bg-violet-700"
                            : "bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white"
                        }`}
                      >
                        {isGroup ? "Buka & Input Jurnal Kelompok" : "Buka Jurnal Siswa"}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
