# CHAL QURANIC — PROJECT DISCOVERY & INITIAL BUSINESS ANALYSIS

*Working Document — Capstone Project*

## A. Executive Summary
Chal Quranic adalah usaha penyedia jasa les/mengaji privat Al-Qur'an milik Dea, yang saat ini menangani sekitar 20 murid baik secara online (melalui Zoom) maupun offline. Pengelolaan operasional saat ini — mulai dari penjadwalan menggunakan Microsoft Word hingga penyimpanan data murid dalam tabel Excel — masih berjalan dengan baik karena seluruh kegiatan pengajaran masih ditangani langsung oleh Dea sendiri. Namun, Dea memiliki rencana pengembangan usaha, yaitu membuka tempat les di rumah, menambah jumlah murid, dan merekrut pengajar tambahan apabila jumlah murid meningkat.

Perubahan dari model satu pengajar menjadi multi-pengajar akan menambah kompleksitas dalam pengelolaan murid, jadwal, pengajar, absensi, laporan mengajar, dan administrasi gaji. Kebutuhan akan sistem yang lebih terstruktur muncul bukan karena kondisi saat ini bermasalah, melainkan sebagai bentuk kesiapan operasional menghadapi pertumbuhan tersebut. Sistem yang dirancang diarahkan untuk membantu pengaturan jadwal, pemantauan kehadiran dan aktivitas mengajar, serta mendukung rekapitulasi data yang diperlukan dalam administrasi penggajian pengajar.

## B. Current Business Condition

### 1. Kondisi Saat Ini (Confirmed)
* Total murid berjumlah sekitar 20 orang.
* Seluruh kegiatan pengajaran saat ini ditangani sendiri oleh pemilik (Dea).
* Pembelajaran dilakukan secara online (menggunakan Zoom) dan offline.
* Jadwal murid bervariasi (contoh: Senin & Kamis, Rabu & Kamis, Selasa & Sabtu).
* Pendaftaran murid offline menggunakan formulir fisik, sedangkan pendaftaran online menggunakan Google Form.
* Data murid disimpan menggunakan Microsoft Excel dalam bentuk tabel, mencakup nama, alamat, jadwal, waktu belajar, dan tingkat kemampuan Qur'an/Iqra.
* Pengelolaan jadwal dibantu pencatatannya menggunakan Microsoft Word.
* Laporan perkembangan murid dan penerimaan bukti transfer pembayaran dilakukan melalui WhatsApp.
* Media pembelajaran pendukung yang digunakan meliputi Canva, Quizizz, dan Sahla Quran.
* Perubahan jadwal dimungkinkan selama tidak berbenturan dengan jadwal murid lain.
* Beban operasional dengan skala 20 murid saat ini masih dapat dikelola oleh Dea.

### 2. Rencana Masa Depan (Future Plans)
* Membuka lokasi les menetap di rumah.
* Menambah jumlah murid.
* Merekrut pengajar tambahan apabila jumlah murid meningkat.
* Penggajian pengajar direncanakan dilakukan setiap tanggal 5.
* Adanya kebutuhan pelaporan hasil mengajar dari setiap pengajar tambahan.

### 3. Belum Dikonfirmasi (Needs Confirmation)
* Formula atau metode perhitungan gaji pengajar (apakah per kehadiran, per murid, per sesi, atau kombinasi lainnya).
* Apakah satu murid dapat ditangani oleh lebih dari satu pengajar.
* Mekanisme penentuan/penempatan pengajar untuk setiap murid.
* Format dan isi laporan yang diharapkan dari pengajar setelah mengajar.
* Aturan apabila pengajar berhalangan hadir dan mekanisme penggantiannya.
* Detail mekanisme dan jatuh tempo pembayaran dari murid/orang tua.
* Apakah sistem nantinya turut menangani pembayaran murid, atau hanya mendukung administrasi internal.
* Detail hak akses masing-masing jenis pengguna di dalam sistem.

## C. Current Business Process

Berdasarkan informasi yang tersedia, berikut pemetaan proses bisnis saat ini:
1. **Pendaftaran murid:** dilakukan secara offline menggunakan formulir fisik, atau secara online menggunakan Google Form.
2. **Penyimpanan data murid:** Dea memasukkan data (nama, alamat, jadwal, waktu belajar, tingkat mengaji) ke dalam tabel Excel secara manual.
3. **Penentuan jadwal:** Dea mencatat dan mengatur jadwal pembelajaran murid menggunakan Microsoft Word.
4. **Perubahan jadwal:** murid/orang tua mengajukan perubahan jadwal, Dea mengecek ketersediaan slot di catatan Word, lalu menyetujui apabila tidak berbenturan.
5. **Proses pembelajaran:** dilakukan secara offline atau online melalui Zoom, dibantu media seperti Canva, Quizizz, dan Sahla Quran.
6. **Pelaporan perkembangan murid:** Dea mengirim laporan perkembangan kepada orang tua/wali melalui WhatsApp.
7. **Pembayaran dari orang tua/wali:** orang tua mengirimkan bukti transfer pembayaran melalui WhatsApp kepada Dea.
8. **Pengelolaan operasional:** seluruh proses di atas dikelola secara terpusat oleh Dea menggunakan kombinasi Excel, Word, Google Form, dan WhatsApp.

## D. Future Business Process
Gambaran proses ketika Chal Quranic mulai mempekerjakan pengajar tambahan (arah awal, masih memerlukan validasi lebih lanjut):

1. **Penentuan pengajar untuk murid:** saat murid baru mendaftar atau memerlukan pengajar, pengelola menugaskan murid tersebut kepada pengajar tertentu (mekanisme penentuan masih perlu dikonfirmasi).
2. **Penjadwalan:** pengelola mencatat jadwal belajar murid dan menyesuaikannya dengan jadwal serta ketersediaan pengajar yang ditugaskan.
3. **Pengajaran:** pengajar melaksanakan sesi belajar dengan murid yang menjadi tanggung jawabnya.
4. **Absensi pengajar:** pengajar mencatat kehadirannya setiap kali melakukan sesi mengajar.
5. **Laporan setelah mengajar:** pengajar menyusun dan menyerahkan laporan kegiatan/perkembangan mengajar kepada pengelola (format laporan masih perlu dikonfirmasi).
6. **Rekap aktivitas dan jumlah murid per pengajar:** pengelola secara berkala memantau jumlah murid dan aktivitas mengajar setiap pengajar.
7. **Administrasi gaji pengajar:** menjelang tanggal 5 setiap bulan, pengelola merekap data aktivitas mengajar sebagai bahan pendukung administrasi penggajian, yang kemudian didistribusikan pada tanggal 5 (formula perhitungan gaji masih perlu dikonfirmasi).

## E. Problem & Opportunity Analysis

### Current Problems
**Tidak terdapat masalah kritis pada kondisi saat ini.** Operasional untuk sekitar 20 murid yang ditangani satu pengajar masih dapat dikelola dengan baik menggunakan Excel, Word, dan WhatsApp. Mengubah sistem yang berjalan tanpa adanya perubahan skala usaha berpotensi menjadi *over-engineering*.

### Future Operational Risks
Ketika Chal Quranic mulai menambah murid dan mempekerjakan pengajar tambahan, beberapa hal berikut berpotensi menjadi tantangan apabila tetap mengandalkan cara pencatatan yang sama:

* **Pelacakan jadwal lintas pengajar:** mengecek bentrokan jadwal menggunakan Microsoft Word berpotensi menambah risiko kesalahan ketika harus menyinkronkan jadwal banyak murid dengan jadwal beberapa pengajar sekaligus.
* **Konsistensi pelaporan:** pengumpulan absensi dan laporan mengajar dari beberapa pengajar melalui percakapan WhatsApp berpotensi lebih sulit direkap secara rapi dan konsisten.
* **Visibilitas beban kerja:** akan menjadi lebih menantang bagi Dea untuk mengetahui secara cepat berapa banyak murid yang ditangani masing-masing pengajar.
* **Perhitungan administrasi gaji:** tanpa pencatatan histori aktivitas mengajar yang terpusat, proses rekapitulasi data untuk penggajian pada tanggal 5 berpotensi memerlukan waktu lebih lama dan meningkatkan risiko kesalahan.

### Business Opportunities
**Peluang utama:** membangun fondasi operasional yang dapat mendukung rencana pertumbuhan Chal Quranic. Perancangan sistem diarahkan untuk membantu proses bisnis tetap terorganisir dan transparan saat terjadi transisi dari model satu pengajar menjadi model multi-pengajar.

## F. Stakeholder Analysis

1. **Pemilik/Pengelola (Dea)**
    * **Peran:** administrator utama dan pengambil keputusan bisnis.
    * **Aktivitas:** mengelola data murid dan pengajar, mengatur jadwal, membagi tugas pengajar, merekap data untuk penggajian, dan memantau operasional secara keseluruhan.
    * **Informasi dibutuhkan:** data kehadiran pengajar, rekap jumlah murid per pengajar, histori laporan mengajar, data pendukung penggajian bulanan.
    * **Informasi diberikan:** penugasan murid kepada pengajar, kompensasi untuk pengajar.
    * **Potensi kebutuhan sistem:** modul pengelolaan data master, dashboard operasional, dan rekapitulasi data untuk penggajian.

2. **Pengajar**
    * **Peran:** pelaksana kegiatan belajar-mengajar.
    * **Aktivitas:** mengajar murid sesuai jadwal, mencatat kehadiran, menyusun laporan kegiatan, menerima gaji.
    * **Informasi dibutuhkan:** jadwal mengajar pribadi, daftar murid yang menjadi tanggung jawabnya.
    * **Informasi diberikan:** laporan perkembangan murid setelah mengajar, status kehadiran.
    * **Potensi kebutuhan sistem:** antarmuka pencatatan absensi, pengisian laporan, dan riwayat aktivitas mengajar sebagai rujukan administrasi gaji.

3. **Murid & Orang Tua/Wali**
    * **Peran:** pengguna layanan (murid) dan pihak yang membiayai layanan (orang tua/wali).
    * **Aktivitas:** mengikuti jadwal belajar, membayar biaya les, menerima laporan perkembangan.
    * **Informasi dibutuhkan:** laporan perkembangan belajar anak.
    * **Informasi diberikan:** bukti pembayaran biaya les.
    * **Potensi kebutuhan sistem:** untuk tahap awal, murid/orang tua diasumsikan belum membutuhkan akses langsung ke sistem, agar ruang lingkup awal dapat difokuskan pada penyelesaian proses internal (back-office).

## G. Data Analysis

Klasifikasi data berikut membedakan data yang sudah berjalan saat ini (Confirmed), data yang baru relevan setelah ada pengajar tambahan (Future Plan/Future Data Requirement), dan data yang masih memerlukan konfirmasi.

### Student Data
* Identitas murid (nama, alamat) — **Confirmed**
* Tingkat mengaji (Al-Qur'an, Iqra, dll.) — **Confirmed**
* Jadwal reguler dan waktu belajar — **Confirmed**
* Status sesi (online/offline) — **Confirmed**
* Status pembayaran murid — **Needs Confirmation** (mekanisme dan detail pencatatannya belum dikonfirmasi)

### Teacher Data
* Identitas dan profil pengajar — **Future Plan / Needs Confirmation** (belum ada pengajar tambahan saat ini)
* Daftar murid yang ditangani per pengajar — **Future Plan / Needs Confirmation**
* Data absensi/kehadiran pengajar — **Future Plan / Needs Confirmation**

### Teaching Activity Data
* Histori sesi mengajar per pertemuan — **Future Data Requirement** (kebutuhan ini baru muncul ketika pengajar tambahan mulai digunakan)
* Laporan perkembangan pasca-mengajar dari pengajar — **Future Data Requirement**

### Financial Data
* Bukti transfer pembayaran dari murid — **Needs Confirmation** (saat ini dikelola via WhatsApp; perlu dievaluasi apakah akan dikelola dalam sistem)
* Data pendukung rekap gaji pengajar (tanggal 5) — **Future Plan** (formula perhitungan gaji berstatus **Needs Confirmation**)

## H. Initial System Scope

Scope berikut merupakan **kandidat/arah awal** dan belum menjadi scope final proyek.

### Kandidat Scope Utama
1. **Manajemen data murid** — penyimpanan dan pengelolaan data murid.
2. **Manajemen data pengajar** — penyimpanan data pokok pengajar (relevan ketika pengajar tambahan mulai direkrut).
3. **Pengelolaan hubungan murid dan pengajar** — pemetaan/penugasan pengajar yang bertanggung jawab atas murid tertentu.
4. **Pengelolaan jadwal** — pencatatan dan penyesuaian jadwal belajar murid dan pengajar.
5. **Pencatatan kehadiran pengajar** — absensi pengajar per sesi mengajar.
6. **Pencatatan aktivitas/laporan mengajar** — pengajar mengisi laporan setelah sesi mengajar.
7. **Rekap jumlah murid per pengajar** — untuk memantau distribusi beban kerja.
8. **Rekap data pendukung administrasi penggajian** — merekapitulasi data aktivitas mengajar sebagai bahan administrasi gaji, bukan perhitungan otomatis final selama formula gaji belum dikonfirmasi.

### Kandidat Scope Pendukung
1. **Pengecekan konflik jadwal** — alat bantu dasar untuk mencegah bentrokan jadwal antar-pengajar atau murid.
2. **Dashboard pengelola** — ringkasan operasional bagi Dea.
3. **Rekap aktivitas pengajar** — ringkasan histori mengajar per pengajar.
4. **Analisis distribusi beban pengajar** — gambaran pemerataan jumlah murid/aktivitas antar-pengajar.

### Out of Scope / Belum Menjadi Prioritas
1. **Parent portal/mobile app** — orang tua tidak diasumsikan membutuhkan akses langsung ke sistem pada tahap awal; laporan tetap dapat diteruskan secara manual via WhatsApp.
2. **Payment gateway otomatis** — konfirmasi manual bukti transfer via WhatsApp dinilai masih memadai untuk skala saat ini.
3. **AI/rekomendasi otomatis** — penentuan pengajar untuk murid tetap merupakan keputusan bisnis yang dilakukan Dea secara manual.
4. **Learning Management System (LMS) penuh** — Canva, Quizizz, dan Sahla Quran sudah digunakan untuk kebutuhan pembelajaran; sistem ini difokuskan pada manajemen operasional, bukan platform pembelajaran.
5. **Integrasi platform yang terlalu banyak** — belum menjadi kebutuhan pada tahap discovery ini.

## I. Potential Analytics / Data Analyst Contribution

Berikut beberapa arah analisis yang berpotensi relevan bagi kontribusi Data Analyst, dengan catatan bahwa seluruhnya bergantung pada data yang benar-benar tersedia setelah sistem berjalan:

1. **Distribusi dan beban kerja pengajar**
    * *Data:* jumlah murid dan frekuensi mengajar per pengajar.
    * *Insight:* melihat pemerataan beban antar-pengajar.
    * *Kegunaan:* membantu Dea mempertimbangkan penugasan murid baru kepada pengajar yang masih memiliki kapasitas.

2. **Tingkat kepatuhan pengisian laporan mengajar**
    * *Data:* perbandingan jumlah sesi mengajar (dari absensi) dengan jumlah laporan yang disetorkan, jika pengisian laporan memang diwajibkan.
    * *Insight:* mengidentifikasi pengajar yang rutin mengajar namun belum konsisten mengisi laporan.
    * *Kegunaan:* menjadi bahan evaluasi kedisiplinan administratif pengajar.

3. **Distribusi jadwal belajar**
    * *Data:* sebaran jadwal terisi per hari/minggu, jika datanya mencukupi.
    * *Insight:* menggambarkan periode dengan jadwal lebih padat.
    * *Kegunaan:* menjadi pertimbangan dalam pengalokasian jadwal kelas di rumah dan kebutuhan rekrutmen pengajar pada slot tertentu.

Analisis di atas berfokus pada efisiensi operasional internal. Penggunaan machine learning, AI, atau predictive analytics belum diarahkan untuk tahap ini karena belum ada kebutuhan bisnis yang jelas untuk itu.

## J. Initial System Concept

*(Catatan: nama berikut merupakan working title dan masih dapat berubah pada tahap berikutnya)*

Sistem yang diarahkan untuk tahap ini adalah **"Sistem Informasi Manajemen Pengajar dan Operasional Chal Quranic"** (alternatif: **"Sistem Informasi Manajemen Operasional Chal Quranic"**), berbasis web.

Fokus utama sistem ini adalah membantu mengelola proses operasional secara lebih tertata ketika jumlah pengajar dan jadwal pengajaran bertambah, dibandingkan dengan mengandalkan pencatatan tersebar di Excel, Word, dan WhatsApp. Pengguna utama meliputi Pengelola (Dea) dan para Pengajar. Proses inti berkutat pada pencatatan siapa mengajar siapa, pada hari apa, dan bagaimana rekap laporannya. Informasi esensial yang dikelola mencakup data murid, data pengajar, penugasan (assignment), dan riwayat aktivitas mengajar.

Sistem ini diarahkan untuk mendukung Dea dalam memantau aktivitas pengajar, melihat distribusi beban murid antar-pengajar, dan merekapitulasi data yang diperlukan untuk administrasi penggajian bulanan.

## K. Capstone Feasibility Assessment

**Kriteria & Penilaian:**
1. *Real Business Problem:* **Menengah–Tinggi.** Belum ada kendala yang mendesak saat ini, namun kebutuhan kesiapan operasional cukup konkret mengingat adanya rencana penambahan pengajar.
2. *Accessibility to Stakeholder:* **Tinggi.** Terdapat akses langsung kepada Dea selaku pemilik (sumber informasi primer).
3. *Availability of Data:* **Tinggi.** Data 20 murid saat ini tersedia di Excel dan dapat dimigrasi atau disimulasikan.
4. *System Complexity:* **Menengah.** Relasi entitas (pengajar–murid–jadwal–laporan) cukup memadai tanpa perlu mengarah ke kompleksitas teknis berlebih.
5. *Role Distribution:* **Tinggi.** Pembagian peran Programmer (implementasi sistem), System Analyst (perancangan proses bisnis & database), dan Data Analyst (analisis/dashboard) relatif berimbang.
6. *Data Analysis Potential:* **Menengah.** Analitik lebih condong pada efisiensi proses internal dibandingkan analitik perilaku pengguna yang luas.
7. *Scalability:* **Tinggi.** Pola proses bisnis ini umum dijumpai pada lembaga bimbingan belajar sejenis, sehingga berpotensi dikembangkan lebih lanjut.
8. *Feasibility within Student Project Scope:* **Tinggi.** Ruang lingkup dapat disesuaikan dengan waktu pengerjaan Capstone selama difokuskan pada scope utama.

**Kesimpulan: Candidate with Validation Needed**
Proyek Chal Quranic layak diangkat sebagai proyek Capstone. Kelayakan perancangan sistem selanjutnya bergantung pada seberapa cepat tim dapat memvalidasi aturan-aturan bisnis yang saat ini masih berstatus belum dikonfirmasi.

## L. Validation Questions

**Critical Questions (perlu ditanyakan sebelum mendesain sistem lebih lanjut):**
1. Bagaimana metode atau acuan perhitungan gaji pengajar yang dibayarkan setiap tanggal 5? (misalnya per murid, per sesi/kehadiran, per jam, atau mekanisme lain).
2. Apakah satu murid hanya ditangani oleh satu pengajar tetap, atau memungkinkan ditangani oleh pengajar berbeda pada hari yang berbeda?
3. Apa isi atau format laporan yang diharapkan diisi oleh pengajar setelah mengajar?
4. Jika pengajar berhalangan hadir, bagaimana mekanisme penggantian atau reschedule-nya?

**Nice to Know (dapat ditanyakan pada tahap berikutnya):**
5. Apakah laporan dari pengajar diharapkan dapat diteruskan ke orang tua secara langsung oleh sistem, atau tetap disaring dan diteruskan manual oleh Dea via WhatsApp?
6. Bagaimana metode rekapitulasi pembayaran dari orang tua murid yang diinginkan ketika jumlah murid bertambah?
7. Apakah sistem nantinya diharapkan turut menangani pembayaran murid, atau hanya berfokus pada administrasi internal (data pengajar, jadwal, laporan, dan gaji)?
8. Bagaimana detail hak akses yang dibutuhkan untuk masing-masing jenis pengguna (Dea dan pengajar) di dalam sistem?

## M. Initial Problem Statement

**Alternatif 1 (Fokus Skalabilitas & Manajemen Pengajar)**
"Pengelolaan jadwal, laporan mengajar, dan administrasi gaji pengajar yang saat ini dilakukan secara manual menggunakan dokumen konvensional berpotensi menambah kompleksitas rekapitulasi operasional seiring dengan rencana perekrutan pengajar tambahan."

**Alternatif 2 (Fokus Integrasi Laporan & Aktivitas Mengajar)**
"Belum adanya pencatatan histori aktivitas mengajar secara terpusat berpotensi menyulitkan Dea dalam memantau beban kerja pengajar, menyatukan laporan murid, dan merekap data untuk administrasi gaji pada model bisnis multi-pengajar."

**Alternatif 3 (Fokus Kesiapan Transisi Bisnis)**
"Peralihan model bisnis Chal Quranic dari satu pengajar menjadi kolaborasi dengan beberapa pengajar membutuhkan standardisasi pengelolaan jadwal dan pelaporan, yang akan lebih sulit dikendalikan apabila tetap bertumpu pada pencatatan individual di Excel dan Word."

**Rekomendasi:** **Alternatif 1**
*Alasan:* alternatif ini paling sesuai dengan fakta yang ada karena menggambarkan bahwa kebutuhan sistem muncul dari risiko operasional terkait rencana pertumbuhan usaha, tanpa menyiratkan bahwa proses untuk 20 murid saat ini bermasalah.

## N. Initial Project Direction

**OBJECT:**
Chal Quranic (jasa les privat Al-Qur'an).

**BUSINESS CONTEXT:**
Usaha les mengaji (online dan offline) yang saat ini berjalan dengan satu pengajar dan sedang mempersiapkan rencana peningkatan skala (penambahan tempat les, jumlah murid, dan pengajar).

**CURRENT CONDITION:**
Dikelola sendiri secara menyeluruh oleh Dea. Operasional untuk sekitar 20 murid saat ini berjalan cukup terorganisir dengan memanfaatkan Microsoft Word (jadwal), Excel (data murid), Google Form/formulir fisik (pendaftaran), dan WhatsApp (komunikasi dan pembayaran).

**FUTURE CONDITION:**
Direncanakan bertransisi menuju operasional multi-pengajar, dengan Dea berperan lebih sebagai pengelola yang mendelegasikan kegiatan mengajar kepada pengajar tambahan.

**MAIN OPERATIONAL CHALLENGE:**
Mempersiapkan pengelolaan jadwal, kehadiran pengajar, kualitas pelaporan, dan administrasi gaji agar tetap terkendali ketika jumlah murid dan pengajar bertambah.

**SYSTEM OPPORTUNITY:**
Merancang sistem informasi (working title: **Sistem Informasi Manajemen Pengajar dan Operasional Chal Quranic**) untuk membantu mengelola data master, penugasan murid ke pengajar, pencatatan aktivitas mengajar, dan rekapitulasi data pendukung penggajian.

**DATA ANALYTICS OPPORTUNITY:**
Menghadirkan gambaran mengenai distribusi beban pengajar, tingkat kepatuhan pelaporan, dan pola jadwal, sebagai bahan pertimbangan pengelolaan operasional dan rekrutmen pengajar baru.

**PRIMARY USERS:**
Pengelola (Dea) dan Pengajar.

**INITIAL SCOPE (Kandidat/Arah Awal):**
Manajemen data murid dan pengajar, pengelolaan hubungan/penugasan murid-pengajar, pencatatan kehadiran dan aktivitas mengajar (teaching log), serta rekap data pendukung administrasi gaji.

**OPEN QUESTIONS:**
Validasi formula penggajian, batasan relasi pengajar terhadap murid, mekanisme jika pengajar berhalangan hadir, serta cakupan sistem terhadap pembayaran murid.

**CAPSTONE FEASIBILITY:**
**Candidate with Validation Needed.** Proyek ini realistis untuk menjadi fondasi Capstone karena membahas kebutuhan manajemen bisnis yang konkret tanpa memaksakan fitur teknis berlebihan, selama variabel-variabel bisnis penting segera dikonfirmasi kepada pemilik.
