"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { ArrowLeft, Calendar, BookOpen, Clock, MapPin, CheckCircle, FileText, User, Pencil, UsersRound, AlertCircle } from "lucide-react";

type AttendanceStatus = "PRESENT" | "SICK" | "EXCUSED" | "ABSENT";

type SessionRecord = {
  id: string;
  enrollment_id: string;
  visit_group_id: string | null;
  schedule_id: string | null;
  session_date: string;
  attendance: AttendanceStatus;
  topic: string | null;
  student_progress: string | null;
  teacher_notes: string | null;
  duration_minutes: number;
};

type ScheduleItem = {
  id: string;
  schedule_group_id: string | null;
  day_of_week: string;
  start_time: string;
  end_time: string;
};

type EnrollmentDetail = {
  id: string;
  status: string;
  learning_mode: string;
  address: string | null;
  address_gmaps_link: string | null;
  current_ability: string | null;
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
  schedules: ScheduleItem[] | null;
  teaching_sessions: SessionRecord[] | null;
};

type StudentJournalInput = {
  enrollment_id: string;
  learner_name: string;
  program_name: string;
  current_ability: string | null;
  included: boolean;
  attendance: AttendanceStatus;
  topic: string;
  student_progress: string;
  teacher_notes: string;
};

type VisitHistoryEntry = {
  visit_key: string;
  visit_group_id: string | null;
  legacy_session_id: string | null;
  schedule_id: string | null;
  session_date: string;
  duration_minutes: number;
  student_rows: {
    session_id: string;
    enrollment_id: string;
    learner_name: string;
    program_name: string;
    attendance: AttendanceStatus;
    topic: string | null;
    student_progress: string | null;
    teacher_notes: string | null;
  }[];
};

const ATTENDANCE_LABELS: Record<AttendanceStatus, { label: string; badgeClass: string; btnActiveClass: string }> = {
  PRESENT: {
    label: "Hadir",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    btnActiveClass: "bg-emerald-600 text-white border-emerald-600 shadow-xs"
  },
  SICK: {
    label: "Sakit",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    btnActiveClass: "bg-amber-500 text-white border-amber-500 shadow-xs"
  },
  EXCUSED: {
    label: "Izin",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    btnActiveClass: "bg-blue-600 text-white border-blue-600 shadow-xs"
  },
  ABSENT: {
    label: "Alpa / Tanpa Keterangan",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    btnActiveClass: "bg-rose-600 text-white border-rose-600 shadow-xs"
  }
};

export default function TeacherClassDetail() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentDetail | null>(null);
  const [groupEnrollments, setGroupEnrollments] = useState<EnrollmentDetail[]>([]);
  const [teacherId, setTeacherId] = useState("");
  const [activeStudentTab, setActiveStudentTab] = useState<string>("ALL_VISITS");
  
  // Visit Journal Form State
  const [isAddingSession, setIsAddingSession] = useState(false);
  const [editingVisitGroupId, setEditingVisitGroupId] = useState<string | null>(null);
  const [visitDate, setVisitDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [visitDuration, setVisitDuration] = useState<number>(60);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [studentRecordsForm, setStudentRecordsForm] = useState<StudentJournalInput[]>([]);
  const [formLoading, setFormLoading] = useState(false);

  const getLearnerNameObj = (e: EnrollmentDetail | null) => {
    if (!e?.learners) return "Siswa";
    return Array.isArray(e.learners) ? e.learners[0]?.full_name || "Siswa" : e.learners.full_name || "Siswa";
  };

  const getProgramNameObj = (e: EnrollmentDetail | null) => {
    if (!e?.programs) return "-";
    return Array.isArray(e.programs) ? e.programs[0]?.name || "-" : e.programs.name || "-";
  };

  const getGroupObj = (e: EnrollmentDetail | null) => {
    if (!e?.class_groups) return null;
    return Array.isArray(e.class_groups) ? e.class_groups[0] : e.class_groups;
  };

  const computeDefaultDuration = (schedulesList: ScheduleItem[] | null, isGroup: boolean) => {
    if (schedulesList && schedulesList.length > 0) {
      const sch = schedulesList[0];
      const [sh, sm] = sch.start_time.split(":").map(Number);
      const [eh, em] = sch.end_time.split(":").map(Number);
      const diff = (eh * 60 + em) - (sh * 60 + sm);
      if (diff >= 30 && diff <= 360) return diff;
    }
    return isGroup ? 90 : 60;
  };

  const buildFreshStudentInputs = useCallback((members: EnrollmentDetail[]): StudentJournalInput[] => {
    return members.map(m => ({
      enrollment_id: m.id,
      learner_name: getLearnerNameObj(m),
      program_name: getProgramNameObj(m),
      current_ability: m.current_ability,
      included: true,
      attendance: "PRESENT",
      topic: "",
      student_progress: "",
      teacher_notes: ""
    }));
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    if (typeof id !== 'string') return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push('/login');
      return;
    }
    const currentTeacherId = session.user.id;
    setTeacherId(currentTeacherId);

    const { data: enrollData, error } = await supabase
      .from("enrollments")
      .select(`
        id, status, learning_mode, address, address_gmaps_link, current_ability, class_group_id,
        learners ( full_name ),
        programs ( name ),
        class_groups ( id, name, learning_mode, address, address_gmaps_link ),
        schedules ( id, schedule_group_id, day_of_week, start_time, end_time ),
        teaching_sessions ( id, enrollment_id, visit_group_id, schedule_id, session_date, attendance, topic, student_progress, teacher_notes, duration_minutes )
      `)
      .eq("id", id)
      .single();

    if (enrollData) {
      const primaryEnroll = enrollData as unknown as EnrollmentDetail;
      setEnrollment(primaryEnroll);

      // If student is part of a class_group_id, fetch all active enrollments in the same group assigned to this teacher
      if (primaryEnroll.class_group_id) {
        const { data: assignedGroupRows } = await supabase
          .from("teacher_assignments")
          .select(`
            enrollment_id,
            status,
            enrollments (
              id, status, learning_mode, address, address_gmaps_link, current_ability, class_group_id,
              learners ( full_name ),
              programs ( name ),
              class_groups ( id, name, learning_mode, address, address_gmaps_link ),
              schedules ( id, schedule_group_id, day_of_week, start_time, end_time ),
              teaching_sessions ( id, enrollment_id, visit_group_id, schedule_id, session_date, attendance, topic, student_progress, teacher_notes, duration_minutes )
            )
          `)
          .eq("teacher_id", currentTeacherId)
          .eq("status", "ACTIVE");

        const sameGroupEnrollments: EnrollmentDetail[] = [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (assignedGroupRows || []).forEach((row: any) => {
          const eObj = Array.isArray(row.enrollments) ? row.enrollments[0] : row.enrollments;
          if (eObj && eObj.class_group_id === primaryEnroll.class_group_id && eObj.status === "ACTIVE") {
            if (!sameGroupEnrollments.some(existing => existing.id === eObj.id)) {
              sameGroupEnrollments.push(eObj as EnrollmentDetail);
            }
          }
        });

        // Ensure primaryEnroll is always included
        if (!sameGroupEnrollments.some(e => e.id === primaryEnroll.id)) {
          sameGroupEnrollments.unshift(primaryEnroll);
        }

        setGroupEnrollments(sameGroupEnrollments);
      } else {
        setGroupEnrollments([primaryEnroll]);
      }
    } else if (error) {
      console.error(error);
    }

    setLoading(false);
  }, [id, router, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  const openNewVisitForm = () => {
    if (!enrollment) return;
    const members = groupEnrollments.length > 0 ? groupEnrollments : [enrollment];
    const schedulesList = Array.isArray(enrollment.schedules) ? enrollment.schedules : [];
    const defaultDur = computeDefaultDuration(schedulesList, members.length > 1);

    setEditingVisitGroupId(null);
    setVisitDate(format(new Date(), "yyyy-MM-dd"));
    setVisitDuration(defaultDur);
    setSelectedScheduleId(schedulesList[0]?.id || null);
    setStudentRecordsForm(buildFreshStudentInputs(members));
    setIsAddingSession(true);
  };

  const handleEditVisit = (visit: VisitHistoryEntry) => {
    if (!enrollment) return;
    const members = groupEnrollments.length > 0 ? groupEnrollments : [enrollment];

    // Use visit_group_id if present, otherwise legacy_session_id (RPC supports both!)
    const targetEditId = visit.visit_group_id || visit.legacy_session_id;
    setEditingVisitGroupId(targetEditId);
    setVisitDate(format(new Date(visit.session_date), "yyyy-MM-dd"));
    setVisitDuration(visit.duration_minutes);
    setSelectedScheduleId(visit.schedule_id);

    const mappedInputs: StudentJournalInput[] = members.map(m => {
      const existingRow = visit.student_rows.find(r => r.enrollment_id === m.id);
      if (existingRow) {
        return {
          enrollment_id: m.id,
          learner_name: getLearnerNameObj(m),
          program_name: getProgramNameObj(m),
          current_ability: m.current_ability,
          included: true,
          attendance: existingRow.attendance || "PRESENT",
          topic: existingRow.topic || "",
          student_progress: existingRow.student_progress || "",
          teacher_notes: existingRow.teacher_notes || ""
        };
      }
      return {
        enrollment_id: m.id,
        learner_name: getLearnerNameObj(m),
        program_name: getProgramNameObj(m),
        current_ability: m.current_ability,
        included: false,
        attendance: "PRESENT",
        topic: "",
        student_progress: "",
        teacher_notes: ""
      };
    });

    setStudentRecordsForm(mappedInputs);
    setIsAddingSession(true);
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const handleCancelSession = () => {
    setIsAddingSession(false);
    setEditingVisitGroupId(null);
  };

  const updateStudentField = <K extends keyof StudentJournalInput>(
    enrollmentId: string,
    field: K,
    value: StudentJournalInput[K]
  ) => {
    setStudentRecordsForm(prev =>
      prev.map(item => (item.enrollment_id === enrollmentId ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmitSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment || !teacherId) return;

    const includedRecords = studentRecordsForm.filter(r => r.included);
    if (includedRecords.length === 0) {
      alert("Pilih minimal 1 siswa yang termasuk dalam kunjungan mengajar ini.");
      return;
    }

    setFormLoading(true);
    try {
      const rpcRecords = includedRecords.map(rec => ({
        enrollment_id: rec.enrollment_id,
        attendance: rec.attendance,
        topic: rec.topic.trim() || null,
        student_progress: rec.student_progress.trim() || null,
        teacher_notes: rec.teacher_notes.trim() || null
      }));

      const { error } = await supabase.rpc("save_visit_journal", {
        p_session_date: visitDate,
        p_duration_minutes: Number(visitDuration),
        p_records: rpcRecords,
        p_visit_group_id: editingVisitGroupId,
        p_schedule_id: selectedScheduleId
      });

      if (error) throw error;

      alert(
        editingVisitGroupId
          ? "Jurnal Kunjungan berhasil diperbarui!"
          : includedRecords.length > 1
            ? `Jurnal Kunjungan Kelompok (${includedRecords.length} siswa) berhasil disimpan dalam 1 kunjungan!`
            : "Jurnal Kelas berhasil disimpan!"
      );

      setIsAddingSession(false);
      setEditingVisitGroupId(null);
      await fetchData();
    } catch (err: unknown) {
      console.error("Error saving visit journal:", err);
      alert("Gagal menyimpan Jurnal Kunjungan: " + ((err as Error)?.message || "Terjadi kesalahan."));
    } finally {
      setFormLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-4">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="font-medium">Memuat data kelas...</p>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Data tidak ditemukan</h2>
        <p className="text-slate-500 mb-4">Mungkin Anda tidak ditugaskan untuk kelas ini.</p>
        <Link href="/teacher" className="text-indigo-600 font-bold hover:underline">Kembali ke Dashboard</Link>
      </div>
    );
  }

  const groupObj = getGroupObj(enrollment);
  const isGroupMode = Boolean(enrollment.class_group_id && groupEnrollments.length > 1);
  const effectiveAddress = (groupObj?.address || enrollment.address || "").trim() || null;
  const effectiveGmapsLink = (groupObj?.address_gmaps_link || enrollment.address_gmaps_link || "").trim() || null;
  const schedules = Array.isArray(enrollment.schedules) ? enrollment.schedules : (enrollment.schedules ? [enrollment.schedules] : []);

  // Build unified Visit History across groupEnrollments (grouped by visit_group_id, or individual session id if legacy)
  const visitHistoryMap = new Map<string, VisitHistoryEntry>();
  const membersList = groupEnrollments.length > 0 ? groupEnrollments : [enrollment];

  membersList.forEach(member => {
    const memberName = getLearnerNameObj(member);
    const memberProg = getProgramNameObj(member);
    const memberSessions = Array.isArray(member.teaching_sessions)
      ? member.teaching_sessions
      : member.teaching_sessions
        ? [member.teaching_sessions]
        : [];

    memberSessions.forEach(sess => {
      const visitKey = sess.visit_group_id ? `VG::${sess.visit_group_id}` : `LEGACY::${sess.id}`;
      const existing = visitHistoryMap.get(visitKey);

      const studentRow = {
        session_id: sess.id,
        enrollment_id: member.id,
        learner_name: memberName,
        program_name: memberProg,
        attendance: (sess.attendance || "PRESENT") as AttendanceStatus,
        topic: sess.topic,
        student_progress: sess.student_progress,
        teacher_notes: sess.teacher_notes
      };

      if (existing) {
        if (!existing.student_rows.some(r => r.session_id === sess.id)) {
          existing.student_rows.push(studentRow);
        }
      } else {
        visitHistoryMap.set(visitKey, {
          visit_key: visitKey,
          visit_group_id: sess.visit_group_id || null,
          legacy_session_id: sess.visit_group_id ? null : sess.id,
          schedule_id: sess.schedule_id || null,
          session_date: sess.session_date,
          duration_minutes: sess.duration_minutes,
          student_rows: [studentRow]
        });
      }
    });
  });

  const allVisitsHistory = Array.from(visitHistoryMap.values()).sort(
    (a, b) => new Date(b.session_date).getTime() - new Date(a.session_date).getTime()
  );

  // Filter visits if teacher selects a specific student tab
  const displayedVisits = activeStudentTab === "ALL_VISITS"
    ? allVisitsHistory
    : allVisitsHistory
        .map(v => ({
          ...v,
          student_rows: v.student_rows.filter(r => r.enrollment_id === activeStudentTab)
        }))
        .filter(v => v.student_rows.length > 0);

  const formatTime = (timeStr: string) => timeStr.substring(0, 5);

  const getDayName = (day: string) => {
    const map: Record<string, string> = {
      MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu', THURSDAY: 'Kamis',
      FRIDAY: 'Jumat', SATURDAY: 'Sabtu', SUNDAY: 'Minggu'
    };
    return map[day] || day;
  };

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <Link href="/teacher" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Kelas Saya
      </Link>

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          {isGroupMode && groupObj?.name ? (
            <>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-xs font-extrabold mb-2">
                <UsersRound className="w-3.5 h-3.5" />
                Kelompok Belajar ({groupEnrollments.length} Siswa)
              </div>
              <h1 className="text-3xl font-extrabold text-slate-800">{groupObj.name}</h1>
              <p className="text-slate-600 font-semibold text-sm mt-1">
                Anggota: {groupEnrollments.map(m => `${getLearnerNameObj(m)} (${getProgramNameObj(m)})`).join(" • ")}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold text-slate-800">{getLearnerNameObj(enrollment)}</h1>
              <p className="text-slate-500 font-medium mt-2 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-slate-200 text-sm">
                  <BookOpen className="w-4 h-4 text-indigo-500" /> {getProgramNameObj(enrollment)}
                </span>
                <span className={`px-3 py-1 text-xs font-bold rounded-full border ${
                  enrollment.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-rose-50 text-rose-600 border-rose-200'
                }`}>
                  {enrollment.learning_mode}
                </span>
                {groupObj?.name && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                    <UsersRound className="w-3.5 h-3.5" /> {groupObj.name}
                  </span>
                )}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Info Siswa / Kelompok & Jadwal */}
        <div className="space-y-6 lg:col-span-4">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              {isGroupMode ? (
                <>
                  <UsersRound className="w-5 h-5 text-violet-600" /> Daftar Siswa Kelompok
                </>
              ) : (
                <>
                  <User className="w-5 h-5 text-indigo-500" /> Detail Siswa
                </>
              )}
            </h2>

            {isGroupMode ? (
              <div className="space-y-3 mb-4">
                {groupEnrollments.map(member => (
                  <div key={member.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-slate-800 text-sm">{getLearnerNameObj(member)}</p>
                      <span className="text-[11px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-200">
                        {getProgramNameObj(member)}
                      </span>
                    </div>
                    {member.current_ability && (
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        Kemampuan/Catatan: {member.current_ability}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mb-4">
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Kemampuan / Catatan Materi</p>
                <p className="font-medium text-slate-700 text-sm">{enrollment.current_ability || 'Belum ada data'}</p>
              </div>
            )}

            {enrollment.learning_mode === 'OFFLINE' && effectiveAddress && (
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">
                  {groupObj?.address ? 'Lokasi Kunjungan Kelompok' : 'Lokasi Belajar'}
                </p>
                <div className="bg-slate-50 p-3 rounded-xl flex items-start gap-2 border border-slate-100">
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-600 text-sm">{effectiveAddress}</p>
                    {effectiveGmapsLink && (
                      <a href={effectiveGmapsLink} target="_blank" rel="noopener noreferrer" className="text-indigo-600 text-xs font-bold hover:underline mt-1 inline-flex items-center gap-1">
                        Buka di Google Maps &rarr;
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" /> Jadwal Rutin
            </h2>
            {schedules.length > 0 ? (
              <div className="space-y-2">
                {schedules.map((sch) => (
                  <div key={sch.id} className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-slate-200 text-indigo-600 font-bold text-xs shadow-sm uppercase">
                        {getDayName(sch.day_of_week).substring(0, 3)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-sm">{getDayName(sch.day_of_week)}</p>
                        <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatTime(sch.start_time)} - {formatTime(sch.end_time)}
                        </p>
                      </div>
                    </div>
                    {sch.schedule_group_id && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-violet-100 text-violet-700">
                        Kelompok
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center p-4 bg-slate-50 rounded-xl border border-slate-100 border-dashed">
                Belum ada jadwal rutin.
              </p>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Form Jurnal Kunjungan & Riwayat */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                  <FileText className="w-6 h-6 text-indigo-500" />
                  {isGroupMode ? "Jurnal Kunjungan Kelompok" : "Jurnal Kelas"}
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {isGroupMode
                    ? "Satu kunjungan dicatat satu kali durasi, dengan absensi & perkembangan terpisah untuk setiap anak."
                    : "Catat kehadiran, materi, dan perkembangan belajar siswa setiap pertemuan."}
                </p>
              </div>
              {!isAddingSession && (
                <button 
                  onClick={openNewVisitForm}
                  className={`px-4 py-2.5 text-white text-sm font-bold rounded-xl transition-colors shadow-sm shrink-0 ${
                    isGroupMode ? "bg-violet-600 hover:bg-violet-700" : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  {isGroupMode ? "+ Isi Jurnal Kunjungan Kelompok" : "+ Isi Jurnal Baru"}
                </button>
              )}
            </div>

            {isAddingSession && (
              <form onSubmit={handleSubmitSession} className="bg-indigo-50/40 border border-indigo-100 rounded-2xl p-5 sm:p-6 mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-extrabold text-indigo-950 text-lg">
                    {editingVisitGroupId
                      ? "Edit Jurnal Kunjungan Mengajar"
                      : isGroupMode
                        ? "Input Jurnal Kunjungan Kelompok"
                        : "Input Sesi Mengajar"}
                  </h3>
                  {isGroupMode && (
                    <span className="px-2.5 py-1 rounded-lg bg-violet-100 text-violet-800 text-xs font-extrabold">
                      1 Kunjungan = 1 Perhitungan Durasi
                    </span>
                  )}
                </div>

                {/* Visit-Level Information (Date & Total Visit Duration) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-white rounded-xl border border-indigo-100 mb-5">
                  <div>
                    <label className="text-xs font-bold text-slate-600 mb-1 block">
                      Tanggal Kunjungan <span className="text-rose-500">*</span>
                    </label>
                    <input 
                      type="date" 
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 mb-1 block">
                      Total Durasi Kunjungan (Dihitung 1 Kali) <span className="text-rose-500">*</span>
                    </label>
                    <select 
                      required
                      value={visitDuration}
                      onChange={(e) => setVisitDuration(Number(e.target.value))}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    >
                      <option value={60}>1 Jam (60 Menit)</option>
                      <option value={90}>1.5 Jam (90 Menit)</option>
                      <option value={120}>2 Jam (120 Menit)</option>
                      <option value={150}>2.5 Jam (150 Menit)</option>
                      <option value={180}>3 Jam (180 Menit)</option>
                    </select>
                  </div>
                </div>

                {/* Per-Student Attendance & Learning Journal Cards */}
                <div className="space-y-4 mb-6">
                  {studentRecordsForm.map((rec, index) => {
                    const isPresent = rec.attendance === "PRESENT";

                    return (
                      <div
                        key={rec.enrollment_id}
                        className={`rounded-2xl border p-5 transition-all ${
                          !rec.included
                            ? "bg-slate-100/70 border-slate-200 opacity-60"
                            : "bg-white border-slate-200 shadow-xs"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
                          <div className="flex items-center gap-3">
                            {studentRecordsForm.length > 1 && (
                              <input
                                type="checkbox"
                                checked={rec.included}
                                onChange={(e) => updateStudentField(rec.enrollment_id, "included", e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                title="Sertakan siswa ini dalam catatan kunjungan"
                              />
                            )}
                            <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <div>
                              <h4 className="font-extrabold text-slate-800 text-base">{rec.learner_name}</h4>
                              <p className="text-xs font-bold text-indigo-600">
                                Program: {rec.program_name}
                                {rec.current_ability ? ` • (${rec.current_ability})` : ""}
                              </p>
                            </div>
                          </div>

                          {/* Individual Attendance Selector */}
                          {rec.included && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(["PRESENT", "SICK", "EXCUSED", "ABSENT"] as AttendanceStatus[]).map((statusKey) => {
                                const active = rec.attendance === statusKey;
                                const meta = ATTENDANCE_LABELS[statusKey];
                                return (
                                  <button
                                    key={statusKey}
                                    type="button"
                                    onClick={() => updateStudentField(rec.enrollment_id, "attendance", statusKey)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all ${
                                      active
                                        ? meta.btnActiveClass
                                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                                    }`}
                                  >
                                    {statusKey === "ABSENT" ? "Alpa" : meta.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {rec.included && (
                          <div className="space-y-3">
                            {!isPresent && (
                              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-xs font-medium text-amber-900 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>
                                  Status kehadiran <strong>{rec.learner_name}</strong> tercatat sebagai <strong>{ATTENDANCE_LABELS[rec.attendance].label}</strong>. Anda tetap dapat mengisi keterangan atau alasan di bawah bila diperlukan.
                                </span>
                              </div>
                            )}

                            <div>
                              <label className="text-xs font-bold text-slate-600 mb-1 block">
                                Materi yang Diajarkan untuk {rec.learner_name}
                              </label>
                              <input 
                                type="text" 
                                placeholder={
                                  isPresent
                                    ? `Contoh: ${rec.program_name} — Surah / Jilid / Halaman...`
                                    : "Opsional: Keterangan izin/sakit atau tugas mandiri..."
                                }
                                value={rec.topic}
                                onChange={(e) => updateStudentField(rec.enrollment_id, "topic", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                              />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-600 mb-1 block">
                                  Perkembangan / Evaluasi Anak (Untuk Orang Tua)
                                </label>
                                <textarea 
                                  rows={2}
                                  placeholder="Contoh: Bacaan mad & makhraj sudah semakin lancar, perlu diulang 3 ayat terakhir."
                                  value={rec.student_progress}
                                  onChange={(e) => updateStudentField(rec.enrollment_id, "student_progress", e.target.value)}
                                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white resize-none"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-bold text-slate-600 mb-1 block">
                                  Catatan Internal Guru (Opsional)
                                </label>
                                <textarea 
                                  rows={2}
                                  placeholder="Catatan tambahan untuk pengajar / admin..."
                                  value={rec.teacher_notes}
                                  onChange={(e) => updateStudentField(rec.enrollment_id, "teacher_notes", e.target.value)}
                                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-indigo-500 focus:border-indigo-500 bg-white resize-none"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button 
                    type="submit"
                    disabled={formLoading}
                    className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {formLoading ? "Menyimpan..." : editingVisitGroupId ? "Perbarui Jurnal Kunjungan" : "Simpan Jurnal Kunjungan"}
                  </button>
                  <button 
                    type="button"
                    onClick={handleCancelSession}
                    disabled={formLoading}
                    className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {/* Filter Tab per Siswa jika Kelompok */}
            {isGroupMode && allVisitsHistory.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveStudentTab("ALL_VISITS")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    activeStudentTab === "ALL_VISITS"
                      ? "bg-violet-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Semua Kunjungan Kelompok ({allVisitsHistory.length})
                </button>
                {groupEnrollments.map(member => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setActiveStudentTab(member.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                      activeStudentTab === member.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Riwayat {getLearnerNameObj(member)}
                  </button>
                ))}
              </div>
            )}

            {/* Riwayat Kunjungan Mengajar */}
            {displayedVisits.length > 0 ? (
              <div className="space-y-4">
                {displayedVisits.map((visit) => {
                  const isMultiRow = visit.student_rows.length > 1;

                  return (
                    <div
                      key={visit.visit_key}
                      className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100">
                            <CheckCircle className="w-3.5 h-3.5" />
                            {format(new Date(visit.session_date), "EEEE, dd MMM yyyy", { locale: localeId })}
                          </span>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            Durasi Kunjungan: {visit.duration_minutes} Menit
                          </span>
                          {isMultiRow && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
                              <UsersRound className="w-3.5 h-3.5" />
                              {visit.student_rows.length} Siswa
                            </span>
                          )}
                        </div>
                        <button 
                          onClick={() => handleEditVisit(visit)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg border border-slate-200 transition-colors"
                          title="Edit Jurnal Kunjungan"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                      </div>

                      <div className={`grid gap-3 ${isMultiRow ? "md:grid-cols-2" : "grid-cols-1"}`}>
                        {visit.student_rows.map(row => {
                          const attMeta = ATTENDANCE_LABELS[row.attendance] || ATTENDANCE_LABELS.PRESENT;
                          return (
                            <div
                              key={row.session_id}
                              className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 flex flex-col justify-between"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <div>
                                    <span className="font-extrabold text-slate-800 text-sm">{row.learner_name}</span>
                                    <span className="text-xs font-semibold text-slate-500 ml-1.5">({row.program_name})</span>
                                  </div>
                                  <span className={`px-2 py-0.5 text-[11px] font-extrabold rounded-md border ${attMeta.badgeClass}`}>
                                    {attMeta.label}
                                  </span>
                                </div>

                                <p className="text-xs font-bold text-slate-800 mb-1">
                                  Materi: <span className="font-semibold text-slate-700">{row.topic || "-"}</span>
                                </p>

                                {row.student_progress && (
                                  <p className="text-xs font-medium text-slate-600 bg-white p-2.5 rounded-lg mt-2 border border-slate-100">
                                    <span className="font-bold text-slate-700 block mb-0.5">Perkembangan Anak:</span>
                                    {row.student_progress}
                                  </p>
                                )}

                                {row.teacher_notes && (
                                  <p className="text-[11px] font-medium text-slate-500 mt-1.5 italic">
                                    Catatan Guru: {row.teacher_notes}
                                  </p>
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
            ) : (
              !isAddingSession && (
                <div className="text-center py-12 bg-slate-50 border border-slate-100 border-dashed rounded-3xl">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="font-bold text-slate-600 text-lg">Belum Ada Jurnal Kunjungan</p>
                  <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">
                    Mulai isi jurnal kunjungan untuk memantau kehadiran dan perkembangan belajar setiap siswa.
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
