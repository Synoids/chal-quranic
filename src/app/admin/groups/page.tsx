"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import {
  UsersRound,
  Plus,
  Search,
  MapPin,
  Pencil,
  Trash2,
  UserPlus,
  UserMinus,
  ArrowRightLeft,
  BookOpen,
  X,
  ExternalLink
} from "lucide-react";

type GroupEnrollment = {
  id: string;
  status: string;
  learning_mode: string;
  class_group_id: string | null;
  learners: { id: string; full_name: string } | null;
  programs: { id: string; name: string } | null;
};

type ClassGroup = {
  id: string;
  name: string;
  learning_mode: string;
  address: string | null;
  address_gmaps_link: string | null;
  notes: string | null;
  created_at: string;
};

export default function AdminGroupsPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState<ClassGroup[]>([]);
  const [enrollments, setEnrollments] = useState<GroupEnrollment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Create / Edit Group Modal
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ClassGroup | null>(null);
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupForm, setGroupForm] = useState({
    name: "",
    learning_mode: "OFFLINE",
    address: "",
    address_gmaps_link: "",
    notes: ""
  });

  // Add / Move Member Modal
  const [managingGroupId, setManagingGroupId] = useState<string | null>(null);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState("");
  const [movingEnrollment, setMovingEnrollment] = useState<GroupEnrollment | null>(null);
  const [targetMoveGroupId, setTargetMoveGroupId] = useState("");
  const [memberActionLoading, setMemberActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [groupsRes, enrollsRes] = await Promise.all([
      supabase
        .from("class_groups")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("enrollments")
        .select(`
          id,
          status,
          learning_mode,
          class_group_id,
          learners ( id, full_name ),
          programs ( id, name )
        `)
        .eq("status", "ACTIVE")
        .order("created_at", { ascending: false })
    ]);

    if (groupsRes.data) {
      setGroups(groupsRes.data as ClassGroup[]);
    } else if (groupsRes.error) {
      console.error("Error fetching class_groups:", groupsRes.error);
    }

    if (enrollsRes.data) {
      setEnrollments(enrollsRes.data as unknown as GroupEnrollment[]);
    } else if (enrollsRes.error) {
      console.error("Error fetching enrollments:", enrollsRes.error);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  const getLearnerName = (e: GroupEnrollment) => {
    return Array.isArray(e.learners) ? e.learners[0]?.full_name : e.learners?.full_name;
  };

  const getProgramName = (e: GroupEnrollment) => {
    return Array.isArray(e.programs) ? e.programs[0]?.name : e.programs?.name;
  };

  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupForm({
      name: "",
      learning_mode: "OFFLINE",
      address: "",
      address_gmaps_link: "",
      notes: ""
    });
    setIsGroupModalOpen(true);
  };

  const openEditGroupModal = (group: ClassGroup) => {
    setEditingGroup(group);
    setGroupForm({
      name: group.name,
      learning_mode: group.learning_mode || "OFFLINE",
      address: group.address || "",
      address_gmaps_link: group.address_gmaps_link || "",
      notes: group.notes || ""
    });
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupForm.name.trim()) {
      alert("Nama kelompok wajib diisi.");
      return;
    }

    setGroupLoading(true);
    try {
      const payload = {
        name: groupForm.name.trim(),
        learning_mode: groupForm.learning_mode,
        address: groupForm.learning_mode === "OFFLINE" ? (groupForm.address.trim() || null) : null,
        address_gmaps_link: groupForm.learning_mode === "OFFLINE" ? (groupForm.address_gmaps_link.trim() || null) : null,
        notes: groupForm.notes.trim() || null,
        updated_at: new Date().toISOString()
      };

      if (editingGroup) {
        const { error } = await supabase
          .from("class_groups")
          .update(payload)
          .eq("id", editingGroup.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("class_groups")
          .insert(payload);
        if (error) throw error;
      }

      setIsGroupModalOpen(false);
      setEditingGroup(null);
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menyimpan kelompok: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setGroupLoading(false);
    }
  };

  const handleDeleteGroup = async (group: ClassGroup) => {
    const memberCount = enrollments.filter(e => e.class_group_id === group.id).length;
    const msg = memberCount > 0
      ? `Hapus kelompok "${group.name}"? ${memberCount} siswa di dalamnya tidak akan terhapus, tetapi akan kembali berstatus Individual.`
      : `Hapus kelompok "${group.name}"?`;

    if (!window.confirm(msg)) return;

    try {
      const { error } = await supabase
        .from("class_groups")
        .delete()
        .eq("id", group.id);
      if (error) throw error;
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menghapus kelompok: " + ((err as Error)?.message || "Unknown error"));
    }
  };

  const handleAddMemberToGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingGroupId || !selectedEnrollmentId) return;

    setMemberActionLoading(true);
    try {
      const { error } = await supabase
        .from("enrollments")
        .update({
          class_group_id: managingGroupId,
          updated_at: new Date().toISOString()
        })
        .eq("id", selectedEnrollmentId);

      if (error) throw error;
      setSelectedEnrollmentId("");
      setManagingGroupId(null);
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal menambahkan siswa ke kelompok: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setMemberActionLoading(false);
    }
  };

  const handleRemoveMemberFromGroup = async (enrollment: GroupEnrollment) => {
    const learnerName = getLearnerName(enrollment) || "Siswa";
    if (!window.confirm(`Keluarkan "${learnerName}" dari kelompok ini agar menjadi siswa Individual?`)) return;

    try {
      // Unlink schedule_group_id for this student's schedules so their schedule is no longer treated as part of the group visit
      await supabase
        .from("schedules")
        .update({ schedule_group_id: null })
        .eq("enrollment_id", enrollment.id);

      const { error } = await supabase
        .from("enrollments")
        .update({
          class_group_id: null,
          updated_at: new Date().toISOString()
        })
        .eq("id", enrollment.id);

      if (error) throw error;
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal mengeluarkan siswa dari kelompok: " + ((err as Error)?.message || "Unknown error"));
    }
  };

  const handleMoveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingEnrollment) return;

    setMemberActionLoading(true);
    try {
      // Unlink old schedule_group_id when moving groups
      await supabase
        .from("schedules")
        .update({ schedule_group_id: null })
        .eq("enrollment_id", movingEnrollment.id);

      const newGroupId = targetMoveGroupId === "INDIVIDUAL" ? null : targetMoveGroupId;
      const { error } = await supabase
        .from("enrollments")
        .update({
          class_group_id: newGroupId,
          updated_at: new Date().toISOString()
        })
        .eq("id", movingEnrollment.id);

      if (error) throw error;
      setMovingEnrollment(null);
      setTargetMoveGroupId("");
      fetchData();
    } catch (err: unknown) {
      console.error(err);
      alert("Gagal memindahkan siswa: " + ((err as Error)?.message || "Unknown error"));
    } finally {
      setMemberActionLoading(false);
    }
  };

  const filteredGroups = groups.filter(g => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const groupMembers = enrollments.filter(e => e.class_group_id === g.id);
    const memberMatch = groupMembers.some(m => getLearnerName(m)?.toLowerCase().includes(q));
    return (
      g.name.toLowerCase().includes(q) ||
      (g.address && g.address.toLowerCase().includes(q)) ||
      memberMatch
    );
  });

  const ungroupedEnrollments = enrollments.filter(e => !e.class_group_id);

  return (
    <div className="max-w-6xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Kelompok Belajar</h1>
          <p className="text-muted-foreground font-medium mt-1">
            Kelola kelompok kunjungan belajar bersama tanpa menggabungkan data akademik masing-masing siswa.
          </p>
        </div>
        <button
          onClick={openCreateGroupModal}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" /> Buat Kelompok Baru
        </button>
      </div>

      {/* Create / Edit Group Modal */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">
                  {editingGroup ? "Edit Kelompok Belajar" : "Buat Kelompok Belajar"}
                </h2>
                <p className="text-sm text-muted-foreground font-medium mt-0.5">
                  Tentukan nama dan lokasi kunjungan bersama untuk kelompok ini.
                </p>
              </div>
              <button
                onClick={() => setIsGroupModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Nama Kelompok *</label>
                <input
                  type="text"
                  required
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                  placeholder="Contoh: Kelompok Ahad Sungai Sahang / Keluarga Zubair & Zikra"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Metode Belajar Kelompok *</label>
                <select
                  value={groupForm.learning_mode}
                  onChange={(e) => setGroupForm({ ...groupForm, learning_mode: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                >
                  <option value="OFFLINE">OFFLINE (Kunjungan Tatap Muka)</option>
                  <option value="ONLINE">ONLINE (Zoom Bersama)</option>
                </select>
              </div>

              {groupForm.learning_mode === "OFFLINE" && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Alamat Kunjungan Kelompok</label>
                    <textarea
                      rows={2}
                      value={groupForm.address}
                      onChange={(e) => setGroupForm({ ...groupForm, address: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                      placeholder="Contoh: Demang Lebar Daun, Jalan Sungai Sahang"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Alamat ini menjadi lokasi utama kunjungan bersama tanpa menghapus alamat masing-masing siswa.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-foreground mb-1.5">Tautan Google Maps (Opsional)</label>
                    <input
                      type="url"
                      value={groupForm.address_gmaps_link}
                      onChange={(e) => setGroupForm({ ...groupForm, address_gmaps_link: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                      placeholder="https://maps.app.goo.gl/..."
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-bold text-foreground mb-1.5">Catatan Kelompok (Opsional)</label>
                <input
                  type="text"
                  value={groupForm.notes}
                  onChange={(e) => setGroupForm({ ...groupForm, notes: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm"
                  placeholder="Catatan tambahan untuk kelompok ini"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  disabled={groupLoading}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={groupLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {groupLoading ? "Menyimpan..." : editingGroup ? "Simpan Perubahan" : "Buat Kelompok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Student to Group Modal */}
      {managingGroupId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-foreground">Tambah Siswa ke Kelompok</h2>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  Pilih program belajar siswa (enrollment) yang akan dimasukkan ke kelompok ini.
                </p>
              </div>
              <button
                onClick={() => {
                  setManagingGroupId(null);
                  setSelectedEnrollmentId("");
                }}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMemberToGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Pilih Siswa & Program *</label>
                <select
                  required
                  value={selectedEnrollmentId}
                  onChange={(e) => setSelectedEnrollmentId(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                >
                  <option value="">-- Pilih Siswa --</option>
                  {enrollments
                    .filter(e => e.class_group_id !== managingGroupId)
                    .map(e => {
                      const currentGroup = groups.find(g => g.id === e.class_group_id);
                      return (
                        <option key={e.id} value={e.id}>
                          {getLearnerName(e)} — {getProgramName(e)} ({e.learning_mode})
                          {currentGroup ? ` [Saat ini di: ${currentGroup.name}]` : " [Individual]"}
                        </option>
                      );
                    })}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setManagingGroupId(null);
                    setSelectedEnrollmentId("");
                  }}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!selectedEnrollmentId || memberActionLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {memberActionLoading ? "Menambahkan..." : "Tambahkan ke Kelompok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move Student Modal */}
      {movingEnrollment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-foreground">Pindahkan Kelompok Siswa</h2>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  {getLearnerName(movingEnrollment)} ({getProgramName(movingEnrollment)})
                </p>
              </div>
              <button
                onClick={() => {
                  setMovingEnrollment(null);
                  setTargetMoveGroupId("");
                }}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMoveMember} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-foreground mb-2">Pilih Kelompok Tujuan *</label>
                <select
                  required
                  value={targetMoveGroupId}
                  onChange={(e) => setTargetMoveGroupId(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary text-sm bg-white"
                >
                  <option value="">-- Pilih Tujuan --</option>
                  <option value="INDIVIDUAL">Jadikan Siswa Individual (Tanpa Kelompok)</option>
                  {groups
                    .filter(g => g.id !== movingEnrollment.class_group_id)
                    .map(g => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.learning_mode})
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMovingEnrollment(null);
                    setTargetMoveGroupId("");
                  }}
                  className="px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors w-1/3"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!targetMoveGroupId || memberActionLoading}
                  className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50"
                >
                  {memberActionLoading ? "Memindahkan..." : "Simpan Pemindahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search & Summary Bar */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama kelompok, alamat, atau nama anggota..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-primary focus:border-primary transition-colors"
            />
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
            <span className="px-3 py-1.5 bg-cyan-50 text-cyan-700 rounded-xl border border-cyan-100">
              {groups.length} Kelompok Belajar
            </span>
            <span className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl">
              {ungroupedEnrollments.length} Siswa Individual
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-500 font-medium flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            Memuat data kelompok belajar...
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="p-16 text-center border border-dashed border-slate-200 rounded-3xl bg-slate-50">
            <UsersRound className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700 mb-1">Belum Ada Kelompok Belajar</h3>
            <p className="text-slate-500 font-medium text-sm mb-6 max-w-md mx-auto">
              Buat kelompok belajar untuk menggabungkan beberapa siswa yang belajar bersama dalam satu kunjungan (misalnya kakak-beradik di rumah yang sama).
            </p>
            <button
              onClick={openCreateGroupModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-rose-600 transition-colors text-sm shadow-sm"
            >
              <Plus className="w-4 h-4" /> Buat Kelompok Pertama
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {filteredGroups.map(group => {
              const members = enrollments.filter(e => e.class_group_id === group.id);

              return (
                <div
                  key={group.id}
                  className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    {/* Group Header */}
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-md border uppercase tracking-wider ${
                            group.learning_mode === "ONLINE"
                              ? "bg-blue-50 text-blue-600 border-blue-200"
                              : "bg-rose-50 text-rose-600 border-rose-200"
                          }`}>
                            {group.learning_mode}
                          </span>
                          <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200">
                            {members.length} Siswa
                          </span>
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-800">{group.name}</h2>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditGroupModal(group)}
                          className="p-2 text-slate-400 hover:text-primary hover:bg-rose-50 rounded-xl transition-colors"
                          title="Edit Kelompok"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGroup(group)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                          title="Hapus Kelompok"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Group Location */}
                    {group.learning_mode === "OFFLINE" && (
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3.5 mb-5 flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mb-0.5">
                            Lokasi Kunjungan Bersama
                          </p>
                          <p className="font-medium text-slate-700">
                            {group.address || "Alamat kelompok belum diatur"}
                          </p>
                          {group.address_gmaps_link && (
                            <a
                              href={group.address_gmaps_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary font-bold hover:underline mt-1"
                            >
                              Buka di Google Maps <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {group.notes && (
                      <p className="text-xs text-slate-500 italic mb-4 bg-amber-50/60 border border-amber-100 px-3 py-2 rounded-xl">
                        Catatan: {group.notes}
                      </p>
                    )}

                    {/* Member List */}
                    <div className="mb-5">
                      <div className="flex items-center justify-between mb-2.5">
                        <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                          Anggota Kelompok ({members.length})
                        </p>
                      </div>

                      {members.length === 0 ? (
                        <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          Belum ada siswa di kelompok ini.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {members.map(member => (
                            <div
                              key={member.id}
                              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors"
                            >
                              <div className="min-w-0">
                                <Link
                                  href={`/admin/students/${member.id}`}
                                  className="font-bold text-sm text-slate-800 hover:text-primary transition-colors block truncate"
                                >
                                  {getLearnerName(member)}
                                </Link>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                                  <BookOpen className="w-3 h-3 text-primary shrink-0" />
                                  {getProgramName(member)}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setMovingEnrollment(member);
                                    setTargetMoveGroupId("");
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                                  title="Pindahkan ke Kelompok Lain"
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleRemoveMemberFromGroup(member)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Keluarkan dari Kelompok"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Action */}
                  <button
                    onClick={() => {
                      setManagingGroupId(group.id);
                      setSelectedEnrollmentId("");
                    }}
                    className="w-full py-2.5 px-4 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-bold text-xs rounded-xl border border-cyan-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-4 h-4" /> Tambah Siswa ke Kelompok Ini
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
