"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserCheck, Calendar, BookOpen, Clock, MapPin, CheckCircle, Plus, Trash2, Copy, Pencil, X, UsersRound, Sparkles } from "lucide-react";

type EnrollmentDetail = {
  id: string;
  program_id: string;
  registration_id: string | null;
  class_group_id: string | null;
  status: string;
  learning_mode: string;
  address: string | null;
  address_gmaps_link: string | null;
  current_ability: string | null;
  learners: { id: string; full_name: string; relationship: string; dob: string | null; profile_id: string | null } | null;
  programs: { id: string; name: string } | null;
  class_groups: { id: string; name: string; learning_mode: string; address: string | null; address_gmaps_link: string | null } | null;
  teacher_assignments: {
    id: string;
    status: string;
    profiles: { id: string; full_name: string } | null;
  }[] | null;
  schedules: {
    id: string;
    schedule_group_id: string | null;
    day_of_week: string;
    start_time: string;
    end_time: string;
  }[] | null;
};

type Teacher = {
  id: string;
  full_name: string;
};

type Program = {
  id: string;
  name: string;
};

type ClassGroupOption = {
  id: string;
  name: string;
  learning_mode: string;
  address: string | null;
  address_gmaps_link: string | null;
};

type GroupMemberInfo = {
  id: string;
  learning_mode: string;
  address: string | null;
  learners: { full_name: string } | null;
  programs: { name: string } | null;
  teacher_assignments: { status: string; teacher_id: string }[] | null;
};

type SubmissionSiblingInfo = {
  enrollment_id: string;
  learner_name: string;
  program_name: string;
  class_group_id: string | null;
};

export default function StudentDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [enrollment, setEnrollment] = useState<EnrollmentDetail | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [classGroups, setClassGroups] = useState<ClassGroupOption[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberInfo[]>([]);
  const [submissionSiblings, setSubmissionSiblings] = useState<SubmissionSiblingInfo[]>([]);
  
  // UI States
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [applyTeacherToGroup, setApplyTeacherToGroup] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Group Management States
  const [isManagingGroup, setIsManagingGroup] = useState(false);
  const [groupMode, setGroupMode] = useState<"EXISTING" | "NEW" | "NONE">("EXISTING");
  const [selectedClassGroupId, setSelectedClassGroupId] = useState("");
  const [newGroupForm, setNewGroupForm] = useState({
    name: "",
    learning_mode: "OFFLINE",
    address: "",
    address_gmaps_link: ""
  });
  const [includeSubmissionSiblings, setIncludeSubmissionSiblings] = useState<string[]>([]);
  const [groupActionLoading, setGroupActionLoading] = useState(false);
  
  // Edit Student States
  const [isEditingStudent, setIsEditingStudent] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: "",
    relationship: "CHILD",
    dob: "",
    program_id: "",
    learning_mode: "OFFLINE",
    current_ability: "",
    address: "",
    address_gmaps_link: "",
    status: "ACTIVE"
  });

  // Account Creation States
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{email: string, password: string, name: string} | null>(null);
  const [parentAccount, setParentAccount] = useState<{email: string, phone: string} | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    if (typeof id !== 'string') return;

    // Fetch enrollment with relations
    const { data: enrollData } = await supabase
      .from("enrollments")
      .select(`
        id, program_id, registration_id, class_group_id, status, learning_mode, address, address_gmaps_link, current_ability,
        learners ( id, full_name, relationship, dob, profile_id ),
        programs ( id, name ),
        class_groups ( id, name, learning_mode, address, address_gmaps_link ),
        teacher_assignments ( id, status, profiles ( id, full_name ) ),
        schedules ( id, schedule_group_id, day_of_week, start_time, end_time )
      `)
      .eq("id", id)
      .single();

    if (enrollData) {
      const typedEnroll = enrollData as unknown as EnrollmentDetail;
      setEnrollment(typedEnroll);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const learnerObj = Array.isArray(typedEnroll.learners) ? typedEnroll.learners[0] : (typedEnroll.learners as any);
      setEditForm({
        full_name: learnerObj?.full_name || "",
        relationship: learnerObj?.relationship || "CHILD",
        dob: learnerObj?.dob || "",
        program_id: typedEnroll.program_id || "",
        learning_mode: typedEnroll.learning_mode || "OFFLINE",
        current_ability: typedEnroll.current_ability || "",
        address: typedEnroll.address || "",
        address_gmaps_link: typedEnroll.address_gmaps_link || "",
        status: typedEnroll.status || "ACTIVE"
      });

      // Fetch other members in the same class_group_id (if any)
      if (typedEnroll.class_group_id) {
        const { data: membersData } = await supabase
          .from("enrollments")
          .select(`
            id, learning_mode, address,
            learners ( full_name ),
            programs ( name ),
            teacher_assignments ( status, teacher_id )
          `)
          .eq("class_group_id", typedEnroll.class_group_id)
          .neq("id", typedEnroll.id)
          .eq("status", "ACTIVE");

        setGroupMembers((membersData as unknown as GroupMemberInfo[]) || []);
      } else {
        setGroupMembers([]);
      }

      // Check registration submission_group_id reference (without auto-grouping)
      if (typedEnroll.registration_id) {
        const { data: regRow } = await supabase
          .from("registrations")
          .select("submission_group_id")
          .eq("id", typedEnroll.registration_id)
          .maybeSingle();

        if (regRow?.submission_group_id) {
          const { data: siblingRegs } = await supabase
            .from("registrations")
            .select("id")
            .eq("submission_group_id", regRow.submission_group_id)
            .neq("id", typedEnroll.registration_id);

          const siblingRegIds = (siblingRegs || []).map(r => r.id);
          if (siblingRegIds.length > 0) {
            const { data: siblingEnrolls } = await supabase
              .from("enrollments")
              .select(`
                id, class_group_id,
                learners ( full_name ),
                programs ( name )
              `)
              .in("registration_id", siblingRegIds);

            const formattedSiblings: SubmissionSiblingInfo[] = (siblingEnrolls || []).map((se: Record<string, unknown>) => {
              const l = Array.isArray(se.learners) ? se.learners[0] : se.learners as { full_name?: string } | null;
              const p = Array.isArray(se.programs) ? se.programs[0] : se.programs as { name?: string } | null;
              return {
                enrollment_id: String(se.id),
                learner_name: l?.full_name || "Siswa",
                program_name: p?.name || "-",
                class_group_id: (se.class_group_id as string) || null
              };
            });
            setSubmissionSiblings(formattedSiblings);
          } else {
            setSubmissionSiblings([]);
          }
        } else {
          setSubmissionSiblings([]);
        }
      } else {
        setSubmissionSiblings([]);
      }
    }

    // Fetch all class_groups for dropdown
    const { data: allGroupsData } = await supabase
      .from("class_groups")
      .select("id, name, learning_mode, address, address_gmaps_link")
      .order("name");
    if (allGroupsData) {
      setClassGroups(allGroupsData as ClassGroupOption[]);
    }

    // Fetch programs
    const { data: progData } = await supabase.from("programs").select("id, name").order("name");
    if (progData) {
      setPrograms(progData);
    }

    // Fetch teachers (Profiles where role = TEACHER or ADMIN/Owner who also teaches)
    const { data: teacherData } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("role", ["TEACHER", "ADMIN"])
      .order("full_name");
      
    if (teacherData) {
      setTeachers(teacherData);
    }

    if (enrollData && enrollData.learners) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const learnerData = Array.isArray(enrollData.learners) ? enrollData.learners[0] : (enrollData.learners as any);
      if (learnerData && learnerData.profile_id) {
        const { getParentAccountAction } = await import('../actions');
        const accountResult = await getParentAccountAction(learnerData.profile_id);
        if (accountResult.success) {
          setParentAccount({ email: accountResult.email || "", phone: accountResult.phone || "" });
        }
      }
    }

    setLoading(false);
  }, [id, supabase]);

  // Schedule States
  const [isAddingSchedule, setIsAddingSchedule] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [editingScheduleGroupId, setEditingScheduleGroupId] = useState<string | null>(null);
  const [applyScheduleToGroup, setApplyScheduleToGroup] = useState(true);
  const [selectedGroupMemberIdsForSchedule, setSelectedGroupMemberIdsForSchedule] = useState<string[]>([]);
  const [scheduleForm, setScheduleForm] = useState({
    day_of_week: 'MONDAY',
    start_time: '16:00',
    end_time: '17:30'
  });
  const [scheduleLoading, setScheduleLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  const handleAssignTeacher = async () => {
    if (!selectedTeacherId || !enrollment) return;
    
    setActionLoading(true);
    try {
      const targetEnrollmentIds = [enrollment.id];
      if (enrollment.class_group_id && applyTeacherToGroup && groupMembers.length > 0) {
        groupMembers.forEach(m => targetEnrollmentIds.push(m.id));
      }

      // 1. Mark existing ACTIVE assignments as COMPLETED for target enrollments
      await supabase
        .from("teacher_assignments")
        .update({ status: 'COMPLETED' })
        .in("enrollment_id", targetEnrollmentIds)
        .eq("status", "ACTIVE");

      // 2. Insert new Assignments
      const rowsToInsert = targetEnrollmentIds.map(eid => ({
        enrollment_id: eid,
        teacher_id: selectedTeacherId,
        status: 'ACTIVE'
      }));

      const { error } = await supabase
        .from("teacher_assignments")
        .insert(rowsToInsert);

      if (error) throw error;

      alert(targetEnrollmentIds.length > 1
        ? `Guru berhasil ditugaskan untuk ${targetEnrollmentIds.length} siswa dalam kelompok!`
        : "Guru berhasil ditugaskan!");
      setIsAssigning(false);
      setSelectedTeacherId("");
      fetchData();
    } catch (error) {
      alert("Gagal menugaskan guru.");
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const openManageGroupModal = () => {
    if (!enrollment) return;
    if (enrollment.class_group_id) {
      setGroupMode("EXISTING");
      setSelectedClassGroupId(enrollment.class_group_id);
    } else if (classGroups.length > 0) {
      setGroupMode("EXISTING");
      setSelectedClassGroupId(classGroups[0].id);
    } else {
      setGroupMode("NEW");
    }

    setNewGroupForm({
      name: `Kelompok ${getLearnerName() || "Belajar"}`,
      learning_mode: enrollment.learning_mode || "OFFLINE",
      address: enrollment.address || "",
      address_gmaps_link: enrollment.address_gmaps_link || ""
    });
    setIncludeSubmissionSiblings(submissionSiblings.map(s => s.enrollment_id));
    setIsManagingGroup(true);
  };

  const handleSaveGroupMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;

    setGroupActionLoading(true);
    try {
      let targetGroupId: string | null = null;

      if (groupMode === "NONE") {
        targetGroupId = null;
      } else if (groupMode === "EXISTING") {
        if (!selectedClassGroupId) {
          alert("Silakan pilih kelompok belajar.");
          setGroupActionLoading(false);
          return;
        }
        targetGroupId = selectedClassGroupId;
      } else if (groupMode === "NEW") {
        if (!newGroupForm.name.trim()) {
          alert("Nama kelompok baru wajib diisi.");
          setGroupActionLoading(false);
          return;
        }
        const { data: createdGroup, error: createErr } = await supabase
          .from("class_groups")
          .insert({
            name: newGroupForm.name.trim(),
            learning_mode: newGroupForm.learning_mode,
            address: newGroupForm.learning_mode === "OFFLINE" ? (newGroupForm.address.trim() || null) : null,
            address_gmaps_link: newGroupForm.learning_mode === "OFFLINE" ? (newGroupForm.address_gmaps_link.trim() || null) : null
          })
          .select("id")
          .single();

        if (createErr) throw createErr;
        targetGroupId = createdGroup.id;
      }

      // If changing or leaving group, unlink old schedule_group_id on this student's schedules
      if (enrollment.class_group_id && enrollment.class_group_id !== targetGroupId) {
        await supabase
          .from("schedules")
          .update({ schedule_group_id: null })
          .eq("enrollment_id", enrollment.id);
      }

      const enrollmentIdsToUpdate = [enrollment.id];
      if (targetGroupId && includeSubmissionSiblings.length > 0) {
        includeSubmissionSiblings.forEach(sid => {
          if (!enrollmentIdsToUpdate.includes(sid)) {
            enrollmentIdsToUpdate.push(sid);
          }
        });
      }

      const { error: updateErr } = await supabase
        .from("enrollments")
        .update({
          class_group_id: targetGroupId,
          updated_at: new Date().toISOString()
        })
        .in("id", enrollmentIdsToUpdate);

      if (updateErr) throw updateErr;

      setIsManagingGroup(false);
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menyimpan pengaturan kelompok: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setGroupActionLoading(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!enrollment || !enrollment.learners) return;

    setAccountError("");
    setActionLoading(true);

    const formData = new FormData(e.currentTarget);
    formData.append("learner_id", enrollment.learners.id);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const parentName = formData.get("full_name") as string || enrollment.learners.full_name;

    // Call the server action
    const { createStudentAccountAction } = await import('../actions');
    const result = await createStudentAccountAction(formData);

    if (result.success) {
      setCreatedCredentials({ email, password, name: parentName });
      setIsCreatingAccount(false);
      fetchData();
    } else {
      setAccountError(result.error || "Terjadi kesalahan.");
    }
    setActionLoading(false);
  };

  const handleResetPassword = async () => {
    if (!enrollment?.learners?.profile_id) return;
    const newPassword = prompt("Masukkan password sementara baru untuk wali murid ini:");
    if (!newPassword) return;

    setActionLoading(true);
    const { resetParentPasswordAction } = await import('../actions');
    const result = await resetParentPasswordAction(enrollment.learners.profile_id, newPassword);
    if (result.success) {
      setCreatedCredentials({ 
        email: parentAccount?.email || "", 
        password: newPassword, 
        name: `Wali dari ${getLearnerName()}` 
      });
      alert("Password berhasil di-reset!");
    } else {
      alert("Gagal mereset password: " + result.error);
    }
    setActionLoading(false);
  };

  const copyCredentials = () => {
    if (!createdCredentials) return;
    const text = `Assalamu'alaikum.\nBerikut adalah detail akun akses Portal Murid Chal Quranic untuk Ananda ${createdCredentials.name}:\n\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\n\nSilakan login di portal kami. Terima kasih!`;
    navigator.clipboard.writeText(text);
    alert("Berhasil disalin ke clipboard!");
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;

    const learnerObj = Array.isArray(enrollment.learners) ? enrollment.learners[0] : enrollment.learners;
    setEditLoading(true);
    try {
      if (learnerObj?.id) {
        const { error: learnerErr } = await supabase
          .from("learners")
          .update({
            full_name: editForm.full_name.trim(),
            relationship: editForm.relationship,
            dob: editForm.dob || null,
            updated_at: new Date().toISOString()
          })
          .eq("id", learnerObj.id);
        if (learnerErr) throw learnerErr;
      }

      const { error: enrollErr } = await supabase
        .from("enrollments")
        .update({
          program_id: editForm.program_id,
          learning_mode: editForm.learning_mode,
          current_ability: editForm.current_ability.trim() || null,
          address: editForm.learning_mode === "OFFLINE" ? (editForm.address.trim() || null) : null,
          address_gmaps_link: editForm.learning_mode === "OFFLINE" ? (editForm.address_gmaps_link.trim() || null) : null,
          status: editForm.status,
          updated_at: new Date().toISOString()
        })
        .eq("id", enrollment.id);

      if (enrollErr) throw enrollErr;

      setIsEditingStudent(false);
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menyimpan perubahan: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!enrollment) return;
    const name = getLearnerName() || "Siswa ini";
    if (!window.confirm(`Hapus data siswa "${name}" beserta seluruh jadwal dan riwayat sesinya? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    setActionLoading(true);
    const learnerObj = Array.isArray(enrollment.learners) ? enrollment.learners[0] : enrollment.learners;
    try {
      if (learnerObj?.id) {
        const { error } = await supabase.from("learners").delete().eq("id", learnerObj.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("enrollments").delete().eq("id", enrollment.id);
        if (error) throw error;
      }
      router.push("/admin/students");
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menghapus siswa: " + ((err as Error)?.message || "Unknown error"));
      setActionLoading(false);
    }
  };

  const handleSaveSchedule = async () => {
    if (!enrollment) return;
    setScheduleLoading(true);
    
    // Convert HH:mm to HH:mm:ss for postgres TIME type
    const startTime = scheduleForm.start_time.length === 5 ? `${scheduleForm.start_time}:00` : scheduleForm.start_time;
    const endTime = scheduleForm.end_time.length === 5 ? `${scheduleForm.end_time}:00` : scheduleForm.end_time;

    try {
      if (editingScheduleId) {
        if (editingScheduleGroupId && applyScheduleToGroup) {
          const { error } = await supabase
            .from("schedules")
            .update({
              day_of_week: scheduleForm.day_of_week,
              start_time: startTime,
              end_time: endTime,
              updated_at: new Date().toISOString()
            })
            .eq("schedule_group_id", editingScheduleGroupId);
          if (error) throw error;
        } else {
          // If edited individually while previously part of a schedule_group_id, detach schedule_group_id so it doesn't corrupt group slot
          const { error } = await supabase
            .from("schedules")
            .update({
              day_of_week: scheduleForm.day_of_week,
              start_time: startTime,
              end_time: endTime,
              schedule_group_id: editingScheduleGroupId && !applyScheduleToGroup ? null : editingScheduleGroupId,
              updated_at: new Date().toISOString()
            })
            .eq("id", editingScheduleId);
          if (error) throw error;
        }

        setEditingScheduleId(null);
        setEditingScheduleGroupId(null);
        setIsAddingSchedule(false);
        fetchData();
      } else {
        const targetIds = [enrollment.id];
        if (enrollment.class_group_id && applyScheduleToGroup && selectedGroupMemberIdsForSchedule.length > 0) {
          selectedGroupMemberIdsForSchedule.forEach(mid => {
            if (!targetIds.includes(mid)) targetIds.push(mid);
          });
        }

        const sharedScheduleGroupId = targetIds.length > 1 ? crypto.randomUUID() : null;
        const rows = targetIds.map(eid => ({
          enrollment_id: eid,
          schedule_group_id: sharedScheduleGroupId,
          day_of_week: scheduleForm.day_of_week,
          start_time: startTime,
          end_time: endTime
        }));

        const { error } = await supabase
          .from("schedules")
          .insert(rows);

        if (error) throw error;

        setIsAddingSchedule(false);
        fetchData();
      }
    } catch (error) {
      alert("Gagal menyimpan jadwal.");
      console.error(error);
    } finally {
      setScheduleLoading(false);
    }
  };

  const startEditSchedule = (sch: { id: string; schedule_group_id?: string | null; day_of_week: string; start_time: string; end_time: string }) => {
    setEditingScheduleId(sch.id);
    setEditingScheduleGroupId(sch.schedule_group_id || null);
    setApplyScheduleToGroup(Boolean(sch.schedule_group_id));
    setScheduleForm({
      day_of_week: sch.day_of_week,
      start_time: sch.start_time.substring(0, 5),
      end_time: sch.end_time.substring(0, 5)
    });
    setIsAddingSchedule(true);
  };

  const handleDeleteSchedule = async (sch: { id: string; schedule_group_id?: string | null }) => {
    if (sch.schedule_group_id && groupMembers.length > 0) {
      const deleteAll = window.confirm(
        "Jadwal ini merupakan jadwal kunjungan bersama kelompok.\n\nKlik OK untuk menghapus jadwal ini dari SELURUH anggota kelompok yang terkait.\nKlik Cancel jika hanya ingin menghapus pada siswa ini saja."
      );
      if (deleteAll) {
        const { error } = await supabase
          .from("schedules")
          .delete()
          .eq("schedule_group_id", sch.schedule_group_id);
        if (!error) fetchData();
        else alert("Gagal menghapus jadwal kelompok.");
        return;
      }
    }

    if (!confirm("Hapus jadwal pada siswa ini?")) return;
    
    const { error } = await supabase
      .from("schedules")
      .delete()
      .eq("id", sch.id);
      
    if (!error) {
      fetchData();
    } else {
      alert("Gagal menghapus jadwal.");
      console.error(error);
    }
  };

  const getActiveAssignment = () => {
    if (!enrollment?.teacher_assignments) return null;
    const assignments = Array.isArray(enrollment.teacher_assignments) ? enrollment.teacher_assignments : [enrollment.teacher_assignments];
    return assignments.find((a: Record<string, unknown>) => a.status === 'ACTIVE');
  };

  const getLearnerName = () => {
    return Array.isArray(enrollment?.learners) ? enrollment?.learners[0]?.full_name : enrollment?.learners?.full_name;
  };

  const getProgramName = () => {
    return Array.isArray(enrollment?.programs) ? enrollment?.programs[0]?.name : enrollment?.programs?.name;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-4">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        <p className="font-medium">Memuat detail operasional...</p>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold mb-4">Siswa tidak ditemukan</h2>
        <Link href="/admin/students" className="text-primary font-bold hover:underline">Kembali ke Daftar</Link>
      </div>
    );
  }

  const activeAssignment = getActiveAssignment();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activeTeacherName = activeAssignment?.profiles ? (Array.isArray(activeAssignment.profiles) ? (activeAssignment.profiles[0] as Record<string, any>)?.full_name : (activeAssignment.profiles as Record<string, any>)?.full_name) : null;
  const schedules = Array.isArray(enrollment.schedules) ? enrollment.schedules : (enrollment.schedules ? [enrollment.schedules] : []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const groupObj = Array.isArray(enrollment.class_groups) ? enrollment.class_groups[0] : (enrollment.class_groups as any);

  const formatTime = (timeStr: string) => {
    return timeStr.substring(0, 5); // "16:00:00" -> "16:00"
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <Link href="/admin/students" className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-primary transition-colors mb-6">
        <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Daftar Siswa
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground">{getLearnerName()}</h1>
          <p className="text-muted-foreground font-medium mt-1 flex flex-wrap items-center gap-2">
            <BookOpen className="w-4 h-4" /> {getProgramName()} 
            <span className="mx-1">•</span>
            <span className={`px-2 py-0.5 text-xs font-bold rounded-md border ${
              enrollment.learning_mode === 'ONLINE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-rose-50 text-rose-600 border-rose-200'
            }`}>
              {enrollment.learning_mode}
            </span>
            <span className={`px-2 py-0.5 text-xs font-bold rounded-md border ${
              enrollment.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
              enrollment.status === 'PENDING' ? 'bg-amber-50 text-amber-600 border-amber-200' :
              'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {enrollment.status === 'ACTIVE' ? 'Aktif' : enrollment.status === 'PENDING' ? 'Pending' : 'Batal'}
            </span>
            {groupObj?.name ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-md bg-violet-50 text-violet-700 border border-violet-200">
                <UsersRound className="w-3.5 h-3.5" /> {groupObj.name}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-bold rounded-md bg-slate-100 text-slate-500 border border-slate-200">
                Individual
              </span>
            )}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsEditingStudent(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm text-sm"
          >
            <Pencil className="w-4 h-4" /> Edit Data Siswa
          </button>

          <button
            onClick={handleDeleteStudent}
            disabled={actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-600 font-bold rounded-xl hover:bg-rose-100 transition-colors shadow-sm text-sm disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" /> Hapus
          </button>

          {/* Account Management */}
          {enrollment.learners && !Array.isArray(enrollment.learners) && (
            !enrollment.learners.profile_id ? (
              <button 
                onClick={() => setIsCreatingAccount(true)}
                className="px-5 py-2.5 bg-foreground text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-sm text-sm"
              >
                Buatkan Akun Login
              </button>
            ) : (
              <div className="flex flex-col items-end gap-1">
                <div className="bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <div className="text-right">
                    <p className="text-[11px] font-bold text-emerald-700">Akun Wali Aktif</p>
                    <p className="text-xs font-medium text-emerald-600">{parentAccount ? parentAccount.email : 'Memuat email...'}</p>
                  </div>
                </div>
                <button 
                  onClick={handleResetPassword}
                  disabled={actionLoading}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 underline underline-offset-2 disabled:opacity-50"
                >
                  Reset Password (Bila Lupa)
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Edit Student Modal */}
      {isEditingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">Edit Data Siswa</h2>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">Perbarui nama, materi, alamat, atau status siswa.</p>
              </div>
              <button
                onClick={() => setIsEditingStudent(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateStudent} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Nama Siswa *</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Program / Materi *</label>
                  <select
                    required
                    value={editForm.program_id}
                    onChange={(e) => setEditForm({ ...editForm, program_id: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    {programs.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Metode Belajar *</label>
                  <select
                    value={editForm.learning_mode}
                    onChange={(e) => setEditForm({ ...editForm, learning_mode: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="OFFLINE">OFFLINE (Tatap Muka)</option>
                    <option value="ONLINE">ONLINE (Zoom)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Kategori Peserta</label>
                  <select
                    value={editForm.relationship}
                    onChange={(e) => setEditForm({ ...editForm, relationship: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="CHILD">Anak</option>
                    <option value="SELF">Dewasa / Diri Sendiri</option>
                    <option value="OTHER">Keluarga / Grup</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="PENDING">Pending</option>
                    <option value="CANCELLED">Batal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Kemampuan / Catatan Materi</label>
                <input
                  type="text"
                  value={editForm.current_ability}
                  onChange={(e) => setEditForm({ ...editForm, current_ability: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                  placeholder="Contoh: Iqro / Al-Qur'an / Al-Qur'an dan Iqro"
                />
              </div>

              {editForm.learning_mode === "OFFLINE" && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Alamat Lengkap Lokasi Belajar</label>
                    <textarea
                      rows={2}
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Link Google Maps (Opsional)</label>
                    <input
                      type="url"
                      value={editForm.address_gmaps_link}
                      onChange={(e) => setEditForm({ ...editForm, address_gmaps_link: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                      placeholder="https://maps.app.goo.gl/..."
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditingStudent(false)}
                  disabled={editLoading}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {editLoading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Creation Modal */}
      {isCreatingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <h2 className="text-2xl font-extrabold text-foreground mb-2">Buat Akun Login</h2>
            <p className="text-muted-foreground font-medium mb-6">Akun ini digunakan orang tua untuk memantau jurnal dan jadwal kelas.</p>

            {accountError && (
              <div className="mb-6 p-4 bg-rose-50 text-rose-600 rounded-xl text-sm font-bold border border-rose-200">
                {accountError}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Nama Pemilik Akun (Wali Murid)</label>
                <input 
                  type="text" 
                  name="full_name"
                  required
                  defaultValue={`Wali dari ${getLearnerName()}`}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Contoh: Budi Santoso"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Email</label>
                <input 
                  type="email" 
                  name="email"
                  required
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Contoh: wali@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Password Login</label>
                <input 
                  type="text" 
                  name="password"
                  required
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Minimal 6 karakter"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">No. WhatsApp</label>
                <input 
                  type="tel" 
                  name="phone"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                  placeholder="Opsional"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsCreatingAccount(false)}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? "Menyimpan..." : "Buat Akun & Kaitkan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credentials Success Modal */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-extrabold text-foreground mb-2">Akun Berhasil Dibuat!</h2>
            <p className="text-muted-foreground font-medium mb-6 text-sm">
              Silakan *screenshot* layar ini atau *copy* detail akun di bawah untuk dikirimkan kepada orang tua murid.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 mb-6 text-left space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Portal Login</p>
                <p className="font-bold text-slate-700 font-mono text-sm">chal-quranic.vercel.app/login</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Email Akses</p>
                <p className="font-bold text-primary font-mono text-sm break-all">{createdCredentials.email}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase">Password Sementara</p>
                <p className="font-bold text-primary font-mono text-sm">{createdCredentials.password}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={copyCredentials}
                className="w-full flex items-center justify-center gap-2 py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-colors shadow-sm"
              >
                <Copy className="w-4 h-4" /> Copy Format Pesan WhatsApp
              </button>
              <button 
                onClick={() => setCreatedCredentials(null)}
                className="w-full py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
              >
                Tutup Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Group Membership Modal */}
      {isManagingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">Pengaturan Kelompok Belajar</h2>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">
                  Atur status belajar bersama untuk {getLearnerName()}.
                </p>
              </div>
              <button
                onClick={() => setIsManagingGroup(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroupMembership} className="space-y-4">
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setGroupMode("EXISTING")}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    groupMode === "EXISTING" ? "bg-white text-violet-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Pilih Kelompok
                </button>
                <button
                  type="button"
                  onClick={() => setGroupMode("NEW")}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    groupMode === "NEW" ? "bg-white text-violet-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  + Buat Baru
                </button>
                <button
                  type="button"
                  onClick={() => setGroupMode("NONE")}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    groupMode === "NONE" ? "bg-white text-rose-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Individual
                </button>
              </div>

              {groupMode === "EXISTING" && (
                <div>
                  <label className="block text-sm font-bold text-foreground mb-1.5">Pilih Kelompok Belajar</label>
                  {classGroups.length > 0 ? (
                    <select
                      value={selectedClassGroupId}
                      onChange={(e) => setSelectedClassGroupId(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white font-medium"
                    >
                      <option value="">-- Pilih Kelompok --</option>
                      {classGroups.map(cg => (
                        <option key={cg.id} value={cg.id}>
                          {cg.name} ({cg.learning_mode}{cg.address ? ` - ${cg.address}` : ""})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-xs font-medium text-amber-800">
                      Belum ada kelompok belajar yang dibuat. Silakan pilih tab <strong>+ Buat Baru</strong> di atas.
                    </div>
                  )}
                </div>
              )}

              {groupMode === "NEW" && (
                <div className="space-y-3 p-4 bg-violet-50/50 border border-violet-100 rounded-xl">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nama Kelompok Baru *</label>
                    <input
                      type="text"
                      required
                      value={newGroupForm.name}
                      onChange={(e) => setNewGroupForm({ ...newGroupForm, name: e.target.value })}
                      placeholder="Contoh: Kelompok Sungai Sahang (Zahra, Khansa, Hana)"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Metode Kunjungan Kelompok</label>
                    <select
                      value={newGroupForm.learning_mode}
                      onChange={(e) => setNewGroupForm({ ...newGroupForm, learning_mode: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                    >
                      <option value="OFFLINE">OFFLINE (Tatap Muka)</option>
                      <option value="ONLINE">ONLINE (Zoom)</option>
                    </select>
                  </div>
                  {newGroupForm.learning_mode === "OFFLINE" && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Utama Kunjungan Kelompok</label>
                        <textarea
                          rows={2}
                          value={newGroupForm.address}
                          onChange={(e) => setNewGroupForm({ ...newGroupForm, address: e.target.value })}
                          placeholder="Alamat rumah / lokasi belajar bersama..."
                          className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Link Google Maps Kelompok (Opsional)</label>
                        <input
                          type="url"
                          value={newGroupForm.address_gmaps_link}
                          onChange={(e) => setNewGroupForm({ ...newGroupForm, address_gmaps_link: e.target.value })}
                          placeholder="https://maps.app.goo.gl/..."
                          className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {groupMode === "NONE" && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                  Siswa akan diatur sebagai <strong>Siswa Individual</strong>. Jika sebelumnya memiliki jadwal bersama kelompok, penanda jadwal kelompoknya akan dilepas namun data siswa dan riwayat belajar tetap utuh.
                </div>
              )}

              {groupMode !== "NONE" && submissionSiblings.length > 0 && (
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                  <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Referensi Pendaftaran Bersama (Opsional)
                  </p>
                  <p className="text-xs text-amber-800">
                    Siswa berikut didaftarkan bersamaan oleh orang tua/wali yang sama. Centang jika ingin langsung memasukkan mereka ke kelompok ini:
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {submissionSiblings.map(sib => (
                      <label key={sib.enrollment_id} className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeSubmissionSiblings.includes(sib.enrollment_id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setIncludeSubmissionSiblings([...includeSubmissionSiblings, sib.enrollment_id]);
                            } else {
                              setIncludeSubmissionSiblings(includeSubmissionSiblings.filter(id => id !== sib.enrollment_id));
                            }
                          }}
                          className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                        />
                        <span>{sib.learner_name} ({sib.program_name})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsManagingGroup(false)}
                  disabled={groupActionLoading}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={groupActionLoading}
                  className="flex-1 py-3 bg-violet-600 text-white font-bold rounded-xl hover:bg-violet-700 transition-colors disabled:opacity-50"
                >
                  {groupActionLoading ? "Menyimpan..." : "Simpan Pengaturan Kelompok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Kolom Kiri: Kelompok, Guru & Info */}
        <div className="space-y-6">
          {/* Card Kelompok Belajar */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-3">
                <UsersRound className="w-6 h-6 text-violet-600" /> Kelompok Belajar
              </h2>
              <Link
                href="/admin/groups"
                className="text-xs font-bold text-violet-600 hover:underline"
              >
                Kelola Semua Kelompok &rarr;
              </Link>
            </div>

            {groupObj?.name ? (
              <div className="bg-violet-50/70 border border-violet-100 rounded-xl p-5 mb-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-violet-600 uppercase tracking-wider">Tergabung Dalam Kelompok</p>
                    <p className="text-lg font-extrabold text-violet-950 mt-0.5">{groupObj.name}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-white text-violet-700 border border-violet-200 rounded-lg text-xs font-bold">
                    {groupMembers.length + 1} Siswa
                  </span>
                </div>

                {groupMembers.length > 0 ? (
                  <div className="mt-4 pt-3 border-t border-violet-200/60">
                    <p className="text-xs font-bold text-violet-800 mb-2">Teman Satu Kelompok:</p>
                    <div className="space-y-1.5">
                      {groupMembers.map(member => {
                        const mName = Array.isArray(member.learners) ? member.learners[0]?.full_name : member.learners?.full_name;
                        const pName = Array.isArray(member.programs) ? member.programs[0]?.name : member.programs?.name;
                        return (
                          <Link
                            key={member.id}
                            href={`/admin/students/${member.id}`}
                            className="flex items-center justify-between p-2 rounded-lg bg-white/80 hover:bg-white border border-violet-100 text-xs transition-colors"
                          >
                            <span className="font-bold text-slate-800 hover:text-violet-700">{mName || "Siswa"}</span>
                            <span className="font-semibold text-slate-500">{pName || "-"}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-violet-700 mt-2">
                    Saat ini baru {getLearnerName()} yang terdaftar di kelompok ini.
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 mb-5">
                <p className="font-bold text-slate-700 text-sm">Siswa Individual</p>
                <p className="text-xs text-slate-500 mt-1">
                  Siswa ini belum dimasukkan ke kelompok belajar mana pun.
                </p>
              </div>
            )}

            {submissionSiblings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 mb-5">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  Referensi Pendaftaran Keluarga (`submission_group_id`)
                </p>
                <p className="text-xs text-amber-800 mt-1">
                  Didaftarkan bersamaan dengan:{" "}
                  {submissionSiblings.map((s, idx) => (
                    <span key={s.enrollment_id}>
                      <Link href={`/admin/students/${s.enrollment_id}`} className="font-bold underline hover:text-amber-950">
                        {s.learner_name}
                      </Link>
                      {idx < submissionSiblings.length - 1 ? ", " : ""}
                    </span>
                  ))}
                  . Admin dapat mengelompokkan mereka bila belajar dalam satu kunjungan.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={openManageGroupModal}
              className="w-full py-2.5 bg-violet-600 text-white font-bold rounded-xl hover:bg-violet-700 transition-colors shadow-sm text-sm"
            >
              {groupObj?.name ? "Ubah / Keluarkan dari Kelompok" : "Masukkan ke Kelompok Belajar"}
            </button>
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-3">
              <UserCheck className="w-6 h-6 text-emerald-500" /> Penugasan Guru
            </h2>
            
            {activeAssignment ? (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-5 mb-6">
                <div className="flex items-center gap-3 mb-1">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                  <p className="text-sm font-bold text-emerald-700 uppercase tracking-wider">Guru Aktif</p>
                </div>
                <p className="text-xl font-extrabold text-emerald-900 mt-2">{activeTeacherName}</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 mb-6">
                <p className="font-bold text-amber-800">Belum ada guru yang ditugaskan</p>
                <p className="text-sm text-amber-700 mt-1">Siswa ini belum bisa memulai kelas.</p>
              </div>
            )}

            {!isAssigning ? (
              <button 
                onClick={() => {
                  setApplyTeacherToGroup(true);
                  setIsAssigning(true);
                }}
                className="w-full py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-colors shadow-sm"
              >
                {activeAssignment ? 'Ganti Guru Pengajar' : 'Tugaskan Guru Sekarang'}
              </button>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                <h3 className="font-bold text-slate-700 mb-3">Pilih Ustadz/Ustadzah:</h3>
                <select 
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-lg mb-4 bg-white font-medium focus:ring-primary focus:border-primary"
                >
                  <option value="">-- Pilih Guru --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.full_name}</option>
                  ))}
                </select>

                {enrollment.class_group_id && groupMembers.length > 0 && (
                  <label className="flex items-start gap-2.5 p-3 mb-4 bg-violet-50 border border-violet-200 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyTeacherToGroup}
                      onChange={(e) => setApplyTeacherToGroup(e.target.checked)}
                      className="mt-0.5 rounded border-violet-300 text-violet-600 focus:ring-violet-500"
                    />
                    <span className="text-xs font-bold text-violet-900 leading-relaxed">
                      Terapkan penugasan guru ini ke seluruh anggota {groupObj?.name || "kelompok"} ({groupMembers.length + 1} siswa)
                    </span>
                  </label>
                )}

                <div className="flex gap-3">
                  <button 
                    onClick={handleAssignTeacher}
                    disabled={!selectedTeacherId || actionLoading}
                    className="flex-1 py-2 bg-primary text-white font-bold rounded-lg hover:bg-rose-600 transition-colors disabled:opacity-50"
                  >
                    Simpan
                  </button>
                  <button 
                    onClick={() => setIsAssigning(false)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition-colors"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Informasi Operasional</h2>
              <button
                onClick={() => setIsEditingStudent(true)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Pencil className="w-3.5 h-3.5" /> Ubah
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Kemampuan / Catatan Materi</p>
                <p className="font-bold text-slate-700">{enrollment.current_ability || '-'}</p>
              </div>
              {enrollment.learning_mode === 'OFFLINE' && (
                <>
                  {groupObj?.address && (
                    <div>
                      <p className="text-xs font-bold text-violet-600 mb-1 uppercase tracking-wider">Lokasi Utama Kunjungan Kelompok</p>
                      <div className="font-medium text-violet-950 bg-violet-50/70 border border-violet-100 p-3 rounded-lg flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-bold">{groupObj.address}</p>
                          {groupObj.address_gmaps_link && (
                            <a
                              href={groupObj.address_gmaps_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-violet-700 text-xs font-bold hover:underline mt-1 inline-block"
                            >
                              Buka Lokasi Kelompok di Maps &rarr;
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">
                      {groupObj?.address ? 'Alamat Individual Siswa (Cadangan)' : 'Alamat Mengajar'}
                    </p>
                    <div className="font-medium text-slate-600 bg-slate-50 p-3 rounded-lg flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <p>{enrollment.address || 'Belum diisi'}</p>
                        {enrollment.address_gmaps_link && (
                          <a
                            href={enrollment.address_gmaps_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-xs font-bold hover:underline mt-1 inline-block"
                          >
                            Buka di Google Maps &rarr;
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Jadwal */}
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-8 h-fit">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-3">
              <Calendar className="w-6 h-6 text-blue-500" /> Jadwal Rutin
            </h2>
            {!isAddingSchedule && (
              <button 
                onClick={() => {
                  setEditingScheduleId(null);
                  setEditingScheduleGroupId(null);
                  setApplyScheduleToGroup(Boolean(enrollment.class_group_id && groupMembers.length > 0));
                  setSelectedGroupMemberIdsForSchedule(groupMembers.map(m => m.id));
                  setScheduleForm({ day_of_week: 'MONDAY', start_time: '16:00', end_time: '17:00' });
                  setIsAddingSchedule(true);
                }}
                className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" 
                title="Tambah Jadwal"
              >
                <Plus className="w-5 h-5" />
              </button>
            )}
          </div>

          {isAddingSchedule && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6">
              <h3 className="font-bold text-slate-700 mb-3 text-sm">
                {editingScheduleId ? 'Edit Jadwal Belajar:' : 'Tambah Jadwal Baru:'}
              </h3>
              <div className="grid grid-cols-1 gap-3 mb-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Hari</label>
                  <select 
                    value={scheduleForm.day_of_week}
                    onChange={(e) => setScheduleForm({...scheduleForm, day_of_week: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-medium focus:ring-primary focus:border-primary"
                  >
                    <option value="MONDAY">Senin</option>
                    <option value="TUESDAY">Selasa</option>
                    <option value="WEDNESDAY">Rabu</option>
                    <option value="THURSDAY">Kamis</option>
                    <option value="FRIDAY">Jumat</option>
                    <option value="SATURDAY">Sabtu</option>
                    <option value="SUNDAY">Minggu (Ahad)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Mulai</label>
                    <input 
                      type="time" 
                      value={scheduleForm.start_time}
                      onChange={(e) => setScheduleForm({...scheduleForm, start_time: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-primary focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Selesai</label>
                    <input 
                      type="time" 
                      value={scheduleForm.end_time}
                      onChange={(e) => setScheduleForm({...scheduleForm, end_time: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-primary focus:border-primary"
                    />
                  </div>
                </div>

                {/* Group Schedule Options */}
                {!editingScheduleId && enrollment.class_group_id && groupMembers.length > 0 && (
                  <div className="mt-2 p-3 bg-white border border-blue-200 rounded-lg space-y-2">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyScheduleToGroup}
                        onChange={(e) => setApplyScheduleToGroup(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs font-bold text-slate-700">
                        Jadikan jadwal kunjungan bersama untuk kelompok {groupObj?.name}
                      </span>
                    </label>

                    {applyScheduleToGroup && (
                      <div className="pl-6 space-y-1.5 pt-1 border-t border-slate-100">
                        <p className="text-[11px] font-bold text-slate-500">Pilih anggota kelompok yang ikut di jam kunjungan ini:</p>
                        {groupMembers.map(m => {
                          const mName = Array.isArray(m.learners) ? m.learners[0]?.full_name : m.learners?.full_name;
                          const pName = Array.isArray(m.programs) ? m.programs[0]?.name : m.programs?.name;
                          return (
                            <label key={m.id} className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedGroupMemberIdsForSchedule.includes(m.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedGroupMemberIdsForSchedule([...selectedGroupMemberIdsForSchedule, m.id]);
                                  } else {
                                    setSelectedGroupMemberIdsForSchedule(selectedGroupMemberIdsForSchedule.filter(id => id !== m.id));
                                  }
                                }}
                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span>{mName} ({pName})</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {editingScheduleId && editingScheduleGroupId && (
                  <div className="mt-2 p-3 bg-white border border-blue-200 rounded-lg">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyScheduleToGroup}
                        onChange={(e) => setApplyScheduleToGroup(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs font-bold text-slate-700">
                        Perbarui hari & jam untuk seluruh anggota kelompok pada jadwal kunjungan ini (Uncheck bila hanya mengubah siswa ini secara terpisah)
                      </span>
                    </label>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={handleSaveSchedule}
                  disabled={scheduleLoading || !scheduleForm.start_time || !scheduleForm.end_time}
                  className="flex-1 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {editingScheduleId ? 'Perbarui Jadwal' : 'Simpan Jadwal'}
                </button>
                <button 
                  onClick={() => {
                    setIsAddingSchedule(false);
                    setEditingScheduleId(null);
                    setEditingScheduleGroupId(null);
                  }}
                  disabled={scheduleLoading}
                  className="px-3 py-2 bg-slate-200 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-300 transition-colors"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {schedules.length > 0 ? (
            <div className="space-y-3">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {schedules.map((sch: Record<string, any>) => {
                const dayOfWeek = String(sch.day_of_week);
                const dayName = dayOfWeek === 'MONDAY' ? 'Senin' :
                               dayOfWeek === 'TUESDAY' ? 'Selasa' :
                               dayOfWeek === 'WEDNESDAY' ? 'Rabu' :
                               dayOfWeek === 'THURSDAY' ? 'Kamis' :
                               dayOfWeek === 'FRIDAY' ? 'Jumat' :
                               dayOfWeek === 'SATURDAY' ? 'Sabtu' : 'Minggu';
                
                return (
                  <div key={sch.id} className="group flex items-center justify-between p-4 border border-slate-100 bg-slate-50 rounded-xl hover:border-slate-200 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-lg shadow-sm flex flex-col items-center justify-center border border-slate-100 text-blue-600">
                        <span className="text-[10px] font-bold uppercase">{dayName.substring(0,3)}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-extrabold text-slate-800">{dayName}</p>
                          {sch.schedule_group_id && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-md bg-violet-100 text-violet-700 border border-violet-200">
                              <UsersRound className="w-3 h-3" /> Jadwal Kelompok
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatTime(String(sch.start_time))} - {formatTime(String(sch.end_time))}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all">
                      <button
                        onClick={() => startEditSchedule({
                          id: String(sch.id),
                          schedule_group_id: sch.schedule_group_id ? String(sch.schedule_group_id) : null,
                          day_of_week: String(sch.day_of_week),
                          start_time: String(sch.start_time),
                          end_time: String(sch.end_time)
                        })}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Jadwal"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteSchedule({
                          id: String(sch.id),
                          schedule_group_id: sch.schedule_group_id ? String(sch.schedule_group_id) : null
                        })}
                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Hapus Jadwal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            !isAddingSchedule && (
              <div className="text-center p-8 bg-slate-50 border border-slate-100 border-dashed rounded-2xl">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-600">Belum Ada Jadwal</p>
                <p className="text-sm text-slate-400 mt-1 mb-4">Tambahkan jadwal belajar rutin agar guru dapat membuat Sesi Mengajar.</p>
                <button 
                  onClick={() => {
                    setEditingScheduleId(null);
                    setEditingScheduleGroupId(null);
                    setApplyScheduleToGroup(Boolean(enrollment.class_group_id && groupMembers.length > 0));
                    setSelectedGroupMemberIdsForSchedule(groupMembers.map(m => m.id));
                    setIsAddingSchedule(true);
                  }}
                  className="px-4 py-2 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition-colors shadow-sm"
                >
                  Buat Jadwal Pertama
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
