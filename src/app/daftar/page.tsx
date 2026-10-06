"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { CheckCircle2, UserCircle2, Baby, BookOpen, Plus, Trash2 } from "lucide-react";
import { WhatsAppLink } from "@/components/WhatsAppLink";

type Program = {
  id: string;
  name: string;
  description: string;
};

type Participant = {
  id: string; // local id for React keys
  learner_name: string;
  birth_date: string;
  relationship: string; // SELF, CHILD, OTHER
  program_id: string;
  learning_mode: "ONLINE" | "OFFLINE";
  current_ability: string;
  day_preference: string;
  time_preference: string;
  address: string;
  address_gmaps_link: string;
  optional_notes: string;
};

const createEmptyParticipant = (relationship: string = "CHILD"): Participant => ({
  id: crypto.randomUUID(),
  learner_name: "",
  birth_date: "",
  relationship,
  program_id: "",
  learning_mode: "ONLINE",
  current_ability: "",
  day_preference: "",
  time_preference: "",
  address: "",
  address_gmaps_link: "",
  optional_notes: "",
});

export default function DaftarFlow() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [programs, setPrograms] = useState<Program[]>([]);

  // Step state
  const [step, setStep] = useState(1);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");

  // Form State
  const [learnerSelection, setLearnerSelection] = useState<"self" | "child">("self");
  const [contactName, setContactName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  
  // Participants Array
  const [participants, setParticipants] = useState<Participant[]>([createEmptyParticipant("SELF")]);

  useEffect(() => {
    const fetchData = async () => {
      // Fetch programs for public registration
      const { data: programsData } = await supabase
        .from("programs")
        .select("*");
      
      if (programsData) setPrograms(programsData);
      setLoading(false);
    };

    fetchData();
  }, [supabase]);

  const handleLearnerSelectionChange = (selection: "self" | "child") => {
    setLearnerSelection(selection);
    if (selection === "self") {
      setParticipants([createEmptyParticipant("SELF")]);
    } else {
      setParticipants([createEmptyParticipant("CHILD")]);
    }
  };

  const addParticipant = () => {
    setParticipants([...participants, createEmptyParticipant("CHILD")]);
  };

  const removeParticipant = (id: string) => {
    if (participants.length > 1) {
      setParticipants(participants.filter(p => p.id !== id));
    }
  };

  const updateParticipant = (id: string, field: keyof Participant, value: string) => {
    setParticipants(participants.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleNextToEnrollment = () => {
    if (!contactName.trim()) {
      setError("Nama pendaftar wajib diisi.");
      return;
    }
    if (!whatsapp.trim()) {
      setError("Nomor WhatsApp wajib diisi.");
      return;
    }
    
    // Simple WA validation
    const cleanedWa = whatsapp.replace(/\D/g, '');
    if (cleanedWa.length < 9 || cleanedWa.length > 15) {
      setError("Format nomor WhatsApp tidak valid.");
      return;
    }

    if (learnerSelection === 'child') {
      for (let i = 0; i < participants.length; i++) {
        if (!participants[i].learner_name.trim()) {
          setError(`Nama peserta ${i + 1} wajib diisi.`);
          return;
        }
      }
    }

    setError("");
    setStep(3); // Go to step 3 (Learning details)
  };

  const handleSubmit = async () => {
    // Validate all participants
    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      const pLabel = participants.length > 1 ? `Peserta ${i + 1}` : "Peserta";
      
      if (!p.program_id) {
        setError(`Silakan pilih program belajar untuk ${pLabel}.`);
        return;
      }
      if (p.learning_mode === 'OFFLINE' && !p.address.trim()) {
        setError(`Alamat belajar ${pLabel} belum diisi.`);
        return;
      }
    }

    setSubmitLoading(true);
    setError("");

    try {
      // Normalize WA
      let normalizedWa = whatsapp.replace(/\D/g, '');
      if (normalizedWa.startsWith('0')) {
        normalizedWa = '62' + normalizedWa.substring(1);
      } else if (!normalizedWa.startsWith('62')) {
        normalizedWa = '62' + normalizedWa;
      }

      const submissionGroupId = crypto.randomUUID();

      // Prepare payload
      const payload = participants.map((p) => {
        const finalLearnerName = learnerSelection === 'self' 
          ? (p.learner_name.trim() || contactName.trim()) 
          : p.learner_name.trim();

        return {
          submission_group_id: submissionGroupId,
          contact_name: contactName.trim(),
          whatsapp_number: normalizedWa,
          learner_name: finalLearnerName,
          birth_date: p.birth_date || null,
          relationship: p.relationship,
          program_id: p.program_id,
          learning_mode: p.learning_mode,
          current_ability: p.current_ability,
          day_preference: p.day_preference,
          time_preference: p.time_preference,
          optional_notes: p.optional_notes,
          address: p.learning_mode === 'OFFLINE' ? p.address : null,
          address_gmaps_link: p.learning_mode === 'OFFLINE' ? p.address_gmaps_link : null,
          status: 'PENDING'
        };
      });

      // Batch Insert Registration
      const { error: insertErr } = await supabase
        .from("registrations")
        .insert(payload);

      if (insertErr) throw insertErr;

      // Success
      setStep(4);
    } catch (err: unknown) {
      console.error(err);
      setError("Terjadi kesalahan sistem. Silakan coba lagi.");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <Link href="/" className="font-extrabold text-2xl text-primary mb-2 block">Chal Quranic.</Link>
          <h1 className="text-3xl font-extrabold text-foreground mb-4">Formulir Pendaftaran</h1>
          <p className="text-muted-foreground font-medium text-sm md:text-base mb-2">
            Pendaftaran tidak memerlukan akun. Isi data berikut sesuai kebutuhan belajar. Setelah formulir dikirim, tim Chal Quranic akan menghubungi Anda melalui WhatsApp.
          </p>
          {step < 4 && (
            <div className="flex items-center justify-center mt-6 gap-2">
              <div className={`h-2 w-12 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-slate-200'}`}></div>
              <div className={`h-2 w-12 rounded-full ${step >= 3 ? 'bg-primary' : 'bg-slate-200'}`}></div>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1 & 2: Contact & Learner Detail */}
          {(step === 1 || step === 2) && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6 md:p-10"
            >
              <h2 className="text-2xl font-extrabold text-foreground mb-6">Siapa yang akan mengikuti pembelajaran?</h2>
              
              {error && (
                <div className="mb-6 bg-red-50 text-red-500 p-4 rounded-xl text-sm font-bold border border-red-100">
                  {error}
                </div>
              )}

              <div className="space-y-4 mb-8">
                {/* SELF */}
                <label className={`flex items-center p-5 rounded-2xl border-2 cursor-pointer transition-all ${learnerSelection === 'self' ? 'border-primary bg-rose-50/50' : 'border-slate-100 hover:border-primary/30'}`}>
                  <input type="radio" name="learner" value="self" checked={learnerSelection === 'self'} onChange={() => handleLearnerSelectionChange("self")} className="hidden" />
                  <div className={`w-6 h-6 rounded-full border-2 mr-4 flex items-center justify-center ${learnerSelection === 'self' ? 'border-primary' : 'border-slate-300'}`}>
                    {learnerSelection === 'self' && <div className="w-3 h-3 bg-primary rounded-full"></div>}
                  </div>
                  <UserCircle2 className="w-8 h-8 text-primary mr-3 opacity-80" />
                  <div>
                    <p className="font-extrabold text-foreground text-lg">Saya Sendiri</p>
                    <p className="text-sm font-medium text-muted-foreground">Mendaftar untuk diri sendiri</p>
                  </div>
                </label>

                {/* CHILD */}
                <label className={`flex items-center p-5 rounded-2xl border-2 cursor-pointer transition-all ${learnerSelection === 'child' ? 'border-primary bg-rose-50/50' : 'border-slate-100 hover:border-primary/30'}`}>
                  <input type="radio" name="learner" value="child" checked={learnerSelection === 'child'} onChange={() => handleLearnerSelectionChange("child")} className="hidden" />
                  <div className={`w-6 h-6 rounded-full border-2 mr-4 flex items-center justify-center ${learnerSelection === 'child' ? 'border-primary' : 'border-slate-300'}`}>
                    {learnerSelection === 'child' && <div className="w-3 h-3 bg-primary rounded-full"></div>}
                  </div>
                  <Baby className="w-8 h-8 text-blue-500 mr-3 opacity-80" />
                  <div>
                    <p className="font-extrabold text-foreground text-lg">Anak / Keluarga</p>
                    <p className="text-sm font-medium text-muted-foreground">Mendaftarkan orang lain</p>
                  </div>
                </label>
              </div>

              {/* Contact Data (Shared) */}
              <div className="space-y-6 border-t border-slate-100 pt-6 mb-8">
                <h3 className="text-lg font-bold text-foreground">Data Kontak Pendaftar</h3>
                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">Nama Pendaftar</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                    placeholder="Nama Lengkap"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-foreground mb-2">Nomor WhatsApp</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                    placeholder="Contoh: 08123456789"
                  />
                </div>
              </div>

              {/* Dynamic Child Form(s) */}
              {learnerSelection === 'child' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-8 mb-8 border-t border-slate-100 pt-6"
                >
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-foreground">Data Peserta Didik</h3>
                    <p className="text-sm font-medium text-slate-500 mt-1">Anda dapat mendaftarkan lebih dari satu anak dalam satu formulir.</p>
                  </div>
                  
                  {participants.map((p, index) => (
                    <div key={p.id} className="p-6 bg-slate-50 border border-slate-200 rounded-2xl relative">
                      {participants.length > 1 && (
                        <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200">
                          <h4 className="font-bold text-foreground">Peserta {index + 1}</h4>
                          <button 
                            onClick={() => removeParticipant(p.id)}
                            className="text-red-500 hover:text-red-700 p-2 transition-colors"
                            title="Hapus peserta"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                      
                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-foreground mb-2">Nama Lengkap Peserta</label>
                          <input
                            type="text"
                            value={p.learner_name}
                            onChange={(e) => updateParticipant(p.id, 'learner_name', e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            placeholder="Nama Lengkap Anak/Peserta"
                          />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-bold text-foreground mb-2">Hubungan</label>
                            <select 
                              value={p.relationship}
                              onChange={(e) => updateParticipant(p.id, 'relationship', e.target.value)}
                              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            >
                              <option value="CHILD">Anak</option>
                              <option value="OTHER">Lainnya (Anggota Keluarga)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-foreground mb-2">Tanggal Lahir (Opsional)</label>
                            <input
                              type="date"
                              value={p.birth_date}
                              onChange={(e) => updateParticipant(p.id, 'birth_date', e.target.value)}
                              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <button 
                    onClick={addParticipant}
                    className="flex items-center justify-center gap-2 w-full py-4 border-2 border-dashed border-slate-300 text-slate-500 rounded-xl font-bold hover:border-primary hover:text-primary transition-all bg-white"
                  >
                    <Plus className="w-5 h-5" /> Tambah Anak Lain
                  </button>
                </motion.div>
              )}

              {learnerSelection === 'self' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-6 mb-8 border-t border-slate-100 pt-6"
                >
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-2">Nama Peserta Didik (Opsional jika sama)</label>
                    <input
                      type="text"
                      value={participants[0].learner_name}
                      onChange={(e) => updateParticipant(participants[0].id, 'learner_name', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary"
                      placeholder={contactName || "Nama Peserta"}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-foreground mb-2">Tanggal Lahir (Opsional)</label>
                    <input
                      type="date"
                      value={participants[0].birth_date}
                      onChange={(e) => updateParticipant(participants[0].id, 'birth_date', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                    />
                  </div>
                </motion.div>
              )}

              <button 
                onClick={handleNextToEnrollment}
                className="w-full py-4 bg-foreground text-white rounded-xl font-bold hover:bg-slate-800 transition-all"
              >
                Lanjutkan
              </button>
            </motion.div>
          )}

          {/* STEP 3: Learning Details (Per Participant) */}
          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6 md:p-10"
            >
              <div className="flex items-center gap-4 mb-6">
                <button onClick={() => setStep(1)} className="text-slate-400 hover:text-foreground transition-colors">
                  &larr; Kembali
                </button>
                <h2 className="text-2xl font-extrabold text-foreground">Kebutuhan Belajar</h2>
              </div>

              {error && (
                <div className="mb-6 bg-red-50 text-red-500 p-4 rounded-xl text-sm font-bold border border-red-100">
                  {error}
                </div>
              )}

              <div className="space-y-12 mb-8">
                {participants.map((p, index) => (
                  <div key={p.id} className={participants.length > 1 ? "p-6 bg-slate-50 border border-slate-200 rounded-2xl" : ""}>
                    {participants.length > 1 && (
                      <h3 className="text-xl font-bold text-foreground mb-6 pb-4 border-b border-slate-200">
                        Peserta {index + 1} — <span className="text-primary">{p.learner_name || "Tanpa Nama"}</span>
                      </h3>
                    )}
                    
                    <div className="space-y-6">
                      {/* Program Selection */}
                      <div>
                        <label className="block text-sm font-bold text-foreground mb-3">Program Belajar</label>
                        <div className="grid sm:grid-cols-2 gap-4">
                          {programs.map(prog => (
                            <label key={prog.id} className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${p.program_id === prog.id ? 'border-primary bg-rose-50' : 'border-slate-100 hover:border-primary/30 bg-white'}`}>
                              <input type="radio" name={`program-${p.id}`} value={prog.id} checked={p.program_id === prog.id} onChange={(e) => updateParticipant(p.id, 'program_id', e.target.value)} className="hidden" />
                              <div className="flex gap-3">
                                <BookOpen className={`w-5 h-5 shrink-0 ${p.program_id === prog.id ? 'text-primary' : 'text-slate-400'}`} />
                                <div>
                                  <p className={`font-extrabold ${p.program_id === prog.id ? 'text-primary' : 'text-foreground'}`}>{prog.name}</p>
                                </div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Learning Mode */}
                      <div>
                        <label className="block text-sm font-bold text-foreground mb-3">Metode Belajar</label>
                        <div className="grid sm:grid-cols-2 gap-4">
                          <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${p.learning_mode === 'ONLINE' ? 'border-blue-500 bg-blue-50' : 'border-slate-100 bg-white hover:border-blue-300'}`}>
                            <input type="radio" name={`mode-${p.id}`} value="ONLINE" checked={p.learning_mode === 'ONLINE'} onChange={() => updateParticipant(p.id, 'learning_mode', "ONLINE")} className="hidden" />
                            <p className={`font-extrabold text-center ${p.learning_mode === 'ONLINE' ? 'text-blue-600' : 'text-foreground'}`}>Online (Zoom)</p>
                          </label>
                          <label className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${p.learning_mode === 'OFFLINE' ? 'border-rose-500 bg-rose-50' : 'border-slate-100 bg-white hover:border-rose-300'}`}>
                            <input type="radio" name={`mode-${p.id}`} value="OFFLINE" checked={p.learning_mode === 'OFFLINE'} onChange={() => updateParticipant(p.id, 'learning_mode', "OFFLINE")} className="hidden" />
                            <p className={`font-extrabold text-center ${p.learning_mode === 'OFFLINE' ? 'text-rose-600' : 'text-foreground'}`}>Offline (Ke Rumah)</p>
                          </label>
                        </div>
                      </div>

                      {p.learning_mode === 'OFFLINE' && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                          <div className="grid sm:grid-cols-2 gap-6">
                            <div className="sm:col-span-2">
                              <label className="block text-sm font-bold text-foreground mb-2">Alamat Lengkap (Palembang) <span className="text-red-500">*</span></label>
                              <textarea
                                value={p.address}
                                onChange={(e) => updateParticipant(p.id, 'address', e.target.value)}
                                rows={2}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                                placeholder="Jalan, RT/RW, Patokan Rumah..."
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-sm font-bold text-foreground mb-2">Tautan (Link) Google Maps (Opsional)</label>
                              <input
                                type="url"
                                value={p.address_gmaps_link}
                                onChange={(e) => updateParticipant(p.id, 'address_gmaps_link', e.target.value)}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                                placeholder="Contoh: https://maps.app.goo.gl/..."
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-bold text-foreground mb-2">Kemampuan Saat Ini</label>
                          <input
                            type="text"
                            value={p.current_ability}
                            onChange={(e) => updateParticipant(p.id, 'current_ability', e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            placeholder="Contoh: Baru Iqra 2 / Sudah Al-Qur'an"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-foreground mb-2">Preferensi Hari</label>
                          <input
                            type="text"
                            value={p.day_preference}
                            onChange={(e) => updateParticipant(p.id, 'day_preference', e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            placeholder="Contoh: Senin & Rabu"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-foreground mb-2">Preferensi Waktu</label>
                          <input
                            type="text"
                            value={p.time_preference}
                            onChange={(e) => updateParticipant(p.id, 'time_preference', e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            placeholder="Contoh: Sore 16.00 / Bebas"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-foreground mb-2">Catatan Tambahan (Opsional)</label>
                          <input
                            type="text"
                            value={p.optional_notes}
                            onChange={(e) => updateParticipant(p.id, 'optional_notes', e.target.value)}
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-primary focus:border-primary bg-white"
                            placeholder="Catatan khusus..."
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={handleSubmit}
                disabled={submitLoading}
                className="w-full py-4 bg-primary text-white rounded-xl font-bold hover:bg-rose-600 transition-all disabled:opacity-50 mt-6"
              >
                {submitLoading ? "Memproses..." : "Kirim Pendaftaran"}
              </button>

              <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                <p className="text-sm text-slate-500 mb-3">Ada yang ingin ditanyakan?</p>
                <WhatsAppLink className="text-sm font-bold text-slate-600 hover:text-green-600 justify-center">
                  Chat Chal Quranic via WhatsApp
                </WhatsAppLink>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Success */}
          {step === 4 && (
            <motion.div 
              key="step4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-8 md:p-12 text-center"
            >
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <h2 className="text-3xl font-extrabold text-foreground mb-4">
                Pendaftaran berhasil dikirim!
              </h2>
              <p className="text-lg text-muted-foreground font-medium mb-4 leading-relaxed max-w-md mx-auto">
                Tim Chal Quranic akan segera menghubungi Anda melalui WhatsApp untuk mengonfirmasi kebutuhan belajar dan jadwal.
              </p>
              <p className="text-sm font-bold text-slate-500 mb-8 bg-slate-50 p-4 rounded-xl border border-slate-100 max-w-md mx-auto">
                Tidak perlu membuat akun atau mengisi formulir lagi.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link 
                  href="/"
                  className="inline-block px-8 py-4 bg-slate-100 text-foreground rounded-full font-bold hover:bg-slate-200 transition-all"
                >
                  Kembali ke Beranda
                </Link>
                <WhatsAppLink className="px-8 py-4 bg-green-50 text-green-700 rounded-full font-bold hover:bg-green-100 transition-all">
                  Hubungi via WhatsApp
                </WhatsAppLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
