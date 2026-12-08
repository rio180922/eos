import { CurriculumModule } from '../types/ebos';

export const CURRICULUM_PART_3: CurriculumModule[] = [
  /* ==========================================================================
   * MODUL 10: Risk, Governance & Internal Control
   * ==========================================================================*/
  {
    id: 'mod-10',
    number: '10',
    title: 'Risk, Governance & Internal Control',
    subtitle: 'Membangun Enterprise Risk Management (ISO 31000 & COSO), Inherent vs Residual Risk Matrix 5x5, Segregation of Duties, KRI, hingga Business Continuity Plan.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-17', label: 'Domain 17 · Risk & Governance' },
      { nav: 'domain-08', label: 'Domain 08 · Accounting Control' },
      { nav: 'admin', label: 'Administration · Governance' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami konsep risiko (Likelihood x Impact), prinsip Corporate Governance (TARIF), serta pengendalian internal dasar seperti Segregation of Duties.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Hakikat Risiko Bisnis & Good Corporate Governance (TARIF)',
            body: 'Banyak pelaku usaha menganggap manajemen risiko hanya berlaku bagi bank atau perusahaan besar. Padahal satu peristiwa—kebakaran gudang tanpa asuransi, gagal bayar pelanggan terbesar (konsentrasi piutang 45%), atau penggelapan kas oleh staf kepercayaan—cukup untuk mematikan bisnis SME dalam semalam. Tata kelola yang baik bertumpu pada lima prinsip (TARIF): Transparency, Accountability, Responsibility, Independency, dan Fairness.',
            keyPoints: [
              'Risiko bukan sesuatu yang selalu harus dihindari total (nol risiko = nol pertumbuhan), melainkan dipahami batas toleransinya (Risk Appetite) dan dikendalikan.',
              'Bedakan Issue (masalah yang sudah terjadi saat ini) dengan Risk (ketidakpastian peristiwa yang berpotensi terjadi di masa depan).',
            ],
          },
          {
            heading: '2. Segregation of Duties (Pemisahan Tugas Wajib)',
            body: 'Menurut Fraud Triangle Donald Cressey, kecurangan terjadi ketika tiga elemen bertemu: Tekanan, Rasionalisasi, dan Peluang (Opportunity). Peluang terbesar di perusahaan muncul ketika satu orang memegang kendali penuh atas siklus transaksi dari awal sampai akhir. Aturan mutlak pengendalian internal (Segregation of Duties) memisahkan 4 peran: (1) Pemohon/Inisiator, (2) Penyetuju (Approval), (3) Penyimpan Aset/Pelaksana Pembayaran, dan (4) Pencatat Akuntansi/Rekonsiliasi.',
            keyPoints: [
              'Orang yang menginput tagihan vendor di akuntansi DILARANG memiliki otoritas menekan tombol transfer bank atau menambah nomor rekening vendor baru tanpa verifikasi pihak kedua.',
              'Lakukan Stock Opname fisik gudang oleh pihak independen di luar kepala gudang.',
            ],
          },
        ],
        competencyCheck: 'Mampu membedakan Issue vs Risk serta mengidentifikasi pelanggaran Segregation of Duties pada transaksi kas dan persediaan.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu menyusun Risk Register lengkap dengan Matriks 5x5 (Inherent vs Residual Risk), menentukan perlakuan risiko (4T), dan menetapkan Key Risk Indicators (KRI).',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Risk Register: Inherent Risk vs Residual Risk (COSO & ISO 31000)',
            body: 'Dalam penyusunan Risk Register, setiap risiko (Operasional, Keuangan, Legal/Kepatuhan, Reputasi, Siber, Rantai Pasok) dinilai dua kali pada matriks Likelihood (1–5) x Impact (1–5). Pertama, Inherent Risk (skor bawaan sebelum ada kontrol apapun). Kedua, setelah memperhitungkan kontrol internal eksisting (efektivitas SOP, sistem limit otoritas, asuransi, backup), dihitung Residual Risk (risiko tersisa). Selisih antara Inherent dan Residual menunjukkan seberapa efektif kontrol Anda bekerja.',
            keyPoints: [
              '4 Strategi Perlakuan Risiko (4T): Terminate (hentikan aktivitas), Treat (pasang kontrol mitigasi), Transfer (asuransi/subkontrak), Tolerate (terima dalam batas Risk Appetite).',
              'Kontrol Preventif (mencegah sejak awal, mis. password/limit sistem) jauh lebih kuat dibanding Kontrol Detektif (menemukan setelah kejadian, mis. rekonsiliasi akhir bulan).',
            ],
          },
          {
            heading: '2. Key Risk Indicators (KRI) sebagai Radar Peringatan Dini',
            body: 'Jika KPI mengukur kinerja pencapaian tujuan, KRI (Key Risk Indicator) mengukur kenaikan probabilitas atau eksposur bahaya sebelum krisis meledak. Contoh: pada risiko kebangkrutan piutang, KPI-nya adalah Total Penjualan, sedangkan KRI-nya adalah "% Piutang lewat jatuh tempo > 60 hari" atau "Rasio konsentrasi penjualan pada 1 klien > 30%".',
            keyPoints: [
              'Setiap risiko kategori High/Critical (Residual Score >= 12) wajib memiliki 1 KRI terukur dengan batas pemicu mitigasi.',
              'Review Risk Register bersama pimpinan setiap kuartal atau segera saat model bisnis berubah.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun Risk Register 5x5 lengkap dengan skor Inherent, kontrol mitigasi, skor Residual, dan KRI pemicu.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang model Three Lines of Defense, COSO Internal Control 17 Principles, Risk Acceptance Governance, dan Business Continuity Management (BCP/DRP).',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Model Three Lines of Defense & COSO Enterprise Control',
            body: 'Untuk menjamin tata kelola tahan uji di organisasi kompleks, Institute of Internal Auditors menetapkan kerangka Three Lines: Lini Pertama (Manajer Operasional & Bisnis sebagai pemilik langsung risiko yang menjalankan kontrol harian); Lini Kedua (Fungsi Manajemen Risiko, Compliance, Legal, & Pengendali Keuangan yang menyusun kerangka, memantau KRI, dan menantang Lini Pertama); Lini Ketiga (Internal Audit independen yang memberi jaminan objektif kepada Direksi/Dewan Komisaris). Tidak ada risiko Residual Tinggi yang boleh dibiarkan tanpa Risk Acceptance bertanda tangan eksekutif berwenang.',
            keyPoints: [
              'Pastikan seluruh Workflow Approval memiliki Audit Log tak terubah (siapa, kapan, nilai sebelum-sesudah, komentar).',
              'Audit efektivitas kontrol secara berkala lewat pengujian sampel transaksi (Control Testing), bukan sekadar percaya laporan Lini Pertama.',
            ],
          },
          {
            heading: '2. Business Continuity Plan (BCP) & Disaster Recovery (RTO/RPO)',
            body: 'Ketika bencana alam, pemadaman listrik berkepanjangan, serangan ransomware, atau terhentinya pemasok tunggal terjadi, perusahaan tanpa Business Continuity Plan (BCP) berhenti beroperasi total. Penyusunan BCP dimulai dari Business Impact Analysis (BIA) untuk menetapkan Recovery Time Objective (RTO: berapa jam maksimal layanan harus pulih) dan Recovery Point Objective (RPO: maksimal berapa jam data boleh hilang sejak backup terakhir), diikuti simulasi pemulihan tahunan.',
            keyPoints: [
              'Sistem transaksi kritis wajib memiliki strategi backup 3-2-1 (3 salinan, 2 media berbeda, 1 di lokasi/cloud terpisah immutable).',
              'Uji coba simulasi pemulihan (Fire Drill IT & Supply Chain) minimal setahun sekali.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang arsitektur Three Lines of Defense, alur Risk Acceptance, serta parameter RTO/RPO dalam BCP.',
      },
    },
    academicTheories: [
      {
        name: 'COSO Enterprise Risk Management & Internal Control Framework',
        theorist: 'Committee of Sponsoring Organizations of the Treadway Commission',
        yearOrEra: '1992 / 2013 / 2017',
        coreConcept: 'Mengintegrasikan strategi dan kinerja dengan lima komponen kontrol: Control Environment, Risk Assessment, Control Activities, Information & Communication, serta Monitoring.',
        businessRelevance: 'Menjadi standar global merancang sistem anti-fraud dan keandalan laporan bisnis.',
      },
      {
        name: 'ISO 31000 Risk Management Standard',
        theorist: 'International Organization for Standardization',
        yearOrEra: '2009 / 2018',
        coreConcept: 'Risiko adalah "efek ketidakpastian pada sasaran"; proses manajemen risiko meliputi identifikasi, analisis, evaluasi, perlakuan, pemantauan, dan konsultasi terstruktur.',
        businessRelevance: 'Memberikan bahasa baku lintas divisi dalam menimbang antara peluang pertumbuhan dan eksposur kerugian.',
      },
      {
        name: 'The Fraud Triangle Theory',
        theorist: 'Donald R. Cressey',
        yearOrEra: '1953',
        coreConcept: 'Kecurangan internal muncul karena gabungan tiga faktor: Pressure (tekanan finansial), Opportunity (lemahnya kontrol internal), dan Rationalization.',
        businessRelevance: 'Perusahaan tidak bisa selalu mengetahui tekanan pribadi staf, tetapi sepenuhnya berkuasa menutup celah Opportunity lewat Segregation of Duties.',
      },
    ],
    frameworks: [
      {
        name: '5x5 Inherent vs Residual Risk Matrix',
        purpose: 'Mengukur besarnya paparan risiko sebelum dan sesudah penerapan kontrol internal.',
        steps: [
          'Identifikasi skenario risiko spesifik beserta penyebab dan dampaknya terhadap sasaran.',
          'Tetapkan Likelihood (1–5) dan Impact (1–5) tanpa kontrol -> Inherent Score (1–25).',
          'Petakan kontrol preventif/detektif yang benar-benar berjalan saat ini dan nilai ulang -> Residual Score.',
          'Jika Residual Score masih di atas Risk Appetite (mis. >= 10), buat Mitigasi Action Plan atau ajukan Risk Acceptance resmi.',
        ],
        whenToUse: 'Review risiko kuartalan, peluncuran produk baru, dan evaluasi vendor/klien besar.',
        commonPitfall: 'Menilai Residual Risk menjadi rendah hanya karena "sudah ada SOP tertulis", padahal SOP tersebut tidak pernah diaudit kepatuhannya.',
      },
    ],
    formulas: [
      {
        code: 'RSK_CONTROL_EFF',
        name: 'Control Risk Reduction Effectiveness (%)',
        expressionDisplay: '(((inh_l * inh_i) - (res_l * res_i)) / (inh_l * inh_i)) * 100',
        evalExpression: '(((inh_l * inh_i) - (res_l * res_i)) / (inh_l * inh_i)) * 100',
        resultUnit: '% Penurunan Eksposur Risiko',
        interpretationGuide: 'Mengukur persentase penurunan skor risiko akibat kontrol yang diterapkan. Penurunan > 50% menunjukkan kontrol efektif; < 20% menandakan kontrol hanya bersifat kosmetik.',
        workedExample: 'Risiko kebocoran transfer vendor: Inherent (4 x 5 = 20). Setelah pasang Dual Approval + Verifikasi Rekening: Residual turun ke (2 x 3 = 6). Efektivitas Reduksi = ((20 - 6) / 20) * 100 = 70%.',
        variables: [
          { key: 'inh_l', label: 'Inherent Likelihood (1-5)', unit: 'Skala', defaultValue: 4, min: 1, max: 5, step: 1 },
          { key: 'inh_i', label: 'Inherent Impact (1-5)', unit: 'Skala', defaultValue: 5, min: 1, max: 5, step: 1 },
          { key: 'res_l', label: 'Residual Likelihood (1-5)', unit: 'Skala', defaultValue: 2, min: 1, max: 5, step: 1 },
          { key: 'res_i', label: 'Residual Impact (1-5)', unit: 'Skala', defaultValue: 3, min: 1, max: 5, step: 1 },
        ],
      },
      {
        code: 'RSK_ALE',
        name: 'Annualized Loss Expectancy (ALE) untuk Kelayakan Kontrol',
        expressionDisplay: 'sle_m * aro',
        evalExpression: 'sle_m * aro',
        resultUnit: 'Rp Juta / Tahun',
        interpretationGuide: 'Bandingkan ALE (estimasi kerugian tahunan jika tanpa kontrol baru) dengan biaya pemasangan kontrol/asuransi tahunan. Kontrol layak jika Biaya Kontrol < Pengurangan ALE.',
        workedExample: 'Jika downtime server/gudang terjadi 1 kali dalam 2 tahun (ARO = 0.5) dengan kerugian per kejadian Rp400 Juta (SLE) -> ALE = 400 * 0.5 = Rp200 Juta/tahun. Memasang sistem backup Rp35 Juta/tahun sangat layak!',
        variables: [
          { key: 'sle_m', label: 'Single Loss Expectancy (Kerugian per Kejadian)', unit: 'Rp Juta', defaultValue: 400, min: 10, max: 20000, step: 10 },
          { key: 'aro', label: 'Annualized Rate of Occurrence (Frekuensi / Tahun)', unit: 'Kejadian/Thn', defaultValue: 0.5, min: 0.05, max: 12, step: 0.05 },
        ],
      },
    ],
    processDiagram: {
      title: 'Siklus Tata Kelola Risiko & Pengendalian Internal (ISO 31000 + Three Lines)',
      subtitle: 'Identifikasi paparan risiko, pengukuran Inherent vs Residual, otorisasi kontrol, hingga pemantauan KRI.',
      nodes: [
        {
          id: 'rk1',
          stepNo: '01',
          title: 'Identifikasi Risiko & KRI',
          actor: 'Risk Owners (Lini 1)',
          inputs: 'Sasaran strategis, proses operasi, kepatuhan hukum & ketergantungan vendor',
          outputs: 'Daftar skenario risiko di Risk Register beserta KRI pemicunya',
          controlPoint: 'Setiap unit operasional wajib memperbarui daftar risiko tiap kuartal',
          ebosNav: 'domain-17',
        },
        {
          id: 'rk2',
          stepNo: '02',
          title: 'Penilaian 5x5 (Inherent vs Residual)',
          actor: 'Risk & Compliance (Lini 2)',
          inputs: 'Skor Likelihood & Impact + daftar kontrol internal eksisting',
          outputs: 'Peta panas 5x5 & skor penurunan eksposur risiko',
          controlPoint: 'Kontrol hanya dihitung menurunkan skor bila ada bukti pelaksanaan nyata',
          ebosNav: 'domain-17',
        },
        {
          id: 'rk3',
          stepNo: '03',
          title: 'Perlakuan 4T & Workflow Gate',
          actor: 'Management & Finance',
          inputs: 'Risiko di atas Risk Appetite (Residual >= 12)',
          outputs: 'Rencana mitigasi (Treat/Transfer) atau Risk Acceptance bertanda tangan di Workflow',
          controlPoint: 'Transaksi bernilai tinggi wajib melewati persetujuan berjenjang (SoD)',
          ebosNav: 'domain-08',
        },
        {
          id: 'rk4',
          stepNo: '04',
          title: 'Pengujian Kontrol & BCP Drill',
          actor: 'Internal Audit (Lini 3)',
          inputs: 'Audit Trail transaksi, pengujian sampel kontrol, simulasi pemulihan',
          outputs: 'Laporan efektivitas pengendalian internal & temuan audit',
          controlPoint: 'Audit Trail sistem terkunci dan tidak dapat dihapus oleh admin manapun',
          ebosNav: 'domain-20',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Barings Bank (Pelajaran Kegagalan Segregation of Duties)',
      industry: 'Perbankan & Investasi Global',
      context: 'Salah satu bank dagang tertua di Inggris dengan sejarah lebih dari 200 tahun pada 1995.',
      challenge: 'Kantor cabang Singapura mengizinkan satu orang manajer (Nick Leeson) merangkap sekaligus sebagai kepala trader yang mengeksekusi transaksi DAN kepala back-office yang mencatat serta merekonsiliasi pembukuan transaksi tersebut.',
      intervention: '(Kasus Ketiadaan Kontrol): Karena tidak ada Segregation of Duties antara eksekutor dan pencatat/rekonsiliasi, Leeson menyembunyikan kerugian derivatif di akun rahasia "88888" hingga melampaui seluruh ekuitas bank.',
      measurableResult: 'Barings Bank bangkrut seketika pada 1995 dengan kerugian £827 juta dan dijual seharga £1—menjadi bukti historis terkuat pentingnya pemisahan otoritas eksekusi vs pencatatan.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Pengendalian Konsentrasi Piutang & Kontrol Rekening Vendor)',
      industry: 'Manufaktur & Proyek Konstruksi SME',
      context: 'Sebesar 44% pendapatan perusahaan berasal dari satu kontraktor utama dengan tempo pembayaran sering terlambat, sementara tim pengadaan dan admin pembayaran vendor berada di satu meja tanpa pemisahan akses.',
      challenge: 'Inherent Risk gagal bayar pelanggan tunggal bernilai 4x5 = 20 dan risiko fiktif rekening vendor bernilai 3x5 = 15.',
      intervention: 'Lewat Domain 17 & Domain 08 EBOS, perusahaan memberlakukan batas kredit piutang maksimal + jaminan bank garansi/DP 40% sebelum produksi, memisahkan hak buat PO (Ops) vs input tagihan (Accounting) vs otorisasi transfer (Director), dan memasang KRI "Overdue > 45 hari".',
      measurableResult: 'Skor Residual Risk piutang turun menjadi 2x3 = 6 dan tidak ada satu pun deviasi pembayaran vendor yang lolos selama 4 kuartal audit.',
    },
    scalingMatrix: [
      {
        dimension: 'Segregation of Duties (SoD)',
        umkm: 'Pemisahan minimal antara kasir/admin input transaksi dengan pemilik yang menyetujui transfer bank.',
        menengah: 'Pemisahan 4 peran (Request-Approve-Pay-Record) + batas nominal DoA di sistem.',
        enterprise: 'Matriks SoD otomatis lintas modul ERP (Rule Engine anti-conflict) & audit berkala.',
      },
      {
        dimension: 'Manajemen Risiko & Kepatuhan',
        umkm: 'Daftar 5–10 risiko terbesar (kas, kebakaran, piutang macet, stok hilang) + asuransi dasar.',
        menengah: 'Risk Register 5x5 Inherent/Residual, pemantauan KRI bulanan, & kontrak legal standar.',
        enterprise: 'Enterprise Risk Committee (ISO 31000/COSO), Three Lines of Defense, & Risk Appetite Statement.',
      },
      {
        dimension: 'Keberlangsungan Usaha (BCP)',
        umkm: 'Backup data cloud harian otomatis & daftar pemasok cadangan minimal 2 vendor per bahan utama.',
        menengah: 'Dokumen BCP formal (RTO/RPO) untuk sistem inti & gudang serta uji backup triwulanan.',
        enterprise: 'Multi-region Disaster Recovery, simulasi krisis eksekutif, & standar ISO 22301.',
      },
    ],
    templates: [
      {
        title: 'Enterprise Risk Register & Segregation of Duties Audit Sheet',
        format: 'Matrix',
        description: 'Templat penilaian risiko 5x5 Inherent vs Residual beserta matriks cek pemisahan tugas transaksi kritis.',
        templateContent: `=== RISK REGISTER TEMPLATE (5x5) ===
Kode Risiko : [RSK-XX] | Kategori: [Finansial/Operasional/Kepatuhan/Teknologi]
Deskripsi & Skenario Dampak : [Jika X terjadi, maka mengakibatkan Y sebesar Rp ___]
Inherent (L x I) : [_ x _ = __] | Kontrol Eksisting: [Sebutkan kontrol preventif/detektif]
Residual (L x I) : [_ x _ = __] | Strategi 4T: [Treat/Transfer/Tolerate/Terminate]
KRI Pemicu       : [Metrik peringatan dini] | Risk Owner: [1 Jabatan]

=== CEK SEGREGATION OF DUTIES (WAJIB BERBEDA ORANG) ===
Siklus Pengadaan -> Pembayaran:
1. Pembuat PO (Ops/Procurement)      : [Jabatan A]
2. Penerima Barang Fisik (Gudang)    : [Jabatan B]
3. Verifikator 3-Way Match & Jurnal  : [Jabatan C - Accounting]
4. Otorisator Transfer Bank          : [Jabatan D - Finance Lead / Direktur]`,
      },
    ],
    exercise: {
      title: 'Audit Segregation of Duties & Perhitungan ALE Mitigasi',
      scenario: 'Pada audit internal sebuah perusahaan ritel beromzet Rp30 Miliar/tahun, ditemukan bahwa Admin Keuangan merangkap tiga tugas sekaligus: (1) mendaftarkan vendor baru ke sistem, (2) menginput tagihan pembelian vendor, dan (3) memegang token otorisasi akhir transfer bank di bawah Rp50 juta. Selain itu, server database lokal belum memiliki backup cloud terpisah; gangguan kelistrikan/ransomware berpotensi terjadi 1 kali dalam 4 tahun (ARO = 0.25) dengan potensi kerugian henti operasi & hilangnya data piutang sebesar Rp600 Juta per kejadian (SLE).',
      tasks: [
        '1. Identifikasi risiko fraud spesifik yang tercipta dari rangkap 3 tugas Admin Keuangan dan rancang pemisahan tugasnya.',
        '2. Hitung Annualized Loss Expectancy (ALE) untuk risiko hilangnya data server tersebut.',
        '3. Jika vendor menawarkan sistem cloud backup terenkripsi & UPS senilai Rp24 Juta/tahun yang menekan ARO hampir ke nol, apakah investasi ini layak berdasarkan kalkulasi ALE?',
      ],
      modelAnswer: '1. Risiko Fraud: Skema vendor fiktif / tagihan palsu—Admin dapat membuat vendor atas nama kenalan, menyetujui tagihan palsunya sendiri, dan langsung mentransfer dana < Rp50 juta tanpa diketahui siapapun! Solusi SoD: Pembuatan master vendor diverifikasi Procurement + Kepala Accounting; pencatatan tagihan oleh Staff AP (dengan syarat 3-Way Match PO + Surat Jalan Gudang); pemegang token rilis bank dipegang terpisah oleh Finance Manager/Direktur.\n2. ALE = SLE * ARO = Rp600 Juta * 0.25 = Rp150 Juta/tahun.\n3. Sangat layak! Biaya kontrol Rp24 Juta/tahun jauh lebih rendah dibandingkan eksposur kerugian rata-rata tahunan Rp150 Juta/tahun (penghematan nilai risiko bersih ~Rp126 Juta/tahun).',
      aiTutorHint: 'Tanyakan ke AI Tutor contoh kontrol detektif tambahan untuk memastikan 3-Way Match di gudang tidak dimanipulasi.',
    },
    quiz: [
      {
        id: 'q10-1',
        depth: 'Fundamental',
        question: 'Menurut prinsip Segregation of Duties, manakah kombinasi peran yang paling berbahaya jika dipegang oleh satu karyawan yang sama?',
        options: [
          'Menjawab telepon pelanggan sekaligus mencatat jadwal pengiriman',
          'Mendaftarkan rekening pemasok baru sekaligus memiliki hak mengotorisasi transfer pembayaran bank ke rekening tersebut',
          'Menyusun presentasi rapat sekaligus mencetak brosur pemasaran',
          'Memeriksa stok barang jadi sekaligus merapikan rak gudang',
        ],
        correctIndex: 1,
        explanation: 'Menggabungkan otoritas pengelolaan master data vendor/pencatatan dengan eksekusi pembayaran membuka peluang besar penyelewengan dana (vendor fiktif).',
      },
      {
        id: 'q10-2',
        depth: 'Intermediate',
        question: 'Sebuah risiko memiliki Inherent Score 4x5 = 20. Setelah dipasang kontrol internal terverifikasi, Residual Score turun menjadi 2x3 = 6. Berapa persen efektivitas pengurangan risikonya?',
        options: ['30%', '70%', '14%', '85%'],
        correctIndex: 1,
        explanation: '((20 - 6) / 20) * 100 = 14 / 20 * 100 = 70%.',
      },
      {
        id: 'q10-3',
        depth: 'Advanced',
        question: 'Dalam perencanaan Business Continuity Plan (BCP), parameter "maksimal rentang waktu data transaksi yang masih bisa ditoleransi hilang apabila server mengalami bencana" disebut:',
        options: [
          'Recovery Time Objective (RTO)',
          'Recovery Point Objective (RPO)',
          'Return on Investment (ROI)',
          'Segregation Limit (SoD)',
        ],
        correctIndex: 1,
        explanation: 'RPO menentukan seberapa sering backup harus diambil (batas toleransi kehilangan data), sedangkan RTO menentukan batas waktu maksimal sistem harus kembali menyala.',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan Issue vs Risk dan mengidentifikasi pelanggaran Segregation of Duties.',
      'Saya mampu menghitung matriks 5x5 Inherent vs Residual Risk serta menetapkan KRI peringatan dini.',
      'Saya memahami Three Lines of Defense, Risk Acceptance Governance, dan perencanaan RTO/RPO dalam BCP.',
    ],
    references: [
      { category: 'Standar Profesional', citation: 'ISO 31000:2018 Risk Management — Guidelines & ISO 22301 (Business Continuity).', focus: 'Kerangka manajemen risiko dan pemulihan krisis' },
      { category: 'Standar Profesional', citation: 'COSO (2017). Enterprise Risk Management — Integrating with Strategy and Performance.', focus: 'Pengendalian internal dan keselarasan strategi-risiko' },
      { category: 'Standar Profesional', citation: 'The Institute of Internal Auditors (IIA). The Three Lines Model (2020).', focus: 'Pembagian peran tata kelola risiko Lini 1, 2, dan 3' },
    ],
  },

  /* ==========================================================================
   * MODUL 11: Technology, Digital Transformation & AI
   * ==========================================================================*/
  {
    id: 'mod-11',
    number: '11',
    title: 'Technology, Digital Transformation & AI',
    subtitle: 'Arsitektur sistem bisnis modern, integrasi API & Single Source of Truth, keamanan siber, RAG Knowledge Base, serta tata kelola AI bisnis (AI Guardrails).',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-18', label: 'Domain 18 · Technology & Digital' },
      { nav: 'ai-assistant', label: 'AI Business Assistant (RAG)' },
      { nav: 'reports', label: 'Formula & Reporting Engine' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami mengapa transformasi digital bukan sekadar membeli software, konsep Silo Data vs Sistem Terintegrasi, dan perbedaan Otomasi Deterministik vs AI Generatif.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Digitalisasi vs Transformasi Digital Sejati',
            body: 'Mengubah formulir kertas menjadi file PDF atau spreadsheet Excel yang dikirim lewat grup chat hanyalah "Digitization"—bukan Transformasi Digital. Jika proses lama lambat dan penuh duplikasi, memindahkannya ke komputer hanya membuat kesalahan berputar lebih cepat. Transformasi digital sejati menyatukan alur data end-to-end agar satu transaksi penjualan langsung memperbarui stok, memicu jadwal produksi/kirim, mencatat piutang akuntansi, dan memperbarui KPI tanpa ketik ulang (Zero Re-keying).',
            keyPoints: [
              'Hukum Emas: Selalu sederhanakan proses bisnisnya dulu (Modul 06) sebelum mengotomatiskannya dengan software.',
              'Spreadsheet manual yang tersebar di laptop masing-masing manajer adalah musuh nomor satu integritas data.',
            ],
          },
          {
            heading: '2. Kapan Menggunakan Rumus Baku vs Kapan Menggunakan AI',
            body: 'Pemimpin modern harus paham batas kapabilitas teknologi. Untuk menghitung saldo buku besar, pajak, P&L, dan pencapaian KPI numerik, JANGAN gunakan Large Language Model (AI)—gunakan Mesin Rumus Deterministik (Formula Engine) yang hasilnya pasti 100% konsisten dan dapat diaudit. Sebaliknya, AI unggul pada tugas penalaran bahasa, merangkum ribuan dokumen SOP, mendeteksi pola anomali laporan, dan menyusun draf rekomendasi berbasis konteks bisnis nyata.',
            keyPoints: [
              'AI adalah "Co-Pilot Analisis", bukan "Pengganti Mesin Akuntansi" atau "Pengambil Keputusan Tanpa Pengawasan".',
              'Tanpa data internal yang rapi dan terstruktur, implementasi AI akan menghasilkan halusinasi yang tidak berguna.',
            ],
          },
        ],
        competencyCheck: 'Mampu mengidentifikasi pulau-pulau data (Silo) di perusahaan dan membedakan tugas sistem deterministik vs AI.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu menyusun App Portfolio Inventory, merancang integrasi API antar sistem, klasifikasi keamanan data, dan mengevaluasi Total Cost of Ownership (TCO) TI.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Arsitektur Aplikasi, API Registry, & Pengendalian Biaya SaaS (TCO)',
            body: 'Banyak perusahaan bertumbuh mengalami "SaaS Sprawl": divisi Sales beli CRM sendiri, gudang pakai aplikasi stok terpisah, akuntansi pakai software lain—akibatnya manajemen membayar mahal sambil staf terus memindahkan data secara manual lewat ekspor-impor CSV tiap Jumat. Mengelola portofolio teknologi berarti memetakan System Inventory (Owner, Vendor, Biaya Bulanan, Data Kritis), menjaga jalur integrasi API dengan monitoring sinkronisasi, serta melakukan evaluasi Build vs Buy berbasis TCO 3 tahun.',
            keyPoints: [
              'Hitung Total Cost of Ownership (TCO) lengkap: Lisensi + Implementasi/Kustomisasi + Pelatihan + Pemeliharaan + Biaya Integrasi.',
              'Setiap aplikasi kritis wajib memiliki API Health & Sync Owner sehingga kegagalan integrasi langsung terdeteksi sebelum laporan salah.',
            ],
          },
          {
            heading: '2. Klasifikasi Data & Higiene Keamanan Siber Dasar',
            body: 'Tidak semua data diperlakukan sama. Klasifikasikan aset data menjadi 4 tingkat: Public (brosur produk), Internal (SOP umum), Confidential (kontrak harga, data pelanggan PII), dan Restricted (kredensial keuangan, formula rahasia, laporan gaji). Terapkan prinsip Least Privilege Access, Multi-Factor Authentication (MFA), dan rotasi kunci API berkala.',
            keyPoints: [
              'Larang keras pengiriman file data pelanggan mentah (PII) atau kunci rahasia API di kanal chat publik atau kode frontend browser.',
              'Lakukan Access Review tiap kuartal untuk mencabut akses karyawan yang sudah resign atau mutasi divisi.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun portofolio aset TI, menghitung TCO 3 tahun sistem baru, dan menerapkan klasifikasi keamanan data.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang arsitektur AI Enterprise berbasis Retrieval-Augmented Generation (RAG), AI Governance Guardrails, dan evaluasi ROI otomatisasi proses.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Arsitektur RAG (Retrieval-Augmented Generation) Berbasis Konteks Perusahaan',
            body: 'Model AI generatif umum hanya tahu informasi publik internet, bukan target KPI, SOP-OPS-012, atau kondisi kas perusahaan Anda bulan ini. Melalui arsitektur RAG, setiap pertanyaan pengguna terlebih dahulu mengambil cuplikan fakta terotorisasi dari database internal (Dokumen Repository, SOP, KPI Scorecard, Risk & Issue Register) sesuai hak akses peran pengguna, lalu menyuntikkannya ke server-side prompt dengan instruksi ketat agar AI memisahkan [Fakta & Sumber Data], [Analisis], dan [Rekomendasi] sambil menyertakan kode sumber.',
            keyPoints: [
              'Kunci API model AI wajib berada di Server-Side Proxy (/api/v1/ai/chat), tidak pernah diekspos ke browser pengguna.',
              'Setiap kueri AI dicatat di Audit Trail (siapa bertanya apa dan sumber dokumen apa yang dipakai).',
            ],
          },
          {
            heading: '2. AI Governance Guardrails (Human-in-the-Loop)',
            body: 'Penerapan AI di lingkungan bisnis profesional wajib memiliki pagar pengaman (Guardrails): (1) Zero Autonomous Financial Execution—AI dilarang menyetujui pencairan kas, mengubah jurnal akuntansi, atau mengubah kebijakan harga secara langsung tanpa approval manusia berwenang; (2) Data Privacy Isolation—data entitas A tidak boleh bocor ke konteks percakapan entitas B; (3) Hallucination Check—jika fakta tidak ditemukan di basis data internal, sistem wajib menyatakan tidak tersedia daripada mengarang angka.',
            keyPoints: [
              'Ukur efektivitas adopsi teknologi tidak dari jumlah aplikasi terpasang, melainkan dari penurunan jam kerja manual (Manual Effort Saved) dan peningkatan akurasi keputusan.',
              'Siapkan mekanisme Fallback ketika layanan API pihak ketiga mengalami gangguan.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang alur RAG lintas dokumen perusahaan beserta pagar kendali AI Governance dan isolasi data multi-entitas.',
      },
    },
    academicTheories: [
      {
        name: 'Technology-Organization-Environment (TOE) Framework',
        theorist: 'Louis G. Tornatzky & Mitchell Fleischer',
        yearOrEra: '1990',
        coreConcept: 'Keberhasilan adopsi teknologi di perusahaan tidak hanya ditentukan kualitas teknologinya, melainkan interaksi konteks Teknologi, kesiapan Organisasi, dan tekanan Lingkungan industri.',
        businessRelevance: 'Menjelaskan mengapa proyek ERP canggih sering gagal jika struktur organisasi dan budaya kerja belum siap.',
      },
      {
        name: 'Single Source of Truth (SSOT) & Data Governance',
        theorist: 'DAMA-DMBOK (Data Management Body of Knowledge)',
        yearOrEra: 'Modern Data Architecture',
        coreConcept: 'Setiap elemen data inti perusahaan memiliki satu lokasi penyimpanan otoritatif yang menjadi acuan sinkronisasi seluruh sistem hilir tanpa duplikasi konflik.',
        businessRelevance: 'Menghilangkan perdebatan rapat akibat laporan Sales, Gudang, dan Keuangan memakai angka berbeda.',
      },
      {
        name: 'Retrieval-Augmented Generation (RAG) & Human-in-the-Loop AI',
        theorist: 'Lewis et al. / NIST AI Risk Management Framework',
        yearOrEra: '2020 / 2023',
        coreConcept: 'Mengikat output model bahasa besar (LLM) pada basis pengetahuan faktual yang dapat diverifikasi sumbernya dan mempertahankan otoritas pengawasan manusia.',
        businessRelevance: 'Memungkinkan pemanfaatan AI generatif pada data korporat sensitif secara aman, akurat, dan dapat diaudit.',
      },
    ],
    frameworks: [
      {
        name: 'Enterprise Tech & AI Governance Blueprint',
        purpose: 'Mengendalikan biaya sistem, keamanan data, keandalan integrasi API, dan etika AI dalam satu kerangka terpadu.',
        steps: [
          'Inventarisasi seluruh aplikasi aktif, biaya bulanan, pemilik bisnis, dan tingkat kritikalitas data.',
          'Petakan alur integrasi API dan pantau status sinkronisasi otomatisnya.',
          'Terapkan klasifikasi data (Public/Internal/Confidential/Restricted) beserta kontrol akses & MFA.',
          'Untuk fitur AI, pastikan seluruh panggilan berjalan di server-side dengan RAG kontekstual, sitasi kode dokumen, dan aturan Human-in-the-Loop.',
        ],
        whenToUse: 'Saat menyusun peta jalan digitalisasi tahunan atau sebelum membeli perangkat lunak baru.',
        commonPitfall: 'Membeli lisensi AI atau aplikasi tambahan sebelum memperbaiki kebersihan data transaksi inti.',
      },
    ],
    formulas: [
      {
        code: 'TEC_ROI_3Y',
        name: '3-Year Automation & Tech Implementation ROI (%)',
        expressionDisplay: '(((annual_hours_saved * hourly_cost_k / 1000 + annual_err_saved_m) * 3 - tco_3y_m) / tco_3y_m) * 100',
        evalExpression: '(((annual_hours_saved * hourly_cost_k / 1000 + annual_err_saved_m) * 3 - tco_3y_m) / tco_3y_m) * 100',
        resultUnit: '% ROI 3 Tahun',
        interpretationGuide: 'TCO 3 tahun mencakup biaya implementasi awal + total biaya langganan & pemeliharaan 36 bulan. ROI > 100% dalam 3 tahun menandakan proyek transformasi digital berjustifikasi finansial kuat.',
        workedExample: 'Otomasi menghemat 1.800 jam kerja/tahun (@Rp60 rb/jam = Rp108 Jt/thn) + mengurangi salah tagih/scrap Rp72 Jt/thn -> Manfaat = Rp180 Jt/thn (Rp540 Jt / 3 thn). Jika TCO 3 tahun = Rp220 Jt -> ROI = ((540 - 220) / 220) * 100 = +145.5%.',
        variables: [
          { key: 'annual_hours_saved', label: 'Jam Kerja Manual Dihemat / Tahun', unit: 'Jam', defaultValue: 1800, min: 100, max: 20000, step: 100 },
          { key: 'hourly_cost_k', label: 'Biaya Tenaga Kerja Rata-rata / Jam', unit: 'Rp Ribu', defaultValue: 60, min: 15, max: 500, step: 5 },
          { key: 'annual_err_saved_m', label: 'Penghematan Kesalahan/Kebocoran / Thn', unit: 'Rp Juta', defaultValue: 72, min: 0, max: 2000, step: 10 },
          { key: 'tco_3y_m', label: 'Total Cost of Ownership (TCO) 3 Tahun', unit: 'Rp Juta', defaultValue: 220, min: 20, max: 5000, step: 10 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Transformasi Digital, Integrasi Data & RAG AI Assistant',
      subtitle: 'Menyatukan transaksi operasional, Formula Engine deterministik, dan AI Assistant berpagar tata kelola.',
      nodes: [
        {
          id: 'tc1',
          stepNo: '01',
          title: 'Capture Transaksi & SSOT',
          actor: 'Core Apps (POS / Ledger / Ops)',
          inputs: 'Input operasional harian melalui aplikasi terstandar (tanpa re-keying)',
          outputs: 'Database transaksi tunggal terisolasi per entitas legal',
          controlPoint: 'Validasi skema di backend API mencegah data rusak masuk ke sistem',
          ebosNav: 'domain-18',
        },
        {
          id: 'tc2',
          stepNo: '02',
          title: 'API Sync & Formula Engine',
          actor: 'Integration & Calculation Layer',
          inputs: 'Endpoint API antar-modul & definisi rumus berversi',
          outputs: 'Metrik KPI & keuangan terhitung deterministik (100% repeatable)',
          controlPoint: 'Error sync API memicu alert otomatis dan fallback logging',
          ebosNav: 'reports',
        },
        {
          id: 'tc3',
          stepNo: '03',
          title: 'RAG Context Assembly',
          actor: 'Server-Side AI Proxy',
          inputs: 'Pertanyaan user + retrieval KPI, Issue, Risiko, & Dokumen SOP aktif',
          outputs: 'Prompt terstruktur terkunci hanya pada konteks perusahaan aktif',
          controlPoint: 'Kunci API AI tersimpan aman di server environment & terisolasi per companyId',
          ebosNav: 'ai-assistant',
        },
        {
          id: 'tc4',
          stepNo: '04',
          title: 'Human Review & Execution',
          actor: 'Manager / Role Berwenang',
          inputs: 'Rekomendasi ter-sitasi dari AI Assistant ([Fakta], [Analisis], [Aksi])',
          outputs: 'Keputusan disetujui manusia (Workflow / Ticket / PO) + Audit Log',
          controlPoint: 'AI Guardrail melarang eksekusi transaksi/approval otomatis tanpa konfirmasi manusia',
          ebosNav: 'domain-18',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'DBS Bank — Transformasi "Live More, Bank Less" Berbasis API & Data Platform',
      industry: 'Perbankan & Layanan Keuangan Regional',
      context: 'Pada akhir 2000-an, DBS tertinggal dalam persepsi layanan digital karena sistem inti terpecah-pecah dan antrean cabang yang panjang.',
      challenge: 'Mengubah arsitektur TI warisan (legacy silo) menjadi organisasi berorientasi platform digital yang lincah dan berbasis data.',
      intervention: 'DBS memodernisasi infrastruktur inti menjadi arsitektur modular berbasis API, mengadopsi cloud & DevOps untuk ribuan aplikasi internal, membangun tata kelola data tunggal, dan menanamkan analitik AI prediktif di seluruh alur kerja cabang dan kredit dengan pengawasan risiko ketat.',
      measurableResult: 'Menurunkan rasio biaya terhadap pendapatan (Cost-to-Income) secara signifikan dan berulang kali dinobatkan sebagai World’s Best Digital Bank.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Digital Solusi (Konsolidasi SaaS Sprawl & Penerapan AI RAG Internal)',
      industry: 'Teknologi & Jasa B2B',
      context: 'Tim membuang 32 jam/minggu hanya untuk menyalin data dari CRM ke spreadsheet tagihan dan menjawab pertanyaan berulang staf baru mengenai isi kontrak dan SOP implementasi.',
      challenge: 'Biaya langganan 9 aplikasi terpisah mencapai Rp18 juta/bulan dengan banyak data pelanggan tak sinkron.',
      intervention: 'Melalui Domain 18 & AI Assistant EBOS, manajemen menghentikan 4 aplikasi duplikat (menghemat Rp7 juta/bln), menghubungkan pipeline CRM ke jurnal akuntansi lewat API internal, dan menyambungkan seluruh SOP ke RAG Knowledge Base AI Assistant.',
      measurableResult: 'Penghematan biaya SaaS + jam kerja senilai Rp210 juta/tahun dan waktu pencarian informasi SOP oleh staf baru menyusut dari 40 menit menjadi di bawah 30 detik.',
    },
    scalingMatrix: [
      {
        dimension: 'Portofolio Aplikasi',
        umkm: '1–2 sistem inti terintegrasi (POS/Kasir + Pembukuan Cloud) tanpa spreadsheet ganda.',
        menengah: 'Sistem operasional terintegrasi (EBOS/ERP ringan) dengan App Inventory & monitoring API.',
        enterprise: 'Arsitektur Microservices / Enterprise Service Bus, MDM, Data Lakehouse, & CMDB penuh.',
      },
      {
        dimension: 'Keamanan & Data',
        umkm: 'MFA wajib pada akun bank/email bisnis + backup cloud otomatis + pisah akun staf vs admin.',
        menengah: 'Klasifikasi data 4 level, kontrol akses berbasis peran (RBAC), & Audit Trail aktivitas kritis.',
        enterprise: 'Zero-Trust Network Architecture, SOC 24/7, enkripsi KMS, & sertifikasi ISO 27001.',
      },
      {
        dimension: 'Pemanfaatan AI',
        umkm: 'AI membantu draf materi pemasaran & ringkasan laporan dengan cek fakta manual.',
        menengah: 'AI Business Assistant terhubung RAG dokumen/SOP/KPI internal dengan sitasi & audit log.',
        enterprise: 'Model prediksi demand/churn terlatih khusus, MLOps terkelola, & komite etika AI perusahaan.',
      },
    ],
    templates: [
      {
        title: 'Tech Portfolio Inventory & AI Use-Case Governance Card',
        format: 'Checklist',
        description: 'Daftar inventaris aplikasi/API dan lembar evaluasi kelayakan serta guardrail sebelum menerapkan AI.',
        templateContent: `=== APPLICATION & API INVENTORY ===
Nama Aplikasi : [___] | Owner: [Jabatan] | Biaya/Bln: Rp [___]
Data Kritis   : [Public / Internal / Confidential / Restricted]
Integrasi API : [Terhubung ke ___ | Frekuensi Sync: Real-time/Harian | Pemilik Error: ___]

=== AI GUARDRAIL & ROI CHECKLIST ===
1. Masalah Bisnis Spesifik  : [Bukan sekadar ikut tren; apa metrik yang membaik?]
2. Sumber Data (RAG Grounding): [Dokumen / Tabel yang diizinkan]
3. Human-in-the-Loop Gate    : [Keputusan apa yang WAJIB disetujui manusia?]
4. Lokasi API Key & Logging  : [Server-Side Proxy + Tercatat di Audit Log]`,
      },
    ],
    exercise: {
      title: 'Evaluasi Build/Buy TCO & Desain Guardrail AI Bisnis',
      scenario: 'Sebuah perusahaan distribusi berencana mengganti 3 proses spreadsheet manual (rekap komisi sales, pencocokan faktur vendor, dan laporan KPI mingguan) dengan platform terintegrasi. Total waktu admin yang terbuang saat ini 2.000 jam/tahun dengan biaya staf rata-rata Rp50.000/jam, dan kesalahan hitung komisi/faktur rata-rata merugikan perusahaan Rp60 Juta/tahun. Vendor menawarkan biaya setup awal Rp90 Juta dan langganan Rp60 Juta/tahun (TCO 3 tahun = Rp270 Juta). Selain itu, Direktur Keuangan mengusulkan agar modul AI di platform tersebut langsung diberi hak otomatis menyetujui dan mentransfer pembayaran vendor di bawah Rp25 juta agar lebih cepat.',
      tasks: [
        '1. Hitung manfaat finansial tahunan serta ROI 3 tahun dari investasi platform tersebut.',
        '2. Jelaskan mengapa usulan Direktur Keuangan memberi AI hak eksekusi transfer otomatis melanggar prinsip AI Governance & Internal Control (Modul 10–11).',
        '3. Rancang arsitektur Human-in-the-Loop yang tepat agar AI tetap mempercepat proses faktur tanpa mengorbankan keamanan kas.',
      ],
      modelAnswer: '1. Penghematan jam kerja = 2.000 * Rp50.000 = Rp100 Jt/thn. Penghematan salah hitung = Rp60 Jt/thn. Total manfaat = Rp160 Jt/thn -> 3 tahun = Rp480 Jt. ROI 3 tahun = ((480 - 270) / 270) * 100 = +77.8% (Layak secara finansial; Payback ~1.69 tahun).\n2. Memberi AI generatif/otomatisasi tanpa verifikasi hak mengotorisasi transfer kas melanggar Guardrail Zero Autonomous Financial Execution & Segregation of Duties—jika terjadi halusinasi, prompt injection dari PDF faktur vendor palsu, atau kesalahan ekstraksi OCR, kas perusahaan langsung hilang permanen.\n3. Desain Human-in-the-Loop: AI bertugas mengekstrak angka PDF faktur dan melakukan pencocokan otomatis (3-Way Match) terhadap PO + Berita Acara Gudang lalu menandai anomali/selisih harga; namun eksekusi rilis pembayaran tetap wajib ditandatangani (Approve) secara deterministik oleh Finance Lead/Direktur di Workflow.',
      aiTutorHint: 'Minta AI Tutor menjelaskan ancaman "Indirect Prompt Injection" pada dokumen eksternal yang dibaca AI dan cara memitigasinya.',
    },
    quiz: [
      {
        id: 'q11-1',
        depth: 'Fundamental',
        question: 'Tugas manakah yang HARUS dijalankan oleh Formula Engine deterministik alih-alih diserahkan kepada AI Generatif (LLM)?',
        options: [
          'Merangkum poin rapat operasional sepanjang 10 halaman',
          'Menghitung saldo Neraca, PPN, dan rasio pencapaian KPI resmi perusahaan untuk laporan direksi',
          'Menyusun variasi kalimat email tindak lanjut ke prospek',
          'Mengusulkan pertanyaan diskusi dari studi kasus pelatihan staf',
        ],
        correctIndex: 1,
        explanation: 'Perhitungan akuntansi, pajak, dan KPI resmi menuntut akurasi matematis deterministik 100% dan keterulangan yang hanya dijamin oleh Formula Engine baku.',
      },
      {
        id: 'q11-2',
        depth: 'Intermediate',
        question: 'Dalam menghitung Total Cost of Ownership (TCO) implementasi software baru selama 3 tahun, komponen mana yang sering dilupakan manajemen hingga menyebabkan pembengkakan anggaran?',
        options: [
          'Harga iklan brosur vendor',
          'Biaya migrasi data kotor, integrasi API ke sistem lama, pelatihan ulang staf, serta pemeliharaan & dukungan tahunan',
          'Warna logo aplikasi',
          'Jumlah tombol di halaman utama',
        ],
        correctIndex: 1,
        explanation: 'TCO bukan sekadar biaya lisensi tahun pertama; migrasi data, integrasi API, pelatihan adopsi, dan pemeliharaan berkelanjutan sering mencapai 50–70% total biaya proyek.',
      },
      {
        id: 'q11-3',
        depth: 'Advanced',
        question: 'Apa tujuan utama pola arsitektur RAG (Retrieval-Augmented Generation) pada AI Business Assistant perusahaan?',
        options: [
          'Membuat model AI melatih ulang seluruh bobot jaringannya setiap 5 menit',
          'Mengambil dokumen, SOP, dan metrik faktual terkini milik perusahaan secara terotorisasi sebagai landasan jawaban sehingga meminimalkan halusinasi dan menjaga sitasi sumber',
          'Menyimpan kunci API model AI langsung di localStorage browser pengguna',
          'Mengganti seluruh database SQL dengan file teks tunggal',
        ],
        correctIndex: 1,
        explanation: 'RAG menyuntikkan fakta internal terverifikasi pada saat pertanyaan diajukan sehingga AI menjawab berdasarkan data riil entitas dengan rujukan kode sumber yang jelas.',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan digitasi kosmetik dengan transformasi alur data Single Source of Truth.',
      'Saya mampu memetakan App Inventory, TCO 3 tahun, serta klasifikasi keamanan data 4 level.',
      'Saya memahami arsitektur RAG, batas penggunaan Formula Engine vs LLM, dan AI Guardrails Human-in-the-Loop.',
    ],
    references: [
      { category: 'Standar Profesional', citation: 'DAMA International. (2017). DAMA-DMBOK: Data Management Body of Knowledge (2nd ed.).', focus: 'Tata kelola data tunggal (SSOT) dan kualitas data' },
      { category: 'Standar Profesional', citation: 'NIST AI Risk Management Framework (AI RMF 1.0, 2023).', focus: 'Tata kelola risiko AI, transparansi, dan pengawasan manusia' },
      { category: 'Jurnal Akademik', citation: 'Lewis, P., et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS.', focus: 'Arsitektur dasar RAG untuk akurasi pengetahuan faktual' },
    ],
  },

  /* ==========================================================================
   * MODUL 12: Growth, Innovation & Business Expansion
   * ==========================================================================*/
  {
    id: 'mod-12',
    number: '12',
    title: 'Growth, Innovation & Business Expansion',
    subtitle: 'Merancang mesin pertumbuhan terukur: Ansoff Growth Matrix, Three Horizons, Experimentation Pipeline, Expansion Readiness Check, dan Investment Appraisal.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-19', label: 'Domain 19 · Growth & Innovation' },
      { nav: 'domain-03', label: 'Domain 03 · Assumptions & Experiments' },
      { nav: 'domain-07', label: 'Domain 07 · Cash & CapEx Readiness' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami 4 vektor pertumbuhan Ansoff Matrix, perbedaan pertumbuhan sehat vs pertumbuhan yang menghancurkan modal ("Premature Scaling"), serta pola pikir eksperimen.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Ansoff Matrix: 4 Jalan Pertumbuhan & Profil Risikonya',
            body: 'Banyak perusahaan memaksakan ekspansi ke produk baru dan kota baru sekaligus tanpa menyadari lonjakan risiko eksponensialnya. Igor Ansoff memetakan 4 strategi pertumbuhan berdasarkan kebaruan Produk vs Pasar: (1) Market Penetration (Produk Lama, Pasar Lama — risiko terendah: naikkan frekuensi beli/pangsa); (2) Market Development (Produk Lama, Pasar/Wilayah Baru — risiko sedang); (3) Product Development (Produk Baru, Pasar/Pelanggan Lama — memanfaatkan kepercayaan eksisting); (4) Diversification (Produk Baru, Pasar Baru — risiko tertinggi, ibarat memulai startup dari nol).',
            keyPoints: [
              'Jangan melompat ke Diversifikasi sebelum memaksimalkan potensi Market Penetration dan Product Development pada pelanggan setia Anda.',
              'Pertumbuhan omzet tanpa kekuatan kas dan SOP yang matang justru mempercepat kebangkrutan (Overtrading).',
            ],
          },
          {
            heading: '2. Menguji Sebelum Membesar: Lean Innovation & Experimentation',
            body: 'Inovasi bukan sekadar ide kreatif di ruang rapat, melainkan hipotesis bisnis yang harus dibuktikan di pasar nyata. Alih-alih langsung membangun pabrik atau mengontrak ruko cabang selama 5 tahun berdasarkan tebakan, perusahaan menerapkan Minimum Viable Product (MVP) atau pilot terukur berbiaya kecil guna memverifikasi kesediaan membayar (Willingness to Pay) dan retensi pelanggan awal.',
            keyPoints: [
              'Satu eksperimen berbiaya Rp15 juta yang membuktikan asumsi salah menyelamatkan perusahaan dari kerugian ekspansi Rp1,5 miliar.',
              'Bedakan Vanity Pilot (pelanggan mau mencoba karena gratis) vs Validated Traction (pelanggan mau membayar penuh & membeli ulang).',
            ],
          },
        ],
        competencyCheck: 'Mampu menempatkan rencana ekspansi ke dalam Ansoff Matrix dan merancang eksperimen validasi berbiaya rendah.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu menjalankan Innovation Funnel (Stage-Gate), mengukur Expansion Readiness Index (Fondasi, Kas, SDM, SOP), dan menghitung Payback serta Risk-Adjusted Return.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Syarat Mutlak Sebelum Ekspansi (Expansion Readiness Gate)',
            body: 'Aturan emas pertumbuhan cabang atau franchise/ekspansi kapasitas: "Jangan menggandakan kekacauan." Jika gerai pertama atau lini produk utama masih bermasalah pada SOP yang tidak konsisten, margin tipis, atau ketergantungan penuh pada pemilik, membuka 5 cabang baru hanya akan melipatgandakan kerugian dan kekacauan 5x lipat! Sebelum ekspansi disetujui, bisnis inti wajib lulus Expansion Readiness Check: (a) Unit Economics positif konsisten >= 6 bulan, (b) SOP terdokumentasi dengan Compliance >= 85%, (c) Calon pemimpin cabang/manajer proyek sudah siap (Bench Strength), dan (d) Cadangan kas mampu menanggung fase rugi awal cabang baru.',
            keyPoints: [
              'Tetapkan jangka waktu maksimal Payback Period untuk ekspansi cabang fisik (umumnya <= 18–24 bulan pada SME ritel/F&B).',
              'Pisahkan anggaran Innovation Lab dari anggaran operasi inti agar eksperimen gagal tidak menggerogoti gaji staf produksi utama.',
            ],
          },
          {
            heading: '2. Mengelola Growth Opportunity Pipeline (Scoring & Funnel)',
            body: 'Ide pertumbuhan dari tim komersial dan R&D dikumpulkan ke dalam Growth Pipeline terpusat dan dinilai secara objektif berdasarkan 4 dimensi terbobot: Ukuran Pasar & Margin Potensial, Strategic Fit dengan kapabilitas VRIO eksisting, Kebutuhan Modal & Payback, serta Risiko Eksekusi. Hanya inisiatif dengan skor tertinggi dan asumsi tervalidasi yang lolos ke tahap alokasi CapEx.',
            keyPoints: [
              'Terapkan aturan "Kill Early": hentikan inisiatif inovasi di gerbang awal bila gagal mencapai metrik validasi dalam 90 hari.',
              'Gunakan prinsip "Repeatable Playbook": catat seluruh biaya dan hambatan cabang percontohan menjadi buku panduan pembukaan cabang berikutnya.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun Expansion Readiness Checklist dan menilai skor portofolio Growth Opportunity.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu menyeimbangkan portofolio McKinsey Three Horizons (70-20-10), merancang strategi M&A / Kemitraan Strategis, dan melakukan uji ketahanan modal terhadap pertumbuhan cepat (Sustainable Growth Rate).',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Portofolio Three Horizons & Sustainable Growth Rate (SGR)',
            body: 'Perusahaan besar menjaga keseimbangan pertumbuhan lewat model McKinsey Three Horizons: Horizon 1 (70% sumber daya: optimasi dan ekspansi inti bisnis penghasil kas saat ini), Horizon 2 (20%: membangun bisnis baru yang sedang tumbuh cepat dan siap jadi mesin uang berikutnya), Horizon 3 (10%: eksperimen teknologi/model bisnis masa depan). Di saat yang sama, CFO menghitung Sustainable Growth Rate (SGR = ROE x Retention Ratio) untuk mengetahui laju pertumbuhan maksimal yang sanggup didanai laba ditahan tanpa membahayakan rasio utang.',
            keyPoints: [
              'Jika pertumbuhan penjualan aktual jauh melampaui SGR secara terus-menerus, perusahaan wajib menambah efisiensi margin/perputaran aset atau mencari modal ekuitas baru agar tidak kehabisan kas.',
              'Audit risiko kanibalisasi produk baru terhadap produk lama yang bermargin tinggi.',
            ],
          },
          {
            heading: '2. Ekspansi Anorganik (M&A / Joint Venture) & Integrasi Pasca-Akuisisi',
            body: 'Ketika membangun kapabilitas atau pangsa pasar baru secara organik memakan waktu terlalu lama (> 3–5 tahun), korporasi memilih jalur aliansi strategis atau akuisisi (Buy vs Build). Kunci sukses ekspansi anorganik bukan saat penandatanganan akta beli, melainkan pada Due Diligence (komersial, legal, budaya, kualitas piutang) dan rencana 100-Day Post-Merger Integration (PMI) yang mengintegrasikan sistem akuntansi, KPI, dan talenta inti tanpa kehilangan pelanggan kunci entitas yang diakuisisi.',
            keyPoints: [
              'Jangan pernah membayar harga akuisisi berbasis asumsi sinergi pendapatan yang belum tervalidasi.',
              'Tetapkan keputusan Go / Pivot / Stop yang tegas pada setiap tinjauan investasi inovasi tiap semester.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyeimbangkan alokasi modal Three Horizons, menghitung Sustainable Growth Rate, dan merancang Due Diligence ekspansi.',
      },
    },
    academicTheories: [
      {
        name: 'Ansoff Product-Market Growth Matrix',
        theorist: 'H. Igor Ansoff',
        yearOrEra: '1957 (Harvard Business Review)',
        coreConcept: 'Strategi pertumbuhan diklasifikasikan ke dalam empat kuadran berdasarkan kebaruan produk dan pasar dengan profil risiko yang meningkat tajam saat menjauh dari inti.',
        businessRelevance: 'Membantu manajemen memilih urutan ekspansi paling aman sebelum membakar modal pada diversifikasi berisiko tinggi.',
      },
      {
        name: 'The Innovator’s Dilemma & Disruptive Innovation',
        theorist: 'Clayton M. Christensen',
        yearOrEra: '1997',
        coreConcept: 'Perusahaan sukses sering gagal berinovasi karena sistem insentif dan metrik margin H1 menolak inovasi awal (H3) yang tampak kecil namun kelak mendominasi pasar.',
        businessRelevance: 'Membenarkan pemisahan tata kelola, KPI, dan anggaran inkubasi pertumbuhan baru dari tekanan target laba jangka pendek unit inti.',
      },
      {
        name: 'The Three Horizons of Growth',
        theorist: 'Mehrdad Baghai, Stephen Coley & David White (McKinsey)',
        yearOrEra: '1999',
        coreConcept: 'Mengelola kelangsungan pertumbuhan jangka panjang secara paralel antara menjaga inti (H1), menskalakan bintang baru (H2), dan menanam opsi masa depan (H3).',
        businessRelevance: 'Mencegah organisasi kehabisan mesin pertumbuhan saat produk andalan hari ini memasuki fase jenuh.',
      },
    ],
    frameworks: [
      {
        name: 'Stage-Gate Innovation & Expansion Readiness Gate',
        purpose: 'Memastikan modal ekspansi dan R&D hanya mengalir ke peluang yang lulus validasi pasar serta kesiapan operasional.',
        steps: [
          'Gate 1 (Ideation -> Discovery): Skor Strategic Fit & estimasi TAM/SOM cukup menarik.',
          'Gate 2 (Pilot / MVP): Asumsi WTP dan Unit Economics terbukti pada skala kecil.',
          'Gate 3 (Expansion Readiness Check): Cek kestabilan SOP (Compliance >= 85%), kecukupan kas (Cash Runway), & kesiapan manajer pelaksana.',
          'Gate 4 (Scale-Up & Post-Investment Audit): Pantau realisasi Payback & ROI 6 bulan pasca peluncuran.',
        ],
        whenToUse: 'Pembukaan cabang baru, peluncuran produk baru, masuk segmen ekspor/B2B, atau proyek R&D.',
        commonPitfall: 'Menekan tombol ekspansi karena euforia tren kompetitor tanpa memastikan cabang/produk pertama stabil.',
      },
    ],
    formulas: [
      {
        code: 'GRW_SGR',
        name: 'Sustainable Growth Rate (SGR — Batas Tumbuh Mandiri)',
        expressionDisplay: 'roe_pct * (1 - payout_ratio_pct / 100)',
        evalExpression: 'roe_pct * (1 - payout_ratio_pct / 100)',
        resultUnit: '% Pertumbuhan Maksimal / Tahun',
        interpretationGuide: 'Laju pertumbuhan penjualan maksimal per tahun yang dapat dibiayai perusahaan menggunakan laba ditahan tanpa mengubah rasio utang terhadap ekuitas. Tumbuh di atas SGR tanpa perbaikan modal kerja atau suntikan ekuitas pasti memicu krisis kas.',
        workedExample: 'ROE perusahaan = 24% per tahun, dan pemegang saham membagikan dividen 25% dari laba bersih (laba ditahan = 75%) -> SGR = 24% * 0.75 = 18%/tahun.',
        variables: [
          { key: 'roe_pct', label: 'Return on Equity (ROE) Saat Ini', unit: '%', defaultValue: 24, min: 2, max: 80, step: 1 },
          { key: 'payout_ratio_pct', label: 'Dividend / Prive Payout Ratio', unit: '% dari Laba', defaultValue: 25, min: 0, max: 95, step: 5 },
        ],
      },
      {
        code: 'GRW_PAYBACK',
        name: 'Expansion Payback Period & Strategic Fit Score',
        expressionDisplay: 'capex_m / monthly_net_cash_m',
        evalExpression: 'capex_m / monthly_net_cash_m',
        resultUnit: 'Bulan Balik Modal',
        interpretationGuide: '<= 14 bulan: Ekspansi sangat menarik | 15–24 bulan: Layak dengan pengawasan skenario downside | > 30 bulan: Risiko keusangan/kontrak sewa terlalu tinggi untuk SME.',
        workedExample: 'Investasi buka cabang/mesin ekspansi = Rp600 Juta. Arus kas bersih tambahan setelah biaya operasi = Rp37,5 Juta/bulan -> Payback = 600 / 37.5 = 16.0 bulan.',
        variables: [
          { key: 'capex_m', label: 'Total Investasi Awal Ekspansi (CapEx + Modal Kerja Awal)', unit: 'Rp Juta', defaultValue: 600, min: 50, max: 20000, step: 25 },
          { key: 'monthly_net_cash_m', label: 'Tambahan Arus Kas Bersih Konservatif / Bulan', unit: 'Rp Juta', defaultValue: 37.5, min: 2, max: 2000, step: 2.5 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Growth Pipeline, Validasi Ekspansi & Stage-Gate Investasi',
      subtitle: 'Menjaga inovasi dan ekspansi bisnis agar selalu bertumpu pada bukti pasar serta kesiapan operasional.',
      nodes: [
        {
          id: 'gr1',
          stepNo: '01',
          title: 'Opportunity Intake & Ansoff Fit',
          actor: 'Growth / Commercial Team',
          inputs: 'Ide ekspansi pasar, produk baru, atau R&D dari Market Intelligence',
          outputs: 'Kartu peluang di Growth Pipeline + skor Strategic Fit & VRIO',
          controlPoint: 'Peluang di kuadran Diversifikasi wajib mendapat justifikasi eksekutif khusus',
          ebosNav: 'domain-19',
        },
        {
          id: 'gr2',
          stepNo: '02',
          title: 'Assumption & Pilot Validation',
          actor: 'Product / Innovation Lead',
          inputs: 'Asumsi berisiko tertinggi (harga, akuisisi, retensi, biaya produksi)',
          outputs: 'Hasil eksperimen MVP/Pilot dengan bukti kesediaan membayar',
          controlPoint: 'Gagal mencapai target validasi 90 hari memicu status Pivot atau Stop',
          ebosNav: 'domain-03',
        },
        {
          id: 'gr3',
          stepNo: '03',
          title: 'Expansion Readiness & Appraisal Gate',
          actor: 'Finance, Ops & HR',
          inputs: 'Skor Payback, NPV, perbandingan dengan SGR, kepatuhan SOP & kesiapan SDM',
          outputs: 'Keputusan Go / No-Go di komite investasi & pencairan CapEx bertahap',
          controlPoint: 'Dilarang ekspansi cabang apabila unit inti masih mengalami krisis mutu/kas',
          ebosNav: 'domain-07',
        },
        {
          id: 'gr4',
          stepNo: '04',
          title: 'Scale Playbook & Post-Audit',
          actor: 'PMO & Expansion Lead',
          inputs: 'SOP pembukaan/peluncuran baru & laporan kinerja 6 bulan pasca-ekspansi',
          outputs: 'Replicable Expansion Playbook & verifikasi realisasi ROI',
          controlPoint: 'Variance realisasi > 20% di bawah target proyeksi memicu review RCA',
          ebosNav: 'domain-15',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Amazon — AWS & Prinsip "Two-Way Door Decisions"',
      industry: 'E-Commerce & Komputasi Awan Global',
      context: 'Menumbuhkan lini bisnis baru jauh di luar ritel buku daring membutuhkan kecepatan eksperimen tinggi tanpa membahayakan neraca inti.',
      challenge: 'Menyeimbangkan disiplin investasi modal raksasa dengan keberanian mencoba Horizon 3.',
      intervention: 'Amazon membedakan keputusan "Type 1" (satu arah, tak bisa dibalik, butuh analisis Gate ketat seperti akuisisi besar) dengan keputusan "Type 2" (dua arah, murah dibatalkan, boleh dieksekusi cepat melalui tim kecil), serta menuntut setiap proposal proyek baru ditulis dalam dokumen narasi 6 halaman ("Working Backwards Press Release & FAQ") sebelum modal disetujui.',
      measurableResult: 'Meluncurkan AWS yang bermula dari kapabilitas infrastruktur internal H1 menjadi bisnis bernilai lebih dari $100 Miliar per tahun dengan margin operasi tertinggi di grup.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Ekspansi Lini Panel Modular Pre-Fab)',
      industry: 'Konstruksi & Pabrikasi SME',
      context: 'Perusahaan mendapat tawaran memproduksi panel dinding modular cepat pasang untuk proyek perumahan (Product Development pada basis pelanggan pengembang yang sama).',
      challenge: 'Vendor mesin menawarkan paket penuh Rp2,4 Miliar, sementara kas bebas perusahaan terbatas dan belum ada kontrak pasti dari pengembang.',
      intervention: 'Menggunakan Domain 19 & Domain 03 EBOS, perusahaan menunda pembelian mesin penuh (Stage-Gate 2) dan menggantinya dengan kontrak sub-fabrikasi pilot senilai Rp180 Juta untuk 20 unit rumah contoh. Setelah terbukti margin kotor 32% dan permintaan ulang 3 pengembang, perusahaan baru menyetujui CapEx mesin tahap pertama Rp950 Juta dengan Payback terhitung 15 bulan.',
      measurableResult: 'Ekspansi berhasil mencetak pendapatan tambahan Rp4,2 Miliar pada tahun pertama tanpa tekanan likuiditas.',
    },
    scalingMatrix: [
      {
        dimension: 'Fokus Strategi Pertumbuhan',
        umkm: 'Market Penetration & penguasaan wilayah sekitar; tambah cabang hanya jika cabang 1 sudah autopilot.',
        menengah: 'Market & Product Development berjadwal via Growth Pipeline dengan uji coba pilot terukur.',
        enterprise: 'Pengelolaan aktif portofolio Three Horizons (70-20-10), R&D lab, & opsi M&A/Venturing.',
      },
      {
        dimension: 'Validasi & Uji Kelayakan',
        umkm: 'Uji coba pre-order / batch kecil 10–30 pelanggan sebelum stok/sewa besar.',
        menengah: 'Expansion Readiness Checklist + perhitungan Payback/BEP + validasi asumsi 90 hari.',
        enterprise: 'Stage-Gate Investment Board, NPV/IRR Monte Carlo, & Commercial/Legal Due Diligence.',
      },
      {
        dimension: 'Kapasitas Pendanaan Tumbuh',
        umkm: 'Pertumbuhan dibiayai arus kas sendiri (Bootstrap) agar tidak tercekik bunga.',
        menengah: 'Pemantauan Sustainable Growth Rate (SGR) & keseimbangan modal kerja + kredit produktif.',
        enterprise: 'Optimasi struktur utang/ekuitas, pembiayaan proyek, & alokasi modal antar anak usaha.',
      },
    ],
    templates: [
      {
        title: 'Expansion Readiness Scorecard & Stage-Gate Proposal',
        format: 'Checklist',
        description: 'Uji kelayakan pra-ekspansi mencakup validasi pasar, SOP, SDM, Payback, dan SGR.',
        templateContent: `=== EXPANSION READINESS CHECKLIST (WAJIB LULUS >= 80%) ===
1. Unit Bisnis Inti Sehat?     [Y/N] — Gross Margin & Kas Operasi positif 6 bulan terakhir.
2. SOP & Mutu Terkendali?      [Y/N] — Kepatuhan SOP inti >= 85%, Defect/Komplain terkendali.
3. Calon Leader Siap (Bench)?  [Y/N] — Pemimpin unit baru sudah terlatih tanpa melemahkan unit inti.
4. Validasi Permintaan Pilot?  [Y/N] — Ada bukti transaksi berbayar di pasar baru.
5. Payback & Downside Safe?    [Y/N] — Payback <= 24 bulan pada skenario omzet turun 20%.

=== RINGKASAN PENILAIAN INVESTASI ===
Vektor Ansoff   : [Market Pen / Market Dev / Product Dev / Diversification]
Investasi Awal  : Rp [_____] | Proyeksi Net Cash/Bln: Rp [_____] -> Payback: [__] Bln`,
      },
    ],
    exercise: {
      title: 'Uji Batas Pertumbuhan Mandiri (SGR) & Keputusan Ekspansi Cabang',
      scenario: 'Sebuah jaringan bengkel modern dengan 2 cabang membukukan ROE 20% dan seluruh laba ditahan 100% di perusahaan (tidak mengambil dividen/prive). Namun pemilik tergiur membuka 3 cabang baru sekaligus tahun ini dengan kebutuhan investasi Rp750 Juta per cabang (total Rp2,25 Miliar), yang diperkirakan mendongkrak pertumbuhan omzet tahunan menjadi +110%. Saat ini cabang ke-2 masih sering mengalami keluhan antrean lama dan kepala mekanik yang mengundurkan diri.',
      tasks: [
        '1. Hitung Sustainable Growth Rate (SGR) tahunan perusahaan saat ini.',
        '2. Bandingkan SGR tersebut dengan ambisi pertumbuhan +110% (3 cabang sekaligus) dan jelaskan risiko finansial serta operasional yang hampir pasti terjadi.',
        '3. Susun strategi ekspansi alternatif berbasis Expansion Readiness & Stage-Gate yang jauh lebih sehat.',
      ],
      modelAnswer: '1. SGR = ROE * (1 - Payout Ratio) = 20% * (1 - 0) = 20% per tahun.\n2. Target tumbuh +110% (5,5 kali di atas SGR 20%) berarti laba ditahan internal sama sekali tidak cukup mendanai Rp2,25 Miliar CapEx plus tambahan modal kerja—perusahaan terpaksa berutang agresif di tengah kondisi SOP dan SDM cabang ke-2 belum stabil ("Menggandakan kekacauan"). Jika cabang baru sepi di 6 bulan pertama, beban cicilan dapat menyeret cabang ke-1 ikut bangkrut.\n3. Alternatif Stage-Gate: Tahan pembukaan cabang baru selama 1–2 kuartal; benahi dulu SOP layanan & cetak 2 calon Kepala Cabang di cabang 1–2 hingga kepatuhan SOP >= 85% (Horizon 1). Setelah stabil dan kas mencukupi (atau Payback tiap cabang terbukti <= 18 bln), buka 1 cabang percontohan terlebih dahulu secara bertahap (Gate per cabang).',
      aiTutorHint: 'Minta AI Tutor mensimulasikan seberapa besar perbaikan margin atau perputaran aset yang dibutuhkan agar SGR naik dari 20% menjadi 30%.',
    },
    quiz: [
      {
        id: 'q12-1',
        depth: 'Fundamental',
        question: 'Menurut Ansoff Matrix, strategi pertumbuhan manakah yang memiliki risiko paling rendah karena memanfaatkan produk dan pengetahuan pelanggan yang sudah dikuasai?',
        options: [
          'Diversification (Produk baru di pasar yang benar-benar baru)',
          'Market Penetration (Meningkatkan adopsi dan frekuensi beli produk eksisting di pasar saat ini)',
          'Akuisisi perusahaan di industri yang tidak berhubungan sama sekali',
          'Membangun pabrik baru sebelum ada pelanggan uji coba',
        ],
        correctIndex: 1,
        explanation: 'Market Penetration beroperasi pada produk dan pasar yang sudah dipahami (risiko terendah) dibandingkan Diversification yang menghadapi ketidakpastian ganda.',
      },
      {
        id: 'q12-2',
        depth: 'Intermediate',
        question: 'Apa kesalahan paling fatal dalam keputusan ekspansi cabang atau franchise pada bisnis yang baru ramai selama 6 bulan?',
        options: [
          'Menulis SOP sebelum merekrut kepala cabang baru',
          'Membuka banyak cabang baru saat proses, mutu, dan unit economics di lokasi pertama belum terstandarisasi dan belum tahan uji tanpa kehadiran pendiri',
          'Menghitung Payback Period pada skenario penjualan pesimis',
          'Melakukan uji coba MVP berbiaya kecil terlebih dahulu',
        ],
        correctIndex: 1,
        explanation: 'Ekspansi sebelum unit inti terstandarisasi dan menguntungkan secara mandiri ("Premature Scaling") hanya melipatgandakan kebocoran biaya dan masalah mutu.',
      },
      {
        id: 'q12-3',
        depth: 'Advanced',
        question: 'Sebuah perusahaan memiliki ROE = 28% dan kebijakan membagikan 50% laba bersih sebagai dividen. Berapakah Sustainable Growth Rate (SGR)-nya?',
        options: ['28%', '56%', '14%', '7%'],
        correctIndex: 2,
        explanation: 'Retention Ratio = 1 - 0.50 = 0.50. SGR = 28% * 0.50 = 14% per tahun.',
      },
    ],
    rubricItems: [
      'Saya dapat memetakan inisiatif pertumbuhan dalam Ansoff Matrix dan McKinsey Three Horizons.',
      'Saya mampu melakukan uji Expansion Readiness Gate, Payback, dan eksperimen validasi sebelum skala penuh.',
      'Saya dapat menghitung Sustainable Growth Rate (SGR) untuk mencegah kebangkrutan akibat pertumbuhan terlalu cepat.',
    ],
    references: [
      { category: 'Jurnal Akademik', citation: 'Ansoff, H. I. (1957). Strategies for Diversification. Harvard Business Review, 35(5), 113-124.', focus: 'Matriks pertumbuhan produk-pasar (Ansoff Matrix)' },
      { category: 'Buku', citation: 'Baghai, M., Coley, S., & White, D. (1999). The Alchemy of Growth. Perseus Books.', focus: 'Model portofolio Three Horizons of Growth' },
      { category: 'Buku', citation: 'Christensen, C. M. (1997). The Innovator’s Dilemma. Harvard Business School Press.', focus: 'Tata kelola inovasi disruptif terpisah dari mesin bisnis inti' },
      { category: 'Jurnal Akademik', citation: 'Higgins, R. C. (1977). How Much Growth Can a Firm Afford? Financial Management, 6(3), 7-16.', focus: 'Formula dan teori Sustainable Growth Rate (SGR)' },
    ],
  },

  /* ==========================================================================
   * MODUL 13: Business Audit, Maturity & Organizational Excellence
   * ==========================================================================*/
  {
    id: 'mod-13',
    number: '13',
    title: 'Business Audit, Maturity & Organizational Excellence',
    subtitle: 'Menyelaraskan seluruh 20 domain bisnis melalui Business Maturity Model (CMMI/EFQM/Baldrige), audit proses & efektivitas sistem, hingga tata kelola Enterprise Operating System.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-20', label: 'Domain 20 · Audit & Improvement' },
      { nav: 'frameworks', label: 'Cross-Domain Framework Center' },
      { nav: 'admin', label: 'Administration · 16-Phase Checklist' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami konsep Business Audit sebagai cermin kesehatan menyeluruh (bukan sekadar cari kesalahan), 5 tingkat Kematangan Organisasi, dan prinsip Organizational Excellence.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Mengapa Bisnis Membutuhkan Audit Menyeluruh (Beyond Financial Audit)',
            body: 'Banyak pemilik usaha merasa cukup jika laporan pajaknya sudah rapi. Padahal laporan keuangan hanya memotret masa lalu (Lagging): ia tidak langsung memberi tahu bahwa moral tim penjualan sedang runtuh, SOP gudang tidak lagi dipatuhi, risiko keamanan data menganga, atau model bisnis perlahan tertinggal oleh tren pelanggan. Business Audit menyeluruh memeriksa integritas seluruh organ perusahaan—Strategi, Organisasi, Proses, Keuangan, Pelanggan, Risiko, dan Teknologi—secara sistematis dan objektif.',
            keyPoints: [
              'Tujuan utama audit internal modern adalah pencegahan dini dan penciptaan nilai perbaikan, bukan menghukum staf.',
              'Temuan audit diklasifikasikan berdasarkan tingkat risiko: Major/Critical Non-Conformity, Minor Finding, dan Opportunity for Improvement (OFI).',
            ],
          },
          {
            heading: '2. Lima Tingkat Kematangan Bisnis (Business Maturity Levels 1–5)',
            body: 'Mengadopsi logika CMMI (Capability Maturity Model Integration), kematangan operasional bisnis terbagi menjadi 5 anak tangga: Level 1 Initial/Ad-hoc (bergantung pahlawan individu, reaktif); Level 2 Managed/Repeatable (mulai ada pencatatan dasar & pengawasan lokal); Level 3 Defined/Standardized (SOP, KPI, dan sistem terpadu terdokumentasi di seluruh unit); Level 4 Quantitatively Managed (keputusan dikendalikan lewat data statistik & formula akurat); Level 5 Optimizing (perbaikan berkelanjutan otomatis & inovasi adaptif).',
            keyPoints: [
              'Perusahaan tidak dapat melompat dari Level 1 langsung ke Level 5 AI-driven tanpa menuntaskan disiplin Level 2 dan 3.',
              'Ketahui tingkat kematangan setiap domain agar investasi perbaikan tepat sasaran.',
            ],
          },
        ],
        competencyCheck: 'Mampu membedakan tujuan audit kepatuhan vs efektivitas serta menilai posisi entitas pada skala Maturity Level 1–5.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu merancang rencana Audit Bisnis Berbasis Risiko (Risk-Based Audit), menuliskan Finding Report yang objektif, dan melacak penutupan Corrective Action temuan audit.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Metodologi Audit Efektif (Persiapan -> Bukti Lapangan -> Laporan CCC)',
            body: 'Auditor internal maupun manajer lintas-fungsi yang melakukan peer-audit mengikuti metode standar ISO 19011: (1) Susun Audit Plan berdasarkan area berisiko tertinggi (Risk-Based); (2) Kumpulkan bukti objektif lewat 3 teknik: Wawancara staf pelaksana, Observasi fisik langsung (Genba), dan Uji Sampel Dokumen/Log Sistem (jangan percaya lisan tanpa bukti sampel); (3) Tuliskan temuan memakai struktur 4C: Criteria (standar/SOP acuan), Condition (fakta bukti lapangan), Cause (akar penyebab), dan Consequence/Recommendation.',
            keyPoints: [
              'Selalu uji efektivitas aktual ("Apakah kontrol benar-benar dijalankan pada 10 transaksi terakhir?"), bukan sekadar mengecek keberadaan file SOP ("Design vs Operating Effectiveness").',
              'Setiap Major Finding wajib disambungkan langsung menjadi tiket CAPA di Domain Issue Management hingga terverifikasi tuntas.',
            ],
          },
          {
            heading: '2. Cross-Domain Consistency Check (Audit Keterhubungan Sistem)',
            body: 'Kelemahan utama perusahaan menengah adalah tiap bagian terlihat bagus sendiri-sendiri namun tidak nyambung: Strategi ingin layanan cepat, tapi KPI Gudang menilai penghematan biaya kurir termurah; Marketing menjanjikan kustomisasi cepat, tapi PPIC tidak punya ruang kapasitas. Audit lintas-domain menguji koherensi antara Strategy -> Org RACI -> Budget -> SOP -> KPI -> Reward.',
            keyPoints: [
              'Gunakan Framework Crosswalk Matrix untuk memastikan tidak ada kebutuhan bisnis inti yang kosong pemilik atau bertentangan KPI.',
              'Hitung Enterprise Excellence Index tertimbang sebagai dasar Rapat Tinjauan Manajemen (Management Review).',
            ],
          },
        ],
        competencyCheck: 'Mampu mengeksekusi audit berbasis bukti menggunakan format Criteria-Condition-Cause-Consequence dan audit konsistensi lintas domain.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang asesmen keunggulan organisasi model EFQM / Malcolm Baldrige, mengaudit kematangan Enterprise Business Operating System (16-Phase Checklist), dan mengorkestrasi Transformasi Excellence.',
        estimatedMinutes: 85,
        sections: [
          {
            heading: '1. Model Keunggulan Organisasi (Malcolm Baldrige & EFQM RADAR)',
            body: 'Pada tingkat korporasi dan grup usaha matang, tolok ukur tertinggi bukan sekadar lulus ISO, melainkan Organizational Excellence seperti Malcolm Baldrige Criteria (7 pilar: Leadership, Strategy, Customers, Measurement/KM, Workforce, Operations, Results) dan logika EFQM RADAR (Results, Approach, Deployment, Assessment & Refinement). Di sini dievaluasi apakah pendekatan yang dirancang (Approach) benar-benar tersebar rata ke seluruh cabang/unit (Deployment), dan apakah hasilnya diukur serta disempurnakan secara sistematis (Assessment & Refinement).',
            keyPoints: [
              'Skor rendah paling sering terjadi pada kesenjangan Deployment: sistem sudah hebat di kantor pusat, tetapi baru 30% dijalankan di cabang daerah.',
              'Hubungkan skor Maturity setiap domain dengan peta jalan transformasi tahunan (Phase Implementation Registry).',
            ],
          },
          {
            heading: '2. Mengelola Perusahaan sebagai Satu Operating System Hidup (EBOS Governance)',
            body: 'Puncak pembelajaran kurikulum ini adalah memandang 20 domain bisnis bukan sebagai menu aplikasi yang terpisah-pisah, melainkan satu Enterprise Business Operating System (EBOS) yang saling menghidupi: Visi dan Intelijen Pasar membentuk Model Bisnis dan Strategi; Strategi diturunkan menjadi Rencana, Struktur Akuntabilitas, Anggaran, dan Buku Besar; Operasi & Komersial mengeksekusi aliran nilai harian; KPI, Proyek, dan Audit mendeteksi deviasi yang memicu RCA dan Pembelajaran Berkelanjutan—seluruhnya dijaga oleh Manajemen Risiko dan Teknologi yang aman. Tugas pemimpin tertinggi adalah menjadi "Arsitek Sistem" yang terus menjaga agar roda siklus tersebut berputar mulus bahkan saat ia tidak berada di ruangan.',
            keyPoints: [
              'Audit berkala 16-Phase Verification memastikan tidak ada modul tata kelola yang hanya menjadi dokumen mati.',
              'Perusahaan yang benar-benar matang menciptakan "Self-Correcting Organization": sistemnya sendiri mendeteksi penyimpangan, belajar, dan memperbaiki diri.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang Rapat Tinjauan Manajemen berbasis Baldrige/EFQM RADAR serta mengaudit integritas penuh sistem operasi bisnis.',
      },
    },
    academicTheories: [
      {
        name: 'Malcolm Baldrige Criteria & EFQM Excellence Model (RADAR)',
        theorist: 'NIST / European Foundation for Quality Management',
        yearOrEra: '1987 / 1991 / 2020',
        coreConcept: 'Keunggulan organisasi adalah keselarasan menyeluruh antara kepemimpinan, strategi, SDM, proses, dan hasil kinerja berimbang yang dievaluasi lewat siklus RADAR.',
        businessRelevance: 'Memberikan kerangka diagnosis 360 derajat untuk mengubah bisnis baik menjadi pemimpin industri bertahan lama.',
      },
      {
        name: 'Capability Maturity Model Integration (CMMI)',
        theorist: 'Watts Humphrey & Software Engineering Institute (CMU)',
        yearOrEra: '1987 / Modern CMMI',
        coreConcept: 'Evolusi kapabilitas organisasi mengikuti lima level terukur (Initial -> Managed -> Defined -> Quantitatively Managed -> Optimizing) di mana tiap level adalah prasyarat level berikutnya.',
        businessRelevance: 'Mencegah manajemen memaksakan teknik optimasi rumit pada proses yang dasar standardisasinya saja belum ada.',
      },
      {
        name: 'Systems Thinking & The Fifth Discipline (Learning Organization)',
        theorist: 'Peter M. Senge',
        yearOrEra: '1990',
        coreConcept: 'Organisasi unggul adalah "Organisasi Pembelajar" yang memahami keterkaitan sistemik antar bagian (menghindari perbaikan parsial yang justru merusak bagian lain).',
        businessRelevance: 'Menyatukan seluruh 13 modul pembelajaran dan 20 domain EBOS ke dalam satu cara berpikir eksekutif yang utuh.',
      },
    ],
    frameworks: [
      {
        name: 'EFQM RADAR + 16-Phase System Completeness Audit',
        purpose: 'Mengukur bukan hanya apakah rencana/SOP ada di atas kertas, tetapi seberapa merata penerapannya serta bukti dampak hasilnya.',
        steps: [
          'Tentukan Results yang ditargetkan setiap domain bisnis (Finansial, Pelanggan, Mutu, Risiko).',
          'Periksa Approach (desain SOP, rumus, kontrol) dan Deployment (persentase cakupan tim/cabang yang benar-benar memakainya).',
          'Lakukan Assessment & Refinement (uji bukti sampel transaksi, audit kepatuhan, tindak lanjut CAPA).',
          'Hitung skor bobot kematangan dan kunci rencana peningkatan kuartal berikutnya.',
        ],
        whenToUse: 'Rapat Tinjauan Manajemen Tahunan (Annual Board Review) atau pra-sertifikasi/due diligence investor.',
        commonPitfall: 'Memberi skor tinggi hanya karena kebijakan sudah ditandatangani (Approach ada), padahal implementasi di cabang hampir nol (Deployment gagal).',
      },
    ],
    formulas: [
      {
        code: 'AUD_RADAR_SCORE',
        name: 'EFQM / Process Excellence Readiness Index (%)',
        expressionDisplay: '((approach_pct * 0.25) + (deploy_pct * 0.35) + (assess_pct * 0.20) + (result_pct * 0.20))',
        evalExpression: 'approach_pct * 0.25 + deploy_pct * 0.35 + assess_pct * 0.20 + result_pct * 0.20',
        resultUnit: '% Skor Excellence',
        interpretationGuide: '< 40%: Level 1–2 (Ad-hoc/Parsial) | 40%–69%: Level 3 (Defined, Deployment belum merata) | 70%–84%: Level 4 (Quantitatively Managed) | >= 85%: Level 5 (Organizational Excellence).',
        workedExample: 'Desain SOP/Strategi sudah bagus (Approach 85%), tetapi penyebaran di cabang baru 55% (Deployment), audit sampel berjalan 60%, dan hasil KPI tercapai 70% -> Skor = (85*0.25)+(55*0.35)+(60*0.20)+(70*0.20) = 21.25 + 19.25 + 12 + 14 = 66.5%.',
        variables: [
          { key: 'approach_pct', label: 'Approach — Kualitas Desain Sistem & SOP (25%)', unit: '%', defaultValue: 85, min: 0, max: 100, step: 5 },
          { key: 'deploy_pct', label: 'Deployment — Merata Dijalankan di Lapangan (35%)', unit: '%', defaultValue: 55, min: 0, max: 100, step: 5 },
          { key: 'assess_pct', label: 'Assessment — Rutin Diaudit & Disempurnakan (20%)', unit: '%', defaultValue: 60, min: 0, max: 100, step: 5 },
          { key: 'result_pct', label: 'Results — Bukti Pencapaian Tren KPI Nyata (20%)', unit: '%', defaultValue: 70, min: 0, max: 100, step: 5 },
        ],
      },
      {
        code: 'AUD_MATURITY_AVG',
        name: 'Enterprise 5-Pillar Business Maturity Score',
        expressionDisplay: '(strat_m + ops_m + fin_m + ppl_m + gov_m) / 5',
        evalExpression: '(strat_m + ops_m + fin_m + ppl_m + gov_m) / 5',
        resultUnit: 'Skor Maturity (1.0 - 5.0)',
        interpretationGuide: 'Selain melihat rata-rata, perhatikan pilar terlemah ("Weakest Link"): ketimpangan > 1.5 poin antar pilar (mis. Sales 4.5 tetapi Finance/Risk 1.8) menunjukkan struktur pertumbuhan yang rapuh.',
        workedExample: 'Strategi 3.8, Operasi/SOP 3.4, Keuangan/Akuntansi 4.1, People/RACI 3.0, Risk/Tech 2.7 -> Rata-rata = 17.0 / 5 = 3.40 (Prioritas pembenahan: Risk & Tech 2.7).',
        variables: [
          { key: 'strat_m', label: 'Maturity Strategi & Model Bisnis', unit: '1-5', defaultValue: 3.8, min: 1, max: 5, step: 0.1 },
          { key: 'ops_m', label: 'Maturity Proses, SOP & Operasi', unit: '1-5', defaultValue: 3.4, min: 1, max: 5, step: 0.1 },
          { key: 'fin_m', label: 'Maturity Keuangan & Akuntansi', unit: '1-5', defaultValue: 4.1, min: 1, max: 5, step: 0.1 },
          { key: 'ppl_m', label: 'Maturity Organisasi, RACI & KPI', unit: '1-5', defaultValue: 3.0, min: 1, max: 5, step: 0.1 },
          { key: 'gov_m', label: 'Maturity Risiko, Audit & Teknologi', unit: '1-5', defaultValue: 2.7, min: 1, max: 5, step: 0.1 },
        ],
      },
    ],
    processDiagram: {
      title: 'Siklus Audit Bisnis, Pengukuran Kematangan & Peningkatan Excellence',
      subtitle: 'Menutup loop Enterprise Business Operating System dari temuan audit hingga peningkatan kapabilitas organisasi.',
      nodes: [
        {
          id: 'au1',
          stepNo: '01',
          title: 'Risk-Based Audit & RADAR Plan',
          actor: 'Internal Audit / Quality Lead',
          inputs: 'Risk Register, skor Maturity sebelumnya, & deviasi KPI antar unit',
          outputs: 'Jadwal audit tahunan & daftar uji efektivitas kontrol lintas domain',
          controlPoint: 'Area berisiko Residual Tinggi atau mengalami turnover tinggi diaudit lebih sering',
          ebosNav: 'domain-20',
        },
        {
          id: 'au2',
          stepNo: '02',
          title: 'Uji Bukti Lapangan (Design vs Operating)',
          actor: 'Lead Auditor & Peer Reviewers',
          inputs: 'Wawancara, Genba observasi, & sampel 10–20 transaksi/jurnal riil',
          outputs: 'Laporan temuan 4C (Criteria, Condition, Cause, Consequence)',
          controlPoint: 'Tidak ada opini audit tanpa lampiran bukti dokumen atau ID transaksi nyata',
          ebosNav: 'domain-20',
        },
        {
          id: 'au3',
          stepNo: '03',
          title: 'CAPA Tracking & Kaizen Backlog',
          actor: 'Domain & Process Owners',
          inputs: 'Temuan Major/Minor & Opportunity for Improvement (OFI)',
          outputs: 'Proyek perbaikan PDCA/A3 + pembaruan SOP, RACI, atau Formula',
          controlPoint: 'Temuan Major yang melewati tenggat otomatis dieskalasi ke Komite Direksi',
          ebosNav: 'domain-16',
        },
        {
          id: 'au4',
          stepNo: '04',
          title: 'Management Review & System Re-Baseline',
          actor: 'CEO & Board of Directors',
          inputs: 'Skor Maturity 1–5 terbaru, status 16-Phase Checklist, & hasil audit',
          outputs: 'Pembaruan bobot Framework Engine, prioritas Rocks kuartalan, & kurikulum tim',
          controlPoint: 'Menjadi penutup tahunan resmi sebelum siklus Strategy & Planning berikutnya dimulai',
          ebosNav: 'admin',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Ritz-Carlton Hotel Company (Pemenang Ganda Malcolm Baldrige National Quality Award)',
      industry: 'Perhotelan & Layanan Mewah Global',
      context: 'Menjaga konsistensi standar layanan sempurna di puluhan properti di berbagai negara dengan ribuan karyawan operasional bergantian shift.',
      challenge: 'Menyatukan standar prosedur yang sangat ketat dengan kecepatan pemberdayaan karyawan lini depan tanpa memunculkan birokrasi kaku.',
      intervention: 'Ritz-Carlton mengintegrasikan Malcolm Baldrige Excellence System: setiap staf wajib menjalani sesi "Daily Line-Up" 15 menit serentak secara global membahas 1 nilai/proses inti, memiliki wewenang langsung hingga $2.000 per insiden untuk menuntaskan masalah tamu seketika, serta diaudit secara kuantitatif lewat sistem pelaporan cacat layanan harian.',
      measurableResult: 'Menjadi satu-satunya perusahaan jasa yang memenangkan Malcolm Baldrige Award dua kali berturut-turut dengan skor kepuasan dan retensi tamu jauh melampaui rata-rata industri.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Audit Cross-Domain & Kematangan Enterprise Level 4)',
      industry: 'Manufaktur & Konstruksi SME',
      context: 'Setelah 1 tahun mengoperasikan seluruh modul EBOS, manajemen melakukan Business Audit menyeluruh untuk mengukur kesiapan naik kelas dari Maturity Level 2.6 ke Level 4.0 sebelum membuka divisi pabrikasi ketiga.',
      challenge: 'Meskipun laporan keuangan Domain 08 dan Strategy Map Domain 04 sudah rapi (skor 4.2), audit lapangan menemukan kepatuhan inspeksi inline di shift malam hanya 62% dan 4 temuan Minor CAPA belum diverifikasi efektivitasnya.',
      intervention: 'Menggunakan Domain 20 Audit & 16-Phase Checklist, tim menjalankan audit berbasis bukti 4C, memperketat verifikasi VoE 30 hari, menyelaraskan bobot Framework Center (EOS + Lean + ISO 9001 + COSO), dan memasukkan modul pembelajaran wajib bagi kepala shift malam.',
      measurableResult: 'Skor Excellence RADAR naik dari 64% ke 83.5%, seluruh 20 domain terintegrasi tanpa silo, dan entitas resmi lolos Due Diligence pendanaan ekspansi dari bank investasi dengan suku bunga lebih rendah 1.5%.',
    },
    scalingMatrix: [
      {
        dimension: 'Frekuensi & Cakupan Audit',
        umkm: 'Self-audit bulanan 1 jam pemilik memakai checklist 15 poin (Kas, Stok, Mutu, Komplain, Kebersihan).',
        menengah: 'Audit internal terstruktur per kuartal (Keuangan, SOP, Risiko) dengan laporan 4C & pelacakan CAPA.',
        enterprise: 'Fungsi Internal Audit independen melapor ke Komite Audit Dewan + sertifikasi ISO/Baldrige.',
      },
      {
        dimension: 'Peta Jalan Kematangan',
        umkm: 'Target naik dari Level 1 (Ad-hoc) ke Level 2–3 (Pencatatan rapi & SOP dasar terpakai).',
        menengah: 'Target Level 3–4 (Standarisasi lintas unit & kendali berbasis angka KPI/Formula Engine).',
        enterprise: 'Target Level 4–5 (Optimasi kuantitatif, benchmarking global, & pembelajaran organisasi otomatis).',
      },
      {
        dimension: 'Tata Kelola Eksekutif',
        umkm: 'Evaluasi akhir bulan atas kas bersih, margin produk terlaris, dan daftar perbaikan.',
        menengah: 'Management Review triwulanan terintegrasi (KPI + Keuangan + Risiko + Audit + Rocks).',
        enterprise: 'Board-level Enterprise Operating System dengan Framework Crosswalk & Governance Audit Trail.',
      },
    ],
    templates: [
      {
        title: 'Laporan Temuan Audit (Format 4C) & Enterprise Maturity Scorecard',
        format: 'Checklist',
        description: 'Format penulisan temuan audit objektif berbasis bukti plus tabel pemetaan kematangan 5 pilar bisnis.',
        templateContent: `=== AUDIT FINDING REPORT (FORMAT 4C) ===
Kode Audit : [AUD-2026-XX] | Klasifikasi: [Major / Minor / OFI]
1. Criteria (Acuan Standar)  : [SOP-XXX / Kebijakan / Regulasi / ISO Klausul __]
2. Condition (Bukti Lapangan) : [Dari sampel __ transaksi tanggal __, ditemukan __ penyimpangan]
3. Cause (Akar Penyebab)      : [Mengapa kontrol desain/pelaksanaan gagal?]
4. Consequence & CAPA         : [Dampak risiko/rupiah + Tindakan + Owner + Tenggat]

=== ENTERPRISE 5-PILLAR MATURITY SNAPSHOT (1.0 - 5.0) ===
- Pilar 1 Strategi & Model Bisnis : [__]
- Pilar 2 Proses, SOP & Operasi   : [__]
- Pilar 3 Keuangan & Akuntansi    : [__]
- Pilar 4 Organisasi, RACI & KPI  : [__]
- Pilar 5 Risiko, Audit & Tech/AI : [__]`,
      },
    ],
    exercise: {
      title: 'Simulasi Audit EFQM RADAR & Penyusunan Temuan 4C',
      scenario: 'Anda bertugas sebagai Lead Business Auditor di sebuah perusahaan distribusi produk kesehatan beromzet Rp80 Miliar/tahun dengan 4 cabang kota. Manajemen mengklaim "sistem kami sudah Level 4 karena semua SOP lengkap dan sudah membeli software akuntansi". Namun hasil kunjungan sampel Anda menemukan: (a) Approach: dokumen SOP & Risk Register memang tersusun sangat baik (skor 90%), (b) Deployment: dari 20 transaksi pengadaan di Cabang Surabaya dan Medan, 11 transaksi dilakukan langsung lewat WhatsApp tanpa PO sistem dan tanpa persetujuan batas DoA (Deployment skor 45%), (c) Assessment: belum pernah ada audit cabang selama 14 bulan terakhir (Assessment 30%), dan (d) Results: rasio selisih stok hilang mencapai 3.8% di atas toleransi 0.5% (Results 40%).',
      tasks: [
        '1. Hitung skor EFQM RADAR Readiness (%) yang sesungguhnya dan jelaskan kesenjangan terbesar antara klaim manajemen vs fakta lapangan.',
        '2. Tuliskan satu Laporan Temuan Audit lengkap menggunakan format 4C (Criteria, Condition, Cause, Consequence) atas kasus pengadaan Cabang tersebut.',
        '3. Susun rekomendasi prioritas lintas 3 domain EBOS untuk menaikkan skor kematangan dalam 90 hari.',
      ],
      modelAnswer: '1. Skor RADAR = (90*0.25) + (45*0.35) + (30*0.20) + (40*0.20) = 22.5 + 15.75 + 6.0 + 8.0 = 52.25% (Masih Level 2–3 rendah, jauh dari klaim Level 4!). Kesenjangan terbesar adalah kegagalan Deployment (45%) dan Assessment (30%): dokumen ada di kantor pusat tetapi tidak ditegakkan di cabang.\n2. Temuan 4C [Major]: Criteria = Kebijakan Pengadaan & DoA wajib PO sistem sebelum barang diterima; Condition = 11 dari 20 sampel transaksi Cabang Surabaya & Medan (55%) dipesan via WhatsApp tanpa PO dan tanpa approval; Cause = Tidak ada pemblokiran pembayaran akuntansi untuk faktur tanpa nomor PO + kurangnya pelatihan cabang; Consequence = Risiko pembelian fiktif/harga mahal & membengkaknya selisih stok 3.8%.\n3. Rekomendasi 90 hari: (a) Domain 08/17: Kunci sistem AP agar menolak input tagihan tanpa 3-Way Match PO; (b) Domain 13/06: Lakukan pelatihan ulang SOP Pengadaan & RACI kepada Kepala Cabang; (c) Domain 20/16: Buka tiket CAPA dan jadwalkan audit sampel cabang setiap akhir kuartal.',
      aiTutorHint: 'Minta AI Tutor meninjau rancangan agenda Management Review 90 hari untuk menyelaraskan temuan audit ini dengan Quarterly Rocks cabang.',
    },
    quiz: [
      {
        id: 'q13-1',
        depth: 'Fundamental',
        question: 'Dalam skala Business Maturity Model 1–5, kondisi di mana pencapaian bisnis masih sangat bergantung pada kepahlawanan beberapa orang senior tanpa SOP terstandar lintas unit berada pada level:',
        options: [
          'Level 5 — Optimizing',
          'Level 4 — Quantitatively Managed',
          'Level 1 — Initial / Ad-hoc',
          'Level 3 — Defined across Enterprise',
        ],
        correctIndex: 2,
        explanation: 'Pada Level 1 (Initial/Ad-hoc), keberhasilan proses bersifat reaktif dan bergantung pada upaya individu tertentu, bukan sistem organisasi yang dapat diulang.',
      },
      {
        id: 'q13-2',
        depth: 'Intermediate',
        question: 'Saat mengaudit kepatuhan pengendalian internal di suatu cabang, manakah bukti yang paling sah untuk mengonfirmasi bahwa kontrol benar-benar beroperasi efektif?',
        options: [
          'Surat pernyataan lisan dari kepala cabang bahwa semua staf sudah patuh',
          'Mengecek apakah file PDF SOP sudah tersimpan di folder Google Drive',
          'Mengambil sampel acak 15–20 transaksi aktual periode berjalan dan memverifikasi jejak persetujuan serta kecocokan dokumen fisiknya',
          'Membaca visi dan misi perusahaan di dinding lobi',
        ],
        correctIndex: 2,
        explanation: 'Audit Operating Effectiveness wajib menguji bukti transaksi aktual melalui pengambilan sampel dan penelusuran log, bukan sekadar mengecek keberadaan dokumen kebijakan (Design).',
      },
      {
        id: 'q13-3',
        depth: 'Advanced',
        question: 'Dalam penilaian EFQM RADAR, sebuah perusahaan memiliki desain sistem sangat baik (Approach 90%), tetapi penyebaran di cabang hanya 40%, audit evaluasi 40%, dan hasil kinerja 50%. Di manakah tuas intervensi dengan bobot dampak terbesar?',
        options: [
          'Membuat ulang dokumen visi dengan konsultan mahal agar Approach naik menjadi 100%',
          'Menegakkan Deployment (35% bobot) di cabang melalui pelatihan, penegakan kontrol sistem, dan audit kepatuhan rutin',
          'Menghapus seluruh indikator hasil agar tidak terlihat merah',
          'Membeli 10 aplikasi tambahan tanpa melatih staf cabang',
        ],
        correctIndex: 1,
        explanation: 'Deployment memiliki bobot terbesar (35%) dan skor terendah (40%). Menegakkan pelaksanaan sistem yang sudah ada di lapangan jauh lebih berdampak daripada terus menulis ulang teori dokumen.',
      },
    ],
    rubricItems: [
      'Saya mampu mengevaluasi posisi kematangan bisnis pada skala Level 1–5 tanpa bias asumsi.',
      'Saya dapat mengeksekusi audit berbasis bukti dan menuliskan laporan temuan format 4C yang memicu CAPA.',
      'Saya mampu menghitung EFQM RADAR Readiness dan mengintegrasikan seluruh 20 domain sebagai satu Operating System utuh.',
    ],
    references: [
      { category: 'Standar Profesional', citation: 'ISO 19011:2018 Guidelines for Auditing Management Systems.', focus: 'Prinsip, program, dan teknik pelaksanaan audit berbasis risiko dan bukti' },
      { category: 'Standar Profesional', citation: 'EFQM Model (2020) & NIST Malcolm Baldrige Excellence Framework.', focus: 'Logika RADAR dan evaluasi keunggulan organisasi holistik' },
      { category: 'Buku', citation: 'Senge, P. M. (1990). The Fifth Discipline: The Art & Practice of The Learning Organization. Doubleday.', focus: 'Berpikir sistemik (Systems Thinking) lintas fungsi bisnis' },
      { category: 'Standar Profesional', citation: 'CMMI Institute. Capability Maturity Model Integration (CMMI v2.0/v3.0).', focus: 'Tahapan kematangan proses dan peningkatan kapabilitas bertingkat' },
    ],
  },
];
