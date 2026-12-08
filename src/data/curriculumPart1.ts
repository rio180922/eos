import { CurriculumModule } from '../types/ebos';

export const CURRICULUM_PART_1: CurriculumModule[] = [
  /* ==========================================================================
   * MODUL 01: Entrepreneurial Foundation & Business Fundamentals
   * ==========================================================================*/
  {
    id: 'mod-01',
    number: '01',
    title: 'Entrepreneurial Foundation & Business Fundamentals',
    subtitle: 'Arsitektur nilai perusahaan, klasifikasi entitas, siklus hidup bisnis, dan kapabilitas inti sebagai fondasi tata kelola modern.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-01', label: 'Domain 01 · Business Foundation' },
      { nav: 'domain-02', label: 'Domain 02 · Industry Intelligence' },
      { nav: 'executive', label: 'Executive Overview' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami hakikat entitas bisnis sebagai sistem penciptaan nilai, terminologi struktur organisasi, klasifikasi usaha, dan mengapa sistem operasional terpadu diperlukan sejak fase awal.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Perusahaan sebagai Sistem Penciptaan & Penangkapan Nilai',
            body: 'Secara mendasar, sebuah bisnis bukanlah sekadar kumpulan transaksi jual-beli, melainkan sistem sosio-teknis yang mengubah input (modal, tenaga kerja, material, pengetahuan, dan teknologi) menjadi output bernilai lebih tinggi bagi pelanggan (Value Creation), lalu menangkap sebagian nilai tersebut sebagai laba berkelanjutan (Value Capture). Tanpa definisi arsitektur entitas yang jelas—mencakup identitas legal, model kepemilikan, visi jangka panjang, dan batas lingkup produk—organisasi yang tumbuh cepat rentan mengalami kebingungan peran, kebocoran kas, dan ketergantungan penuh pada memori pendiri.',
            keyPoints: [
              'Value Creation menjawab masalah pelanggan lebih baik daripada alternatif yang ada.',
              'Value Delivery memastikan produk/jasa sampai tepat waktu, tepat mutu, dan tepat biaya.',
              'Value Capture menjamin selisih antara harga yang dibayar pelanggan dan total biaya operasional menghasilkan arus kas positif.',
            ],
          },
          {
            heading: '2. Klasifikasi Bisnis, Skala, dan Siklus Hidup Entitas',
            body: 'Pendekatan manajemen tidak bersifat satu ukuran untuk semua. Bisnis diklasifikasikan berdasarkan orientasi pasar (B2B, B2C, B2G, D2C, Marketplace), sifat penawaran (Manufaktur, Jasa Profesional, Ritel/Distribusi, Berbasis Langganan/SaaS), serta fase siklus hidupnya: Ideation/Validation, Early Traction, Growth/Scale-Up, Maturity, hingga Renewal/Turnaround. Setiap fase membawa krisis kepemimpinan yang berbeda sebagaimana dirumuskan oleh Larry Greiner: bisnis tahap awal runtuh karena kekurangan kontrol formal saat skala meningkat, sedangkan korporasi matang terhambat oleh birokrasi berlebih.',
            keyPoints: [
              'UMKM (PP No. 7/2021): Usaha Mikro (omzet <= Rp2M/th), Kecil (Rp2M–Rp15M), Menengah (Rp15M–Rp50M) memiliki kebutuhan struktur yang berbeda.',
              'Perbedaan utama B2B vs B2C terletak pada panjang siklus penjualan, struktur pengambil keputusan (DMU), dan konsentrasi piutang.',
            ],
          },
        ],
        competencyCheck: 'Mampu memetakan profil entitas usaha, membedakan model B2B/B2C, serta mengidentifikasi fase siklus hidup beserta risiko strukturalnya.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu melakukan klasifikasi kapabilitas bisnis, memetakan Resource-Based View (VRIO), serta menyusun fondasi Business Maturity Baseline dan Company Repository.',
        estimatedMinutes: 60,
        sections: [
          {
            heading: '1. Audit Sumber Daya & Kapabilitas (VRIO Assessment)',
            body: 'Untuk keluar dari perang harga komoditas, manajer menengah harus mampu memetakan sumber daya berwujud (mesin, kas, lokasi) dan tak berwujud (paten, SOP teruji, reputasi, basis data pelanggan) ke dalam kerangka VRIO: Valuable (bernilai), Rare (langka), Inimitable (sulit ditiru), dan Organized (terkelola oleh sistem). Kapabilitas yang hanya Valuable memberi paritas kompetitif; hanya kombinasi keempatnya yang menghasilkan keunggulan kompetitif berkelanjutan.',
            keyPoints: [
              'Klasifikasikan setiap kapabilitas organisasi pada skala kematangan 1 (Ad-hoc) hingga 5 (Optimized).',
              'Hubungkan aset fisik dengan kapabilitas proses agar investasi CapEx selaras dengan diferensiasi pasar.',
            ],
          },
          {
            heading: '2. Arsitektur Entitas Multi-Unit & Repository Dokumen Resmi',
            body: 'Pada tahap menengah, perusahaan mulai memiliki beberapa unit fungsional atau cabang/anak usaha. Pengelolaan terstruktur menuntut pemisahan yang tegas antara Organization (Induk/Holding), Company (Entitas Legal/Cabang), dan Org Unit (Departemen/Cost Center) agar laporan keuangan dan KPI dapat dikonsolidasi tanpa pencampuran data.',
            keyPoints: [
              'Gunakan Company Repository terpusat dengan kontrol versi dokumen untuk Akta, NIB, Kebijakan Mutu, dan Piagam Tata Kelola.',
              'Tetapkan Capability Gap Owner untuk setiap kapabilitas yang skor kematangannya di bawah target minimal industri.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun matriks VRIO dan Capability Maturity Assessment untuk minimal 5 fungsi utama perusahaan.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang Enterprise Business Architecture lintas anak usaha, mengorkestrasi Dynamic Capabilities saat disrupsi industri, dan mengaudit keselarasan fondasi sebelum ekspansi.',
        estimatedMinutes: 75,
        sections: [
          {
            heading: '1. Dynamic Capabilities: Sensing, Seizing, and Transforming',
            body: 'Di tingkat eksekutif, keunggulan berbasis sumber daya statis cepat usang akibat perubahan teknologi dan regulasi. Berdasarkan David Teece (2007), perusahaan unggul membangun Dynamic Capabilities: (1) Sensing—kemampuan radar memindai peluang dan ancaman struktural; (2) Seizing—kecepatan memobilisasi modal dan desain model bisnis baru; (3) Transforming—kemampuan merestrukturisasi aset, budaya, dan sistem insentif secara kontinu tanpa melumpuhkan operasional inti.',
            keyPoints: [
              'Pisahkan tata kelola Explore (inovasi inkubasi) dan Exploit (operasi inti efisien) dalam desain organisasi ambidextrous.',
              'Integrasikan sinyal Market Intelligence langsung ke proses alokasi CapEx tahunan dan pembaruan profil kapabilitas.',
            ],
          },
          {
            heading: '2. Tata Kelola Holding & Multi-Entity Isolation',
            body: 'Saat perusahaan bertumbuh menjadi grup multi-entitas (misalnya entitas manufaktur dipisahkan dari entitas ritel atau distribusi digital), arsitek bisnis wajib menegakkan prinsip isolation dan shared services: data transaksi dan akuntansi terisolasi per entitas legal demi kepatuhan pajak dan pembagian dividen, sementara standar framework, kamus KPI, dan pusat pembelajaran distandardisasi di level holding.',
            keyPoints: [
              'Terapkan aturan transfer pricing internal yang adil antar entitas grup untuk menghindari distorsi profitabilitas unit.',
              'Audit Business Foundation Readiness minimal setahun sekali sebelum persetujuan ekspansi lini bisnis baru.',
            ],
          },
        ],
        competencyCheck: 'Mampu merancang arsitektur grup multi-entitas lengkap dengan peta kapabilitas dinamis dan tata kelola pemisahan entitas.',
      },
    },
    academicTheories: [
      {
        name: 'Resource-Based View (RBV) & VRIO',
        theorist: 'Edith Penrose (1959) & Jay Barney (1991)',
        yearOrEra: '1959 / 1991',
        coreConcept: 'Kinerja superior jangka panjang bersumber dari penguasaan aset dan kapabilitas internal yang bernilai, langka, sulit ditiru, dan terorganisasi dengan baik.',
        businessRelevance: 'Mencegah perusahaan hanya mengejar tren pasar tanpa memiliki kapabilitas produksi atau eksekusi yang mendukung.',
      },
      {
        name: 'Evolution & Revolution as Organizations Grow',
        theorist: 'Larry E. Greiner',
        yearOrEra: '1972 / 1998',
        coreConcept: 'Perusahaan berkembang melalui 5 tahap evolusi tenang yang selalu diakhiri oleh krisis struktural (krisis kepemimpinan, otonomi, kontrol, birokrasi).',
        businessRelevance: 'Membantu pendiri mengantisipasi kapan manajemen informal berbasis intuisi harus diganti dengan sistem, SOP, dan pendelegasian formal.',
      },
      {
        name: 'Dynamic Capabilities Framework',
        theorist: 'David J. Teece, Gary Pisano & Amy Shuen',
        yearOrEra: '1997 / 2007',
        coreConcept: 'Kemampuan perusahaan untuk mengintegrasikan, membangun, dan mengonfigurasi ulang kompetensi internal maupun eksternal dalam menghadapi perubahan cepat.',
        businessRelevance: 'Menjadi dasar bagi manajemen eksekutif melakukan pivot model bisnis sebelum bisnis inti mengalami keusangan.',
      },
    ],
    frameworks: [
      {
        name: 'VRIO Capability Audit',
        purpose: 'Mengevaluasi apakah sumber daya atau kapabilitas perusahaan benar-benar menghasilkan keunggulan kompetitif berkelanjutan.',
        steps: [
          'Inventarisasi seluruh aset fisik, finansial, intelektual, dan proses inti perusahaan.',
          'Uji pertanyaan berurutan: Valuable? -> Rare? -> Inimitable? -> Organized to Capture Value?',
          'Kelompokkan hasil menjadi Competitive Disadvantage, Parity, Temporary Advantage, atau Sustained Advantage.',
          'Tetapkan proyek penguatan organisasi bagi aset yang sudah langka tetapi belum terkelola rapi.',
        ],
        whenToUse: 'Saat audit tahunan fondasi bisnis, perencanaan investasi CapEx, atau persiapan ekspansi pasar.',
        commonPitfall: 'Menganggap semua aset penting (misal gedung atau jumlah staf) sebagai keunggulan kompetitif padahal mudah ditiru pesaing bermodal besar.',
      },
      {
        name: 'Business Lifecycle Diagnostic (Greiner + Adizes)',
        purpose: 'Menentukan fase kematangan bisnis dan menyesuaikan gaya kepemimpinan serta ketebalan sistem kontrol.',
        steps: [
          'Identifikasi rasio pertumbuhan pendapatan, jumlah karyawan, dan tingkat ketergantungan keputusan pada pendiri.',
          'Petakan gejala krisis dominan (misal: keterlambatan order akibat miskomunikasi vs lambatnya inovasi akibat rapat berjenjang).',
          'Pilih intervensi sistemik yang tepat (standardisasi SOP pada fase Growth vs desentralisasi unit pada fase Maturity).',
        ],
        whenToUse: 'Saat perusahaan mengalami stagnasi operasional atau lonjakan ukuran tim lebih dari 2x lipat dalam 18 bulan.',
        commonPitfall: 'Menerapkan birokrasi tingkat korporasi besar pada startup beranggotakan 8 orang sehingga mematikan kelincahan.',
      },
    ],
    formulas: [
      {
        code: 'FND_MATURITY_IDX',
        name: 'Enterprise Foundation Maturity Index',
        expressionDisplay: '(legal_score * 0.25) + (org_score * 0.25) + (cap_score * 0.30) + (doc_score * 0.20)',
        evalExpression: 'legal_score * 0.25 + org_score * 0.25 + cap_score * 0.30 + doc_score * 0.20',
        resultUnit: 'Skor (1.0 - 5.0)',
        interpretationGuide: '< 2.0: Ad-hoc / Rentan | 2.0–3.4: Terkelola Sebagian | 3.5–4.2: Sistematis & Siap Scale | > 4.2: Matang / Enterprise-Ready.',
        workedExample: 'Jika Skor Legal = 4.5, Struktur Organisasi = 3.2, Kapabilitas Inti = 3.8, dan Dokumentasi SOP/Repo = 3.0 -> (4.5*0.25)+(3.2*0.25)+(3.8*0.30)+(3.0*0.20) = 1.125 + 0.80 + 1.14 + 0.60 = 3.67.',
        variables: [
          { key: 'legal_score', label: 'Kepatuhan Legal & Perizinan', unit: '1-5', defaultValue: 4.2, min: 1, max: 5, step: 0.1 },
          { key: 'org_score', label: 'Kejelasan Struktur & Peran', unit: '1-5', defaultValue: 3.4, min: 1, max: 5, step: 0.1 },
          { key: 'cap_score', label: 'Kapabilitas Inti (VRIO)', unit: '1-5', defaultValue: 3.8, min: 1, max: 5, step: 0.1 },
          { key: 'doc_score', label: 'Keteraturan Repository & Kebijakan', unit: '1-5', defaultValue: 3.0, min: 1, max: 5, step: 0.1 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Alur Pembentukan Fondasi Entitas Bisnis',
      subtitle: 'Klik setiap simpul proses untuk memeriksa input, output, aktor penanggung jawab, dan titik kontrol tata kelola.',
      nodes: [
        {
          id: 'n1',
          stepNo: '01',
          title: 'Definisi Identitas & Legal',
          actor: 'Founder / Corporate Secretary',
          inputs: 'Visi pendiri, struktur kepemilikan saham, izin berusaha (NIB/KBLI)',
          outputs: 'Akta resmi, profil entitas, klasifikasi B2B/B2C & sektor industri',
          controlPoint: 'Verifikasi kesesuaian KBLI dengan seluruh lini pendapatan aktual',
          ebosNav: 'domain-01',
        },
        {
          id: 'n2',
          stepNo: '02',
          title: 'Pemetaan Unit & Peran',
          actor: 'CEO / HR Lead',
          inputs: 'Rantai nilai operasional utama, jumlah SDM, target kapasitas',
          outputs: 'Hirarki Perusahaan -> Unit Organisasi -> Cost Center',
          controlPoint: 'Setiap aktivitas inti wajib memiliki satu pemilik akuntabilitas tunggal',
          ebosNav: 'domain-06',
        },
        {
          id: 'n3',
          stepNo: '03',
          title: 'Audit Kapabilitas (VRIO)',
          actor: 'COO / Strategy Lead',
          inputs: 'Daftar mesin, SDM ahli, SOP eksisting, basis data pelanggan',
          outputs: 'Peta kapabilitas & skor kematangan (1–5) beserta gap owner',
          controlPoint: 'Kesenjangan kapabilitas kritis otomatis masuk daftar prioritas CapEx/Pelatihan',
          ebosNav: 'domain-01',
        },
        {
          id: 'n4',
          stepNo: '04',
          title: 'Sentralisasi Repository',
          actor: 'Governance & Compliance',
          inputs: 'Dokumen kebijakan, kontrak utama, sertifikat mutu, SOP aktif',
          outputs: 'Company Repository ber-versi dengan kontrol akses berbasis peran',
          controlPoint: 'Tidak ada dokumen operasional tanpa nomor kontrol dan tanggal tinjau ulang',
          ebosNav: 'domain-13',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'PT Astra International Tbk',
      industry: 'Konglomerasi Multi-Industri (Otomotif, Jasa Keuangan, Alat Berat, Agribisnis)',
      context: 'Menghadapi tantangan mengelola puluhan anak usaha dengan karakteristik siklus bisnis dan regulasi yang sangat beragam di Indonesia.',
      challenge: 'Menjaga agar setiap anak perusahaan memiliki otonomi komersial yang lincah namun tetap patuh terhadap standar fondasi tata kelola, manajemen risiko, dan efisiensi induk.',
      intervention: 'Menerapkan kerangka Astra Management System (AMS) yang menyatukan fondasi klasifikasi bisnis, manajemen kapabilitas, sistem evaluasi PDCA seragam, dan pemisahan entitas legal yang ketat.',
      measurableResult: 'Pertumbuhan pendapatan dan ketahanan arus kas konsisten melewati krisis ekonomi 1998, 2008, hingga pandemi 2020 dengan tingkat Return on Equity (ROE) terjaga di atas rata-rata sektor.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Grup Konstruksi & Pabrikasi Baja Ringan)',
      industry: 'Manufaktur & Proyek Infrastruktur SME',
      context: 'Didirikan sebagai CV keluarga dengan 12 karyawan, kini berkembang menjadi PT dengan 115 karyawan, 2 pabrik, dan 1 divisi instalasi.',
      challenge: 'Seluruh keputusan harga, pembelian material, dan rekrutmen masih menunggu persetujuan lisan pendiri. Akibatnya proyek terlambat 3 minggu dan margin proyek tercampur dengan biaya operasional kantor.',
      intervention: 'Menggunakan Domain 01 EBOS untuk memisahkan entitas menjadi 3 Org Unit (Pabrikasi, Proyek Instalasi, Corporate Finance), memetakan 6 kapabilitas inti dengan target maturity 4.0, dan mengunci repository kebijakan harga & kontrak.',
      measurableResult: 'Waktu persetujuan pengadaan turun dari 5 hari menjadi 18 jam; visibilitas margin per unit usaha meningkat 100% dalam 1 kuartal.',
    },
    scalingMatrix: [
      {
        dimension: 'Legal & Struktur Entitas',
        umkm: 'Perorangan / CV sederhana; pemisahan rekening pribadi & bisnis sering belum disiplin.',
        menengah: 'PT tunggal dengan pemisahan divisi fungsional (Produksi, Sales, Finance) & Cost Center dasar.',
        enterprise: 'Holding & Multi-Entitas Legal (PT terpisah per lini risiko/pajak) + Shared Service Center.',
      },
      {
        dimension: 'Pengambilan Keputusan',
        umkm: 'Sentralistik pada pemilik; komunikasi informal harian.',
        menengah: 'Delegasi melalui manajer lini dengan batas otoritas nominal & rapat operasional mingguan.',
        enterprise: 'Tata kelola dewan direksi, komite investasi, approval berjenjang terotomasi di ERP/EBOS.',
      },
      {
        dimension: 'Manajemen Kapabilitas',
        umkm: 'Bergantung pada keahlian individu tertentu (person-dependent).',
        menengah: 'Mulai didokumentasikan dalam SOP inti dan program pelatihan terstruktur.',
        enterprise: 'Kapabilitas terinstitusionalisasi dalam sistem digital, sertifikasi ISO, dan succession planning.',
      },
    ],
    templates: [
      {
        title: 'Enterprise Foundation Charter & VRIO Matrix',
        format: 'Matrix',
        description: 'Lembar kerja penetapan identitas entitas, pemisahan unit organisasi, dan penilaian VRIO 4 dimensi.',
        templateContent: `=== ENTERPRISE FOUNDATION CHARTER ===
Nama Entitas Legal : [Isi Nama PT / CV]
Kode Entitas       : [COMP-XX]
Klasifikasi Pasar  : [B2B / B2C / Hybrid] | Fase Siklus: [Growth / Maturity]
Visi Jangka Panjang: [Tuliskan kondisi masa depan terukur dalam 3-5 tahun]

=== MATRIKS KAPABILITAS VRIO ===
| Kapabilitas | Pemilik Unit | V | R | I | O | Skor Maturity (1-5) | Aksi Penguatan |
|-------------|--------------|---|---|---|---|---------------------|----------------|
| Produksi    | Ops Manager  | Y | Y | N | Y | 3.5                 | Otomasi QC     |
| Distribusi  | Logistics    | Y | N | N | Y | 3.0                 | Perluas Armada |`,
      },
    ],
    exercise: {
      title: 'Diagnosis Krisis Pertumbuhan & Desain Fondasi Entitas',
      scenario: 'Sebuah bisnis F&B "Kopi Seduh Nusantara" berkembang dari 1 kedai menjadi 9 cabang dan 1 central kitchen dalam 2 tahun (omzet Rp900 juta/bulan). Pendiri mengeluh kas sering menipis meski gerai selalu ramai, karyawan sering mengundurkan diri karena ketidakjelasan atasan, dan resep antar cabang berbeda rasa.',
      tasks: [
        '1. Identifikasi fase siklus hidup dan jenis krisis Greiner yang sedang dialami perusahaan.',
        '2. Rancang pemisahan Org Unit dan kepemilikan akuntabilitas minimum yang harus segera dibentuk.',
        '3. Tentukan 3 kapabilitas VRIO paling kritikal dan hitung skor awal Foundation Maturity Index.',
      ],
      modelAnswer: '1. Perusahaan berada pada transisi Fase Kreativitas menuju Arahan (mengalami Crisis of Leadership & Control).\n2. Wajib dipisahkan minimal 3 unit: Central Kitchen & Supply Chain (Cost Center), Operasional Gerai Ritel (Profit Center per cabang), serta Finance & HR Pusat.\n3. Tiga kapabilitas kritis: Standardisasi Resep/SOP Central Kitchen, Inventory & Waste Control harian, dan Rekrutmen-Pelatihan Barista. Bila Legal=4, Org=2, Cap=2.5, Doc=1.5 -> Maturity Index = (4*0.25)+(2*0.25)+(2.5*0.30)+(1.5*0.20) = 2.55 (Terkelola Sebagian).',
      aiTutorHint: 'Minta AI Tutor meninjau rancangan struktur unit dan skor kematangan Anda dibandingkan praktik terbaik industri F&B.',
    },
    quiz: [
      {
        id: 'q01-1',
        depth: 'Fundamental',
        question: 'Menurut model siklus hidup organisasi Larry Greiner, apa penyebab utama krisis pertama yang dialami bisnis yang baru tumbuh pesat?',
        options: [
          'Kelebihan jumlah rapat dan prosedur formal yang kaku',
          'Kepemimpinan informal pendiri tidak lagi mampu mengoordinasikan skala tim dan operasional yang membesar',
          'Terlalu banyak sistem ERP yang dibeli sebelum produk laku',
          'Dividen pemegang saham yang dibagikan terlalu awal',
        ],
        correctIndex: 1,
        explanation: 'Fase awal Greiner (Growth through Creativity) selalu berakhir pada Crisis of Leadership karena gaya manajemen informal tidak lagi efektif ketika staf dan kompleksitas meningkat.',
      },
      {
        id: 'q01-2',
        depth: 'Intermediate',
        question: 'Sebuah perusahaan memiliki mesin cetak berkecepatan tinggi yang dibeli dari vendor umum dan juga dipakai oleh 4 kompetitor utama. Dalam analisis VRIO, mesin tersebut menghasilkan:',
        options: [
          'Sustained Competitive Advantage',
          'Competitive Parity (Kesetaraan Kompetitif)',
          'Competitive Disadvantage',
          'Dynamic Capability Transformational',
        ],
        correctIndex: 1,
        explanation: 'Mesin tersebut Valuable (bernilai), tetapi tidak Rare (langka) karena dimiliki pesaing yang sama, sehingga hanya menghasilkan Competitive Parity.',
      },
      {
        id: 'q01-3',
        depth: 'Advanced',
        question: 'Dalam kerangka Dynamic Capabilities David Teece, kemampuan manajemen memindai sinyal perubahan regulasi serta pergeseran preferensi pelanggan sebelum kompetitor bereaksi disebut:',
        options: [
          'Seizing',
          'Transforming',
          'Sensing',
          'Cost Center Allocation',
        ],
        correctIndex: 2,
        explanation: 'Sensing adalah kapabilitas mendeteksi peluang dan ancaman lingkungan eksternal; Seizing adalah memobilisasi keputusan bisnis; Transforming adalah menata ulang aset dan organisasi.',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan Value Creation, Delivery, dan Capture secara konkret pada perusahaan nyata.',
      'Saya mampu mengevaluasi kapabilitas bisnis menggunakan VRIO dan mengukur Foundation Maturity Index.',
      'Saya dapat merancang pemisahan entitas legal vs unit operasional (Cost/Profit Center) tanpa mencampur data.',
    ],
    references: [
      { category: 'Buku', citation: 'Penrose, E. (1959). The Theory of the Growth of the Firm. Oxford University Press.', focus: 'Teori pertumbuhan perusahaan berbasis sumber daya internal' },
      { category: 'Jurnal Akademik', citation: 'Barney, J. (1991). Firm Resources and Sustained Competitive Advantage. Journal of Management, 17(1), 99-120.', focus: 'Kerangka dasar RBV dan VRIO' },
      { category: 'Jurnal Akademik', citation: 'Teece, D. J. (2007). Explicating Dynamic Capabilities: The Nature and Microfoundations of Sustainable Enterprise Performance. Strategic Management Journal.', focus: 'Mikrofondasi Sensing, Seizing, Transforming' },
      { category: 'Standar Profesional', citation: 'ISO 9001:2015 Klausul 4 (Context of the Organization).', focus: 'Penentuan konteks internal-eksternal dan pemangku kepentingan organisasi' },
    ],
  },

  /* ==========================================================================
   * MODUL 02: Vision, Strategy & Business Model
   * ==========================================================================*/
  {
    id: 'mod-02',
    number: '02',
    title: 'Vision, Strategy & Business Model',
    subtitle: 'Merumuskan arah strategis, analisis struktur industri (PESTEL, 5 Forces), desain Business Model Canvas, hingga validasi unit economics.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-02', label: 'Domain 02 · Industry Intelligence' },
      { nav: 'domain-03', label: 'Domain 03 · Business Model' },
      { nav: 'domain-04', label: 'Domain 04 · Vision & Strategy' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami perbedaan mendasar antara Visi, Misi, Strategi, dan Model Bisnis, serta memahami 9 blok Business Model Canvas.',
        estimatedMinutes: 50,
        sections: [
          {
            heading: '1. Membedakan Visi, Strategi, dan Business Model',
            body: 'Banyak pelaku usaha mencampuradukkan tujuan ambisius dengan strategi. Menurut Richard Rumelt, visi menjawab "akan menjadi apa organisasi ini dalam 5–10 tahun", sedangkan strategi adalah pilihan sadar yang koheren tentang di arena mana kita bermain (Where to Play) dan bagaimana cara memenangkannya (How to Win)—yang berarti berani berkata "tidak" pada peluang yang tidak fokus. Sementara itu, Business Model menjelaskan logika operasional sehari-hari tentang bagaimana visi dan strategi tersebut diubah menjadi produk, saluran distribusi, struktur biaya, dan arus pendapatan yang menguntungkan.',
            keyPoints: [
              'Strategi sejati memiliki 3 elemen (Rumelt Kernel): Diagnosis masalah inti, Kebijakan Pemandu (Guiding Policy), dan Aksi Koheren.',
              'Target pertumbuhan omzet "naik 30%" bukanlah strategi—itu adalah target hasil.',
            ],
          },
          {
            heading: '2. Anatomi 9 Blok Business Model Canvas (Osterwalder)',
            body: 'Business Model Canvas (BMC) menyederhanakan arsitektur bisnis menjadi 9 blok yang saling mengunci: Sisi Kanan (Value & Revenue): Customer Segments, Value Propositions, Channels, Customer Relationships, dan Revenue Streams; Sisi Kiri (Efficiency & Cost): Key Resources, Key Activities, Key Partnerships, dan Cost Structure. Perubahan pada satu blok wajib memicu penyesuaian pada blok lain—misalnya menargetkan segmen korporasi (B2B) mengharuskan perubahan Channel menjadi tim Account Executive dan perubahan Revenue Stream menjadi kontrak termin.',
            keyPoints: [
              'Value Proposition harus menyelesaikan "Customer Jobs, Pains, and Gains" spesifik.',
              'Periksa konsistensi antara janji proposisi nilai (mis. pengiriman 2 jam) dan struktur biaya logistik.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun 9 blok Business Model Canvas yang konsisten dan membedakan target finansial dengan pilihan strategis.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu mengeksekusi analisis PESTEL, Porter’s Five Forces, SWOT-TOWS kuantitatif, serta menghitung matriks Unit Economics (LTV, CAC, Payback, Contribution Margin).',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Membaca Struktur Industri: PESTEL & Porter’s Five Forces',
            body: 'Sebelum menentukan posisi bersaing, analis bisnis memetakan faktor makro lewat PESTEL (Politik, Ekonomi, Sosial, Teknologi, Lingkungan, Legal) dan profitabilitas struktural industri lewat Porter’s Five Forces: (1) Persaingan antar pemain eksisting, (2) Ancaman pendatang baru, (3) Daya tawar pembeli, (4) Daya tawar pemasok, dan (5) Ancaman produk substitusi. Industri dengan hambatan masuk rendah dan daya tawar pembeli tinggi cenderung menghasilkan margin tipis—kecuali perusahaan membangun diferensiasi biaya atau switching cost tinggi.',
            keyPoints: [
              'Terjemahkan analisis SWOT menjadi Matriks TOWS agar menghasilkan strategi konkret (SO, WO, ST, WT), bukan daftar keluhan.',
              'Hitung TAM (Total Addressable Market), SAM (Serviceable Available Market), dan SOM (Serviceable Obtainable Market) secara bottom-up.',
            ],
          },
          {
            heading: '2. Validasi Ekonomis Model Bisnis (Unit Economics)',
            body: 'Model bisnis yang tampak bagus di atas kertas tetap akan bangkrut jika biaya akuisisi pelanggan (CAC) lebih besar daripada nilai bersih yang dihasilkan sepanjang umur pelanggan (LTV). Di tingkat menengah, setiap lini produk wajib memiliki perhitungan Gross Margin, Contribution Margin per unit, rasio LTV:CAC (sehat >= 3:1), serta CAC Payback Period (ideal < 12 bulan untuk SME/SaaS).',
            keyPoints: [
              'Selalu gunakan Gross Margin dalam menghitung LTV, bukan sekadar omzet kotor (Revenue).',
              'Uji asumsi paling berisiko melalui eksperimen terukur berbiaya rendah sebelum skala penuh.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun analisis 5 Forces, TOWS Matrix, ukuran pasar TAM/SAM/SOM, dan spreadsheet Unit Economics.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang Strategy Map berantai (Balanced Scorecard), strategi Blue Ocean (ERRC), dan tata kelola portofolio investasi inovasi multi-horizon.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Merancang Cause-and-Effect Strategy Map & Strategic Positioning',
            body: 'Michael Porter menegaskan bahwa efektivitas operasional (mengerjakan hal yang sama lebih cepat/murah) penting tetapi bukan strategi. Keunggulan strategis membutuhkan Trade-offs dan Fit: sistem aktivitas yang saling menguatkan sehingga sulit ditiru sepotong-sepotong (seperti sistem logistik IKEA atau ekosistem Southwest Airlines). Di tingkat enterprise, pilihan posisi tersebut diturunkan menjadi Strategy Map 4 perspektif (Learning & Growth -> Internal Process -> Customer -> Financial) di mana setiap objektif terhubung oleh hipotesis sebab-akibat yang dapat diuji lewat data KPI.',
            keyPoints: [
              'Gunakan Four Actions Framework Blue Ocean (Eliminate, Reduce, Raise, Create) untuk memecah kurva nilai industri lama.',
              'Pastikan setiap Strategic Objective memiliki Strategic Initiative beranggaran serta metrik penentu keberhasilan.',
            ],
          },
          {
            heading: '2. Strategy Versioning & Assumption Governance',
            body: 'Strategi gagal paling sering bukan karena eksekusi yang buruk, melainkan karena asumsi pasar yang mendasari rencana tersebut tidak pernah diperbarui saat kondisi berubah. Perusahaan matang memperlakukan strategi sebagai hipotesis hidup dengan versioning formal (mis. Strategy v2.1), Assumption Registry terpantau, serta mekanisme Strategic Pivot Trigger ketika dua atau lebih asumsi kunci terbukti melenceng di luar toleransi.',
            keyPoints: [
              'Kelola portofolio inovasi dengan McKinsey Three Horizons (H1: Core optimization, H2: Emerging scale, H3: Future options).',
              'Audit keterhubungan (Crosswalk) antara sasaran strategis, rencana anggaran CapEx, dan kapabilitas SDM.',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun Strategy Map 4 perspektif beserta uji validitas asumsi dan kurva nilai Blue Ocean ERRC.',
      },
    },
    academicTheories: [
      {
        name: 'Competitive Strategy & Five Forces Model',
        theorist: 'Michael E. Porter',
        yearOrEra: '1979 / 1996',
        coreConcept: 'Profitabilitas jangka panjang industri ditentukan oleh lima kekuatan struktural, dan posisi kompetitif bersumber dari Cost Leadership, Differentiation, atau Focus.',
        businessRelevance: 'Membantu manajemen memilih posisi pasar yang terlindungi dari perang harga destruktif.',
      },
      {
        name: 'Business Model Ontology & Value Proposition Design',
        theorist: 'Alexander Osterwalder & Yves Pigneur',
        yearOrEra: '2010 / 2014',
        coreConcept: 'Model bisnis adalah cetak biru logika penciptaan, penyampaian, dan penangkapan nilai yang divisualisasikan melalui 9 blok saling bergantung.',
        businessRelevance: 'Mempermudah seluruh tim lintas divisi memahami bagaimana keputusan satu departemen memengaruhi profitabilitas.',
      },
      {
        name: 'Playing to Win (Where to Play & How to Win)',
        theorist: 'A.G. Lafley & Roger L. Martin',
        yearOrEra: '2013',
        coreConcept: 'Strategi adalah kaskade 5 pilihan terintegrasi: Winning Aspiration, Where to Play, How to Win, Core Capabilities, dan Management Systems.',
        businessRelevance: 'Menghindarkan perusahaan dari daftar panjang tujuan tanpa fokus alokasi sumber daya.',
      },
    ],
    frameworks: [
      {
        name: 'Porter’s Five Forces & TOWS Action Matrix',
        purpose: 'Mengevaluasi daya tarik industri dan mengubah faktor eksternal-internal menjadi opsi langkah strategis.',
        steps: [
          'Beri skor 1–5 pada kelima kekuatan kompetitif (termasuk ancaman substitusi dan kekuatan pembeli).',
          'Identifikasi faktor eksternal (Opportunities & Threats) dari PESTEL dan faktor internal (Strengths & Weaknesses) dari audit VRIO.',
          'Silangkan faktor pada kuadran SO (Agresif), WO (Benahi Internal), ST (Diversifikasi/Proteksi), dan WT (Defensif).',
        ],
        whenToUse: 'Pada siklus Annual Strategic Planning atau sebelum meluncurkan lini bisnis baru.',
        commonPitfall: 'Berhenti pada daftar 4 kotak SWOT tanpa pernah menyusun kombinasi strategi silang TOWS.',
      },
      {
        name: 'Blue Ocean ERRC Grid (Eliminate-Reduce-Raise-Create)',
        purpose: 'Menciptakan ruang pasar baru dengan mematahkan trade-off klasik antara biaya rendah dan diferensiasi tinggi.',
        steps: [
          'Gambar Strategy Canvas yang memetakan faktor kompetisi standar industri saat ini.',
          'Tentukan faktor mahal yang tidak dihargai pelanggan untuk di-Eliminate atau di-Reduce jauh di bawah standar.',
          'Tentukan faktor kunci yang harus di-Raise dan nilai baru yang di-Create untuk menarik non-konsumen.',
        ],
        whenToUse: 'Saat pasar sudah jenuh dan margin terkikis perang diskon.',
        commonPitfall: 'Menambahkan terlalu banyak fitur baru (Create/Raise) tanpa membuang beban biaya lama (Eliminate/Reduce).',
      },
    ],
    formulas: [
      {
        code: 'BM_LTV_CAC',
        name: 'Customer Lifetime Value (LTV) & LTV:CAC Ratio',
        expressionDisplay: '((arpa * (gross_margin_pct / 100)) / (churn_pct / 100)) / cac',
        evalExpression: '((arpa * (gross_margin_pct / 100)) / (churn_pct / 100)) / cac',
        resultUnit: 'Rasio (x : 1)',
        interpretationGuide: '< 1.0x: Bakar uang / Rugi per pelanggan | 1.0x–2.9x: Rentan terhadap fluktuasi biaya iklan | 3.0x–5.0x: Unit Economics Sehat | > 5.0x: Ruang besar akselerasi pertumbuhan.',
        workedExample: 'ARPA Rp1.200.000/bln, Gross Margin 60%, Monthly Churn 4% -> LTV = (1.200.000 * 0.60) / 0.04 = Rp18.000.000. Jika CAC = Rp4.500.000 -> LTV:CAC = 4.0x (Sehat).',
        variables: [
          { key: 'arpa', label: 'Pendapatan Bulanan per Pelanggan (ARPA)', unit: 'Rp Ribu', defaultValue: 1200, min: 100, max: 50000, step: 100 },
          { key: 'gross_margin_pct', label: 'Gross Margin', unit: '%', defaultValue: 60, min: 10, max: 95, step: 1 },
          { key: 'churn_pct', label: 'Tingkat Churn Bulanan', unit: '%', defaultValue: 4, min: 0.5, max: 25, step: 0.5 },
          { key: 'cac', label: 'Customer Acquisition Cost (CAC)', unit: 'Rp Ribu', defaultValue: 4500, min: 100, max: 50000, step: 100 },
        ],
      },
      {
        code: 'BM_SAM_SOM',
        name: 'Estimasi Pendapatan Tahunan (SOM Bottom-Up)',
        expressionDisplay: 'target_accounts * win_rate_pct / 100 * avg_annual_deal',
        evalExpression: 'target_accounts * win_rate_pct / 100 * avg_annual_deal',
        resultUnit: 'Rp Juta / Tahun',
        interpretationGuide: 'Bandingkan proyeksi SOM realistis ini dengan target pendapatan dalam Rencana Strategis untuk menguji kecukupan pipeline penjualan.',
        workedExample: '400 akun prospek terjangkau * 15% win rate * Rp120 jt nilai kontrak tahunan = Rp7.200 jt (Rp7,2 Miliar).',
        variables: [
          { key: 'target_accounts', label: 'Jumlah Akun Target Terjangkau', unit: 'Akun', defaultValue: 400, min: 10, max: 10000, step: 10 },
          { key: 'win_rate_pct', label: 'Asumsi Win Rate Realistis', unit: '%', defaultValue: 15, min: 1, max: 80, step: 1 },
          { key: 'avg_annual_deal', label: 'Rata-rata Nilai Kontrak Tahunan', unit: 'Rp Juta', defaultValue: 120, min: 5, max: 2000, step: 5 },
        ],
      },
    ],
    processDiagram: {
      title: 'Alur Perumusan Strategi hingga Validasi Model Bisnis',
      subtitle: 'Siklus berurutan memastikan strategi berbasis fakta pasar dan teruji secara ekonomis sebelum masuk ke rencana anggaran.',
      nodes: [
        {
          id: 's1',
          stepNo: '01',
          title: 'Intelijen Pasar & 5 Forces',
          actor: 'Strategy & Market Analyst',
          inputs: 'Data tren makro PESTEL, pergerakan kompetitor, riset pelanggan',
          outputs: 'Peta TAM/SAM/SOM & skor intensitas kompetisi',
          controlPoint: 'Setiap klaim ukuran pasar wajib memakai perhitungan bottom-up',
          ebosNav: 'domain-02',
        },
        {
          id: 's2',
          stepNo: '02',
          title: 'Strategic Choice & Positioning',
          actor: 'CEO & Executive Team',
          inputs: 'Diagnosis tantangan utama, TOWS Matrix, kapabilitas VRIO',
          outputs: 'Piagam Visi, Where to Play, How to Win & Strategy Map 4 Perspektif',
          controlPoint: 'Terdapat daftar eksplisit hal yang TIDAK akan dikerjakan perusahaan tahun ini',
          ebosNav: 'domain-04',
        },
        {
          id: 's3',
          stepNo: '03',
          title: 'Desain BMC & Harga',
          actor: 'Product & Commercial Lead',
          inputs: 'Value Proposition segmen target, struktur biaya produksi & akuisisi',
          outputs: '9-Blok BMC terkunci, arsitektur harga berjenjang & asumsi kunci',
          controlPoint: 'Margin kontribusi produk positif dan LTV:CAC di atas 3.0x',
          ebosNav: 'domain-03',
        },
        {
          id: 's4',
          stepNo: '04',
          title: 'Validasi Asumsi & Inisiatif',
          actor: 'PMO & Finance Lead',
          inputs: 'Daftar asumsi berisiko tinggi pada BMC dan Strategy Map',
          outputs: 'Eksperimen validasi pasar & proyek strategis siap didanai',
          controlPoint: 'Tidak ada investasi CapEx besar tanpa status asumsi Tervalidasi',
          ebosNav: 'domain-03',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Netflix vs Blockbuster (Evolusi Model Bisnis Strategis)',
      industry: 'Hiburan Digital & Media Streaming',
      context: 'Pada awal tahun 2000-an, industri penyewaan video didominasi ribuan gerai fisik dengan pendapatan signifikan dari denda keterlambatan.',
      challenge: 'Pelanggan membenci denda keterlambatan dan keterbatasan stok di toko fisik, sementara Blockbuster terjebak mempertahankan arus kas denda lama.',
      intervention: 'Netflix melakukan transformasi model bisnis bertahap (ERRC): mengeliminasi gerai fisik & denda keterlambatan, memvalidasi model langganan DVD-by-mail, lalu melakukan pivot ke streaming & produksi konten orisinal berbasis data perilaku penonton.',
      measurableResult: 'Dari perusahaan kecil sewa pos pada tahun 2000 menjadi pemimpin streaming global dengan lebih dari 270 juta pelanggan berbayar dan kapitalisasi pasar ratusan miliar dolar.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Digital Solusi (SaaS ERP Logistik SME)',
      industry: 'Teknologi Informasi B2B',
      context: 'Perusahaan menyediakan software manajemen gudang dan armada bagi distributor skala menengah.',
      challenge: 'Meskipun produk lengkap, tim kesulitan menjual karena biaya akuisisi lapangan (CAC) mencapai Rp24 juta per klien sedangkan paket dasar hanya menghasilkan margin Rp1,2 juta/bulan dengan churn 5%/bulan (LTV hanya Rp24 juta -> LTV:CAC 1.0x).',
      intervention: 'Tim mengaudit BMC dan Unit Economics di Domain 03 EBOS: mengeliminasi kustomisasi gratis di awal, menaikkan fokus segmen ke distributor berarmada >20 truk (ARPA Rp3,5 juta/bln), menambahkan biaya onboarding Rp12 juta untuk menutup CAC awal, dan memaketkan kontrak tahunan.',
      measurableResult: 'Churn turun menjadi 1,8%/bulan, LTV melonjak di atas Rp120 juta, dan rasio LTV:CAC membaik menjadi 5.2x dalam dua kuartal.',
    },
    scalingMatrix: [
      {
        dimension: 'Perumusan Strategi',
        umkm: 'Fokus 1–2 proposisi nilai inti di ceruk lokal agar cepat menghasilkan arus kas.',
        menengah: 'Diferensiasi segmen jelas, mulai menyusun Strategy Map 4 perspektif & target tahunan.',
        enterprise: 'Manajemen portofolio multi-unit bisnis, ekspansi M&A, dan alokasi modal berbasis Horizon 1-2-3.',
      },
      {
        dimension: 'Intelijen Pasar',
        umkm: 'Wawancara langsung 20 pelanggan & pantau 3 pesaing terdekat setiap kuartal.',
        menengah: 'Riset pelanggan terstruktur, win/loss analysis CRM, benchmarking kompetitor berkala.',
        enterprise: 'Tim Market Intelligence khusus, data panel industri, pemodelan ekonometrik PESTEL.',
      },
      {
        dimension: 'Pengelolaan Model Bisnis',
        umkm: '1 BMC sederhana dengan penghitungan margin kotor per produk.',
        menengah: 'Multi-BMC per lini produk/segmen + simulasi sensitivitas harga & CAC.',
        enterprise: 'Inkubasi model bisnis baru terpisah (Venture Building) agar tidak mendisrupsi kas utama.',
      },
    ],
    templates: [
      {
        title: 'Strategic Kernel, TOWS & Unit Economics Sheet',
        format: 'Worksheet',
        description: 'Paket templat untuk merumuskan Diagnosis-Guiding Policy, TOWS, dan validasi LTV:CAC.',
        templateContent: `=== RUMELT STRATEGY KERNEL ===
1. Diagnosis Inti Masalah Pasar : [Apa hambatan terbesar yang menghalangi kemenangan saat ini?]
2. Kebijakan Pemandu (Guiding)  : [Pendekatan terfokus untuk mengatasinya, bukan daftar keinginan]
3. Aksi Koheren Lintas Unit     : [3-5 aksi yang saling mengunci antara Sales, Ops, & Finance]

=== UNIT ECONOMICS VALIDATOR ===
ARPA Bulanan          : Rp [_____]
Gross Margin (%)      : [__]%
Churn Bulanan (%)     : [__]%
LTV = (ARPA * GM%) / Churn% = Rp [_____]
CAC Total (Mkt+Sales) : Rp [_____]
Rasio LTV : CAC       : [__] : 1 (Target minimal >= 3.0)`,
      },
    ],
    exercise: {
      title: 'Evaluasi Model Bisnis & Perbaikan LTV:CAC',
      scenario: 'Sebuah klinik perawatan sepatu dan tas premium ("SoleCare Atelier") meluncurkan layanan langganan korporat untuk staf perkantoran dengan tarif Rp250.000/bulan. Gross Margin jasa adalah 68%. Karena promosi agresif dan sales lapangan, CAC mencapai Rp1.400.000 per pelanggan, sementara tingkat berhenti berlangganan (churn) mencapai 8% per bulan karena penjemputan kurir sering terlambat.',
      tasks: [
        '1. Hitung Customer Lifetime Value (LTV) saat ini dan rasio LTV:CAC.',
        '2. Jelaskan mengapa model langganan tersebut bermasalah secara finansial dan strategis.',
        '3. Susun 2 intervensi pada Business Model Canvas (blok Channels/Activities/Revenue) agar rasio LTV:CAC mencapai minimal 3.5x.',
      ],
      modelAnswer: '1. Margin kotor per pelanggan/bulan = Rp250.000 * 68% = Rp170.000. LTV = Rp170.000 / 0.08 = Rp2.125.000. Rasio LTV:CAC = 2.125.000 / 1.400.000 = 1.52x (belum sehat).\n2. Biaya akuisisi terlalu tinggi dibanding umur langganan rata-rata (1/0.08 = 12,5 bulan), sehingga modal kerja habis sebelum menghasilkan laba.\n3. Intervensi BMC: (a) Ubah saluran akuisisi dari sales 1-on-1 menjadi kemitraan B2B HRD kantor (Key Partnerships) sehingga CAC turun di bawah Rp650.000; (b) Perbaiki SLA penjemputan kurir (Key Activities) dan terapkan komitmen minimal 6 bulan sehingga churn turun ke 3,5%/bln (LTV naik menjadi Rp4,85 juta, LTV:CAC > 7x).',
      aiTutorHint: 'Diskusikan dengan AI Tutor simulasi tambahan jika perusahaan menaikkan harga menjadi Rp300.000 atau menurunkan biaya kurir.',
    },
    quiz: [
      {
        id: 'q02-1',
        depth: 'Fundamental',
        question: 'Menurut Richard Rumelt, manakah yang merupakan contoh strategi sejati dan bukan sekadar tujuan finansial?',
        options: [
          'Mencapai pertumbuhan pendapatan 25% pada akhir tahun fiskal',
          'Menjadi perusahaan jasa terbaik dan paling inovatif di Indonesia',
          'Memfokuskan kapasitas pabrikasi khusus pada komponen presisi rumah sakit dengan kontrak servis 3 tahun untuk keluar dari perang harga ritel',
          'Memotong seluruh biaya departemen sebesar 10% tanpa pengecualian',
        ],
        correctIndex: 2,
        explanation: 'Strategi sejati memuat pilihan arena bermain (komponen rumah sakit), mekanisme menang (presisi + kontrak servis 3 tahun), dan pengorbanan sadar (meninggalkan perang harga ritel).',
      },
      {
        id: 'q02-2',
        depth: 'Intermediate',
        question: 'Sebuah perusahaan memiliki ARPA Rp1.000.000/bulan, Gross Margin 50%, dan Churn bulanan 5%. Jika CAC adalah Rp5.000.000, berapakah rasio LTV:CAC-nya?',
        options: ['1.0x', '2.0x', '3.5x', '5.0x'],
        correctIndex: 1,
        explanation: 'LTV = (Rp1.000.000 * 50%) / 5% = Rp500.000 / 0.05 = Rp10.000.000. LTV:CAC = Rp10.000.000 / Rp5.000.000 = 2.0x.',
      },
      {
        id: 'q02-3',
        depth: 'Advanced',
        question: 'Mengapa pendekatan Blue Ocean ERRC mewajibkan pengisian kolom Eliminate dan Reduce bersamaan dengan Raise dan Create?',
        options: [
          'Agar tim keuangan dapat memotong gaji karyawan operasional',
          'Untuk mematahkan trade-off nilai-biaya sehingga nilai baru bagi pembeli dapat diciptakan tanpa membuat struktur biaya membengkak',
          'Karena regulasi pasar modal mengharuskan pengurangan aset setiap tahun',
          'Supaya perusahaan langsung menjadi monopoli legal',
        ],
        correctIndex: 1,
        explanation: 'Value Innovation pada Blue Ocean hanya terjadi ketika perusahaan menurunkan biaya (Eliminate & Reduce faktor usang) sambil menaikkan nilai relevan (Raise & Create).',
      },
    ],
    rubricItems: [
      'Saya dapat membedakan visi, sasaran finansial, pilihan strategis, dan 9 blok Business Model Canvas.',
      'Saya mampu melakukan analisis 5 Forces, TOWS, serta menghitung LTV, CAC, dan TAM/SAM/SOM secara benar.',
      'Saya mampu merancang Strategy Map berantai dan menetapkan asumsi kritis yang harus divalidasi.',
    ],
    references: [
      { category: 'Buku', citation: 'Porter, M. E. (1980). Competitive Strategy: Techniques for Analyzing Industries and Competitors. Free Press.', focus: 'Lima kekuatan industri dan strategi generik' },
      { category: 'Buku', citation: 'Osterwalder, A., & Pigneur, Y. (2010). Business Model Generation. Wiley.', focus: 'Metodologi 9-blok Business Model Canvas' },
      { category: 'Buku', citation: 'Rumelt, R. (2011). Good Strategy Bad Strategy. Crown Business.', focus: 'Kernel strategi: Diagnosis, Guiding Policy, Coherent Action' },
      { category: 'Jurnal Akademik', citation: 'Kim, W. C., & Mauborgne, R. (2004). Blue Ocean Strategy. Harvard Business Review, 82(10), 76-84.', focus: 'Value innovation dan kerangka ERRC' },
    ],
  },

  /* ==========================================================================
   * MODUL 03: Organizational Design & People Management
   * ==========================================================================*/
  {
    id: 'mod-03',
    number: '03',
    title: 'Organizational Design & People Management',
    subtitle: 'Merancang struktur organisasi, Accountability Chart, matriks otoritas RACI, sistem kompetensi, KPI individu, hingga succession planning.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-06', label: 'Domain 06 · Organization & People' },
      { nav: 'domain-01', label: 'Domain 01 · Org Units' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami prinsip desain organisasi, perbedaan Org Chart vs Accountability Chart, fungsi Job Description, dan pentingnya kejelasan akuntabilitas.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Structure Follows Strategy & Prinsip Kejelasan Fungsi',
            body: 'Kesalahan paling umum bisnis berkembang adalah menggambar bagan organisasi berdasarkan nama orang yang kebetulan ada di kantor, bukan berdasarkan fungsi yang dibutuhkan strategi. Prinsip klasik Alfred Chandler menegaskan bahwa "Structure Follows Strategy". Jika strategi perusahaan berfokus pada layanan purnajual premium, namun posisi Customer Success dan Quality Control ditempelkan secara samar di bawah bagian administrasi umum, strategi tersebut pasti gagal saat dieksekusi.',
            keyPoints: [
              'Org Chart tradisional menunjukkan garis laporan (siapa melapor ke siapa).',
              'Accountability Chart (EOS) berfokus pada 3–7 akuntabilitas hasil utama setiap kursi jabatan sebelum mengisi nama orangnya.',
            ],
          },
          {
            heading: '2. Span of Control, Job Description, dan Prinsip GWC',
            body: 'Setiap pemimpin memiliki batas rentang kendali efektif (Span of Control), umumnya 5 hingga 9 bawahan langsung untuk pekerjaan kompleks. Apabila satu manajer membawahi 22 staf secara langsung tanpa supervisor madya, kualitas pembinaan dan pengawasan mutu runtuh. Setiap jabatan harus memiliki Job Description berbasis hasil (bukan daftar aktivitas tak berujung) dan dievaluasi dengan filter GWC: Gets It (paham esensi peran), Wants It (bermotivasi tinggi), dan Capacity (punya kapasitas waktu, fisik, dan kompetensi).',
            keyPoints: [
              'Pisahkan otoritas penyusunan anggaran dengan otoritas eksekusi dan verifikasi pembayaran.',
              'Job Description modern wajib mencantumkan KPI utama jabatan dan batas kewenangan keputusan.',
            ],
          },
        ],
        competencyCheck: 'Mampu membedakan struktur fungsional vs divisional serta menyusun Job Description berbasis hasil dan Accountability Chart.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu membangun RACI Matrix lintas fungsi, melakukan pemetaan kesenjangan kompetensi (Competency Gap), dan merancang KPI serta insentif berbasis kinerja.',
        estimatedMinutes: 60,
        sections: [
          {
            heading: '1. Menghilangkan Area Abu-Abu dengan RACI & Delegation of Authority (DoA)',
            body: 'Pada proses lintas departemen (misalnya peluncuran produk baru atau penanganan komplain pelanggan besar), konflik muncul karena dua pihak saling lempar tanggung jawab atau justru saling tumpang tindih. RACI Matrix menyelesaikan hal ini dengan menetapkan tepat satu A (Accountable: pemilik keputusan akhir), siapa R (Responsible: pelaksana kerja), C (Consulted: dimintai masukan sebelum keputusan), dan I (Informed: diberi tahu setelah keputusan). RACI kemudian dikunci dengan matriks Delegation of Authority (DoA) bernominal rupiah untuk pengadaan, diskon, dan perekrutan.',
            keyPoints: [
              'Aturan emas RACI: Untuk setiap baris proses, HANYA BOLEH ADA SATU huruf "A".',
              'Terlalu banyak huruf "C" memperlambat proses pengambilan keputusan secara eksponensial.',
            ],
          },
          {
            heading: '2. Matriks Kompetensi & Penyelarasan KPI Individu',
            body: 'Kebutuhan kompetensi setiap posisi (Teknis, Manajerial, dan Perilaku/Budaya) diukur pada skala 1–5 dan dibandingkan dengan skor aktual pemegang jabatan. Kesenjangan >= 1.0 poin langsung memicu rencana pelatihan (IDP) di Learning Center. Selain itu, setiap individu harus memiliki 3–5 KPI terukur yang selaras ke atas menuju KPI Departemen dan Sasaran Strategis perusahaan.',
            keyPoints: [
              'Seimbangkan metrik hasil (Lagging: penjualan Rp) dengan metrik perilaku/proses (Leading: jumlah kunjungan pelanggan aktif).',
              'Pastikan sistem bonus tidak mendorong penjualan berisiko tinggi (misal memberi diskon berlebihan yang merusak margin).',
            ],
          },
        ],
        competencyCheck: 'Mampu menyusun RACI Matrix tanpa duplikasi A, DoA limit finansial, dan peta gap kompetensi SDM.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang desain organisasi Ambidextrous/Matriks, melakukan analisis Organizational Network & Talent Density (9-Box Grid), dan mengelola Succession Planning posisi kritis.',
        estimatedMinutes: 75,
        sections: [
          {
            heading: '1. Desain Struktur Kompleks & Mekanisme Integrasi Lintas Fungsi',
            body: 'Ketika perusahaan memiliki ragam produk sekaligus ragam wilayah pasar, struktur fungsional murni sering menciptakan silo (departemen saling menyalahkan). Organisasi matang mengadopsi struktur Divisional atau Matriks Terkendali, dilengkapi peran integrator (seperti Product Manager atau PMO) yang mengoordinasikan aliran nilai horizontal tanpa merusak akuntabilitas vertikal. Menurut Jay Galbraith (Star Model), struktur harus selaras sempurna dengan strategi, proses informasi, sistem penghargaan, dan praktik SDM.',
            keyPoints: [
              'Setiap pergantian strategi besar wajib diikuti tinjauan ulang terhadap 5 ujung Star Model Galbraith.',
              'Gunakan prinsip "Single-Threaded Owner" untuk inisiatif transformasi strategis.',
            ],
          },
          {
            heading: '2. 9-Box Talent Matrix & Succession Readiness',
            body: 'Ketahanan jangka panjang perusahaan diukur dari seberapa siap organisasi ketika pemimpin kunci mengundurkan diri atau promosi. Dengan menggabungkan sumbu Kinerja (Performance) dan Potensi (Potential) dalam 9-Box Grid, pimpinan mengidentifikasi kandidat High-Potential (HiPo), mempertahankan penggerak inti, dan menindaklanjuti low-performer secara adil. Setiap posisi kritis (Key Position) wajib memiliki minimal 1 suksesor kategori Ready Now dan 1 kategori Ready in 1–2 Years.',
            keyPoints: [
              'Ukur Bench Strength Ratio (persentase posisi kunci yang telah memiliki suksesor siap) setiap semester.',
              'Hitung Cost of Turnover penuh (biaya rekrutmen + onboarding + hilangnya produktivitas 3–6 bulan) sebagai dasar retensi talenta.',
            ],
          },
        ],
        competencyCheck: 'Mampu mengaudit ketimpangan Star Model organisasi dan menyusun peta suksesi 9-Box bagi posisi kunci.',
      },
    },
    academicTheories: [
      {
        name: 'Structure Follows Strategy',
        theorist: 'Alfred D. Chandler Jr.',
        yearOrEra: '1962',
        coreConcept: 'Perubahan strategi pertumbuhan (volume, geografi, diversifikasi) menuntut penyesuaian struktur organisasi agar tidak terjadi inefisiensi administratif.',
        businessRelevance: 'Mendorong pemimpin mendesain ulang bagan organisasi setiap kali membuka lini bisnis atau wilayah baru.',
      },
      {
        name: 'The Star Model of Organizational Design',
        theorist: 'Jay R. Galbraith',
        yearOrEra: '1977 / 2014',
        coreConcept: 'Efektivitas organisasi bergantung pada keselarasan lima pilar: Strategy, Structure, Processes, Rewards, dan People.',
        businessRelevance: 'Menjelaskan mengapa mengubah bagan jabatan saja selalu gagal bila sistem bonus dan alur proses tetap memakai cara lama.',
      },
      {
        name: 'The Five Configurations & Coordinating Mechanisms',
        theorist: 'Henry Mintzberg',
        yearOrEra: '1979',
        coreConcept: 'Organisasi berkoordinasi melalui 5 mekanisme (mutual adjustment, direct supervision, standardisasi proses, output, keahlian) sesuai kompleksitas lingkungannya.',
        businessRelevance: 'Membantu memilih kapan harus menstandardisasi SOP ketat dan kapan memberi otonomi tim proyek lincah.',
      },
    ],
    frameworks: [
      {
        name: 'Accountability Chart & GWC Assessment',
        purpose: 'Memastikan seluruh fungsi bisnis memiliki pemilik hasil tunggal dan ditempati oleh orang yang tepat di kursi yang tepat.',
        steps: [
          'Identifikasi kursi fungsi utama tanpa melihat nama orang (Integrasi, Ops, Sales/Mkt, Finance).',
          'Tuliskan maksimal 5 akuntabilitas hasil di tiap kursi.',
          'Tempatkan kandidat, lalu uji masing-masing dengan 3 pertanyaan GWC (Gets It, Wants It, Capacity).',
          'Jika satu orang menduduki 2 kursi dan gagal memenuhi Capacity di salah satunya, jadwalkan pemisahan peran.',
        ],
        whenToUse: 'Saat reorganisasi, penambahan manajer baru, atau terjadinya benturan tanggung jawab.',
        commonPitfall: 'Membuat jabatan khusus demi mengakomodasi karyawan lama yang tidak sesuai kebutuhan bisnis.',
      },
      {
        name: 'RACI & Delegation of Authority (DoA)',
        purpose: 'Menuntaskan ambiguitas pengambilan keputusan lintas departemen.',
        steps: [
          'Daftarkan proses atau keputusan kritis (mis. Approval Diskon Khusus, Pengadaan CapEx, Penanganan Audit).',
          'Petakan peran R, A, C, I ke setiap kepala fungsi; pastikan hanya ada tepat satu "A" per baris.',
          'Lampirkan batas nilai transaksi finansial pada tiap jenjang jabatan di sistem workflow.',
        ],
        whenToUse: 'Ketika proyek sering macet menunggu persetujuan atau terjadi duplikasi pekerjaan antar tim.',
        commonPitfall: 'Memberi huruf "A" kepada dua direktur sekaligus sehingga tidak ada yang merasa bertanggung jawab penuh.',
      },
    ],
    formulas: [
      {
        code: 'HR_TURNOVER_COST',
        name: 'Annual Turnover Rate & Total Replacement Cost',
        expressionDisplay: '((separations / avg_headcount) * 100)',
        evalExpression: '(separations / avg_headcount) * 100',
        resultUnit: '% Turnover / Tahun',
        interpretationGuide: 'Turnover total > 15% atau turnover karyawan kunci (High Performer) > 5% menandakan masalah serius pada kompensasi, kepemimpinan, atau beban kerja.',
        workedExample: '18 orang keluar dalam setahun dengan rata-rata jumlah karyawan 120 orang -> Turnover Rate = (18 / 120) * 100 = 15%. Jika biaya penggantian per orang = 6x gaji bulanan, kebocoran tersembunyi sangat besar.',
        variables: [
          { key: 'separations', label: 'Jumlah Karyawan Keluar per Tahun', unit: 'Orang', defaultValue: 18, min: 0, max: 500, step: 1 },
          { key: 'avg_headcount', label: 'Rata-rata Total Karyawan', unit: 'Orang', defaultValue: 120, min: 5, max: 2000, step: 5 },
        ],
      },
      {
        code: 'HR_REV_PER_EMP',
        name: 'Revenue per Employee & Span of Control Ratio',
        expressionDisplay: 'annual_revenue_m / total_employees',
        evalExpression: 'annual_revenue_m / total_employees',
        resultUnit: 'Rp Juta / Karyawan',
        interpretationGuide: 'Ukur tren dari tahun ke tahun dan bandingkan dengan benchmark industri untuk memantau apakah penambahan karyawan meningkatkan produktivitas atau justru menambah inefisiensi.',
        workedExample: 'Omzet Rp48.000 Juta (Rp48M) dibagi 120 karyawan = Rp400 Juta per karyawan/tahun.',
        variables: [
          { key: 'annual_revenue_m', label: 'Pendapatan Tahunan', unit: 'Rp Juta', defaultValue: 48000, min: 100, max: 1000000, step: 500 },
          { key: 'total_employees', label: 'Total Karyawan Aktif (FTE)', unit: 'Orang', defaultValue: 120, min: 1, max: 5000, step: 5 },
        ],
      },
    ],
    processDiagram: {
      title: 'Siklus Manajemen Organisasi & Talenta Berbasis Akuntabilitas',
      subtitle: 'Dari desain kursi fungsi hingga kesiapan suksesi posisi kritis.',
      nodes: [
        {
          id: 'p1',
          stepNo: '01',
          title: 'Accountability Chart & Job Desc',
          actor: 'CEO & HR Lead',
          inputs: 'Sasaran strategis tahunan & rantai nilai proses',
          outputs: 'Peta kursi jabatan, 5 akuntabilitas inti, dan batas span of control',
          controlPoint: 'Tidak ada kursi ganda dengan konflik kepentingan keuangan',
          ebosNav: 'domain-06',
        },
        {
          id: 'p2',
          stepNo: '02',
          title: 'Matriks RACI & Otoritas',
          actor: 'COO & Department Heads',
          inputs: 'Proses lintas fungsi (Pengadaan, Diskon, Rekrutmen, QA)',
          outputs: 'Matriks RACI terkunci (1 "A" per proses) + limit DoA',
          controlPoint: 'Semua workflow approval digital mengikuti tabel DoA resmi',
          ebosNav: 'domain-06',
        },
        {
          id: 'p3',
          stepNo: '03',
          title: 'Penilaian Kompetensi & KPI',
          actor: 'Direct Managers & HR',
          inputs: 'Standar kompetensi jabatan (1–5) & target KPI departemen',
          outputs: 'Skor Gap Kompetensi, IDP pelatihan, dan scorecard karyawan',
          controlPoint: 'Gap >= 1.0 wajib memiliki modul pelatihan berbatas waktu',
          ebosNav: 'domain-14',
        },
        {
          id: 'p4',
          stepNo: '04',
          title: '9-Box & Succession Plan',
          actor: 'Executive Leadership Committee',
          inputs: 'Historis KPI 4 kuartal & asesmen potensi kepemimpinan',
          outputs: 'Daftar suksesor Ready Now / 1-2 Years untuk posisi kritis',
          controlPoint: 'Bench Strength >= 80% untuk seluruh jabatan kepala divisi',
          ebosNav: 'domain-06',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'Haier Group (Transformasi Rendanheyi)',
      industry: 'Manufaktur Peralatan Rumah Tangga Global',
      context: 'Saat membengkak menjadi puluhan ribu karyawan, Haier mengalami birokrasi lambat dan jarak yang jauh antara insinyur produk dengan kebutuhan konsumen.',
      challenge: 'Menghancurkan silo birokrasi vertikal tanpa kehilangan skala rantai pasok global.',
      intervention: 'CEO Zhang Ruimin merombak struktur piramida kaku menjadi ribuan "micro-enterprises" otonom beranggotakan 10–15 orang yang bertanggung jawab penuh atas P&L unitnya dan terhubung langsung dengan umpan balik pelanggan.',
      measurableResult: 'Kecepatan peluncuran produk baru meningkat lebih dari 2x lipat dengan rasio efisiensi biaya administrasi jauh di bawah rata-rata pesaing manufaktur tradisional.',
    },
    fictionalCaseStudy: {
      companyName: 'CV Sinar Logam Abadi (Distributor Material Bangunan)',
      industry: 'Distribusi B2B Bahan Konstruksi',
      context: 'Memiliki 65 karyawan dengan 1 Manajer Operasional yang merangkap membawahi 24 supir, 12 staf gudang, dan 4 admin.',
      challenge: 'Span of control mencapai 40 bawahan langsung; terjadi keterlambatan pengiriman 18% dan sering saling menyalahkan antara Sales dan Gudang soal stok kosong.',
      intervention: 'Menggunakan Domain 06 EBOS, perusahaan membentuk 2 koordinator madya (Kepala Gudang & Koordinator Armada) sehingga span of control maksimal 1:8, menyusun matriks RACI untuk proses Order-to-Delivery (A tunggal pada Supply Chain Lead untuk ketersediaan stok), dan menetapkan KPI OTIF.',
      measurableResult: 'Tingkat keterlambatan turun dari 18% menjadi 4% dalam 90 hari dan turnover supir berkurang separuhnya.',
    },
    scalingMatrix: [
      {
        dimension: 'Bentuk Struktur',
        umkm: 'Struktur datar (Flat) berbasis 3–4 peran kunci; pemilik masih menjalankan beberapa kursi sekaligus.',
        menengah: 'Struktur Fungsional penuh (Sales, Ops, Finance, HR) dengan 1 lapis manajer madya.',
        enterprise: 'Divisional / Matriks Hybrid dengan PMO, Corporate Governance, dan Business Unit CEO.',
      },
      {
        dimension: 'Kejelasan RACI & DoA',
        umkm: 'Daftar pembagian tugas mingguan & batas kas harian yang jelas.',
        menengah: 'RACI Matrix formal pada 10 proses inti & approval berjenjang terotomasi.',
        enterprise: 'Enterprise Delegation of Authority terintegrasi penuh dengan sistem ERP dan audit kepatuhan.',
      },
      {
        dimension: 'Pengembangan & Suksesi',
        umkm: 'Cross-training antar staf agar operasional tidak lumpuh bila 1 orang cuti.',
        menengah: 'Matriks kompetensi teknis-manajerial & KPI individu triwulanan.',
        enterprise: 'Corporate Academy, program akselerasi HiPo 9-Box, dan rencana suksesi dewan eksekutif.',
      },
    ],
    templates: [
      {
        title: 'RACI Matrix & Accountability Role Charter',
        format: 'Matrix',
        description: 'Templat pemetaan proses lintas divisi dengan aturan tunggal Accountable dan definisi kursi jabatan.',
        templateContent: `=== RACI MATRIX PROSES LINTAS FUNGSI ===
Legenda: R = Responsible | A = Accountable (WAJIB 1 per baris) | C = Consulted | I = Informed

| Aktivitas / Keputusan       | CEO | Finance Lead | Ops Mgr | Sales Lead | QA |
|-----------------------------|-----|--------------|---------|------------|----|
| Persetujuan Diskon > 15%    |  I  |      C       |    I    |     A/R    | I  |
| Rilis PO Bahan Baku > 100jt |  A  |      C       |    R    |     I      | I  |
| Penerbitan & Revisi SOP     |  I  |      I       |    A    |     C      | R  |
| Penutupan Buku Bulanan      |  I  |     A/R      |    C    |     C      | I  |`,
      },
    ],
    exercise: {
      title: 'Audit RACI & Perbaikan Span of Control',
      scenario: 'Pada sebuah perusahaan manufaktur komponen bernilai Rp36 Miliar/tahun dengan 90 karyawan, terjadi kasus berulang: Sales menjanjikan pengiriman 5 hari kepada klien VIP tanpa mengecek antrean mesin di pabrik. Saat terlambat, Production Manager menyalahkan Procurement yang telat membeli bahan baku, sementara Procurement mengaku tidak pernah mendapat forecast dari Sales. Di sisi lain, Manajer Pabrik saat ini membawahi langsung 28 operator tanpa mandor.',
      tasks: [
        '1. Identifikasi pelanggaran prinsip organisasi (Span of Control & Accountability) pada kasus di atas.',
        '2. Buat baris RACI Matrix untuk 3 keputusan: (a) Komitmen Tanggal Kirim Klien, (b) Perencanaan Kebutuhan Bahan Baku, (c) Jadwal Produksi Harian.',
        '3. Hitung Revenue per Employee saat ini dan jelaskan langkah restrukturisasi organisasi yang diperlukan.',
      ],
      modelAnswer: '1. Pelanggaran: (a) Span of Control 1:28 jauh melebihi batas efektif 1:8–1:10 sehingga mutu & disiplin lantai pabrik lepas kontrol; (b) Tidak ada proses S&OP dengan pemilik akuntabilitas tunggal atas janji waktu kirim (Promise Date).\n2. RACI:\n   - Komitmen Tanggal Kirim: Sales (R), Ops/PPIC (A), Finance/Credit (C), CEO (I)\n   - Kebutuhan Bahan Baku (MRP): PPIC (A/R), Sales (C untuk forecast), Procurement (I/R eksekusi PO)\n   - Jadwal Produksi Harian: Production Mgr (A), Shift Supervisor/Mandor (R), QA (C).\n3. Revenue per Employee = Rp36.000 Juta / 90 = Rp400 Juta/orang/tahun. Langkah: angkat 3 Shift Leader/Mandor (span of control menjadi ~1:9) dan bentuk fungsi PPIC penghubung Sales–Produksi–Procurement.',
      aiTutorHint: 'Tanyakan ke AI Tutor cara merancang skema KPI bersama (Shared KPI) antara Sales dan PPIC agar akurasi forecast meningkat.',
    },
    quiz: [
      {
        id: 'q03-1',
        depth: 'Fundamental',
        question: 'Apa perbedaan utama antara Organizational Chart tradisional dengan Accountability Chart?',
        options: [
          'Accountability Chart tidak mencantumkan nama departemen',
          'Accountability Chart menetapkan peran dan 3–7 hasil utama setiap fungsi terlebih dahulu sebelum menempatkan nama orang',
          'Organizational Chart hanya digunakan untuk perusahaan terbuka',
          'Accountability Chart menghapus seluruh posisi manajer menengah',
        ],
        correctIndex: 1,
        explanation: 'Accountability Chart mencegah struktur organisasi disusun demi mengakomodasi orang tertentu, melainkan fokus pada fungsi dan akuntabilitas hasil yang dibutuhkan bisnis.',
      },
      {
        id: 'q03-2',
        depth: 'Intermediate',
        question: 'Dalam penyusunan RACI Matrix, aturan paling krusial untuk mencegah lempar tanggung jawab pada satu baris aktivitas adalah:',
        options: [
          'Setiap direktur wajib mendapatkan minimal huruf C',
          'Boleh tidak ada huruf R selama huruf I terisi lengkap',
          'Hanya boleh ada tepat satu huruf A (Accountable) pada setiap baris aktivitas',
          'Semua manajer harus menjadi A agar keputusannya kolektif',
        ],
        correctIndex: 2,
        explanation: 'Jika lebih dari satu pihak diberi peran A, maka tidak ada pemilik akuntabilitas akhir tunggal; jika nol A, keputusan menggantung.',
      },
      {
        id: 'q03-3',
        depth: 'Advanced',
        question: 'Sebuah perusahaan menuntut kolaborasi erat antar unit, tetapi tetap mempertahankan bonus tahunan yang 100% dihitung berdasarkan target individu unit masing-masing. Menurut Star Model Jay Galbraith, kegagalan kolaborasi terjadi karena ketidakselarasan antara:',
        options: [
          'Processes dan Rewards',
          'Legal Entity dan Shareholder Charter',
          'Lokasi Pabrik dan Vendor ERP',
          'Visi dan Standar Akuntansi Pajak',
        ],
        correctIndex: 0,
        explanation: 'Star Model menekankan keselarasan 5 pilar. Jika Process menuntut kolaborasi lintas unit sementara Reward memberi insentif silo, perilaku karyawan akan selalu mengikuti sistem Reward.',
      },
    ],
    rubricItems: [
      'Saya dapat merancang Accountability Chart tanpa membuat jabatan berbasis kedekatan personal.',
      'Saya mampu menyusun RACI Matrix yang bebas konflik dan mengatur batas Delegation of Authority.',
      'Saya dapat mengevaluasi kesenjangan kompetensi, turnover cost, serta rencana suksesi 9-Box.',
    ],
    references: [
      { category: 'Buku', citation: 'Galbraith, J. R. (2014). Designing Organizations: Strategy, Structure, and Process at the Business Unit and Enterprise Levels. Jossey-Bass.', focus: 'The Star Model dan desain organisasi matriks' },
      { category: 'Buku', citation: 'Wickman, G. (2011). Traction: Get a Grip on Your Business. BenBella Books.', focus: 'Accountability Chart dan sistem evaluasi GWC' },
      { category: 'Buku', citation: 'Chandler, A. D. (1962). Strategy and Structure: Chapters in the History of the Industrial Enterprise. MIT Press.', focus: 'Relasi historis antara strategi korporat dan struktur organisasi' },
      { category: 'Standar Profesional', citation: 'SHRM Competency Model & ISO 30414 (Human Capital Reporting).', focus: 'Standar pelaporan turnover, produktivitas SDM, dan kesiapan talenta' },
    ],
  },

  /* ==========================================================================
   * MODUL 04: Business Data, KPI & Performance Management
   * ==========================================================================*/
  {
    id: 'mod-04',
    number: '04',
    title: 'Business Data, KPI & Performance Management',
    subtitle: 'Merancang kamus KPI anti-vanity, membedakan Leading vs Lagging indicator, rumus arah pencapaian, dan sistem eskalasi otomatis berbasis data.',
    depthRange: 'Fundamental–Advanced',
    linkedEbosNavs: [
      { nav: 'domain-14', label: 'Domain 14 · KPI & Performance' },
      { nav: 'reports', label: 'Reports & Formula Engine' },
      { nav: 'domain-16', label: 'Domain 16 · Escalation to Issues' },
    ],
    tiers: {
      Fundamental: {
        level: 'Fundamental',
        objective: 'Memahami perbedaan antara metrik biasa, Key Performance Indicator (KPI), Vanity Metrics, serta konsep Leading vs Lagging Indicator.',
        estimatedMinutes: 45,
        sections: [
          {
            heading: '1. Mengapa "Apa yang Diukur akan Dikelola"',
            body: 'Banyak perusahaan dibanjiri ratusan angka laporan harian, namun tetap buta saat mengambil keputusan karena tidak mampu membedakan metrik operasional biasa dengan Key Performance Indicator (KPI). Metrik hanyalah hitungan aktivitas (jumlah rapat, jumlah klik media sosial), sedangkan KPI adalah ukuran kuantitatif yang langsung menunjukkan kesehatan pencapaian sasaran strategis. "Vanity Metrics" seperti jumlah followers atau total pageview tanpa korelasi ke prospek dan konversi memberikan ilusi kesuksesan palsu.',
            keyPoints: [
              'Leading Indicator bersifat prediktif dan dapat dipengaruhi tim sekarang (mis. tingkat kontak prospek terverifikasi, kepatuhan pemeliharaan mesin preventif).',
              'Lagging Indicator bersifat historis untuk mengukur hasil akhir (mis. laba bersih kuartal lalu, tingkat cacat produk tahunan).',
            ],
          },
          {
            heading: '2. Anatomi Kamus KPI (KPI Dictionary)',
            body: 'Sebuah KPI tidak layak dimasukkan ke dashboard eksekutif bila definisi rumusnya bisa ditafsirkan ganda antar departemen. Setiap KPI wajib memiliki Kamus KPI formal yang memuat: Kode Unik, Nama, Pemilik Akuntabilitas Tunggal, Formula Matematis Baku, Sumber Data Tunggal (Single Source of Truth), Frekuensi Pengukuran, dan Ambang Batas (Threshold) Hijau/Kuning/Merah.',
            keyPoints: [
              'Hindari metrik tanpa pemilik: setiap KPI wajib menunjuk 1 nama/jabatan bertanggung jawab.',
              'Pastikan satuan (%, Rp, Hari, Rasio) dan periode pembanding tertulis eksplisit.',
            ],
          },
        ],
        competencyCheck: 'Mampu mengidentifikasi Vanity Metrics dan mengubahnya menjadi pasangan Leading-Lagging KPI yang memiliki definisi rumus jelas.',
      },
      Intermediate: {
        level: 'Intermediate',
        objective: 'Mampu mengonfigurasi 5 tipe arah evaluasi KPI (Higher, Lower, Within-Range, Binary, Qualitative), menghitung skor komposit scorecard, dan menghindari Hukum Goodhart.',
        estimatedMinutes: 65,
        sections: [
          {
            heading: '1. Logika Evaluasi Arah KPI (Directional Scoring Logic)',
            body: 'Kesalahan umum dalam sistem penilaian kinerja adalah memakai satu rumus `Aktual / Target * 100%` untuk semua KPI. Pada KPI biaya atau tingkat cacat (`lower_is_better`), aktual yang lebih tinggi justru buruk! Jika target defect rate 2,0% dan aktual membengkak menjadi 3,0%, capaian bukan 150%, melainkan meleset jauh di zona merah. Begitu pula untuk metrik stok gudang atau utilisasi mesin (`within_range`): terlalu rendah menyebabkan stockout, sementara terlalu tinggi menyebabkan cash macet atau mesin overheat.',
            keyPoints: [
              'Higher is Better (mis. Net Margin, OTIF): Capaian = Actual / Target.',
              'Lower is Better (mis. Defect Rate, DSO, Churn): Capaian berbanding terbalik terhadap deviasi di atas target.',
              'Within Range (mis. Inventory Days 25–40 hari): Optimal 100% di dalam koridor aman, menurun bila menembus batas bawah atau atas.',
            ],
          },
          {
            heading: '2. Goodhart’s Law & Penyeimbang KPI (Counter-Metrics)',
            body: 'Ekonom Charles Goodhart memperingatkan: "Ketika sebuah ukuran menjadi target, ia berhenti menjadi ukuran yang baik." Jika tim penjualan hanya dikejar target Omzet Bruto tanpa penyeimbang, mereka akan obral diskon dan menjual ke klien berisiko gagal bayar. Solusinya adalah memasangkan setiap KPI utama dengan Counter-Metric: Omzet dipasangkan dengan Gross Margin % & DSO (kecepatan tagih); Kecepatan produksi dipasangkan dengan First Pass Yield (lolos QC tanpa rework).',
            keyPoints: [
              'Selalu pasangkan KPI Kuantitas/Kecepatan dengan KPI Kualitas/Biaya.',
              'Bentuk Weighted Scorecard per departemen dengan total bobot tepat 100%.',
            ],
          },
        ],
        competencyCheck: 'Mampu menghitung skor capaian KPI multi-arah serta merancang Balanced Scorecard berbobot yang tahan manipulasi.',
      },
      Advanced: {
        level: 'Advanced',
        objective: 'Mampu merancang Data Governance, Single Source of Truth, Formula Dependency Graph, serta mekanisme eskalasi otomatis dari deviasi KPI menjadi Issue & RCA.',
        estimatedMinutes: 80,
        sections: [
          {
            heading: '1. Tata Kelola Data, Lineages, & Formula Versioning',
            body: 'Di tingkat enterprise, konflik paling merusak dalam rapat direksi adalah ketika Finance membawa angka margin 14% sementara Commercial membawa angka margin 19% karena definisi HPP atau potongan retur berbeda. Oleh karena itu, seluruh KPI strategis harus ditarik dari Centralized Formula Engine ber-versi (v1.0, v1.1) dengan Graph Ketergantungan yang bebas sirkularitas serta Data Lineage jelas—dari jurnal buku besar atau log produksi hingga tampilan dashboard.',
            keyPoints: [
              'Terapkan aturan "Zero Manual Spreadsheet Override" untuk KPI resmi perusahaan.',
              'Dokumentasikan perubahan rumus dengan tanggal berlaku efektif agar perbandingan historis tetap adil.',
            ],
          },
          {
            heading: '2. Closed-Loop Performance Management (KPI -> Issue -> CAPA -> Impact)',
            body: 'Dashboard KPI yang hanya ditatap setiap akhir bulan tanpa tindakan korektif hanyalah pajangan mahal. Sistem Performance Management tingkat lanjut menghubungkan ambang kritis KPI secara otomatis dengan Issue Management: begitu metrik melewati batas kritis (mis. Scrap Rate > 2.9% selama 2 minggu), sistem membuat tiket Issue resmi, menugaskan pemilik analisis akar masalah (5 Whys / Fishbone), melacak penyelesaian CAPA, dan memverifikasi apakah angka KPI kembali pulih.',
            keyPoints: [
              'Gunakan Statistical Process Control (garis kendali atas/bawah) agar manajemen tidak bereaksi berlebihan terhadap fluktuasi acak harian.',
              'Ukur Effective Rate dari setiap tindakan korektif terhadap perbaikan tren KPI 60 hari berikutnya.',
            ],
          },
        ],
        competencyCheck: 'Mampu mendesain arsitektur tata kelola kamus formula, garis ketergantungan data, dan alur eskalasi otomatis deviasi KPI.',
      },
    },
    academicTheories: [
      {
        name: 'Balanced Scorecard & Strategy Execution System',
        theorist: 'Robert S. Kaplan & David P. Norton',
        yearOrEra: '1992 / 1996',
        coreConcept: 'Kinerja jangka panjang tidak boleh hanya diukur lewat indikator finansial historis, tetapi diseimbangkan antara perspektif Finansial, Pelanggan, Proses Internal, serta Pembelajaran & Pertumbuhan.',
        businessRelevance: 'Mencegah manajer memangkas biaya pemeliharaan dan pelatihan demi mengejar laba semu jangka pendek.',
      },
      {
        name: 'Goodhart’s Law & Dysfunctional Measurement',
        theorist: 'Charles Goodhart',
        yearOrEra: '1975',
        coreConcept: 'Setiap keteraturan statistik akan runtuh begitu dijadikan alat kontrol insentif tunggal tanpa mekanisme penyeimbang.',
        businessRelevance: 'Menjadi alasan utama perlunya pairing KPI (misal Volume vs Margin, Kecepatan vs Kualitas).',
      },
      {
        name: 'OKR (Objectives and Key Results)',
        theorist: 'Andy Grove & John Doerr',
        yearOrEra: '1983 / 2018',
        coreConcept: 'Memisahkan antara kesehatan operasional rutin (KPI) dan sasaran perubahan ambisius jangka pendek (Objectives) dengan 3–5 hasil kunci terukur (Key Results).',
        businessRelevance: 'Memfokuskan energi eksekusi triwulanan pada terobosan prioritas tanpa melupakan standar operasi.',
      },
    ],
    frameworks: [
      {
        name: 'KPI Design & Counter-Metric Tree',
        purpose: 'Menurunkan sasaran strategis menjadi pohon metrik operasional yang seimbang dari level CEO hingga staf.',
        steps: [
          'Tentukan Driver Tree finansial (mis. Laba = Pendapatan - Biaya; Pendapatan = Jumlah Pelanggan x Frekuensi x Nilai Order).',
          'Pilih maksimal 3–5 KPI utama per jabatan dengan campuran Leading (40%) dan Lagging (60%).',
          'Tambahkan minimal 1 Counter-Metric per KPI komersial/produksi untuk mencegah gaming target.',
          'Dokumentasikan kamus formula, arah evaluasi, sumber data, dan ambang kuning/merah.',
        ],
        whenToUse: 'Saat membangun dashboard kinerja baru atau meninjau efektivitas bonus tahunan.',
        commonPitfall: 'Membuat 40 KPI per manajer sehingga kehilangan fokus prioritas.',
      },
    ],
    formulas: [
      {
        code: 'KPI_LOWER_SCORE',
        name: 'Skor Pencapaian KPI Lower-is-Better (mis. Defect Rate / DSO)',
        expressionDisplay: 'max(0, min(120, (target / actual) * 100))',
        evalExpression: 'Math.max(0, Math.min(120, (target / actual) * 100))',
        resultUnit: '% Capaian Terkalibrasi',
        interpretationGuide: 'Pada metrik lower-is-better, skor mencapai 100% saat Actual <= Target (batas kap 120%). Jika Actual melampaui Target, persentase pencapaian otomatis turun secara proporsional.',
        workedExample: 'Target Defect Rate = 2.0%, namun Aktual bulan ini = 3.1%. Skor = (2.0 / 3.1) * 100 = 64.5% (Zona Kritis -> Memicu eskalasi Issue & RCA).',
        variables: [
          { key: 'target', label: 'Target Maksimal (mis. Defect %)', unit: 'Unit', defaultValue: 2.0, min: 0.5, max: 50, step: 0.1 },
          { key: 'actual', label: 'Realisasi Aktual', unit: 'Unit', defaultValue: 3.1, min: 0.5, max: 50, step: 0.1 },
        ],
      },
      {
        code: 'KPI_WEIGHTED_SCORECARD',
        name: 'Skor Komposit Balanced Scorecard Departemen',
        expressionDisplay: '(fin_score * 0.40) + (cust_score * 0.25) + (proc_score * 0.20) + (ppl_score * 0.15)',
        evalExpression: 'fin_score * 0.40 + cust_score * 0.25 + proc_score * 0.20 + ppl_score * 0.15',
        resultUnit: 'Poin Scorecard (%)',
        interpretationGuide: '>= 95%: Exceeds Expectations | 80%–94.9%: On Track | 65%–79.9%: Needs Attention | < 65%: Critical Turnaround Required.',
        workedExample: 'Finansial 88%, Pelanggan 92%, Proses Internal 74%, People 85% -> (88*0.4)+(92*0.25)+(74*0.2)+(85*0.15) = 35.2 + 23.0 + 14.8 + 12.75 = 85.75%.',
        variables: [
          { key: 'fin_score', label: 'Skor Perspektif Finansial (40%)', unit: '%', defaultValue: 88, min: 0, max: 120, step: 1 },
          { key: 'cust_score', label: 'Skor Perspektif Pelanggan (25%)', unit: '%', defaultValue: 92, min: 0, max: 120, step: 1 },
          { key: 'proc_score', label: 'Skor Proses Internal (20%)', unit: '%', defaultValue: 74, min: 0, max: 120, step: 1 },
          { key: 'ppl_score', label: 'Skor Learning & People (15%)', unit: '%', defaultValue: 85, min: 0, max: 120, step: 1 },
        ],
      },
    ],
    processDiagram: {
      title: 'Arsitektur Closed-Loop KPI & Data Governance Engine',
      subtitle: 'Bagaimana data transaksi diubah menjadi sinyal manajemen yang memicu tindakan perbaikan terverifikasi.',
      nodes: [
        {
          id: 'k1',
          stepNo: '01',
          title: 'Single Source Data Capture',
          actor: 'Sistem Transaksi (GL / CRM / Ops)',
          inputs: 'Jurnal terposting, log produksi, tiket layanan pelanggan',
          outputs: 'Dataset terstruktur bebas duplikasi dan berstempel periode',
          controlPoint: 'Angka laporan dilarang berasal dari input manual yang menimpa transaksi',
          ebosNav: 'domain-08',
        },
        {
          id: 'k2',
          stepNo: '02',
          title: 'Centralized Formula Evaluation',
          actor: 'EBOS Formula Engine',
          inputs: 'Variabel tervalidasi + versi rumus aktif (v1.x)',
          outputs: 'Nilai KPI terhitung & jejak histori (Calculation Run)',
          controlPoint: 'Pemeriksaan otomatis anti-pembagian nol dan anti-circular dependency',
          ebosNav: 'reports',
        },
        {
          id: 'k3',
          stepNo: '03',
          title: 'Directional Threshold Check',
          actor: 'Performance Engine',
          inputs: 'Nilai Aktual vs Target & Arah (Higher / Lower / Range)',
          outputs: 'Status On Track / Warning / Critical (%) per KPI',
          controlPoint: 'Status kritis ditandai jelas dengan ikon dan label eksplisit',
          ebosNav: 'domain-14',
        },
        {
          id: 'k4',
          stepNo: '04',
          title: 'Automated Escalation & RCA',
          actor: 'KPI Owner & Issue Manager',
          inputs: 'KPI status Critical atau deviasi beruntun 2 periode',
          outputs: 'Tiket Issue formal, Root Cause Analysis, dan CAPA terukur',
          controlPoint: 'Issue tidak boleh ditutup sebelum tren KPI membaik pada periode berikutnya',
          ebosNav: 'domain-16',
        },
      ],
    },
    realCaseStudy: {
      companyName: 'UPS (United Parcel Service) — ORION & Balanced Performance Metrics',
      industry: 'Logistik & Pengiriman Paket Global',
      context: 'Mengelola ratusan ribu pengemudi dan jutaan paket setiap hari menuntut akurasi data operasional luar biasa.',
      challenge: 'Pengukuran awal yang terlalu fokus pada kecepatan mengemudi justru meningkatkan risiko kecelakaan dan pemborosan bahan bakar.',
      intervention: 'UPS memadukan sensor telematika kendaraan dengan sistem KPI berimbang antara ketepatan waktu (Lagging), kepatuhan rute optimasi belok kanan/efisiensi idle (Leading), dan rasio keselamatan kerja.',
      measurableResult: 'Penghematan puluhan juta galon bahan bakar per tahun serta pengurangan jarak tempuh ratusan juta mil tanpa menurunkan ketepatan waktu antar.',
    },
    fictionalCaseStudy: {
      companyName: 'PT Nusantara Karya Mandiri (Lini Produksi Panel & Baja)',
      industry: 'Manufaktur & Fabrikasi',
      context: 'Manajer Produksi dinilai 100% dari total tonase barang keluar pabrik per bulan.',
      challenge: 'Untuk mengejar tonase akhir bulan, tim mengabaikan kalibrasi mesin potong. Akibatnya, produk lolos ke proyek dengan tingkat cacat (Scrap Rate) melonjak menjadi 3.1% (di atas batas kritis 2.9%) dan menyebabkan komplain pemasangan.',
      intervention: 'Melalui Domain 14 EBOS, manajemen menambahkan Counter-Metric `KPI-OPS-02` (Scrap Rate, arah `lower_is_better`, bobot 30% di scorecard manajer) yang terhubung ke tombol eskalasi otomatis ke Domain 16 Issue Register.',
      measurableResult: 'Begitu scrap rate terdeteksi kritis di sistem, tiket RCA segera dibuka untuk kalibrasi ulang mesin dan scrap turun kembali di bawah 2.0% dalam 6 minggu.',
    },
    scalingMatrix: [
      {
        dimension: 'Jumlah & Fokus KPI',
        umkm: '5–8 KPI inti bisnis harian (Kas masuk, Margin kotor, Penjualan harian, Stok kritis, Retur).',
        menengah: '15–25 KPI berjenjang lintas departemen dengan scorecard bobot triwulanan.',
        enterprise: 'Pohon KPI konsolidasi multi-entitas, OLAP/BI cube, dan drill-down hingga tingkat transaksi.',
      },
      {
        dimension: 'Infrastruktur Data',
        umkm: 'POS/Kasir terhubung ke pembukuan dasar tanpa pencatatan ganda.',
        menengah: 'Integrasi database terpusat (EBOS) dengan formula engine standar & rekonsiliasi mingguan.',
        enterprise: 'Data Warehouse / Lakehouse, Master Data Management (MDM), dan deteksi anomali statistik.',
      },
      {
        dimension: 'Ritme Tinjauan',
        umkm: 'Evaluasi angka kas & penjualan setiap akhir minggu selama 30 menit.',
        menengah: 'Weekly L10 Operations Review & Monthly Financial-KPI Board Review.',
        enterprise: 'Real-time executive cockpit dengan Quarterly Business Review (QBR) berbasis audit data.',
      },
    ],
    templates: [
      {
        title: 'KPI Dictionary & Counter-Metric Specification',
        format: 'Checklist',
        description: 'Format standar pendaftaran setiap KPI resmi agar bebas dari bias dan manipulasi definisi.',
        templateContent: `=== KPI DICTIONARY SPECIFICATION ===
Kode KPI           : [KPI-XXX-01]
Nama KPI           : [Nama Jelas]
Departemen & Owner : [Departemen] — [1 Nama Penanggung Jawab]
Sasaran Strategis  : [Link ke SO-XX]
Tipe Indikator     : [Leading / Lagging]
Arah Evaluasi      : [higher_is_better / lower_is_better / within_range]
Formula Baku       : [Tuliskan rumus variabel eksplisit]
Single Source Data : [Modul / Tabel Asal]
Counter-Metric     : [KPI Penyeimbang agar tidak terjadi gaming target]
Ambang Batas       : Hijau [>= __] | Kuning [__ s.d __] | Merah Kritis [< __]`,
      },
    ],
    exercise: {
      title: 'Redesain Scorecard Anti-Goodhart & Kalkulasi Arah Terbalik',
      scenario: 'Tim Customer Support pada sebuah perusahaan distribusi mendapat bonus penuh apabila berhasil mempertahankan "Average Handling Time (AHT)" di bawah 3 menit per telepon. Setelah 3 bulan diberlakukan, AHT turun menjadi 2,1 menit (capaian tampak luar biasa), namun tingkat pelanggan yang menelepon ulang untuk masalah yang sama (Repeat Call) melonjak dari 8% menjadi 31% dan NPS anjlok.',
      tasks: [
        '1. Jelaskan fenomena manipulasi metrik (Goodhart’s Law) yang terjadi di tim Support.',
        '2. Hitung skor pencapaian untuk metrik `lower_is_better` jika Target Repeat Call maksimal adalah 10% dan Aktual saat ini 31%.',
        '3. Rancang ulang paket 3 KPI berimbang (beserta bobot total 100%) yang memulihkan kualitas solusi pelanggan.',
      ],
      modelAnswer: '1. Agen menutup telepon secepat mungkin atau memindahkan pelanggan sebelum masalah tuntas agar AHT < 3 menit, mengorbankan penyelesaian nyata.\n2. Skor capaian Lower-is-Better = (Target / Actual) * 100 = (10 / 31) * 100 = 32.3% (Zona Kritis).\n3. Paket 3 KPI Berimbang: (a) First Contact Resolution / FCR [higher_is_better, bobot 45%, target >= 82%]; (b) Post-Call CSAT Pelanggan [higher_is_better, bobot 35%, target >= 4.5/5]; (c) Average Handling Time / AHT [within_range 3–6 menit, bobot 20%] sebagai batas efisiensi tanpa memicu terburu-buru.',
      aiTutorHint: 'Minta AI Tutor menguji skenario simulasi lain seperti KPI tim Gudang atau tim Rekrutmen.',
    },
    quiz: [
      {
        id: 'q04-1',
        depth: 'Fundamental',
        question: 'Manakah yang merupakan contoh Leading Indicator untuk sasaran menurunkan biaya perbaikan garansi mesin?',
        options: [
          'Total pengeluaran klaim garansi kuartal lalu',
          'Persentase kepatuhan jadwal preventive maintenance tepat waktu bulan ini',
          'Laba bersih tahunan perusahaan',
          'Jumlah total mesin yang terjual sejak perusahaan berdiri',
        ],
        correctIndex: 1,
        explanation: 'Kepatuhan preventive maintenance terjadi lebih awal dan secara langsung memengaruhi apakah kerusakan garansi akan muncul di masa depan (Leading Indicator).',
      },
      {
        id: 'q04-2',
        depth: 'Intermediate',
        question: 'Sebuah KPI "Biaya Logistik per Unit" memakai logika lower_is_better dengan Target Rp15.000 dan Aktual Rp20.000. Bagaimanakah interpretasi kinerjanya?',
        options: [
          'Capaian 133% (Melampaui Target)',
          'Capaian 100% (On Track)',
          'Capaian 75% (Underperforming / Melampaui batas biaya)',
          'Data tidak valid karena biaya tidak boleh diukur per unit',
        ],
        correctIndex: 2,
        explanation: 'Karena arahnya lower_is_better, biaya aktual Rp20.000 lebih boros dari Rp15.000. Rasio terbalik (15.000 / 20.000) * 100 = 75%.',
      },
      {
        id: 'q04-3',
        depth: 'Advanced',
        question: 'Apa syarat utama agar sistem eskalasi otomatis dari deviasi KPI ke Issue Management bekerja secara objektif tanpa bias rapat?',
        options: [
          'Setiap manajer berhak mengetik manual nilai KPI di Excel sebelum rapat dimulai',
          'Rumus KPI terkunci di Formula Engine berbasis sumber data tunggal dengan aturan threshold dan eskalasi otomatis',
          'Semua indikator diubah menjadi penilaian kualitatif subjektif',
          'Target diturunkan setiap kali realisasi tidak tercapai',
        ],
        correctIndex: 1,
        explanation: 'Formula terpusat dengan single source of truth dan aturan threshold deterministik memastikan sinyal penyimpangan terdeteksi objektif dan konsisten.',
      },
    ],
    rubricItems: [
      'Saya mampu membedakan Vanity Metrics, Leading Indicator, dan Lagging Indicator.',
      'Saya dapat menghitung pencapaian KPI untuk tipe higher, lower, dan within-range secara akurat.',
      'Saya dapat merancang sistem KPI dengan counter-metrics dan mekanisme eskalasi masalah.',
    ],
    references: [
      { category: 'Buku', citation: 'Parmenter, D. (2019). Key Performance Indicators: Developing, Implementing, and Using Winning KPIs (4th ed.). Wiley.', focus: 'Metodologi penyusunan KPI dan pencegahan KPI disfungsional' },
      { category: 'Buku', citation: 'Kaplan, R. S., & Norton, D. P. (1996). The Balanced Scorecard: Translating Strategy into Action. Harvard Business School Press.', focus: 'Penyeimbangan metrik finansial dan non-finansial' },
      { category: 'Jurnal Akademik', citation: 'Strathern, M. (1997). Improving Ratings: Audit in the British University System. European Review, 5(3), 305-321.', focus: 'Popularisasi Goodhart’s Law dalam manajemen kinerja' },
      { category: 'Standar Profesional', citation: 'ISO 22400 (Automation Systems and Integration — Key Performance Indicators for Manufacturing Operations Management).', focus: 'Standarisasi formula KPI manufaktur' },
    ],
  },
];
