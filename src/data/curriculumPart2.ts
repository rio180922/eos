import { CurriculumModule } from '../types/ebos';

export const CURRICULUM_PART_2: CurriculumModule[] = [
  /* ==========================================================================
   * MODUL 05: Problem Solving & Continuous Improvement
   * ==========================================================================*/
  {
    id: 'mod-05',
    number: '05',
    title: 'Problem Solving & Continuous Improvement',
    subtitle: 'Menguasai analisis akar masalah (5 Whys, Fishbone, Pareto, A3), siklus PDCA/DMAIC, dan verifikasi efektivitas CAPA agar masalah tidak terulang.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-16', label: 'Domain 16 · Issues & RCA' },
      { nav: 'domain-20', label: 'Domain 20 · Kaizen & PDCA' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami perbedaan antara gejala masalah (Symptom), solusi tambal sulam (Correction), tindakan korektif (Corrective Action), dan pencegahan sistemik (Preventive Action).',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Jebakan "Memadamkan Kebakaran" vs Penyelesaian Masalah Sistematis',
            body: 'Di banyak organisasi, tim operasional terlihat sangat sibuk sepanjang hari karena terus-menerus memadamkan masalah yang sama: barang terlambat kirim, salah input faktur, atau mesin mogok mendadak. Kebiasaan ini terjadi karena tim hanya melakukan "Correction" (mengganti barang rusak atau lembur dadakan) tanpa mencari akar penyebabnya. Masalah sejati adalah selisih terukur antara Standar/Target dengan Kondisi Aktual; dan selama sistem penyebabnya tidak diubah, masalah tersebut pasti kembali muncul.',
            keyPoints: [
              'Bedakan Symptom (mesin mati), Immediate Containment (pindahkan order ke mesin cadangan), dan Root Cause (jadwal pelumasan bearing tidak ada di SOP operator).',
              'Prinsip Toyota: Masalah adalah peluang perbaikan, bukan aib untuk disembunyikan.',
            ],
          },
          {
            heading: '2. Siklus PDCA & Pengenalan Kaizen Harian',
            body: 'W. Edwards Deming dan Walter Shewhart memperkenalkan siklus Plan-Do-Check-Act (PDCA) sebagai mesin perbaikan berkelanjutan (Kaizen). Plan berarti merumuskan masalah, hipotesis akar masalah, dan rencana eksperimen. Do adalah mengeksekusi rencana pada skala terkendali sambil mencatat data. Check membandingkan hasil aktual terhadap target hipotesis. Act berarti membakukan solusi sukses menjadi SOP baru atau mengulangi siklus bila hipotesis meleset.',
            keyPoints: [
              'Jangan melompat dari Plan langsung ke pembakuan (Act) tanpa fase Check berbasis data.',
              'Kaizen berfokus pada perbaikan kecil rutin yang melibatkan pelaksana lini depan.',
            ],
          },
        ],
        competencyCheck: 'Mampu membedakan gejala, tindakan kuratif cepat, dan akar penyebab sistemik menggunakan siklus PDCA.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu mengeksekusi analisis Pareto 80/20, Diagram Ishikawa (Fishbone 6M), 5 Whys terverifikasi fakta, serta menyusun laporan pemecahan masalah A3 dan rencana CAPA.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Prioritisasi Pareto & Bedah Sebab-Akibat (Fishbone + 5 Whys)',
            body: 'Ketika berhadapan dengan puluhan komplain atau jenis cacat, gunakan Prinsip Pareto (80/20) untuk menemukan 20% kategori penyebab yang menyumbang 80% total kerugian. Setelah satu masalah prioritas dipilih, lakukan brainstorming terstruktur memakai Diagram Fishbone 6M (Man, Machine, Material, Method, Measurement, Mother Nature/Environment) guna memetakan seluruh potensi sebab. Dari cabang paling dominan, telusuri 5 Whys dengan syarat mutlak: setiap jawaban "Mengapa?" wajib dibuktikan dengan fakta observasi langsung (Genba), bukan tebakan.',
            keyPoints: [
              '5 Whys yang berakhir pada "karena operator lalai" adalah analisis gagal—teruskan hingga menemukan kegagalan sistem, alat kerja, atau pelatihan.',
              'Gunakan laporan Toyota A3 (1 lembar terstruktur: Latar Belakang -> Kondisi Kini -> Sasaran -> RCA -> Rencana CAPA -> Follow-up) sebagai alat komunikasi keputusan.',
            ],
          },
          {
            heading: '2. Merancang CAPA & Menguji Efektivitas (Verification of Effectiveness)',
            body: 'Corrective & Preventive Action (CAPA) harus spesifik: memiliki satu pemilik, tenggat waktu, dan indikator keberhasilan. Sebuah tiket Issue tidak boleh ditutup hanya karena "pelatihan sudah diadakan" atau "SOP sudah dicetak". Penutupan CAPA wajib melewati Verification of Effectiveness (VoE): membuktikan bahwa setelah 30–60 hari, tingkat kejadian masalah benar-benar turun melewati ambang batas aman.',
            keyPoints: [
              'Terapkan Poka-Yoke (mistake-proofing) untuk membuat kesalahan manusia mustahil atau langsung terdeteksi secara fisik/sistem.',
              'Kunci revisi SOP ke sistem pengendali dokumen agar perbaikan tidak menguap saat pergantian staf.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun analisis Pareto, Fishbone 6M, 5 Whys berbasis fakta, dan dokumen A3 dengan kriteria VoE.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu memimpin proyek Six Sigma DMAIC untuk menurunkan variabilitas proses kompleks, merancang FMEA (Failure Mode and Effects Analysis), dan membangun sistem Issue-to-Learning organisasi.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Six Sigma DMAIC & Pengendalian Variabilitas Proses',
            body: 'Pada masalah kronis yang tidak selesai dengan PDCA sederhana—misalnya fluktuasi kadar mutu kimiawi atau keterlambatan rantai pasok multi-vendor—manajemen menggunakan pendekatan DMAIC (Define, Measure, Analyze, Improve, Control). Fokus Six Sigma bukan hanya memperbaiki rata-rata (mean), tetapi memangkas simpangan baku/variabilitas proses karena pelanggan merasakan setiap kejadian ekstrem, bukan angka rata-rata. Alat statistik seperti kapabilitas proses (Cp/Cpk) dan Design of Experiments menguji interaksi antar variabel penyebab secara ilmiah.',
            keyPoints: [
              'Fase Measure wajib memvalidasi akurasi alat ukur terlebih dahulu (Measurement System Analysis / Gage R&R) sebelum menganalisis data.',
              'Fase Control mengunci perbaikan melalui Control Plan dan Statistical Process Control (SPC) chart.',
            ],
          },
          {
            heading: '2. FMEA Proaktif & Institusionalisasi Lessons Learned',
            body: 'Organisasi kelas dunia beralih dari pemecahan masalah reaktif ke pencegahan proaktif menggunakan Failure Mode and Effects Analysis (FMEA), menghitung Risk Priority Number (RPN = Severity x Occurrence x Detection) sebelum proses atau produk baru diluncurkan. Seluruh hasil A3 dan DMAIC diarsipkan menjadi Knowledge Base pembelajaran organisasi agar kesalahan di satu cabang tidak terulang di cabang lain.',
            keyPoints: [
              'Prioritaskan redesain Poka-Yoke pada mode kegagalan dengan Severity tinggi meskipun Occurrence rendah.',
              'Hubungkan setiap Issue berulang lintas departemen dengan tinjauan desain struktur proses & KPI.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun proyek DMAIC, menghitung Risk Priority Number (FMEA), dan mendesain mekanisme Control Plan.',
      },
    },
    academicTheories: [
      {
        name: 'System of Profound Knowledge & PDCA Cycle',
        theorist: 'W. Edwards Deming & Walter A. Shewhart',
        yearOrEra: '1939 / 1986',
        coreConcept: 'Sebagian besar masalah kinerja (~94% menurut Deming) berasal dari sistem dan proses, bukan kesalahan niat individu; perbaikan membutuhkan siklus eksperimen ilmiah Plan-Do-Check-Act.',
        businessRelevance: 'Menghentikan budaya menyalahkan karyawan dan mengalihkan fokus ke perbaikan desain sistem kerja.',
      },
      {
        name: 'Toyota Production System & Genchi Genbutsu',
        theorist: 'Taiichi Ohno & Eiji Toyoda',
        yearOrEra: '1950–1980s',
        coreConcept: 'Pemecahan masalah sejati menuntut pergi langsung ke lapangan nyata (Genba), melihat fakta fisik, bertanya 5 Whys hingga akar sistem, dan memasang Poka-Yoke.',
        businessRelevance: 'Meningkatkan kecepatan dan ketepatan diagnosis masalah operasional dibandingkan rapat di ruang tertutup.',
      },
      {
        name: 'Six Sigma & Reduction of Variation',
        theorist: 'Bill Smith & Mikel Harry (Motorola / GE)',
        yearOrEra: '1986 / 1995',
        coreConcept: 'Kualitas tinggi dicapai dengan menekan variasi proses melalui metodologi statistik terstruktur DMAIC menuju < 3.4 cacat per juta peluang.',
        businessRelevance: 'Krusiall untuk industri manufaktur presisi, layanan keuangan, dan logistik volume tinggi.',
      },
    ],
    frameworks: [
      {
        name: 'A3 Problem Solving + Fishbone & 5 Whys',
        purpose: 'Menyelesaikan masalah operasional kronis dengan alur logis berbasis fakta dalam satu dokumen ringkas.',
        steps: [
          'Define Gap: Bandingkan kondisi aktual vs target secara kuantitatif.',
          'Break Down: Gunakan Pareto 80/20 untuk mengisolasi 1 kontributor terbesar.',
          'Root Cause: Petakan 6M di Fishbone dan verifikasi rantai 5 Whys di lapangan.',
          'CAPA & Check: Terapkan countermeasures dan verifikasi efektivitas pasca 30 hari sebelum tutup kasus.',
        ],
        whenToUse: 'Setiap kali KPI berstatus Kritis atau terjadi insiden mutu/komplain berulang.',
        commonPitfall: 'Menuliskan solusi yang sudah dipilih di kepala sebelum melakukan analisis akar penyebab.',
      },
      {
        name: 'FMEA (Failure Mode and Effects Analysis)',
        purpose: 'Mengidentifikasi dan memitigasi potensi kegagalan proses secara proaktif sebelum terjadi kerusakan di tangan pelanggan.',
        steps: [
          'Daftarkan setiap langkah proses dari SOP.',
          'Identifikasi potensi kegagalan (Failure Mode) dan dampaknya terhadap pelanggan.',
          'Nilai Severity (1–10), Occurrence (1–10), dan Detection (1–10) untuk menghitung RPN.',
          'Wajibkan desain mitigasi (Poka-Yoke/sensor) untuk semua item dengan RPN > 100 atau Severity >= 9.',
        ],
        whenToUse: 'Saat peluncuran produk baru, instalasi mesin baru, atau perubahan alur SOP besar.',
        commonPitfall: 'Menurunkan skor Detection hanya dengan menambah instruksi "operator harus lebih teliti".',
      },
    ],
    formulas: [
      {
        code: 'PS_FMEA_RPN',
        name: 'FMEA Risk Priority Number (RPN)',
        expressionDisplay: 'severity * occurrence * detection',
        evalExpression: 'severity * occurrence * detection',
        resultUnit: 'Poin RPN (1 - 1000)',
        interpretationGuide: '1–49: Risiko rendah | 50–119: Perlu kontrol standar | >= 120 atau Severity >= 9: Wajib desain ulang/Poka-Yoke segera sebelum proses berjalan.',
        workedExample: 'Kesalahan pemasangan segel kemasan: Severity = 8 (produk bocor/basi), Occurrence = 5 (terjadi beberapa kali/bulan), Detection = 6 (inspeksi visual acak sulit melihat celah mikro) -> RPN = 8 * 5 * 6 = 240 (Prioritas Tinggi).',
        variables: [
          { key: 'severity', label: 'Severity — Dampak Kegagalan (1-10)', unit: 'Skala', defaultValue: 8, min: 1, max: 10, step: 1 },
          { key: 'occurrence', label: 'Occurrence — Frekuensi Kejadian (1-10)', unit: 'Skala', defaultValue: 5, min: 1, max: 10, step: 1 },
          { key: 'detection', label: 'Detection — Kesulitan Terdeteksi Sebelum Lolos (1-10)', unit: 'Skala', defaultValue: 6, min: 1, max: 10, step: 1 },
        ],
      },
      {
        code: 'PS_COPQ',
        name: 'Cost of Poor Quality (COPQ) Ratio',
        expressionDisplay: '((internal_fail + external_fail + appraisal_cost) / total_revenue) * 100',
        evalExpression: '((internal_fail + external_fail + appraisal_cost) / total_revenue) * 100',
        resultUnit: '% dari Pendapatan',
        interpretationGuide: 'Pada perusahaan tradisional, COPQ sering menyedot 15–25% pendapatan (tersembunyi dalam rework, scrap, retur, dan diskon komplain). Target kelas dunia < 3–5%.',
        workedExample: 'Scrap/rework internal Rp120 jt + retur/klaim garansi eksternal Rp90 jt + biaya inspeksi manual Rp40 jt dari omzet Rp2.500 jt -> COPQ = (250 / 2500) * 100 = 10% omzet.',
        variables: [
          { key: 'internal_fail', label: 'Biaya Kegagalan Internal (Scrap/Rework)', unit: 'Rp Juta', defaultValue: 120, min: 0, max: 5000, step: 10 },
          { key: 'external_fail', label: 'Biaya Kegagalan Eksternal (Retur/Garansi)', unit: 'Rp Juta', defaultValue: 90, min: 0, max: 5000, step: 10 },
          { key: 'appraisal_cost', label: 'Biaya Inspeksi & Uji Manual', unit: 'Rp Juta', defaultValue: 40, min: 0, max: 5000, step: 5 },
          { key: 'total_revenue', label: 'Total Pendapatan Periode', unit: 'Rp Juta', defaultValue: 2500, min: 100, max: 50000, step: 100 },
        ],
      },
    ],
    processDiagram: {
      title: 'Alur Issue Management, RCA & Verifikasi CAPA Tertutup',
      subtitle: 'Memastikan setiap insiden menghasilkan perbaikan sistem permanen yang teruji.',
      nodes: [
        {
          id: 'ps1',
          stepNo: '01',
          title: 'Deteksi & Containment',
          actor: 'Ops / QA / KPI Engine',
          inputs: 'Deviasi KPI kritis, komplain pelanggan, atau insiden lantai kerja',
          outputs: 'Tiket Issue resmi + karantina produk/proses terdampak agar dampak berhenti',
          controlPoint: 'Maksimal 24 jam sejak terdeteksi harus ada containment action',
          ebosNav: 'domain-16',
        },
        {
          id: 'ps2',
          stepNo: '02',
          title: 'Investigasi Genba (Pareto & 5 Whys)',
          actor: 'Problem Owner & Cross-Func Team',
          inputs: 'Data historis 3 bulan, observasi langsung lapangan, log mesin/sistem',
          outputs: 'Diagram Fishbone & rantai 5 Whys tervalidasi fakta',
          controlPoint: 'Dilarang menyimpulkan "human error" sebagai akar penyebab akhir',
          ebosNav: 'domain-16',
        },
        {
          id: 'ps3',
          stepNo: '03',
          title: 'Eksekusi CAPA & Poka-Yoke',
          actor: 'Action Owners',
          inputs: 'Rencana tindakan korektif & pencegahan berbatas waktu',
          outputs: 'Perubahan alat/sistem, revisi SOP, dan pelatihan ulang berbasis bukti',
          controlPoint: 'Setiap item CAPA memiliki tenggat dan bukti implementasi fisik/digital',
          ebosNav: 'domain-13',
        },
        {
          id: 'ps4',
          stepNo: '04',
          title: 'Verification of Effectiveness (VoE)',
          actor: 'QA / Internal Audit',
          inputs: 'Tren KPI 30–60 hari pasca implementasi CAPA',
          outputs: 'Status Issue Closed Verified + arsip Knowledge Base PDCA',
          controlPoint: 'Jika KPI kambuh dalam 60 hari, tiket dibuka ulang dengan eskalasi level manajer',
          ebosNav: 'domain-20',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Toyota Georgetown & Konsep Andon Cord',
      industry: 'Manufaktur Otomotif Global',
      context: 'Pada lini perakitan massal konvensional, jalur produksi tidak pernah dihentikan karena diukur hanya dari volume unit keluar per jam—akibatnya cacat menumpuk di gudang akhir.',
      challenge: 'Menurunkan biaya rework masif dan menanamkan perbaikan kualitas langsung di sumber masalah.',
      intervention: 'Toyota memberi otoritas kepada setiap operator lini untuk menarik tali Andon guna menghentikan jalur ketika anomali terdeteksi, memicu kedatangan Team Leader dalam hitungan detik untuk analisis 5 Whys di tempat dan pemasangan Poka-Yoke.',
      measurableResult: 'Tingkat cacat kendaraan dan jam rework per unit di pabrik Toyota konsisten jauh lebih rendah dibanding pabrik tradisional sekaligus meningkatkan produktivitas bersih.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Kasus Scrap Line B & Revisi SOP-OPS-012)',
      industry: 'Pabrikasi Komponen Logam SME',
      context: 'Scrap Rate Line B melonjak ke 3.1% (melampaui batas kritis 2.9%) yang memicu kerugian material Rp42 juta dalam sebulan.',
      challenge: 'Supervisor awalnya hanya menegur operator potong dan mewajibkan sortir manual di akhir shift, tetapi cacat terus berulang.',
      intervention: 'Lewat Domain 16 EBOS, tim melakukan 5 Whys berbasis Genba: cacat ukuran potong terjadi karena sensor penghenti mekanis bergeser setelah 400 siklus akibat tidak adanya cek kalibrasi antar-shift. Tim memasang pin pengunci fisik (Poka-Yoke) dan memperbarui `SOP-OPS-012` untuk inspeksi inline awal shift.',
      measurableResult: 'Setelah 45 hari Verification of Effectiveness, Scrap Rate turun stabil ke 1.7% dan biaya inspeksi sortir akhir berkurang Rp18 juta/bulan.',
    },
    scalingMatrix: [
      {
        dimension: 'Metode Pemecahan Masalah',
        umkm: 'Buku catatan keluhan harian + 5 Whys sederhana pada rapat pagi 15 menit.',
        menengah: 'Issue Register digital terintegrasi KPI, A3 Report, Fishbone, dan verifikasi CAPA 30 hari.',
        enterprise: 'Program Six Sigma Black/Green Belt, proyek DMAIC lintas pabrik, SPC otomatis, dan database FMEA.',
      },
      {
        dimension: 'Pencegahan Kesalahan',
        umkm: 'Checklist visual & label warna di area kerja.',
        menengah: 'Poka-Yoke mekanis/validasi formulir digital & audit kepatuhan SOP bulanan.',
        enterprise: 'Sensor IoT inline error-proofing, automated interlock sistem ERP/MES, dan audit ISO terintegrasi.',
      },
      {
        dimension: 'Pengukuran Biaya Mutu',
        umkm: 'Catat total nilai barang rusak/retur bulanan secara terpisah.',
        menengah: 'Pelacakan COPQ (Scrap, Rework, Retur) di laporan Cost Center bulanan.',
        enterprise: 'Akuntansi biaya mutu lengkap (Prevention, Appraisal, Internal & External Failure) terhubung ke P&L.',
      },
    ],
    templates: [
      {
        title: 'Formulir A3 Problem Solving & Verification of Effectiveness',
        format: 'Worksheet',
        description: 'Templat lengkap A3 dari perumusan masalah hingga verifikasi efektivitas CAPA.',
        templateContent: `=== A3 PROBLEM SOLVING WORKSHEET ===
Judul Masalah & Kode Issue : [ISS-2026-XXX] | KPI Terdampak: [KPI-XXX]
1. Latar Belakang & Gap    : Target [__] vs Aktual [__] | Dampak Biaya (COPQ): Rp [_____]
2. Pareto Fokus            : 80% masalah berasal dari [kategori/mesin/cabang spesifik]
3. Analisis 5 Whys (Fakta) :
   Why 1: [Gejala langsung teramati]
   Why 2: [Penyebab proses]
   Why 3: [Penyebab alat/metode]
   Why 4: [Penyebab kontrol]
   Why 5 (Root Cause): [Kegagalan sistem/SOP/desain spesifik]
4. Rencana CAPA            : [Aksi] | [Owner] | [Due Date] | [Poka-Yoke/SOP Rev]
5. Verifikasi (VoE 30 Hari): Nilai KPI setelah perbaikan = [__] -> Status: [Verified / Re-open]`,
      },
    ],
    exercise: {
      title: 'Investigasi 5 Whys & Kalkulasi Prioritas FMEA',
      scenario: 'Sebuah usaha katering korporat ("Prima Rasa Catering") menerima 14 komplain dalam sebulan akibat lauk pesanan klien B2B basi sebelum makan siang. Dalam investigasi awal, manajer dapur menyalahkan "kurir pengantar kurang cepat". Namun saat dicek di lapangan: kotak makanan panas langsung ditutup rapat sebelum uap keluar (kondensasi), karena tim dapur terburu-buru mengejar jadwal muat mobil, akibat mesin pendingin cepat (blast chiller) rusak sebulan lalu dan anggaran servisnya belum diajukan.',
      tasks: [
        '1. Susun rantai 5 Whys yang tepat hingga menemukan akar penyebab sistemiknya (bukan menyalahkan kurir).',
        '2. Hitung RPN untuk kegagalan "Penutupan boks makanan dalam kondisi panas" jika Severity = 9 (keracunan/hilang kontrak), Occurrence = 6, dan Detection = 8 (tidak ada cek suhu sebelum segel).',
        '3. Tentukan minimal 1 solusi Poka-Yoke fisik/proses dan kriteria Verification of Effectiveness 30 hari.',
      ],
      modelAnswer: '1. Why 1: Lauk cepat basi -> Why 2: Terjadi kondensasi uap air dalam kotak tertutup -> Why 3: Makanan ditutup saat suhu masih > 55°C -> Why 4: Blast chiller rusak dan tidak ada gerbang cek suhu wajib -> Why 5 (Root Cause): Tidak adanya SOP preventive maintenance peralatan kritis serta tiadanya Hold Point inspeksi suhu sebelum pengemasan.\n2. RPN = 9 * 6 * 8 = 432 (Kritis ekstrem).\n3. Poka-Yoke: Pasang stiker termometer / kewajiban scan suhu max 30°C pada batch kemasan sebelum sistem cetak resi kurir aktif (Detection turun ke 2), serta kontrak servis preventif blast chiller. VoE: 0 komplain basi selama 30 hari berturut-turut dan 100% batch tercatat suhunya.',
      aiTutorHint: 'Minta AI Tutor meninjau apakah rantai 5 Whys Anda sudah bebas dari tuduhan personal dan mengarah pada perbaikan sistem.',
    },
    quiz: [
      {
        id: 'q05-1',
        depth: 'Fundamental',
        question: 'Seorang manajer mengganti produk yang cacat untuk pelanggan yang komplain, lalu menegur staf agar lebih berhati-hati. Mengapa tindakan ini belum memenuhi prinsip CAPA?',
        options: [
          'Karena tidak mengenakan denda gaji kepada staf tersebut',
          'Karena hanya melakukan correction cepat tanpa menemukan akar penyebab sistemik dan mengubah proses agar cacat tidak terulang',
          'Karena pelanggan seharusnya diminta menanggung setengah biaya kirim',
          'Karena komplain hanya boleh ditangani oleh auditor eksternal',
        ],
        correctIndex: 1,
        explanation: 'Mengganti barang cacat hanyalah Containment/Correction. Corrective & Preventive Action menuntut eliminasi akar penyebab di sistem/SOP.',
      },
      {
        id: 'q05-2',
        depth: 'Intermediate',
        question: 'Kapan sebuah tiket Issue dan CAPA secara sah boleh dinyatakan "Closed Verified"?',
        options: [
          'Segera setelah dokumen revisi SOP ditandatangani manajer',
          'Sesaat setelah rapat brainstorming Fishbone selesai',
          'Setelah aksi perbaikan berjalan dan pengukuran ulang membuktikan masalah tidak berulang pada periode verifikasi (mis. 30–60 hari)',
          'Ketika batas waktu kuartal kalender sudah berakhir',
        ],
        correctIndex: 2,
        explanation: 'Verification of Effectiveness (VoE) mensyaratkan bukti empiris bahwa KPI atau tingkat insiden membaik secara stabil pasca-intervensi.',
      },
      {
        id: 'q05-3',
        depth: 'Advanced',
        question: 'Dalam analisis FMEA, sebuah mode kegagalan memiliki Severity = 9, Occurrence = 2, dan Detection = 8 (RPN = 144). Mengapa kita tidak cukup hanya menurunkan Occurrence tanpa memperbaiki mekanisme deteksi/pencegahan?',
        options: [
          'Karena Severity 9 menunjukkan dampak katastropik (keselamatan/kepatuhan/kehilangan klien utama) yang tetap tak dapat ditoleransi walau jarang terjadi',
          'Karena rumus RPN tidak mengizinkan Occurrence bernilai di bawah 5',
          'Karena Detection selalu berbanding lurus dengan harga jual produk',
          'Karena standar ISO melarang penilaian di bawah 100',
        ],
        correctIndex: 0,
        explanation: 'Pada FMEA, Severity tinggi (>= 9) menuntut perhatian wajib melalui desain Poka-Yoke/kontrol otomatis terlepas dari rendahnya frekuensi historis.',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan Containment/Correction, Root Cause Analysis, dan Preventive Action.',
      'Saya mampu mempraktikkan Pareto 80/20, Fishbone 6M, dan 5 Whys berbasis fakta tanpa menyalahkan individu.',
      'Saya dapat menghitung FMEA RPN, COPQ, dan menetapkan kriteria Verification of Effectiveness sebelum menutup masalah.',
    ],
    references: [
      { category: 'Buku', citation: 'Liker, J. K. (2004). The Toyota Way: 14 Management Principles from the World’s Greatest Manufacturer. McGraw-Hill.', focus: 'Genchi Genbutsu, 5 Whys, Poka-Yoke, dan Kaizen' },
      { category: 'Buku', citation: 'Shook, J. (2008). Managing to Learn: Using the A3 Management Process to Solve Problems. Lean Enterprise Institute.', focus: 'Metodologi pelaporan dan pemecahan masalah A3' },
      { category: 'Buku', citation: 'Deming, W. E. (1986). Out of the Crisis. MIT Press.', focus: 'Siklus PDCA dan penyebab sistemik kualitas' },
      { category: 'Standar Profesional', citation: 'AIAG & VDA FMEA Handbook & ISO 9001:2015 Klausul 10.2 (Nonconformity and Corrective Action).', focus: 'Standar internasional FMEA dan pengelolaan CAPA' },
    ],
  },

  /* ==========================================================================
   * MODUL 06: Business Process & Operational Excellence
   * ==========================================================================*/
  {
    id: 'mod-06',
    number: '06',
    title: 'Business Process & Operational Excellence',
    subtitle: 'Merancang taksonomi proses APQC, SOP terkendali, pemetaan Value Stream, eliminasi 8 Waste Lean, teori hambatan (TOC), dan tata kelola SLA.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-12', label: 'Domain 12 · Operations & 9 Industry Templates' },
      { nav: 'domain-13', label: 'Domain 13 · Process & SOP' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami konsep bisnis sebagai rangkaian proses end-to-end, komponen SIPOC, dan mengapa SOP dibutuhkan sebagai landasan konsistensi tanpa mematikan kelincahan.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Berpikir Berbasis Proses (Process Thinking) & SIPOC',
            body: 'Pelanggan tidak peduli dengan struktur departemen internal Anda; pelanggan hanya merasakan aliran proses horizontal—mulai dari saat memesan hingga barang diterima dan dibayar (Order-to-Cash). Setiap proses dapat dibedah secara cepat dengan kerangka SIPOC: Suppliers (pemasok input), Inputs (bahan/data), Process (langkah transformasi), Outputs (hasil produk/dokumen), dan Customers (penerima internal maupun eksternal).',
            keyPoints: [
              'Proses inti (Core Processes): Menghasilkan nilai langsung bagi pelanggan (Produksi, Penjualan, Pemenuhan Pesanan).',
              'Proses pendukung (Support Processes): Menjaga daya hidup proses inti (Akuntansi, HR, IT, Maintenance).',
            ],
          },
          {
            heading: '2. Fungsi Sejati Standard Operating Procedure (SOP)',
            body: 'SOP bukanlah buku tebal berdebu untuk pajangan sertifikasi. Seperti dikatakan Taiichi Ohno, "Di mana tidak ada standar, di situ tidak mungkin ada perbaikan." SOP mengunci cara kerja terbaik yang diketahui saat ini, memangkas waktu pelatihan staf baru hingga 60%, mencegah ketergantungan pada satu "karyawan bintang", dan menjadi titik referensi saat terjadi penyimpangan mutu.',
            keyPoints: [
              'SOP yang efektif singkat, visual (flowchart/BPMN), mencantumkan batas SLA, pemilik peran, dan titik kontrol kualitas.',
              'SOP wajib dikendalikan nomor versinya agar staf tidak memakai prosedur lama yang sudah usang.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun diagram SIPOC dan kerangka SOP operasional yang jelas dengan pemilik, SLA, serta titik kontrol.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu memetakan Value Stream Mapping (VSM), mengidentifikasi 8 Pemborosan (TIMWOODS), menerapkan Theory of Constraints (Bottleneck), serta menghitung OEE dan Cycle Time.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Lean Operations: Memburu 8 Waste (TIMWOODS) dengan Value Stream Mapping',
            body: 'Dalam hampir semua proses kantor maupun pabrik, hanya 5% hingga 20% total waktu tunggu pelanggan yang benar-benar merupakan Value-Added Time (waktu saat nilai sedang diciptakan); sisanya adalah Non-Value-Added (Waste). Kerangka Lean mengklasifikasikan 8 jenis pemborosan (akronim TIMWOODS): Transportation, Inventory berlebih, Motion tak perlu, Waiting (antrean persetujuan/mesin), Overproduction, Overprocessing (kerja berulang/data ganda), Defects, dan Unused Skills (bakat staf terbuang).',
            keyPoints: [
              'Gunakan Value Stream Mapping (VSM) untuk memisahkan Processing Time dan Waiting Time di setiap stasiun proses.',
              'Terapkan sistem Pull/Kanban guna mencegah Overproduction dan penumpukan modal kerja di gudang.',
            ],
          },
          {
            heading: '2. Theory of Constraints (Eliyahu Goldratt)',
            body: 'Sebuah rantai tidak pernah lebih kuat daripada mata rantai terlemahnya. Dalam aliran produksi maupun persetujuan proyek, peningkatan kecepatan di stasiun yang bukan Bottleneck hanyalah ilusi yang justru menimbun antrean di depan Bottleneck! Lima langkah fokus TOC: (1) Identifikasi kendala sistem; (2) Eksploitasi kapasitas kendala agar bekerja 100% produktif; (3) Subordinasikan stasiun lain mengikuti ritme kendala; (4) Elevasi kapasitas kendala jika masih kurang; (5) Ulangi saat kendala berpindah.',
            keyPoints: [
              'Satu jam yang hilang di mesin Bottleneck adalah satu jam hilang bagi output seluruh pabrik.',
              'Ukur Overall Equipment Effectiveness (OEE = Availability x Performance x Quality) untuk memaksimalkan aset kritis.',
            ],
          },
        ],
        competencyCheck: 'Mampu menghitung Process Cycle Efficiency (PCE), OEE, dan mengidentifikasi langkah perbaikan Bottleneck lewat VSM.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang Enterprise Process Architecture berbasis APQC PCF, mengonfigurasi modularitas operasi lintas industri (9 template sektor), serta mengaudit SLA & Process Compliance.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Standarisasi Taksonomi APQC & BPMN 2.0 Enterprise',
            body: 'Pada skala multi-unit atau korporasi, proses bisnis dikatalogkan ke dalam taksonomi baku seperti APQC Process Classification Framework (PCF): Level 1 Category (mis. 4.0 Deliver Physical Products), Level 2 Process Group, Level 3 Process, dan Level 4 Activity/SOP. Pemodelan lintas departemen menggunakan notasi standar BPMN 2.0 (Swimlanes per peran, Exclusive/Parallel Gateways, Exception Events) sehingga aturan bisnis dapat langsung diterjemahkan menjadi alur otomatisasi sistem digital.',
            keyPoints: [
              'Setiap proses L3 wajib memiliki Process Owner tunggal dan indikator kepatuhan (Compliance %) berbasis audit aktual.',
              'Integrasikan titik kontrol risiko dan verifikasi akuntansi langsung sebagai Gateway di dalam BPMN.',
            ],
          },
          {
            heading: '2. Modular Industry Operations & Sales-Operations Planning (S&OP)',
            body: 'Prinsip keunggulan operasional bersifat universal, namun konfigurasi metriknya bervariasi tajam per industri: F&B bertumpu pada Food Cost % & Shelf-Life Waste; Rental Alat Berat pada Fleet Utilization & Preventive MTBF; Jasa/Shoecare pada Turnaround Time SLA & First-Time Right; Konstruksi pada Earned Value & Progress Variance. S&OP bulanan menyatukan proyeksi permintaan Sales dengan kapasitas produksi, pengadaan material, dan batas modal kerja Finance.',
            keyPoints: [
              'Hindari silo antara janji komersial dan kapasitas lantai operasi dengan siklus S&OP terkunci.',
              'Pantau Service Level Agreement (SLA) internal antar-departemen sama ketatnya dengan SLA ke pelanggan eksternal.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang arsitektur proses L1–L3 APQC beserta kontrol SLA lintas-industri dan siklus S&OP.',
      },
    },
    academicTheories: [
      {
        name: 'Lean Thinking & Elimination of Muda (Waste)',
        theorist: 'James P. Womack, Daniel T. Jones & Taiichi Ohno',
        yearOrEra: '1990 / 1996',
        coreConcept: 'Spesifikasi nilai dari sudut pandang pelanggan, pemetaan aliran nilai (Value Stream), menciptakan aliran mulus berbasis tarikan (Pull), menuju kesempurnaan tanpa pemborosan.',
        businessRelevance: 'Memangkas lead time pengiriman dan membebaskan kas yang terikat di persediaan berlebih.',
      },
      {
        name: 'Theory of Constraints (TOC)',
        theorist: 'Eliyahu M. Goldratt',
        yearOrEra: '1984 (The Goal)',
        coreConcept: 'Kinerja throughput seluruh sistem dibatasi oleh sangat sedikit simpul hambatan (constraints/bottlenecks); optimasi lokal di luar kendala justru memperburuk sistem.',
        businessRelevance: 'Mengarahkan investasi kapasitas dan tenaga perbaikan tepat pada titik yang mendongkrak output total.',
      },
      {
        name: 'Business Process Reengineering (BPR) & BPM',
        theorist: 'Michael Hammer & James Champy',
        yearOrEra: '1993',
        coreConcept: 'Merancang ulang proses bisnis lintas sekat fungsional secara mendasar agar selaras dengan hasil pelanggan, bukan sekadar mengotomatiskan alur usang.',
        businessRelevance: 'Mencegah kesalahan fatal "mengdigitalisasi proses yang sejak awal penuh pemborosan".',
      },
    ],
    frameworks: [
      {
        name: 'APQC PCF + SIPOC + BPMN Process Control',
        purpose: 'Menstrukturkan seluruh proses organisasi dari level strategis hingga SOP harian beserta metrik kepatuhannya.',
        steps: [
          'Klasifikasikan proses pada Level 1–3 mengacu pada APQC Process Classification Framework.',
          'Petakan SIPOC dan Swimlane peran untuk mengidentifikasi setiap serah-terima (handoff) antar divisi.',
          'Tetapkan SLA waktu tunggu maksimal di tiap serah-terima serta titik kontrol mutu (Hold Point).',
          'Publikasikan sebagai SOP ber-versi dan pantau tingkat kepatuhan (%) lewat audit sampel rutin.',
        ],
        whenToUse: 'Saat skalabilitas operasi macet, serah terima antar tim lambat, atau persiapan implementasi ERP/EBOS.',
        commonPitfall: 'Membuat SOP terlalu teoretis hingga 40 halaman yang tidak pernah dibaca operator lapangan.',
      },
      {
        name: 'Value Stream Mapping (VSM) & Bottleneck Analysis',
        purpose: 'Mengukur rasio waktu bernilai tambah dibanding total lead time dan mematahkan hambatan kapasitas.',
        steps: [
          'Telusuri satu pesanan pelanggan secara fisik dari masuk order hingga terima barang.',
          'Catat Cycle Time (waktu proses aktif) vs Waiting Time (waktu diam/antre) di tiap tahap.',
          'Hitung Process Cycle Efficiency (PCE) dan temukan stasiun dengan antrean terpanjang (Bottleneck).',
          'Eliminasi waste TIMWOODS di sekitar Bottleneck agar output sistem keseluruhan langsung naik.',
        ],
        whenToUse: 'Ketika Lead Time ke pelanggan kalah dari pesaing atau kapasitas terasa penuh padahal omzet stagnan.',
        commonPitfall: 'Membeli mesin tambahan untuk stasiun kerja yang bukan bottleneck.',
      },
    ],
    formulas: [
      {
        code: 'OPS_OEE',
        name: 'Overall Equipment Effectiveness (OEE)',
        expressionDisplay: '(avail_pct / 100) * (perf_pct / 100) * (qual_pct / 100) * 100',
        evalExpression: '(avail_pct / 100) * (perf_pct / 100) * (qual_pct / 100) * 100',
        resultUnit: '% OEE',
        interpretationGuide: '< 60%: Inefisiensi berat (banyak downtime/scrap) | 60%–75%: Rata-rata industri berkembang | >= 85%: World-Class Manufacturing.',
        workedExample: 'Availability 90%, Performance speed 88%, Quality First-Pass 97% -> OEE = 0.90 * 0.88 * 0.97 * 100 = 76.8%.',
        variables: [
          { key: 'avail_pct', label: 'Availability (Waktu Jalan / Jadwal)', unit: '%', defaultValue: 90, min: 10, max: 100, step: 1 },
          { key: 'perf_pct', label: 'Performance (Kecepatan Aktual vs Ideal)', unit: '%', defaultValue: 88, min: 10, max: 100, step: 1 },
          { key: 'qual_pct', label: 'Quality (Produk Lolos Pertama / Total)', unit: '%', defaultValue: 97, min: 10, max: 100, step: 0.5 },
        ],
      },
      {
        code: 'OPS_PCE',
        name: 'Process Cycle Efficiency (VSM Lean Ratio)',
        expressionDisplay: '(value_add_hours / total_lead_hours) * 100',
        evalExpression: '(value_add_hours / total_lead_hours) * 100',
        resultUnit: '% Efisiensi Aliran',
        interpretationGuide: 'Proses non-Lean umumnya hanya 2%–10% (90% waktu habis untuk menunggu antrean/approval). Transformasi Lean menargetkan > 25% untuk proses fisik dan > 40% untuk layanan/kantor.',
        workedExample: 'Total waktu produksi aktif (value-added) membuat 1 batch adalah 6 jam, namun total waktu dari PO masuk hingga barang terkirim adalah 120 jam (5 hari) -> PCE = (6 / 120) * 100 = 5.0%.',
        variables: [
          { key: 'value_add_hours', label: 'Total Waktu Bernilai Tambah (Active Work)', unit: 'Jam', defaultValue: 6, min: 0.5, max: 200, step: 0.5 },
          { key: 'total_lead_hours', label: 'Total Lead Time (Order s.d. Kirim)', unit: 'Jam', defaultValue: 120, min: 1, max: 1000, step: 2 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Aliran Nilai End-to-End (Order-to-Delivery Control)',
      subtitle: 'Integrasi S&OP, eksekusi operasi modular, titik kontrol kualitas, dan tata kelola SOP.',
      nodes: [
        {
          id: 'op1',
          stepNo: '01',
          title: 'Order Intake & S&OP Check',
          actor: 'Sales & PPIC',
          inputs: 'Order pelanggan, forecast permintaan, jadwal kapasitas pabrik/jasa',
          outputs: 'Work Order terjadwal dengan tanggal janji realistis (ATP)',
          controlPoint: 'Order khusus wajib lolos cek kapasitas Bottleneck sebelum konfirmasi',
          ebosNav: 'domain-09',
        },
        {
          id: 'op2',
          stepNo: '02',
          title: 'Material & Resource Readiness',
          actor: 'Procurement & Inventory',
          inputs: 'Bill of Materials (BoM) / Kebutuhan tim, saldo stok gudang',
          outputs: 'Kitting material siap proses tanpa menunggu kekurangan komponen',
          controlPoint: 'Stok pengaman & Reorder Point aktif untuk mencegah lini berhenti',
          ebosNav: 'domain-12',
        },
        {
          id: 'op3',
          stepNo: '03',
          title: 'Eksekusi Sesuai SOP & Inline QC',
          actor: 'Operations & QA',
          inputs: 'SOP versi aktif (`SOP-OPS-XXX`), instruksi kerja, standar toleransi',
          outputs: 'Output selesai + catatan inspeksi inline & pencatatan scrap',
          controlPoint: 'Hold Point QA: barang tidak boleh bergeser ke tahap berikut bila gagal ukur',
          ebosNav: 'domain-13',
        },
        {
          id: 'op4',
          stepNo: '04',
          title: 'Pengiriman OTIF & Umpan Balik',
          actor: 'Logistics & Customer Service',
          inputs: 'Surat jalan, bukti serah terima digital, metrik SLA ketepatan waktu',
          outputs: 'OTIF % terukur + pemicu penagihan faktur & survei CSAT',
          controlPoint: 'Setiap keterlambatan > batas SLA otomatis masuk log deviasi operasi',
          ebosNav: 'domain-12',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Zara (Inditex) — Fast-Flow Supply Chain',
      industry: 'Ritel & Manufaktur Mode Global',
      context: 'Peritel pakaian tradisional memesan stok 6–9 bulan sebelum musim jual sehingga kerap menumpuk stok tak laku dan terpaksa diskon besar.',
      challenge: 'Memangkas lead time desain hingga rak toko agar selalu selaras dengan tren aktual sekaligus menjaga perputaran persediaan.',
      intervention: 'Zara merancang rantai nilai berorientasi aliran cepat (Lean Pull): kain mentah disimpan dalam kondisi belum diwarnai, pabrik dekat pasar Eropa beroperasi di bawah kapasitas penuh (menjaga kelenturan bottleneck), dan komunikasi harian manajer toko langsung menentukan batch produksi berikutnya.',
      measurableResult: 'Siklus desain-ke-toko dipangkas menjadi 15–21 hari (vs 6 bulan industri), menjual mayoritas barang dengan harga penuh tanpa obral masif.',
    },
    fictionalCaseStudy: {
      companyName: 'FreshBake & Roastery (Template Industri F&B + Central Kitchen)',
      industry: 'Food & Beverage Multi-Outlet',
      context: 'Memiliki 6 gerai dengan total waktu pemenuhan pesanan katering korporat mencapai 48 jam dan tingkat pemborosan bahan baku (food waste) sebesar 9,4%.',
      challenge: 'Setiap cabang membuat adonan sendiri tanpa standar ukuran, menyebabkan kelebihan stok bahan mudah rusak (Inventory Waste) dan kelambatan pengiriman pagi.',
      intervention: 'Menggunakan Template Industri F&B di Domain 12 & SOP Control Domain 13 EBOS: mengonsolidasikan persiapan bahan setengah jadi ke Central Kitchen berbasis pesanan pull harian gerai, memasang checklist FIFO, dan menetapkan standar batching.',
      measurableResult: 'Food waste turun dari 9,4% menjadi 3,2% dalam dua bulan dan penghematan HPP bahan baku mencapai Rp38 juta/bulan.',
    },
    scalingMatrix: [
      {
        dimension: 'Dokumentasi Proses',
        umkm: 'Checklist 1 halaman berfoto (One-Point Lesson) di area kerja untuk 5–10 aktivitas tersering.',
        menengah: 'Katalog 25–50 SOP ber-versi, diagram alur peran, dan jadwal audit kepatuhan kuartalan.',
        enterprise: 'Taksonomi APQC lengkap L1–L4, pemodelan BPMN 2.0, Process Mining dari log ERP.',
      },
      {
        dimension: 'Manajemen Kapasitas & Stok',
        umkm: 'Kartu stok harian & aturan Reorder Point sederhana berbasis rata-rata jual mingguan.',
        menengah: 'Perencanaan kapasitas PPIC/S&OP bulanan, pengukuran OEE/Utilisasi, dan sistem FIFO/FEFO.',
        enterprise: 'Advanced Planning & Scheduling (APS), MRP multi-gudang, dan optimasi jaringan rantai pasok.',
      },
      {
        dimension: 'Kontrol Kualitas (QA)',
        umkm: 'Inspeksi akhir sebelum serah terima barang ke pelanggan.',
        menengah: 'Inline QC Hold Point di tengah proses + pencatatan Scrap & Rework terintegrasi ke KPI.',
        enterprise: 'Statistical Process Control (SPC) otomatis, sertifikasi ISO 9001/22000, audit pemasok tier-1.',
      },
    ],
    templates: [
      {
        title: 'SOP Control & SIPOC Process Charter',
        format: 'Checklist',
        description: 'Templat perancangan SOP yang langsung terhubung ke pemilik peran, SLA, dan metrik kepatuhan.',
        templateContent: `=== SOP & PROCESS CONTROL CHARTER ===
Kode SOP       : [SOP-OPS-XXX] | Versi: [1.0] | Tanggal Efektif: [YYYY-MM-DD]
Taksonomi APQC : [Mis. 4.3 Produce / Deliver Service]
Process Owner  : [Jabatan Tunggal] | Target SLA: [__ Jam/Hari]

1. SIPOC RINGKAS:
   - Supplier -> [___] | Input -> [___]
   - Process (3-7 Langkah Inti): [1... 2... 3... (Hold Point QC di langkah #__)]
   - Output -> [___] | Customer -> [___]
2. TITIK KONTROL & RISIKO: [Apa yang dicek sebelum output lolos?]
3. METRIK KINERJA: OTIF >= [__]% | Defect <= [__]% | Compliance >= [__]%`,
      },
    ],
    exercise: {
      title: 'Audit Aliran Nilai (PCE) & Kalkulasi OEE Mesin Kritis',
      scenario: 'Sebuah bengkel fabrikasi menerima pesanan kustom yang rata-rata membutuhkan waktu tunggu 10 hari kerja (80 jam kerja efektif) dari order masuk hingga selesai kirim. Dari audit VSM ditemukan waktu pengerjaan aktual bernilai tambah hanyalah 6 jam (sisanya 74 jam habis menunggu antrean desain CAD, persetujuan diskon, pencarian plat besi di gudang, dan antrean mesin laser cutting). Sementara itu, mesin laser cutting (satu-satunya bottleneck) memiliki Availability 80%, Performance speed 85%, dan Quality rate 95%.',
      tasks: [
        '1. Hitung Process Cycle Efficiency (PCE) saat ini dan jelaskan 3 jenis waste TIMWOODS yang dominan.',
        '2. Hitung OEE mesin laser cutting dan tentukan apakah perusahaan harus langsung membeli mesin laser kedua.',
        '3. Berdasarkan Theory of Constraints, sebutkan 2 langkah paling murah untuk menaikkan output pabrik minggu ini juga.',
      ],
      modelAnswer: '1. PCE = (6 / 80) * 100 = 7.5% (92.5% waktu habis non-value-added). Waste dominan: Waiting (antrean approval & CAD), Motion/Transportation (mencari plat di gudang), dan Defects (5% ulang).\n2. OEE = 0.80 * 0.85 * 0.95 * 100 = 64.6%. Perusahaan JANGAN dulu membeli mesin baru karena mesin eksisting masih kehilangan 35.4% kapasitas akibat downtime, kecepatan rendah, dan cacat.\n3. Langkah TOC cepat: (a) Siapkan material kitting (plat besi sudah ditarik & siap sebelum order masuk mesin) sehingga Availability naik ke 92%+; (b) Pindahkan inspeksi CAD dan approval ke sebelum jadwal antrean laser agar tidak terjadi idle menunggu konfirmasi.',
      aiTutorHint: 'Diskusikan dengan AI Tutor perhitungan peningkatan kapasitas bersih apabila OEE mesin laser naik dari 64.6% menjadi 80%.',
    },
    quiz: [
      {
        id: 'q06-1',
        depth: 'Fundamental',
        question: 'Dalam kerangka SIPOC, komponen mana yang pertama kali harus ditetapkan agar suatu proses tidak memproduksi hasil yang salah sasaran?',
        options: [
          'Supplier internal saja',
          'Customers dan Outputs yang dibutuhkan pelanggan tersebut',
          'Merek perangkat lunak ERP',
          'Jumlah lembur operator',
        ],
        correctIndex: 1,
        explanation: 'Dalam praktik Lean & SIPOC, kejelasan Customer dan Output (spesifikasi nilai) menentukan desain langkah Process, Input, dan pemilihan Supplier.',
      },
      {
        id: 'q06-2',
        depth: 'Intermediate',
        question: 'Sebuah lini produksi menaikkan kecepatan kerja mesin potong (Non-Bottleneck) sebesar 40%, sementara mesin pengepakan (Bottleneck) tidak berubah kapasitasnya. Apa dampak nyata terhadap perusahaan?',
        options: [
          'Pendapatan dan arus kas langsung melonjak 40%',
          'Hanya menumpuk persediaan setengah jadi (WIP Inventory Waste) di depan mesin pengepakan dan mengikat kas kerja',
          'OEE seluruh pabrik otomatis menjadi 100%',
          'Semua waktu tunggu pelanggan menghilang',
        ],
        correctIndex: 1,
        explanation: 'Sesuai Theory of Constraints, memacu stasiun non-bottleneck hanya menghasilkan tumpukan Work-In-Process tanpa menaikkan throughput penjualan.',
      },
      {
        id: 'q06-3',
        depth: 'Advanced',
        question: 'Manakah nilai OEE yang benar jika sebuah mesin kritis memiliki Availability 85%, Performance 90%, dan Quality 96%?',
        options: ['90.3%', '73.4%', '85.0%', '79.2%'],
        correctIndex: 1,
        explanation: 'OEE = 0.85 * 0.90 * 0.96 = 0.7344 atau 73.4%.',
      },
    ],
    rubricItems: [
      'Saya dapat memetakan proses bisnis lewat SIPOC, APQC PCF, dan menyusun SOP operasional yang ringkas serta terkendali.',
      'Saya mampu membedah Value Stream Mapping, menemukan 8 Waste TIMWOODS, serta menghitung PCE dan OEE.',
      'Saya dapat menerapkan 5 langkah fokus Theory of Constraints untuk meningkatkan kapasitas sistem tanpa pemborosan CapEx.',
    ],
    references: [
      { category: 'Buku', citation: 'Goldratt, E. M., & Cox, J. (1984). The Goal: A Process of Ongoing Improvement. North River Press.', focus: 'Theory of Constraints dan manajemen bottleneck' },
      { category: 'Buku', citation: 'Womack, J. P., & Jones, D. T. (1996). Lean Thinking: Banish Waste and Create Wealth in Your Corporation. Simon & Schuster.', focus: 'Value Stream Mapping dan eliminasi pemborosan' },
      { category: 'Buku', citation: 'Rother, M., & Shook, J. (1999). Learning to See. Lean Enterprise Institute.', focus: 'Teknik praktis Value Stream Mapping' },
      { category: 'Standar Profesional', citation: 'APQC Process Classification Framework (PCF) & OMG BPMN 2.0 Specification.', focus: 'Taksonomi proses standar lintas industri dan notasi pemodelan proses' },
    ],
  },

  /* ==========================================================================
   * MODUL 07: Strategic Execution & Accountability
   * ==========================================================================*/
  {
    id: 'mod-07',
    number: '07',
    title: 'Strategic Execution & Accountability',
    subtitle: 'Menjembatani strategi ke eksekusi melalui Planning Multi-Horizon, Quarterly Rocks, PMO/Portfolio Management, Earned Value (CPI/SPI), dan Meeting Cadence.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-05', label: 'Domain 05 · Business Planning' },
      { nav: 'domain-15', label: 'Domain 15 · Execution & Projects' },
      { nav: 'domain-04', label: 'Domain 04 · Strategic Initiatives' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami "Strategy-Execution Gap", konsep Whirlwind vs Wildly Important Goals (4DX), serta disiplin Quarterly Rocks 90 hari.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Mengapa Strategi Hebat Sering Gagal di Lapangan (The Whirlwind)',
            body: 'Riset menunjukkan lebih dari 60–70% rencana strategis gagal mencapai hasil yang dijanjikan—bukan karena kurang cerdasnya rencana, melainkan kalah oleh "The Whirlwind": badai pekerjaan rutin harian yang mendesak (melayani komplain, mengurus pengiriman, membalas email, menutup kas). Tanpa pemisahan waktu dan prioritas khusus, inisiatif perubahan strategis akan selalu tertunda hingga akhir tahun.',
            keyPoints: [
              'Bedakan kerja rutin operasional (Run the Business) dengan proyek perubahan strategis (Change the Business).',
              'Prinsip 4DX: Semakin banyak prioritas sekaligus (> 3 tujuan besar), semakin sedikit yang selesai tuntas.',
            ],
          },
          {
            heading: '2. Konsep Quarterly Rocks (Siklus Eksekusi 90 Hari)',
            body: 'Tahun terlalu panjang dan memicu penundaan di Q1–Q3, sedangkan minggu terlalu pendek untuk proyek transformasi. Karena itu, sistem eksekusi modern (EOS & Scaling Up) membagi eksekusi menjadi sprint 90 hari yang disebut "Quarterly Rocks". Setiap fungsi dan individu memiliki maksimal 3–5 Rocks dengan definisi Done (selesai) yang sangat konkret, pemilik tunggal, dan tenggat hari ke-90.',
            keyPoints: [
              'Sebuah Rock harus terukur hasilnya (bukan sekadar "melakukan rapat koordinasi").',
              'Setiap Rock terhubung ke Milestone mingguan agar deviasi terlihat pada minggu ke-3, bukan minggu ke-12.',
            ],
          },
        ],
        competencyCheck: 'Mampu membedakan tugas Whirlwind rutin vs Quarterly Rocks serta merumuskan definisi Done yang terukur.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu mengeksekusi Perencanaan Multi-Horizon (3Y -> 1Y -> Quarterly -> Monthly), mengelola proyek dengan WBS, Critical Path, Kanban, serta mengukur CPI & SPI (Earned Value).',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Kaskade Rencana Multi-Horizon & Pelacakan Proyek Terstruktur',
            body: 'Rencana Strategis 3–5 tahun diterjemahkan menjadi Annual Operating Plan (AOP), lalu dipecah menjadi Rencana Kerja Departemen & Anggaran CapEx per kuartal. Untuk setiap proyek inisiatif, Manajer Proyek menyusun Work Breakdown Structure (WBS), memetakan Critical Path (jalur aktivitas terpanjang yang keterlambatannya langsung menunda seluruh proyek), dan mengendalikan eksekusi harian lewat papan Kanban (Backlog -> In Progress -> Review -> Done) dengan batas Work-In-Progress (WIP Limit).',
            keyPoints: [
              'Batasi pekerjaan paralel (WIP Limit) agar tim menuntaskan tugas satu per satu alih-alih membuka 10 tugas setengah jadi.',
              'Gunakan Critical Path Method (CPM) untuk mengetahui tugas mana yang memiliki Float = 0 (tidak boleh telat sehari pun).',
            ],
          },
          {
            heading: '2. Earned Value Management (EVM): CPI & SPI',
            body: 'Mengecek progres proyek hanya dari "uang sudah terpakai 60%" sangat berbahaya—bisa jadi fisik pekerjaan baru 35%! Earned Value Management membandingkan 3 kurva: Planned Value (PV: rencana kerja teranggarkan), Earned Value (EV: nilai pekerjaan fisik yang benar-benar selesai), dan Actual Cost (AC: biaya aktual keluar). Dari sana diperoleh SPI (Schedule Performance Index = EV/PV) dan CPI (Cost Performance Index = EV/AC).',
            keyPoints: [
              'SPI < 1.0 berarti proyek terlambat dari jadwal; CPI < 1.0 berarti proyek mengalami pembengkakan biaya (cost overrun).',
              'Kombinasikan pelacakan Milestone fisik mingguan dengan realisasi anggaran agar tidak tertipu angka serapan semu.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun rencana multi-horizon, mengidentifikasi Critical Path, dan menghitung CPI serta SPI proyek.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang Enterprise Project Portfolio Governance, tata kelola Change Management (ADKAR), serta ritme Meeting Cadence & Scoreboard eksekutif.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Portfolio Governance & Ritme Akuntabilitas (Meeting Cadence)',
            body: 'Eksekusi perusahaan kelas dunia bertumpu pada arsitektur irama rapat (Meeting Pulse) yang disiplin: Daily Huddle (10–15 menit berdiri mengecek hambatan harian), Weekly Level-10 Meeting (90 menit tetap: tinjau KPI, cek status Rock On/Off-Track, dan selesaikan daftar masalah IDS—Identify, Discuss, Solve), Monthly Management Review (finansial & proyek), serta Quarterly Planning Session. Setiap proyek strategis dalam portofolio diuji terus kelayakannya lewat Stage-Gate Review.',
            keyPoints: [
              'Rapat mingguan berfokus pada "Off-Track Items" dan pemecahan hambatan, bukan membacakan laporan status panjang lebar.',
              'Proyek dengan CPI < 0.80 selama dua bulan wajib masuk Review Gate: restrukturisasi cakupan atau dihentikan (Kill Gate).',
            ],
          },
          {
            heading: '2. Manajemen Perubahan (ADKAR) Saat Implementasi Inisiatif Baru',
            body: 'Sebanyak apapun proyek IT atau SOP baru yang selesai tepat waktu secara teknis, nilainya nol apabila karyawan menolak memakainya. Manajer eksekusi tingkat lanjut menyematkan kerangka ADKAR (Awareness, Desire, Knowledge, Ability, Reinforcement) ke dalam jadwal proyek sejak hari pertama agar adopsi perilaku pengguna berjalan seiring dengan penyelesaian teknis.',
            keyPoints: [
              'Tetapkan metrik Adopsi (mis. % transaksi memakai sistem baru) sebagai syarat kelulusan proyek, bukan sekadar tanggal Go-Live.',
              'Hitung Benefit Realization 90 hari setelah proyek tutup untuk mengaudit apakah ROI tercapai nyata.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang Stage-Gate Portfolio Governance, ritme L10 Meeting, dan rencana adopsi ADKAR.',
      },
    },
    academicTheories: [
      {
        name: 'The 4 Disciplines of Execution (4DX)',
        theorist: 'Chris McChesney, Sean Covey & Jim Huling',
        yearOrEra: '2012',
        coreConcept: 'Eksekusi strategis di tengah badai rutinitas membutuhkan: Fokus pada WIG, Bertindak pada Lead Measures, Compelling Scoreboard, dan Cadence of Accountability.',
        businessRelevance: 'Memastikan proyek prioritas tetap selesai tanpa mengganggu operasi pelayanan pelanggan sehari-hari.',
      },
      {
        name: 'Earned Value Management (EVM)',
        theorist: 'PMI PMBOK / US DoD PERT-Cost',
        yearOrEra: '1967 / Modern PMBOK',
        coreConcept: 'Mengintegrasikan cakupan fisik, jadwal, dan biaya secara objektif melalui nilai EV, PV, dan AC untuk memprediksi Estimate at Completion (EAC).',
        businessRelevance: 'Memberikan peringatan dini akurat ketika proyek mulai molor atau boros jauh sebelum anggaran habis.',
      },
      {
        name: 'ADKAR Change Management Model',
        theorist: 'Jeff Hiatt (Prosci)',
        yearOrEra: '2003',
        coreConcept: 'Perubahan organisasi hanya terjadi bila setiap individu melewati 5 tahapan berurutan: Awareness, Desire, Knowledge, Ability, dan Reinforcement.',
        businessRelevance: 'Menurunkan resistensi karyawan saat implementasi sistem ERP, KPI baru, atau restrukturisasi kerja.',
      },
    ],
    frameworks: [
      {
        name: 'Weekly L10 Execution & IDS Cadence',
        purpose: 'Menjaga keterlacakan mingguan atas KPI, Quarterly Rocks, dan penyelesaian hambatan lintas tim.',
        steps: [
          'Buka rapat tepat waktu: 5 menit review Scorecard KPI mingguan (catat yang merah).',
          '5 menit review Quarterly Rocks (hanya lapor On Track atau Off Track—tanpa bercerita panjang).',
          'Masukkan seluruh KPI merah, Rock Off-Track, dan kendala proyek ke Issues List.',
          'Habiskan 60 menit membahas 3 isu teratas dengan metode IDS (Identify root issue -> Discuss options -> Solve with To-Do owner & 7-day deadline).',
        ],
        whenToUse: 'Rutin setiap minggu untuk tim manajemen puncak maupun manajer departemen.',
        commonPitfall: 'Menghabiskan 80% waktu rapat sekadar melaporkan progres status tanpa pernah memutuskan aksi pemecahan masalah.',
      },
      {
        name: 'Stage-Gate & Earned Value Project Control',
        purpose: 'Mengendalikan risiko pembengkakan biaya dan keterlambatan jadwal proyek strategis maupun CapEx.',
        steps: [
          'Pecah proyek menjadi WBS beranggaran (Baseline Planned Value per minggu).',
          'Ukur pekerjaan selesai fisik (Earned Value) dan biaya riil (Actual Cost) tiap 2 minggu.',
          'Hitung SPI & CPI; jika di bawah 0.90, wajibkan Recovery Plan sebelum fase Stage-Gate berikutnya cair.',
        ],
        whenToUse: 'Seluruh proyek strategis, konstruksi, implementasi IT, dan peluncuran cabang baru.',
        commonPitfall: 'Menyamakan persentase pencairan uang kas ke vendor dengan persentase kemajuan fisik di lapangan.',
      },
    ],
    formulas: [
      {
        code: 'PRJ_SPI',
        name: 'Schedule Performance Index (SPI)',
        expressionDisplay: 'earned_value / planned_value',
        evalExpression: 'earned_value / planned_value',
        resultUnit: 'Indeks SPI (Target >= 1.0)',
        interpretationGuide: 'SPI >= 1.0: Lebih cepat/sesuai jadwal | 0.90–0.99: Keterlambatan ringan | < 0.90: Kritis terlambat — periksa Critical Path dan lakukan fast-tracking/crashing.',
        workedExample: 'Hingga minggu ke-6 seharusnya selesai senilai Rp600 juta (PV), namun pekerjaan fisik terverifikasi selesai baru Rp480 juta (EV) -> SPI = 480 / 600 = 0.80 (Terlambat 20%).',
        variables: [
          { key: 'earned_value', label: 'Earned Value (EV — Nilai Fisik Selesai)', unit: 'Rp Juta', defaultValue: 480, min: 0, max: 10000, step: 20 },
          { key: 'planned_value', label: 'Planned Value (PV — Rencana Jadwal)', unit: 'Rp Juta', defaultValue: 600, min: 10, max: 10000, step: 20 },
        ],
      },
      {
        code: 'PRJ_CPI_EAC',
        name: 'Cost Performance Index (CPI) & Proyeksi Akhir (EAC)',
        expressionDisplay: 'budget_total / (earned_value / actual_cost)',
        evalExpression: 'budget_total / (earned_value / actual_cost)',
        resultUnit: 'Rp Juta (Estimasi Biaya Akhir)',
        interpretationGuide: 'Jika tren efisiensi biaya saat ini (CPI = EV/AC) berlanjut hingga selesai, angka EAC menunjukkan total dana yang sesungguhnya akan tersedot hingga proyek beres.',
        workedExample: 'Total Anggaran = Rp1.000 jt. Pekerjaan selesai (EV) = Rp480 jt, namun uang sudah keluar (AC) = Rp550 jt -> CPI = 0.87. Proyeksi biaya akhir (EAC) = 1.000 / 0.87 = Rp1.145,8 juta (potensi overrun Rp145,8 jt!).',
        variables: [
          { key: 'budget_total', label: 'Total Anggaran Awal Proyek (BAC)', unit: 'Rp Juta', defaultValue: 1000, min: 50, max: 20000, step: 50 },
          { key: 'earned_value', label: 'Earned Value (EV — Nilai Fisik Selesai)', unit: 'Rp Juta', defaultValue: 480, min: 10, max: 20000, step: 20 },
          { key: 'actual_cost', label: 'Actual Cost (AC — Biaya Riil Keluar)', unit: 'Rp Juta', defaultValue: 550, min: 10, max: 20000, step: 20 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Kaskade Strategi ke Eksekusi Mingguan',
      subtitle: 'Menghubungkan Sasaran Strategis multi-tahun, Rencana Departemen, Quarterly Rocks, dan Proyek ber-EVM.',
      nodes: [
        {
          id: 'ex1',
          stepNo: '01',
          title: 'Multi-Horizon Planning',
          actor: 'Executive & Finance',
          inputs: 'Strategy Map tahunan, asumsi makro, pagu anggaran CapEx/OpEx',
          outputs: 'Annual Operating Plan & Target Departemen ber-skenario',
          controlPoint: 'Setiap rencana inisiatif wajib punya sumber pendanaan teralokasi',
          ebosNav: 'domain-05',
        },
        {
          id: 'ex2',
          stepNo: '02',
          title: 'Quarterly Rocks Commitment',
          actor: 'Department Leads & PMO',
          inputs: 'Prioritas 90 hari ke depan (maks. 3–5 Rocks per fungsi)',
          outputs: 'Daftar Rocks dengan Definition of Done & Milestone mingguan',
          controlPoint: 'Rocks tidak boleh tumpang tindih melebihi kapasitas jam kerja tim',
          ebosNav: 'domain-15',
        },
        {
          id: 'ex3',
          stepNo: '03',
          title: 'Kanban, Gantt & EVM Tracking',
          actor: 'Project Manager & Task Owners',
          inputs: 'WBS, dependensi Critical Path, realisasi biaya & progres fisik',
          outputs: 'Papan Kanban aktif + skor SPI & CPI real-time',
          controlPoint: 'SPI atau CPI < 0.90 memicu warning otomatis ke Weekly Review',
          ebosNav: 'domain-15',
        },
        {
          id: 'ex4',
          stepNo: '04',
          title: 'Weekly L10 & Benefit Audit',
          actor: 'Leadership Team',
          inputs: 'Status Off-Track, daftar isu IDS, laporan hasil pasca Go-Live',
          outputs: 'Keputusan To-Do 7 hari atau penyesuaian sumber daya',
          controlPoint: 'Proyek hanya ditutup penuh setelah benefit bisnis (ROI/KPI) terverifikasi',
          ebosNav: 'domain-14',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Spotify — Squads, Quarterly Cycles & Alignment Scoreboards',
      industry: 'Teknologi & Streaming Musik Global',
      context: 'Saat berekspansi ke puluhan negara dengan ratusan tim pengembang, Spotify menghadapi keterlambatan rilis fitur akibat ketergantungan kompleks antar-tim.',
      challenge: 'Menjaga kecepatan otonomi tim kecil tanpa kehilangan keselarasan pada prioritas strategis perusahaan secara keseluruhan.',
      intervention: 'Spotify menerapkan "Company Bets" terpusat per kuartal (dibatasi ketat di level eksekutif), memvisualisasikan ketergantungan proyek di papan terbuka, dan menyinkronkan irama tinjauan mingguan berbasis metrik hasil produk.',
      measurableResult: 'Berhasil menjaga laju rilis eksperimen mingguan yang sangat tinggi sambil memperluas adopsi ke ratusan juta pengguna aktif di seluruh dunia.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Proyek Otomasi Line C & Renovasi Gudang)',
      industry: 'Manufaktur & Konstruksi SME',
      context: 'Menjalankan proyek CapEx senilai Rp1,2 Miliar untuk pemasangan lini konveyor baru dalam jangka waktu 12 minggu.',
      challenge: 'Pada minggu ke-6, manajer proyek melaporkan "semuanya lancar" karena uang muka vendor sudah dibayar 50%, tetapi ternyata pondasi sipil terlambat akibat menunggu izin kerja kelistrikan.',
      intervention: 'Mengaktifkan Earned Value & Rock Tracking di Domain 15 EBOS: ditemukan PV minggu ke-6 = Rp600 jt, EV fisik baru Rp390 jt (SPI = 0.65), sementara AC = Rp480 jt (CPI = 0.81). Dalam Weekly L10 Meeting, masalah langsung masuk alur IDS dan izin paralel + lembur terfokus di jalur Critical Path dieksekusi.',
      measurableResult: 'Proyek berhasil dikejar selesai hanya meleset 4 hari dari target awal dengan pembengkakan biaya tertahan di bawah 4%.',
    },
    scalingMatrix: [
      {
        dimension: 'Perencanaan & Prioritas',
        umkm: 'Target kuartalan (3 sasaran utama) dicatat di papan tulis / daftar mingguan bersama tim inti.',
        menengah: 'Planning Multi-Horizon (3Y-1Y-Q), Quarterly Rocks departemen, dan rencana proyek beranggaran.',
        enterprise: 'Enterprise PMO, portfolio balancing, Stage-Gate CapEx board, dan integrasi OKR-ERP.',
      },
      {
        dimension: 'Pelacakan Proyek',
        umkm: 'Daftar tugas To-Do dengan tenggat & pemilik tunggal.',
        menengah: 'Kanban Board + Gantt Milestone + pelacakan varians biaya proyek (PV/EV/AC).',
        enterprise: 'Critical Chain / Earned Value Management (EVM) penuh, manajemen sumber daya lintas proyek.',
      },
      {
        dimension: 'Ritme Rapat & Akuntabilitas',
        umkm: 'Briefing Senin pagi 20 menit + evaluasi Jumat sore 30 menit.',
        menengah: 'Daily Standup operasional + Weekly Level-10 Meeting (IDS) + Monthly Review.',
        enterprise: 'Cascaded Cadence berjenjang dari Squad harian hingga Quarterly Board Strategy Review.',
      },
    ],
    templates: [
      {
        title: 'Quarterly Rock Charter & Weekly L10 Agenda',
        format: 'Worksheet',
        description: 'Templat penetapan Rock 90 hari beserta struktur rapat eksekusi mingguan anti-bertele-tele.',
        templateContent: `=== QUARTERLY ROCK CHARTER (90 HARI) ===
Kode Rock        : [RK-Q4-01] | Linked Initiative: [INI-XX]
Pemilik Tunggal  : [1 Nama] | Target Selesai: [YYYY-MM-DD]
Definition of Done (Hasil Konkret): [Tuliskan bukti terukur saat Rock dianggap 100% selesai]
Milestone Minggu 3 / 6 / 9 / 12:
- W3: [...] | W6: [...] | W9: [...] | W12: [...]

=== AGENDA RAPAT EKSEKUSI MINGGUAN (90 MENIT) ===
00-05' : Cek KPI Scorecard (Catat merah saja)
05-10' : Cek Status Rocks (On Track / Off Track)
10-20' : Review To-Do 7 hari lalu (Target >= 90% selesai)
20-80' : IDS (Identify, Discuss, Solve) Isu Prioritas
80-90' : Rangkum To-Do baru & nilai efektivitas rapat (1-10)`,
      },
    ],
    exercise: {
      title: 'Audit Kesehatan Proyek dengan Earned Value Management (EVM)',
      scenario: 'Anda meninjau proyek pembangunan Gudang Distribusi bernilai total anggaran (BAC) Rp2.000 Juta dengan durasi 10 bulan. Pada akhir Bulan ke-5 (titik tengah jadwal, Planned Value = Rp1.000 Juta), laporan lapangan mencatat progres fisik selesai sebesar 40% (EV = Rp800 Juta), namun kas yang sudah terbayar dan terakumulasi sebagai biaya (AC) mencapai Rp960 Juta.',
      tasks: [
        '1. Hitung SPI dan CPI proyek pada akhir Bulan ke-5 beserta artinya.',
        '2. Hitung estimasi biaya total saat proyek selesai (EAC = BAC / CPI) jika pola pemborosan tidak diperbaiki.',
        '3. Susun 3 keputusan konkret yang harus Anda ambil dalam Weekly L10 / Stage-Gate Meeting besok.',
      ],
      modelAnswer: '1. SPI = EV / PV = 800 / 1.000 = 0.80 (proyek terlambat 20% dari jadwal rencana). CPI = EV / AC = 800 / 960 = 0.833 (setiap Rp1 keluar hanya menghasilkan nilai fisik Rp0,83 — terjadi cost overrun).\n2. EAC = 2.000 / 0.8333 = Rp2.400 Juta (proyek berisiko membengkak Rp400 Juta di atas pagu anggaran!).\n3. Keputusan IDS: (a) Bekukan pengeluaran tambahan & audit item pekerjaan pembengkak terbesar (harga material vs pemborosan jam lembur); (b) Fokuskan sumber daya hanya pada jalur Critical Path (fast-tracking tahap yang bisa paralel); (c) Ajukan Change Request atau penyusutan fitur non-esensial agar biaya kembali ke pagu Rp2.000 Juta.',
      aiTutorHint: 'Minta AI Tutor menghitung berapa CPI yang harus dicapai pada 5 bulan tersisa (TCPI — To-Complete Performance Index) agar anggaran tetap tepat Rp2.000 Juta.',
    },
    quiz: [
      {
        id: 'q07-1',
        depth: 'Fundamental',
        question: 'Apa penyebab paling sering sebuah inisiatif strategis terhenti di tengah jalan meskipun manajemen sudah menyetujuinya di awal tahun?',
        options: [
          'Karena tidak menggunakan warna tema yang menarik pada slide presentasi',
          'Tenggelam oleh pekerjaan rutin harian yang mendesak (The Whirlwind) dan terlalu banyak prioritas paralel tanpa irama cek mingguan',
          'Karena semua staf terlalu cepat menyelesaikan tugasnya',
          'Karena siklus 90 hari terlalu singkat untuk melihat hasil apapun',
        ],
        correctIndex: 1,
        explanation: 'Dalam 4DX, rutinitas harian (Whirlwind) selalu mengalahkan inisiatif strategis kecuali ada fokus ketat pada 1–3 prioritas (Rocks) dan akuntabilitas mingguan.',
      },
      {
        id: 'q07-2',
        depth: 'Intermediate',
        question: 'Sebuah proyek berada pada titik PV = Rp500 Juta, EV = Rp450 Juta, dan AC = Rp600 Juta. Status proyek tersebut adalah:',
        options: [
          'Lebih cepat dari jadwal dan hemat biaya',
          'Terlambat dari jadwal (SPI 0.90) dan mengalami pembengkakan biaya (CPI 0.75)',
          'Sesuai jadwal dan sesuai anggaran',
          'Tidak dapat diukur karena belum selesai 100%',
        ],
        correctIndex: 1,
        explanation: 'SPI = 450/500 = 0.90 (< 1.0, terlambat) dan CPI = 450/600 = 0.75 (< 1.0, boros/overrun).',
      },
      {
        id: 'q07-3',
        depth: 'Advanced',
        question: 'Dalam penerapan kerangka perubahan ADKAR pada proyek implementasi sistem baru, apa kesalahan klasik manajemen saat pelatihan teknis (Knowledge) langsung diberikan sebelum tahap Awareness & Desire?',
        options: [
          'Karyawan hadir di kelas pelatihan tetapi tidak menggunakan sistem barunya karena tidak memahami alasan urgensinya maupun manfaat bagi pekerjaan mereka',
          'Server database menjadi lebih lambat',
          'Anggaran lisensi perangkat lunak menjadi gratis',
          'Seluruh SOP lama otomatis terhapus',
        ],
        correctIndex: 0,
        explanation: 'ADKAR bersifat sekuensial; tanpa Awareness (mengapa perlu berubah) dan Desire (kemauan ikut berubah), pelatihan Knowledge hanya menghasilkan kepatuhan semu atau penolakan diam-diam.',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan pekerjaan rutin (Whirlwind) dengan Quarterly Rocks yang ber-Definition of Done jelas.',
      'Saya mampu menghitung serta menginterpretasikan PV, EV, AC, SPI, CPI, dan EAC untuk mengendalikan proyek.',
      'Saya dapat merancang ritme Meeting Cadence mingguan (L10/IDS) dan rencana adopsi perubahan ADKAR.',
    ],
    references: [
      { category: 'Buku', citation: 'McChesney, C., Covey, S., & Huling, J. (2012). The 4 Disciplines of Execution. Free Press.', focus: 'WIG, Lead Measures, Scoreboard, dan Cadence of Accountability' },
      { category: 'Buku', citation: 'Hiatt, J. M. (2006). ADKAR: A Model for Change in Business, Government and Our Community. Prosci Learning Center.', focus: 'Manajemen perubahan sisi manusia' },
      { category: 'Standar Profesional', citation: 'Project Management Institute (PMI). PMBOK Guide (7th Ed.) & Practice Standard for Earned Value Management.', focus: 'Standar EVM, WBS, Critical Path, dan tata kelola portofolio proyek' },
    ],
  },

  /* ==========================================================================
   * MODUL 08: Financial Management & Business Economics
   * ==========================================================================*/
  {
    id: 'mod-08',
    number: '08',
    title: 'Financial Management & Business Economics',
    subtitle: 'Memahami 3 laporan keuangan terpadu, akuntansi double-entry & pengendalian periode, manajemen modal kerja (CCC), Cost Accounting, hingga kelayakan investasi (NPV/IRR/BEP).',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-07', label: 'Domain 07 · Financial Management' },
      { nav: 'domain-08', label: 'Domain 08 · Accounting & Cost' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami perbedaan krusial antara Laba (Profit) dan Arus Kas (Cash Flow), membaca 3 laporan keuangan inti, dan memahami prinsip keseimbangan Double-Entry.',
        estimatedMinutes: 50,
        sections: [
          {
            heading: '1. Profit ≠ Cash: Mengapa Perusahaan Menguntungkan Bisa Bangkrut',
            body: 'Banyak pemilik bisnis terjebak ilusi ketika Laporan Laba Rugi (Income Statement) menunjukkan laba bersih Rp500 juta, namun rekening bank nyaris kosong untuk membayar gaji. Hal ini terjadi karena Laba Rugi dicatat dengan basis akrual (pendapatan diakui saat barang diserahkan/faktur terbit), sedangkan Arus Kas (Cash Flow) mengikuti uang riil masuk dan keluar. Jika pelanggan menunda bayar piutang 90 hari, stok menumpuk di gudang, dan cicilan pokok utang jatuh tempo tiap bulan, bisnis mengalami krisis likuiditas di tengah catatan "laba".',
            keyPoints: [
              'Tiga Pilar Laporan Keuangan: Neraca (Posisi Harta = Utang + Modal pada 1 tanggal), Laba Rugi (Kinerja selama periode), Arus Kas (Operasi, Investasi, Pendanaan).',
              'Arus Kas Operasi (Operating Cash Flow) positif dan sehat adalah oksigen bisnis jangka panjang.',
            ],
          },
          {
            heading: '2. Prinsip Double-Entry & Integritas Pembukuan',
            body: 'Setiap transaksi finansial selalu memiliki dua sisi yang seimbang (Debit = Kredit) mengikuti persamaan fundamental: Aset = Liabilitas + Ekuitas. Dalam sistem akuntansi modern, jurnal yang sudah diposting bersifat permanen (Immutable): kesalahan tidak pernah dihapus diam-diam, melainkan dikoreksi menggunakan Jurnal Pembalik (Reversal Entry) agar jejak audit keuangan selalu bersih dan akuntabel.',
            keyPoints: [
              'Pisahkan Chart of Accounts (CoA) secara rapi antara Aset, Liabilitas, Ekuitas, Pendapatan, HPP (COGS), dan Biaya Operasional (OpEx).',
              'Tutup buku bulanan (Period Closing) secara disiplin agar angka historis tidak berubah-ubah di belakang layar.',
            ],
          },
        ],
        competencyCheck: 'Mampu menjelaskan hubungan Neraca, Laba Rugi, Arus Kas, serta alasan mengapa Profit tidak sama dengan Cash.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu mengelola Budget vs Actual, Rolling Forecast, Cash Conversion Cycle (DSO, DIO, DPO), serta melakukan analisis Break-Even Point dan Variance Biaya Standar.',
        estimatedMinutes: 70,
        sections: [
          {
            heading: '1. Mengendalikan Modal Kerja dengan Cash Conversion Cycle (CCC)',
            body: 'Working Capital adalah darah segar operasi. Cash Conversion Cycle (CCC = DIO + DSO - DPO) mengukur berapa hari kas perusahaan terkunci sejak membayar pemasok bahan baku hingga menerima uang tunai dari pembeli. Menurunkan DIO (mempercepat perputaran stok) dan menekan DSO (penagihan piutang lebih cepat) serta menegosiasikan DPO (tempo bayar pemasok yang sehat) dapat melepaskan ratusan juta rupiah kas tanpa perlu pinjaman bank.',
            keyPoints: [
              'DIO (Days Inventory Outstanding) = (Rata-rata Stok / COGS) * 365.',
              'DSO (Days Sales Outstanding) = (Piutang Usaha / Penjualan Kredit) * 365.',
              'DPO (Days Payable Outstanding) = (Utang Usaha / COGS) * 365.',
            ],
          },
          {
            heading: '2. Akuntansi Biaya, Cost Center, & Analisis Break-Even (BEP)',
            body: 'Untuk memastikan penetapan harga produk tidak menggerus margin, pisahkan dengan tegas Fixed Cost (gaji tetap, sewa, penyusutan) dan Variable Cost (bahan baku, komisi sales, kemasan). Selisih antara Harga Jual dan Biaya Variabel adalah Contribution Margin yang bertugas menutup Fixed Cost hingga melewati titik impas (Break-Even Point). Gunakan Cost Center per departemen dan analisis Variance (Standard Cost vs Actual Cost) untuk mendeteksi pemborosan material atau efisiensi tenaga kerja sejak dini.',
            keyPoints: [
              'Jangan pernah menerima pesanan harga diskon khusus di bawah Variable Cost karena setiap unit terjual justru menambah rugi tunai.',
              'Rolling Forecast 12 bulan ke depan jauh lebih relevan dibanding anggaran statis awal tahun yang sudah usang.',
            ],
          },
        ],
        competencyCheck: 'Mampu menghitung CCC (DIO+DSO-DPO), Break-Even Point, Contribution Margin Ratio, dan Cost Variance.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu melakukan evaluasi investasi modal (NPV, IRR, Payback, WACC), analisis DuPont ROE, serta skenario sensitivitas arus kas & struktur permodalan.',
        estimatedMinutes: 85,
        sections: [
          {
            heading: '1. Capital Budgeting: NPV, IRR & Cost of Capital (WACC)',
            body: 'Ekspansi pabrik, pembelian armada, atau akuisisi teknologi menuntut disiplin Capital Allocation. Uang Rp1 miliar hari ini lebih berharga daripada Rp1 miliar tiga tahun lagi karena nilai waktu uang (Time Value of Money) dan biaya modal (WACC). Proyek dinyatakan layak menciptakan nilai tambah pemegang saham apabila Net Present Value (NPV) > 0 saat arus kas masa depan didiskonto dengan WACC, serta Internal Rate of Return (IRR) melampaui Hurdle Rate yang disesuaikan risiko proyek.',
            keyPoints: [
              'Payback Period berguna mengukur risiko likuiditas, tetapi gagal mengukur profitabilitas setelah balik modal—wajib didampingi NPV.',
              'Selalu uji 3 skenario investasi: Base Case, Optimistic, dan Downside Stress Test (mis. penjualan turun 20% atau biaya naik 15%).',
            ],
          },
          {
            heading: '2. DuPont Analysis & Optimasi Pengungkit Keuangan',
            body: 'Return on Equity (ROE) tidak boleh dilihat sebagai satu angka mati. Analisis DuPont memecah ROE menjadi 3 tuas operasional & finansial: Profit Margin (efisiensi biaya & harga) x Asset Turnover (produktivitas aset menghasilkan omzet) x Financial Leverage (proporsi utang terhadap ekuitas). Strategi pertumbuhan yang baik memaksimalkan Margin dan Perputaran Aset terlebih dahulu sebelum menaikkan utang berisiko.',
            keyPoints: [
              'Jaga Debt Service Coverage Ratio (DSCR >= 1.5x) sebelum menarik fasilitas kredit baru.',
              'Rekonsiliasi rasio keuangan secara otomatis dengan General Ledger yang sudah dikunci periode tutup bukunya.',
            ],
          },
        ],
        competencyCheck: 'Mampu mengaudit kelayakan CapEx menggunakan NPV/IRR, membedah ROE via DuPont, dan menyusun stress test kas.',
      },
    },
    academicTheories: [
      {
        name: 'Time Value of Money & Capital Budgeting Theory',
        theorist: 'Irving Fisher & Richard Brealey / Stewart Myers',
        yearOrEra: '1930 / Modern Corporate Finance',
        coreConcept: 'Nilai ekonomi suatu aset atau proyek investasi adalah nilai sekarang (Present Value) dari seluruh arus kas bebas masa depan yang didiskontokan dengan tingkat risikonya.',
        businessRelevance: 'Mencegah perusahaan berinvestasi pada proyek besar yang hanya tampak untung secara nominal namun menghancurkan nilai modal.',
      },
      {
        name: 'Working Capital & Cash Conversion Cycle',
        theorist: 'Verlyn D. Richards & Eugene J. Laughlin',
        yearOrEra: '1980',
        coreConcept: 'Mengukur likuiditas dinamis melalui selisih hari antara perputaran persediaan plus penagihan piutang dikurangi penundaan pembayaran utang dagang.',
        businessRelevance: 'Menjadi alat nomor satu menyelamatkan SME dari kekurangan kas saat omzet sedang tumbuh cepat.',
      },
      {
        name: 'DuPont Return on Equity Decomposition',
        theorist: 'Donaldson Brown (DuPont Corporation)',
        yearOrEra: '1919',
        coreConcept: 'Memecah ROE menjadi Profitabilitas (Net Margin), Efisiensi Aset (Asset Turnover), dan Leverage (Equity Multiplier) untuk menemukan sumber kinerja sebenarnya.',
        businessRelevance: 'Membantu direksi menentukan apakah perbaikan ROE harus lewat menaikkan margin, merampingkan gudang, atau restrukturisasi utang.',
      },
    ],
    frameworks: [
      {
        name: 'Integrated 3-Statement + Rolling Cash Forecast',
        purpose: 'Memastikan proyeksi penjualan, biaya operasional, stok, dan kebutuhan kas sinkron selama 13 minggu hingga 12 bulan ke depan.',
        steps: [
          'Susun Rolling 13-Week Cash Forecast mingguan (Saldo Awal + Kas Masuk Tagihan - Pengeluaran Gaji/Vendor/Pajak).',
          'Kaitkan setiap asumsi Budget departemen ke Driver operasional (jumlah staf, volume produksi, tarif logistik).',
          'Lakukan Variance Analysis bulanan (Budget vs Forecast vs Actual) beserta narasi penyebab varians harga vs volume.',
        ],
        whenToUse: 'Wajib berjalan kontinu setiap bulan di semua skala usaha.',
        commonPitfall: 'Hanya memantau Laba Rugi tanpa membuat proyeksi kas mingguan sehingga kaget saat tagihan besar jatuh tempo.',
      },
      {
        name: 'Double-Entry Period Close & Cost Variance Control',
        purpose: 'Menjaga keakuratan angka pembukuan dan mengidentifikasi deviasi HPP secara cepat.',
        steps: [
          'Posting seluruh transaksi harian ke jurnal berimbang (Debit = Kredit) mengacu pada Chart of Accounts baku.',
          'Bandingkan Standard Cost per unit dengan Actual Cost di tiap Cost Center.',
          'Kunci periode akuntansi (`Closed`) setiap tanggal 5–10 bulan berikutnya; koreksi hanya boleh lewat Jurnal Pembalik.',
        ],
        whenToUse: 'Pada siklus tutup buku bulanan dan review profitabilitas lini produk.',
        commonPitfall: 'Mengizinkan staf mengubah transaksi bulan lalu secara langsung sehingga laporan manajemen sebelumnya berubah.',
      },
    ],
    formulas: [
      {
        code: 'FIN_CCC',
        name: 'Cash Conversion Cycle (CCC)',
        expressionDisplay: 'dio + dso - dpo',
        evalExpression: 'dio + dso - dpo',
        resultUnit: 'Hari Siklus Kas',
        interpretationGuide: 'Semakin rendah (atau bahkan negatif seperti ritel/e-commerce dibayar tunai sebelum bayar supplier), semakin sedikit modal kerja yang terikat. CCC > 60 hari memerlukan pemantauan likuiditas ketat.',
        workedExample: 'Stok mengendap rata-rata (DIO) = 42 hari, Piutang tertagih (DSO) = 51 hari, Tempo bayar supplier (DPO) = 35 hari -> CCC = 42 + 51 - 35 = 58 hari kas perusahaan terikat membiayai operasi.',
        variables: [
          { key: 'dio', label: 'DIO — Rata-rata Umur Persediaan', unit: 'Hari', defaultValue: 42, min: 0, max: 180, step: 1 },
          { key: 'dso', label: 'DSO — Rata-rata Umur Penagihan Piutang', unit: 'Hari', defaultValue: 51, min: 0, max: 180, step: 1 },
          { key: 'dpo', label: 'DPO — Rata-rata Tempo Bayar Pemasok', unit: 'Hari', defaultValue: 35, min: 0, max: 180, step: 1 },
        ],
      },
      {
        code: 'FIN_BEP_UNITS',
        name: 'Break-Even Point (Unit & Margin Keamanan)',
        expressionDisplay: 'fixed_cost_m / (price_per_unit_k - var_cost_per_unit_k) * 1000',
        evalExpression: '(fixed_cost_m * 1000) / (price_per_unit_k - var_cost_per_unit_k)',
        resultUnit: 'Unit / Bulan',
        interpretationGuide: 'Volume penjualan minimal agar tidak rugi (Laba = 0). Jika kapasitas maksimal pabrik di bawah angka BEP, struktur harga atau biaya tetap wajib segera direvisi.',
        workedExample: 'Fixed Cost bulanan Rp240 Juta (240.000 ribu), Harga Jual Rp150 ribu/unit, Biaya Variabel Rp90 ribu/unit -> Contribution Margin = Rp60 ribu/unit -> BEP = 240.000 / 60 = 4.000 unit/bulan.',
        variables: [
          { key: 'fixed_cost_m', label: 'Biaya Tetap Bulanan (Fixed Cost)', unit: 'Rp Juta', defaultValue: 240, min: 10, max: 5000, step: 10 },
          { key: 'price_per_unit_k', label: 'Harga Jual per Unit', unit: 'Rp Ribu', defaultValue: 150, min: 10, max: 10000, step: 5 },
          { key: 'var_cost_per_unit_k', label: 'Biaya Variabel per Unit', unit: 'Rp Ribu', defaultValue: 90, min: 5, max: 9000, step: 5 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Siklus Keuangan, Akuntansi & Pengendalian Biaya',
      subtitle: 'Dari jurnal transaksi seimbang dan tutup buku periode hingga keputusan alokasi modal.',
      nodes: [
        {
          id: 'fn1',
          stepNo: '01',
          title: 'Transaksi & Jurnal Double-Entry',
          actor: 'Accounting Staff',
          inputs: 'Faktur penjualan, PO diterima, bukti pengeluaran bank',
          outputs: 'Jurnal seimbang (Debit = Kredit) terklasifikasi per CoA & Cost Center',
          controlPoint: 'Sistem menolak posting apabila selisih Debit-Kredit != 0 atau periode berstatus Closed',
          ebosNav: 'domain-08',
        },
        {
          id: 'fn2',
          stepNo: '02',
          title: 'Period Closing & Cost Variance',
          actor: 'Finance & Cost Controller',
          inputs: 'Buku besar periode, standar HPP vs aktual bahan/tenaga kerja',
          outputs: 'Laporan Neraca/Laba Rugi resmi + tabel Cost Variance per produk',
          controlPoint: 'Koreksi pasca-posting hanya diizinkan lewat Reversal Entry berotorisasi',
          ebosNav: 'domain-08',
        },
        {
          id: 'fn3',
          stepNo: '03',
          title: 'Working Capital & Cash Forecast',
          actor: 'Treasury & Finance Lead',
          inputs: 'Aging piutang/utang, proyeksi order penjualan, jadwal cicilan',
          outputs: 'Rolling 13-Week Cash Flow, CCC (DSO/DIO/DPO), & Budget vs Actual',
          controlPoint: 'Saldo kas proyeksi di bawah batas minimal 2 bulan OpEx memicu rem pengeluaran',
          ebosNav: 'domain-07',
        },
        {
          id: 'fn4',
          stepNo: '04',
          title: 'Capital Allocation & Investment Gate',
          actor: 'CFO & CEO / Komite Investasi',
          inputs: 'Proposal CapEx, asumsi arus kas 3–5 tahun, WACC perusahaan',
          outputs: 'Keputusan Go/No-Go berbasis NPV, IRR, Payback, & Downside Stress Test',
          controlPoint: 'CapEx di atas limit DoA wajib disetujui di Workflow Approval formal',
          ebosNav: 'domain-19',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Dell Technologies (Era Pertumbuhan Modal Kerja Negatif)',
      industry: 'Manufaktur & Distribusi Komputer Global',
      context: 'Pada akhir 1990-an, pesaing PC memproduksi stok lebih dulu untuk ditaruh di toko ritel dengan Cash Conversion Cycle positif > 60 hari.',
      challenge: 'Pertumbuhan cepat di industri teknologi berisiko melahap seluruh kas akibat penurunan harga komponen mingguan dan stok menumpuk.',
      intervention: 'Dell menerapkan model Direct-to-Order: menerima pembayaran tunai/kartu dari pelanggan segera saat memesan, merakit hanya sesuai pesanan (DIO sangat rendah < 5 hari), dan membayar pemasok komponen 35–45 hari kemudian (DPO panjang).',
      measurableResult: 'Dell mencapai Cash Conversion Cycle negatif (-20 hingga -30 hari), yang berarti semakin cepat perusahaan tumbuh, semakin besar kelebihan kas operasional gratis untuk mendanai ekspansi sendiri.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Pemangkasan DSO & Pengendalian Variance Cost Center)',
      industry: 'Manufaktur & Proyek Infrastruktur SME',
      context: 'Membukukan laba akuntansi Q3 Rp410 juta, tetapi saldo kas menipis hingga hampir gagal membayar pemasok baja.',
      challenge: 'Audit Domain 07 & 08 EBOS menemukan DSO piutang proyek melar menjadi 51 hari akibat keterlambatan penagihan berita acara serah terima, sementara Cost Center Fabrikasi mengalami Cost Variance negatif +7.2% karena sisa potongan tidak terukur.',
      intervention: 'Mengunci periode tutup buku di Domain 08, menagih termin proyek segera dengan syarat dokumen otomatis pada hari serah terima, serta menegosiasikan termin vendor utama dari 21 hari ke 35 hari.',
      measurableResult: 'DSO turun dari 51 hari ke 34 hari, melepaskan kas segar lebih dari Rp650 juta ke rekening operasi dalam 60 hari tanpa mengambil utang modal kerja baru.',
    },
    scalingMatrix: [
      {
        dimension: 'Pembukuan & Sistem',
        umkm: 'Pemisahan mutlak rekening usaha vs pribadi + pencatatan kas masuk/keluar & HPP harian.',
        menengah: 'Akuntansi Double-Entry penuh dengan Chart of Accounts, Cost Center, Period Closing, & Budget vs Actual.',
        enterprise: 'Konsolidasi multi-entitas PSAK/IFRS, Transfer Pricing, Treasury terpusat, & ERP Real-Time Ledger.',
      },
      {
        dimension: 'Perencanaan Keuangan',
        umkm: 'Proyeksi kas 4 minggu ke depan + perhitungan harga pokok & BEP per produk.',
        menengah: 'Anggaran tahunan, Rolling 13-Week Cash Flow, kontrol DSO/DIO/DPO, dan evaluasi CapEx Payback/NPV.',
        enterprise: 'Zero-Based Budgeting, pemodelan skenario Monte Carlo, optimalisasi WACC & struktur utang/ekuitas.',
      },
      {
        dimension: 'Kontrol & Audit',
        umkm: 'Rekonsiliasi saldo kas bank vs catatan penjualan setiap minggu.',
        menengah: 'Immutable posted journal, pemisahan pembuat-penyetuju transfer bank, & audit variance bulanan.',
        enterprise: 'Internal Control over Financial Reporting (ICFR / SOX-style), audit KAP eksternal tahunan.',
      },
    ],
    templates: [
      {
        title: '13-Week Cash Flow & Working Capital Simulator Sheet',
        format: 'Calculator',
        description: 'Struktur mingguan pemantauan likuiditas kas dan perhitungan hari perputaran modal kerja.',
        templateContent: `=== 13-WEEK ROLLING CASH FLOW TRACKER ===
Saldo Kas Awal Minggu 1 : Rp [_____] | Batas Kas Aman Minimum: Rp [_____]
(+) Penerimaan Piutang & Penjualan Tunai : Rp [_____]
(-) Pengeluaran Bahan Baku & Vendor      : Rp [_____]
(-) Gaji, Sewa, Utilitas & Pajak         : Rp [_____]
(-) Cicilan Utang & CapEx                : Rp [_____]
(=) Arus Kas Bersih Minggu Ini           : Rp [_____] -> Saldo Akhir: Rp [_____]

=== KPI MODAL KERJA (WORKING CAPITAL) ===
DIO = (Stok / COGS_Tahunan) * 365    = [__] Hari
DSO = (Piutang / Sales_Kredit) * 365 = [__] Hari
DPO = (Utang / COGS_Tahunan) * 365   = [__] Hari
Cash Conversion Cycle (DIO+DSO-DPO)  = [__] Hari`,
      },
    ],
    exercise: {
      title: 'Diagnosis Krisis Kas & Penetapan Harga Pesanan Khusus',
      scenario: 'Sebuah pabrik komponen memiliki Biaya Tetap Rp300 Juta/bulan, Harga Jual reguler Rp200.000/unit, dan Biaya Variabel Rp120.000/unit. Saat ini pabrik menjual 4.500 unit/bulan (kapasitas maksimal 5.500 unit). Tiba-tiba datang klien ekspor menawarkan pesanan tambahan 800 unit satu kali (tidak mengganggu pasar reguler) namun meminta harga khusus Rp145.000/unit. Di sisi lain, DSO saat ini 62 hari, DIO 48 hari, dan DPO 30 hari.',
      tasks: [
        '1. Hitung BEP bulanan dalam unit dan hitung Cash Conversion Cycle (CCC) saat ini.',
        '2. Secara ekonomi manajerial (Contribution Margin & Kapasitas Menganggur), apakah pesanan khusus Rp145.000/unit tersebut sebaiknya diterima atau ditolak? Jelaskan hitungannya.',
        '3. Berapa hari CCC akan membaik jika DSO berhasil ditekan menjadi 40 hari?',
      ],
      modelAnswer: '1. Contribution Margin reguler = Rp200.000 - Rp120.000 = Rp80.000/unit. BEP = Rp300.000.000 / Rp80.000 = 3.750 unit/bulan (sudah untung di 4.500 unit). CCC saat ini = 48 + 62 - 30 = 80 hari.\n2. SEBAIKNYA DITERIMA (asalkan tidak merusak harga pasar reguler dan ada kapasitas menganggur 1.000 unit): Karena Biaya Tetap Rp300 juta sudah tertutup oleh penjualan reguler, pesanan 800 unit di harga Rp145.000 tetap menghasilkan Incremental Contribution Margin Rp25.000/unit (145rb - 120rb), memberi tambahan laba bersih Rp20.000.000! (Syarat: pastikan termin pembayaran ekspor cepat/tunai/LC agar tidak memperparah CCC).\n3. Jika DSO turun dari 62 menjadi 40 hari -> CCC membaik 22 hari menjadi 48 + 40 - 30 = 58 hari.',
      aiTutorHint: 'Minta AI Tutor menjelaskan risiko jangka panjang (price cannibalization) bila pesanan diskon khusus dilakukan berulang kali.',
    },
    quiz: [
      {
        id: 'q08-1',
        depth: 'Fundamental',
        question: 'Sebuah perusahaan mencatat penjualan kredit Rp1 Miliar pada bulan November dengan HPP Rp600 Juta, dan pelanggan baru akan membayar pada Januari tahun depan. Apa yang terjadi pada laporan bulan November?',
        options: [
          'Laba kotor naik Rp400 Juta dan kas di bank langsung bertambah Rp1 Miliar',
          'Laba kotor tercatat positif Rp400 Juta (basis akrual), namun arus kas masuk dari penjualan tersebut masih Rp0',
          'Transaksi tidak boleh dicatat sama sekali sampai Januari',
          'Utang bank otomatis bertambah Rp400 Juta',
        ],
        correctIndex: 1,
        explanation: 'Akuntansi akrual mengakui pendapatan saat hak berpindah (Laba Kotor +400jt), namun laporan Arus Kas Operasi baru bertambah saat piutang tertagih tunai.',
      },
      {
        id: 'q08-2',
        depth: 'Intermediate',
        question: 'Jika DIO = 40 hari, DSO = 45 hari, dan DPO = 30 hari, berapakah Cash Conversion Cycle (CCC) perusahaan?',
        options: ['115 hari', '55 hari', '25 hari', '-15 hari'],
        correctIndex: 1,
        explanation: 'CCC = DIO + DSO - DPO = 40 + 45 - 30 = 55 hari.',
      },
      {
        id: 'q08-3',
        depth: 'Advanced',
        question: 'Mengapa pada sistem akuntansi yang diaudit (seperti Domain 08 EBOS), jurnal yang sudah berstatus "Posted" dilarang dihapus atau diedit langsung apabila ditemukan salah ketik angka?',
        options: [
          'Karena database tidak mendukung perintah delete secara teknis',
          'Untuk menjaga integritas Audit Trail dan mencegah manipulasi laporan keuangan mundur; kesalahan wajib dikoreksi lewat Jurnal Pembalik (Reversal) pada periode terbuka',
          'Supaya laporan laba rugi selalu terlihat lebih tinggi',
          'Karena hanya auditor pajak yang boleh menekan tombol backspace',
        ],
        correctIndex: 1,
        explanation: 'Immutability jurnal terposting dan kewajiban Reversal Entry adalah prinsip pengendalian internal inti untuk mencegah kecurangan dan menjamin ketertelusuran audit.',
      },
    ],
    rubricItems: [
      'Saya mampu membaca integrasi Neraca, Laba Rugi, dan Arus Kas serta membedakan Profit dan Cash.',
      'Saya dapat menghitung Cash Conversion Cycle (DIO, DSO, DPO), BEP, Contribution Margin, dan Cost Variance.',
      'Saya memahami pengendalian periode tutup buku, Reversal Journal, serta kelayakan CapEx (NPV/IRR).',
    ],
    references: [
      { category: 'Buku', citation: 'Brealey, R. A., Myers, S. C., & Allen, F. (2020). Principles of Corporate Finance (13th ed.). McGraw-Hill.', focus: 'NPV, IRR, WACC, dan struktur modal' },
      { category: 'Buku', citation: 'Horngren, C. T., Datar, S. M., & Rajan, M. V. (2018). Cost Accounting: A Managerial Emphasis. Pearson.', focus: 'Cost Center, Standard Cost Variance, dan keputusan harga' },
      { category: 'Standar Profesional', citation: 'Ikatan Akuntan Indonesia (IAI) PSAK / IFRS & COSO Financial Control Principles.', focus: 'Standar pelaporan keuangan dan kontrol integritas buku besar' },
    ],
  },

  /* ==========================================================================
   * MODUL 09: Sales, Marketing & Customer Management
   * ==========================================================================*/
  {
    id: 'mod-09',
    number: '09',
    title: 'Sales, Marketing & Customer Management',
    subtitle: 'Menyatukan mesin pertumbuhan komersial (RevOps): Segmentasi ICP, Full-Funnel Marketing Attribution, Manajemen Pipeline & Win Rate, hingga Retensi & NPS.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-09', label: 'Domain 09 · Sales Management' },
      { nav: 'domain-10', label: 'Domain 10 · Marketing Management' },
      { nav: 'domain-11', label: 'Domain 11 · Customer Management' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami perbedaan peran Marketing (Demand Creation), Sales (Demand Conversion), dan Customer Management (Retention & Expansion), serta konsep Ideal Customer Profile (ICP).',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Mesin Komersial 3 Babak: Attract -> Convert -> Retain & Grow',
            body: 'Banyak bisnis terjebak menyamakan penjualan dengan teriak promo diskon. Mesin komersial modern membagi peran jelas: Marketing membangun kesadaran, edukasi, dan minat segmen sasaran (Leads/MQL); Sales mengelola percakapan konsultatif, penawaran nilai, dan penutupan kontrak (Closed-Won); Customer Management memastikan pelanggan berhasil meraih manfaat produk (Onboarding), puas (NPS/CSAT), bertahan lama, dan melakukan pembelian berulang (Upsell/Cross-sell).',
            keyPoints: [
              'Mempertahankan pelanggan lama 5–7x lebih murah daripada terus-menerus mengakuisisi pelanggan baru.',
              'Tanpa definisi Ideal Customer Profile (ICP) yang tajam, anggaran pemasaran dan waktu sales terbuang meladeni prospek yang marginnya tipis atau cepat pergi.',
            ],
          },
          {
            heading: '2. Anatomi Funnel & Tahapan Sales Pipeline Baku',
            body: 'Pipeline penjualan tidak boleh dikelola lewat ingatan atau chat pribadi salesperson. Setiap peluang bisnis masuk ke tahapan pipeline dengan kriteria keluar yang objektif (Exit Criteria): Lead/Prospect (10%) -> Qualified Need & Budget (25%) -> Proposal / Demo Sent (50%) -> Negotiation & Procurement (75%) -> Closed-Won (100%) atau Closed-Lost.',
            keyPoints: [
              'Kriteria masuk ke tahap Proposal adalah pembeli sudah mengonfirmasi kebutuhan dan rentang anggaran—bukan sekadar minta "kirim brosur".',
              'Catat alasan kekalahan (Win/Loss Reason) pada setiap deal gagal sebagai bahan perbaikan produk dan harga.',
            ],
          },
        ],
        competencyCheck: 'Mampu mendefinisikan ICP, memisahkan tugas Marketing-Sales-CS, dan merancang tahapan Pipeline berkriteria objektif.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu menghitung Weighted Sales Pipeline Forecast, CPL/CPA/ROAS & Marketing ROI, Conversion Velocity, serta melacak Net Promoter Score (NPS) dan risiko Churn.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Forecasting Penjualan & Efektivitas Kampanye Pemasaran',
            body: 'Pemilik bisnis tidak boleh mempercayai ramalan omzet berbasis perasaan ("bulan ini kayaknya tembus Rp2 Miliar"). Weighted Sales Forecast mengalikan nilai setiap deal aktif dengan probabilitas historis tahapannya—sambil memvalidasi Sales Velocity = (Jumlah Peluang x Nilai Rata-Rata x Win Rate %) / Panjang Siklus Hari. Di sisi hulu, Marketing wajib melacak Cost per Lead (CPL), Cost per Acquisition (CPA), dan Marketing ROI agar anggaran kampanye selalu mengalir ke kanal penghasil margin terbaik, bukan sekadar impresi.',
            keyPoints: [
              'Bedakan MQL (Marketing Qualified Lead) dengan SQL (Sales Qualified Lead) lewat kesepakatan SLA antara tim Marketing dan Sales.',
              'Hitung Marketing ROI berdasarkan Gross Profit yang dihasilkan, bukan sekadar omzet kotor.',
            ],
          },
          {
            heading: '2. Customer 360, NPS, & Manajemen Risiko Churn',
            body: 'Net Promoter Score (NPS) membagi pelanggan berdasarkan pertanyaan kesediaan merekomendasikan (0–10): Promoters (9–10), Passives (7–8), dan Detractors (0–6), dengan rumus %Promoters - %Detractors. Namun survei NPS tidak berguna jika skor Detractor tidak ditindaklanjuti dalam 48 jam. Customer Management memantau tanda bahaya dini (penurunan frekuensi order, lonjakan komplain, keterlambatan bayar) sebelum pelanggan benar-benar pindah ke pesaing.',
            keyPoints: [
              'Customer Health Score menggabungkan frekuensi pemakaian/order, histori CSAT, ketepatan bayar, dan jumlah tiket komplain terbuka.',
              'Kelompokkan pelanggan ke dalam segmen profitabilitas (Platinum/Core/Low-Margin) agar alokasi layanan purnajual proporsional.',
            ],
          },
        ],
        competencyCheck: 'Mampu menghitung Weighted Forecast, Sales Velocity, Marketing ROI, dan Net Promoter Score (NPS).',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang arsitektur Revenue Operations (RevOps) terpadu, Net Revenue Retention (NRR > 100%), atribusi multi-touch, dan tata kelola diskon serta profitabilitas pelanggan.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Revenue Operations (RevOps) & Net Revenue Retention (NRR)',
            body: 'Perusahaan pertumbuhan kelas dunia menghapus sekat antara Marketing, Sales, dan Customer Success dengan menyatukan data, insentif, dan target di bawah payung Revenue Operations (RevOps). Di tingkat lanjut, metrik raja pertumbuhan berkelanjutan bukan sekadar New Sales, melainkan Net Revenue Retention (NRR): ((ARR Awal + Ekspansi Upsell - Kontraksi - Churn) / ARR Awal) x 100%. Jika NRR > 110%, bisnis dapat bertumbuh bahkan sebelum menambah satu pelanggan baru pun.',
            keyPoints: [
              'Audit Kebocoran Pendapatan (Revenue Leakage): diskon tak berizin, penagihan tambahan layanan yang terlewat, dan renewal kontrak yang terlambat diproses.',
              'Gunakan Multi-Touch Attribution untuk mengukur kontribusi nyata kampanye kesadaran atas kesepakatan B2B bersiklus panjang.',
            ],
          },
          {
            heading: '2. Customer Lifetime Profitability & Territory Optimization',
            body: 'Tidak semua pelanggan beromzet besar itu menguntungkan. Pelanggan yang menuntut diskon tinggi, revisi tanpa henti, pengiriman eceran darurat, dan telat bayar 90 hari sering menghasilkan net profit negatif setelah menghitung Cost-to-Serve! Analisis Customer Profitability memungkinkan tim komersial menegosiasikan ulang syarat layanan (Minimum Order Quantity atau biaya tambahan) bagi segmen destruktif dan menggandakan sumber daya pada segmen bernilai tinggi.',
            keyPoints: [
              'Terapkan Price Waterfall Analysis untuk melihat pengikisan dari List Price ke Pocket Margin bersih.',
              'Hubungkan batas diskon di pipeline Sales langsung ke persetujuan Finance jika menggerus batas margin minimum.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang metrik RevOps, menghitung NRR dan Price Waterfall, serta mengaudit Cost-to-Serve pelanggan.',
      },
    },
    academicTheories: [
      {
        name: 'Crossing the Chasm & Ideal Customer Profile',
        theorist: 'Geoffrey A. Moore',
        yearOrEra: '1991 / 2014',
        coreConcept: 'Inovasi gagal menembus pasar arus utama karena mencoba melayani semua segmen sekaligus; kemenangan membutuhkan dominasi "bowling pin" di satu segmen spesifik terlebih dahulu.',
        businessRelevance: 'Memfokuskan anggaran pemasaran dan tim penjualan SME yang terbatas agar tidak melebar sia-sia.',
      },
      {
        name: 'Net Promoter System (The Ultimate Question)',
        theorist: 'Fred Reichheld (Bain & Company)',
        yearOrEra: '2003 / 2011',
        coreConcept: 'Loyalitas pelanggan yang menghasilkan pertumbuhan organik berkorelasi kuat dengan rasio Promoters dikurangi Detractors, asalkan disertai "Closed-Loop Feedback".',
        businessRelevance: 'Menjadikan suara pelanggan pemicu perbaikan lintas departemen (bukan sekadar angka survei HR/CS).',
      },
      {
        name: 'Customer Equity & Lifetime Profitability',
        theorist: 'Roland T. Rust, Valarie Zeithaml & Katherine Lemon',
        yearOrEra: '2000',
        coreConcept: 'Nilai perusahaan jangka panjang adalah jumlah seluruh Lifetime Value basis pelanggannya, digerakkan oleh Value Equity, Brand Equity, dan Retention Equity.',
        businessRelevance: 'Menggeser orientasi tim sales dari transaksi sekali tutup menjadi kemitraan berulang bermargin sehat.',
      },
    ],
    frameworks: [
      {
        name: 'MEDDPICC / BANT B2B Sales Qualification',
        purpose: 'Menyaring prospek palsu di pipeline agar tenaga sales hanya fokus pada peluang dengan kemungkinan menang tinggi.',
        steps: [
          'Verifikasi Metrics (nilai ekonomi bagi pembeli) & Economic Buyer (pemegang anggaran akhir).',
          'Petakan Decision Criteria & Decision Process pembelian klien.',
          'Identifikasi Pain utama klien serta bangun Champion internal di pihak pembeli.',
          'Hitung probabilitas tahap secara disiplin; deal mandek > 2x siklus rata-rata wajib ditinjau ulang atau di-Lost-kan.',
        ],
        whenToUse: 'Penjualan B2B bernilai menengah-besar dengan siklus pengambilan keputusan > 2 minggu.',
        commonPitfall: 'Membiarkan "zombie deals" menumpuk di tahap Negotiation 75% demi mempercantik laporan pipeline.',
      },
      {
        name: 'Closed-Loop NPS & Customer Health Scoring',
        purpose: 'Mendeteksi dini risiko kehilangan pelanggan dan mengubah Detractor menjadi pelanggan loyal.',
        steps: [
          'Kirim survei transaksional & relasional NPS berkala; kelompokkan Promoter, Passive, Detractor.',
          'Terapkan SLA 48 jam menghubungi setiap Detractor oleh manajer akun/operasional.',
          'Gabungkan skor NPS dengan frekuensi pembelian dan keluhan menjadi status Kesehatan Pelanggan.',
        ],
        whenToUse: 'Setelah pengiriman besar selesai, bulan ke-3 onboarding, dan perpanjangan kontrak.',
        commonPitfall: 'Menghitung skor NPS saja tanpa pernah menindaklanjuti akar keluhan pelanggan.',
      },
    ],
    formulas: [
      {
        code: 'SLS_VELOCITY',
        name: 'Sales Pipeline Velocity (Kecepatan Pendapatan / Hari)',
        expressionDisplay: '(num_deals * avg_deal_m * (win_rate_pct / 100)) / cycle_days',
        evalExpression: '(num_deals * avg_deal_m * (win_rate_pct / 100)) / cycle_days',
        resultUnit: 'Rp Juta / Hari',
        interpretationGuide: 'Keempat tuas kecepatan penjualan: perbanyak peluang berkualitas, naikkan ukuran deal (upsell), naikkan win rate (kualifikasi), atau pangkas panjang siklus hari.',
        workedExample: '40 deal aktif * rata-rata Rp150 Juta * Win Rate 25% / siklus 45 hari = (40 * 150 * 0.25) / 45 = Rp33,3 Juta per hari (~Rp1 Miliar per bulan).',
        variables: [
          { key: 'num_deals', label: 'Jumlah Peluang Terkualifikasi Aktif', unit: 'Deal', defaultValue: 40, min: 1, max: 500, step: 2 },
          { key: 'avg_deal_m', label: 'Rata-rata Nilai per Deal', unit: 'Rp Juta', defaultValue: 150, min: 5, max: 5000, step: 10 },
          { key: 'win_rate_pct', label: 'Win Rate Historis', unit: '%', defaultValue: 25, min: 1, max: 90, step: 1 },
          { key: 'cycle_days', label: 'Rata-rata Panjang Siklus Jual', unit: 'Hari', defaultValue: 45, min: 5, max: 365, step: 5 },
        ],
      },
      {
        code: 'MKT_ROI_ROAS',
        name: 'Marketing Margin ROI (%)',
        expressionDisplay: '(((attributed_rev * (gm_pct / 100)) - mkt_spend) / mkt_spend) * 100',
        evalExpression: '(((attributed_rev * (gm_pct / 100)) - mkt_spend) / mkt_spend) * 100',
        resultUnit: '% Margin ROI',
        interpretationGuide: '> 100%: Kampanye menguntungkan setelah memperhitungkan HPP | 0%–99%: Impas/tipis | < 0%: Kampanye membakar margin laba kotor (meski ROAS omzet tampak > 1x!).',
        workedExample: 'Belanja iklan Rp50 jt menghasilkan omzet Rp220 jt (ROAS 4.4x), namun Gross Margin produk adalah 40% (Laba Kotor Rp88 jt). Marketing Margin ROI = ((88 - 50) / 50) * 100 = +76%.',
        variables: [
          { key: 'attributed_rev', label: 'Pendapatan Teratribusi Kampanye', unit: 'Rp Juta', defaultValue: 220, min: 10, max: 10000, step: 10 },
          { key: 'gm_pct', label: 'Gross Margin Produk', unit: '%', defaultValue: 40, min: 5, max: 95, step: 1 },
          { key: 'mkt_spend', label: 'Total Biaya Kampanye & Agensi', unit: 'Rp Juta', defaultValue: 50, min: 5, max: 5000, step: 5 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Revenue Operations End-to-End (Attract -> Convert -> Retain)',
      subtitle: 'Penyatuan atribusi pemasaran, disiplin pipeline penjualan, dan pencegahan churn pelanggan.',
      nodes: [
        {
          id: 'cm1',
          stepNo: '01',
          title: 'Kampanye ICP & Lead Capture',
          actor: 'Marketing Lead',
          inputs: 'Definisi ICP, anggaran kanal digital/event, konten proposisi nilai',
          outputs: 'MQL terlacak sumber atribusinya + CPL terhitung otomatis',
          controlPoint: 'Lead tanpa kelengkapan nomor kontak/kebutuhan ditolak masuk ke SQL Sales',
          ebosNav: 'domain-10',
        },
        {
          id: 'cm2',
          stepNo: '02',
          title: 'Kualifikasi & Proposal Pipeline',
          actor: 'Account Executive / Sales',
          inputs: 'SQL dari Marketing atau prospek langsung, daftar harga & margin',
          outputs: 'Peluang bertahap terukur + Weighted Forecast & Win/Loss log',
          controlPoint: 'Diskon melebihi batas standar wajib approval Finance sebelum penawaran terkirim',
          ebosNav: 'domain-09',
        },
        {
          id: 'cm3',
          stepNo: '03',
          title: 'Serah Terima & Onboarding Pelanggan',
          actor: 'Sales & Customer Success',
          inputs: 'Kontrak Closed-Won, janji SLA, ekspektasi hasil pelanggan',
          outputs: 'Rekam Customer 360 aktif + jadwal pencapaian nilai pertama (Time-to-Value)',
          controlPoint: 'Serah terima formal Sales-to-Ops wajib tuntas <= 48 jam pasca deal',
          ebosNav: 'domain-11',
        },
        {
          id: 'cm4',
          stepNo: '04',
          title: 'Retensi NPS & Ekspansi Akun',
          actor: 'Customer Management',
          inputs: 'Skor NPS berkala, riwayat komplain, sinyal churn, potensi cross-sell',
          outputs: 'Penyelamatan akun berisiko & pipeline perpanjangan / upsell (NRR)',
          controlPoint: 'Semua skor Detractor (0–6) wajib ditindaklanjuti dalam 48 jam',
          ebosNav: 'domain-11',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'HubSpot (Pembangunan Mesin Inbound & RevOps Terpadu)',
      industry: 'Perangkat Lunak SaaS B2B Global',
      context: 'Menjual perangkat lunak ke ratusan ribu SME dengan ukuran tiket relatif kecil berisiko bangkrut jika mengandalkan tim sales lapangan mahal semata.',
      challenge: 'Menurunkan CAC sambil menjaga rasio ekspansi pendapatan dari pelanggan eksisting.',
      intervention: 'HubSpot memadukan konten edukasi & alat gratis untuk menarik MQL berbiaya rendah (Inbound), menerapkan SLA ketat antara Marketing dan Inside Sales, lalu menyatukan seluruh tim di bawah struktur RevOps berorientasi Net Revenue Retention.',
      measurableResult: 'Menjaga rasio LTV:CAC di atas 4–5x pada fase scale-up dan mencapai NRR di atas 105% dari ekspansi produk di pelanggan lama.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Digital Solusi (Optimalisasi Marketing ROI & Kebocoran Pipeline)',
      industry: 'Solusi Teknologi & Jasa Implementasi',
      context: 'Belanja iklan digital Rp75 juta/bulan menghasilkan 320 leads (CPL murah Rp234 ribu), namun hanya 2 klien yang closing dalam 2 bulan.',
      challenge: 'Marketing merayakan CPL murah, sementara tim Sales mengeluhkan 85% leads berasal dari usaha mikro yang tidak mampu membayar paket minimal Rp3,5 juta/bulan.',
      intervention: 'Melalui Domain 09–11 EBOS, tim menyepakati definisi SQL berbasis ICP (> 15 armada/staf), memindahkan 60% budget dari iklan massal ke webinar B2B asosiasi logistik, dan mewajibkan alasan Closed-Lost.',
      measurableResult: 'Jumlah leads turun menjadi 95 namun SQL naik 3x lipat; Win Rate naik dari 8% ke 24% dan siklus penjualan menyusut dari 65 hari menjadi 38 hari.',
    },
    scalingMatrix: [
      {
        dimension: 'Marketing & Generasi Permintaan',
        umkm: 'Fokus media sosial lokal, Google Maps/WhatsApp Catalog, dan program referral pelanggan puas.',
        menengah: 'Kampanye multi-kanal terukur (CPL, CPA, Margin ROI) dengan SLA handoff ke Sales.',
        enterprise: 'Account-Based Marketing (ABM), atribusi multi-touch terotomasi, riset merek berkala.',
      },
      {
        dimension: 'Manajemen Penjualan',
        umkm: 'Catatan pipeline prospek sederhana & follow-up rutin via CRM ringan.',
        menengah: 'Pipeline bertahap objektif, Weighted Forecast, kontrol diskon, dan analisis Win/Loss.',
        enterprise: 'Organisasi RevOps lintas wilayah, kuota dinamis, CPQ (Configure-Price-Quote) terhubung ke ERP.',
      },
      {
        dimension: 'Customer Management',
        umkm: 'Sapaan pasca-pembelian & pencatatan preferensi pelanggan tetap.',
        menengah: 'Customer 360, survei NPS/CSAT rutin, pelacakan risiko churn, dan program repeat order.',
        enterprise: 'Tim Customer Success berjenjang (High-Touch vs Tech-Touch), pelacakan NRR & Cost-to-Serve.',
      },
    ],
    templates: [
      {
        title: 'Marketing-Sales SLA & Weighted Pipeline Tracker',
        format: 'Worksheet',
        description: 'Kesepakatan kualifikasi lead (MQL -> SQL) serta kalkulator Weighted Forecast dan Sales Velocity.',
        templateContent: `=== MARKETING-SALES SLA & PIPELINE WORKSHEET ===
Definisi ICP Wajib : Sektor [___] | Skala Omzet/Armada >= [___] | Pengambil Keputusan: [___]
SLA Follow-up SQL  : Tim Sales wajib menghubungi SQL maksimal [2] jam kerja setelah masuk.

=== WEIGHTED PIPELINE SUMMARY ===
| Tahap Pipeline         | Bobot Prob | Jumlah Deal | Total Nilai (Rp) | Weighted Value |
|------------------------|------------|-------------|------------------|----------------|
| 1. Qualified Need      | 25%        | [__]        | [______]         | [______]       |
| 2. Proposal / Demo     | 50%        | [__]        | [______]         | [______]       |
| 3. Negotiation         | 75%        | [__]        | [______]         | [______]       |
Total Proyeksi Terbobot = Rp [______] | Target Kuartal = Rp [______]`,
      },
    ],
    exercise: {
      title: 'Analisis Sales Velocity & Margin ROAS Kampanye',
      scenario: 'Sebuah perusahaan distributor alat kebersihan industri menjual dengan Gross Margin 35%. Pada kuartal lalu, tim Marketing menghabiskan Rp80 Juta untuk iklan berbayar dan mengklaim "sukses besar" karena berhasil mendatangkan pendapatan Rp200 Juta (ROAS 2.5x). Di sisi Sales, rata-rata terdapat 30 peluang aktif dengan nilai deal Rp40 Juta, Win Rate 20%, dan waktu penutupan rata-rata 60 hari.',
      tasks: [
        '1. Hitung Marketing Margin ROI (%) yang sesungguhnya dari kampanye Rp80 Juta tersebut. Apakah kampanye ini untung atau rugi setelah memperhitungkan HPP?',
        '2. Hitung Sales Velocity (Rp/hari) saat ini.',
        '3. Mana yang memberi dampak kenaikan Sales Velocity lebih besar: menaikkan jumlah peluang dari 30 ke 36, ATAU memangkas siklus penjualan dari 60 hari menjadi 45 hari lewat perbaikan kualifikasi?',
      ],
      modelAnswer: '1. Laba Kotor dari omzet Rp200 Juta = 35% * Rp200 Juta = Rp70 Juta. Setelah dikurangi biaya iklan Rp80 Juta, bersihnya adalah RUGI Rp10 Juta! Marketing Margin ROI = ((70 - 80) / 80) * 100 = -12.5%. ROAS omzet 2.5x ternyata menjerumuskan pada margin 35% (butuh ROAS minimal 1/0.35 = 2.86x hanya untuk impas iklan!).\n2. Sales Velocity awal = (30 * 40 * 0.20) / 60 = 240 / 60 = Rp4,0 Juta/hari.\n3. Perbandingan tuas: (a) Peluang naik ke 36 -> (36 * 40 * 0.20)/60 = Rp4,8 Juta/hari (+20%); (b) Siklus dipangkas ke 45 hari -> (30 * 40 * 0.20)/45 = Rp5,33 Juta/hari (+33.3% tanpa tambahan biaya iklan!).',
      aiTutorHint: 'Minta AI Tutor menghitung berapakah ambang minimal ROAS (Break-even ROAS) untuk produk bermargin 25%, 35%, dan 60%.',
    },
    quiz: [
      {
        id: 'q09-1',
        depth: 'Fundamental',
        question: 'Mengapa sebuah perusahaan perlu menetapkan kriteria keluar (Exit Criteria) yang objektif pada setiap tahapan Sales Pipeline?',
        options: [
          'Agar tim sales tidak perlu berbicara dengan calon pelanggan',
          'Agar probabilitas proyeksi penjualan didasarkan pada bukti komitmen pembeli (bukan optimisme subjektif salesperson)',
          'Supaya harga produk bisa diubah setiap hari tanpa persetujuan',
          'Agar tim pemasaran tidak usah melacak biaya kampanye',
        ],
        correctIndex: 1,
        explanation: 'Exit criteria berbasis aksi nyata pembeli (mis. konfirmasi anggaran & jadwal demo pengambil keputusan) mencegah distorsi forecast akibat optimisme berlebihan.',
      },
      {
        id: 'q09-2',
        depth: 'Intermediate',
        question: 'Dalam sebuah survei NPS kepada 100 pelanggan: 55 orang memberi nilai 9–10 (Promoters), 25 orang memberi nilai 7–8 (Passives), dan 20 orang memberi nilai 0–6 (Detractors). Berapakah skor NPS perusahaan?',
        options: ['+55', '+35', '+75', '+20'],
        correctIndex: 1,
        explanation: 'NPS = %Promoters - %Detractors = 55% - 20% = +35. Responden Passive (7–8) masuk pembagi total populasi tetapi tidak menambah atau mengurangi skor.',
      },
      {
        id: 'q09-3',
        depth: 'Advanced',
        question: 'Sebuah bisnis berlangganan (atau langganan rutin B2B) memiliki ARR Awal Rp10 Miliar. Selama setahun: pelanggan lama melakukan ekspansi/upsell sebesar +Rp1,8 Miliar, terjadi pengurangan paket (contraction) -Rp400 Juta, dan pelanggan berhenti (churn) -Rp700 Juta. Berapakah Net Revenue Retention (NRR)-nya?',
        options: ['89%', '107%', '118%', '93%'],
        correctIndex: 1,
        explanation: 'NRR = (10 + 1.8 - 0.4 - 0.7) / 10 = 10.7 / 10 = 107%. NRR > 100% menunjukkan basis pelanggan lama bertumbuh secara organik bahkan sebelum menghitung pelanggan baru.',
      },
    ],
    rubricItems: [
      'Saya dapat mendefinisikan ICP, membagi tugas Attract-Convert-Retain, dan menetapkan tahapan pipeline objektif.',
      'Saya mampu menghitung Weighted Forecast, Sales Velocity, Marketing Margin ROI, dan Net Promoter Score.',
      'Saya memahami konsep Revenue Operations (RevOps), NRR, dan analisis profitabilitas bersih per pelanggan.',
    ],
    references: [
      { category: 'Buku', citation: 'Reichheld, F., & Markey, R. (2011). The Ultimate Question 2.0: How Net Promoter Companies Thrive in a Customer-Driven World. Harvard Business Review Press.', focus: 'Metodologi NPS dan Closed-Loop Feedback' },
      { category: 'Buku', citation: 'Moore, G. A. (2014). Crossing the Chasm (3rd ed.). Harper Business.', focus: 'Strategi ICP dan penetrasi segmen pasar' },
      { category: 'Buku', citation: 'Roberge, M. (2015). The Sales Acceleration Formula. Wiley.', focus: 'Penyatuan Marketing-Sales SLA, metrik velocity, dan manajemen pipeline berbasis data' },
    ],
  },
];
