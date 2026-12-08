import React, { useEffect, useRef, useState } from 'react';
import { Download, Layers } from 'lucide-react';
import { btnSecondaryCls } from '../ui/Primitives';
import { exportSvgElement } from './WorkflowDiagramRenderer';

export type FrameworkBlueprintId =
  | 'vrio-greiner'
  | 'bmc-canvas'
  | 'five-forces-errc'
  | 'star-raci-9box'
  | 'bsc-strategy-map'
  | 'fishbone-pdca'
  | 'vsm-toc-sipoc'
  | 'evm-4dx-scurve'
  | 'finance-ccc-dupont'
  | 'revops-bowtie-nps'
  | 'risk-5x5-3lines'
  | 'tech-rag-guardrail'
  | 'ansoff-3horizons'
  | 'cmmi-radar';

export interface FrameworkBlueprintMeta {
  id: FrameworkBlueprintId;
  moduleRef: string;
  title: string;
  subtitle: string;
  frameworkNames: string[];
  legendNote: string;
}

export const ALL_FRAMEWORK_BLUEPRINTS: FrameworkBlueprintMeta[] = [
  {
    id: 'vrio-greiner',
    moduleRef: 'Modul 01',
    title: 'VRIO Decision Tree & Siklus Krisis Pertumbuhan Greiner',
    subtitle: 'Uji keunggulan kompetitif berkelanjutan (V-R-I-O) & antisipasi krisis evolusi organisasi.',
    frameworkNames: ['VRIO Capability Audit', 'Greiner Growth Lifecycle', 'Dynamic Capabilities'],
    legendNote: 'Klik cabang VRIO atau fase Greiner untuk melihat rekomendasi tindakan manajerial.',
  },
  {
    id: 'bmc-canvas',
    moduleRef: 'Modul 02',
    title: 'Business Model Canvas (9 Blok Osterwalder)',
    subtitle: 'Arsitektur lengkap penciptaan nilai (Sisi Kiri Efisiensi) dan penangkapan nilai (Sisi Kanan Pasar).',
    frameworkNames: ['Business Model Canvas (BMC)', 'Value Proposition Design', 'Unit Economics Validator'],
    legendNote: 'Klik salah satu dari 9 blok BMC untuk membaca kriteria validasi dan risiko umum blok tersebut.',
  },
  {
    id: 'five-forces-errc',
    moduleRef: 'Modul 02',
    title: 'Porter’s Five Forces & Blue Ocean ERRC Grid',
    subtitle: 'Analisis 5 kekuatan profitabilitas industri sekaligus kurva inovasi nilai Eliminate-Reduce-Raise-Create.',
    frameworkNames: ['Porter’s Five Forces', 'PESTEL & TOWS Matrix', 'Blue Ocean ERRC'],
    legendNote: 'Kombinasikan skor ancaman kekuatan industri dengan tuas pengurangan biaya dan penciptaan nilai baru.',
  },
  {
    id: 'star-raci-9box',
    moduleRef: 'Modul 03',
    title: 'Galbraith Star Model, Matriks RACI & 9-Box Talent Succession',
    subtitle: 'Menyelaraskan strategi-struktur-imbalan, mengunci pemilik "A" tunggal, dan memetakan kesiapan suksesi.',
    frameworkNames: ['Galbraith Star Model', 'Accountability Chart & GWC', 'RACI & 9-Box Talent Matrix'],
    legendNote: 'Setiap proses lintas divisi wajib memiliki tepat satu "A" (Accountable) dan posisi kritis wajib memiliki suksesor.',
  },
  {
    id: 'bsc-strategy-map',
    moduleRef: 'Modul 04',
    title: 'Balanced Scorecard Strategy Map & Directional KPI Tree',
    subtitle: 'Kaskade sebab-akibat 4 perspektif (Learning -> Internal Process -> Customer -> Financial) & pairing counter-metrics.',
    frameworkNames: ['Balanced Scorecard (BSC)', 'OKR & KPI Tree', 'Goodhart Counter-Metrics'],
    legendNote: 'Indikator Leading di lapisan bawah mendorong tercapainya indikator Lagging finansial di puncak.',
  },
  {
    id: 'fishbone-pdca',
    moduleRef: 'Modul 05',
    title: 'Diagram Ishikawa Fishbone 6M, 5 Whys & Siklus PDCA/DMAIC',
    subtitle: 'Menelusuri akar penyebab sistemik lintas 6 faktor (Man, Machine, Material, Method, Measurement, Environment).',
    frameworkNames: ['Fishbone 6M & 5 Whys', 'A3 Problem Solving & CAPA', 'PDCA & Six Sigma DMAIC'],
    legendNote: 'Jangan berhenti pada gejala; verifikasi setiap akar masalah dengan fakta Genba sebelum menutup CAPA.',
  },
  {
    id: 'vsm-toc-sipoc',
    moduleRef: 'Modul 06',
    title: 'Value Stream Mapping (VSM), SIPOC & Theory of Constraints',
    subtitle: 'Memvisualisasikan rasio waktu bernilai tambah (PCE) vs waktu tunggu serta manajemen stasiun Bottleneck.',
    frameworkNames: ['Value Stream Mapping (VSM)', 'APQC PCF & BPMN', 'Theory of Constraints (TOC)'],
    legendNote: 'Fokuskan perbaikan kapasitas hanya pada stasiun Bottleneck; menumpuk WIP sebelum bottleneck memperburuk lead time.',
  },
  {
    id: 'evm-4dx-scurve',
    moduleRef: 'Modul 07',
    title: 'Earned Value Management (EVM S-Curve) & Ritme 4DX Weekly L10',
    subtitle: 'Membandingkan kurva PV, EV, dan AC untuk menghitung SPI, CPI, proyeksi akhir EAC, serta irama IDS mingguan.',
    frameworkNames: ['Earned Value (EVM)', '4 Disciplines of Execution (4DX)', 'ADKAR Change Model'],
    legendNote: 'Selisih vertikal antara EV dan PV menunjukkan varians jadwal; selisih EV dan AC menunjukkan varians biaya.',
  },
  {
    id: 'finance-ccc-dupont',
    moduleRef: 'Modul 08',
    title: 'Cash Conversion Cycle (CCC) Timeline & DuPont ROE Tree',
    subtitle: 'Alur hari pengikatan kas modal kerja (DIO + DSO - DPO) serta dekomposisi ROE menjadi 3 tuas operasional.',
    frameworkNames: ['Cash Conversion Cycle (CCC)', 'DuPont ROE & 3-Statement', 'Cost Variance & BEP'],
    legendNote: 'Menekan DIO dan DSO sambil menjaga DPO sehat membebaskan kas tunai langsung tanpa menambah utang.',
  },
  {
    id: 'revops-bowtie-nps',
    moduleRef: 'Modul 09',
    title: 'RevOps Bowtie Funnel (Attract -> Convert -> NRR) & NPS Loop',
    subtitle: 'Mengintegrasikan Marketing MQL, Sales SQL/Velocity, hingga Onboarding, Retensi & Net Revenue Retention > 100%.',
    frameworkNames: ['Revenue Operations (RevOps)', 'MEDDPICC Qualification', 'Closed-Loop NPS'],
    legendNote: 'Pertumbuhan efisien terjadi ketika ekspansi akun lama (sisi kanan bowtie) melampaui kebocoran churn.',
  },
  {
    id: 'risk-5x5-3lines',
    moduleRef: 'Modul 10',
    title: 'Matriks Risiko 5x5 (Inherent -> Residual) & Three Lines of Defense',
    subtitle: 'Peta panas Likelihood x Impact sebelum dan sesudah kontrol internal beserta pembagian tanggung jawab 3 lini.',
    frameworkNames: ['ISO 31000 & Risk 5x5', 'COSO Internal Control', 'Three Lines of Defense & SoD'],
    legendNote: 'Kontrol yang efektif menggeser koordinat risiko dari zona merah kanan atas (Inherent) ke zona terkendali (Residual).',
  },
  {
    id: 'tech-rag-guardrail',
    moduleRef: 'Modul 11',
    title: 'Arsitektur SSOT, Formula Deterministik & RAG AI Guardrails',
    subtitle: 'Pemisahan tegas antara mesin kalkulasi deterministik dengan server-side RAG AI Assistant berpagar Human-in-the-Loop.',
    frameworkNames: ['Single Source of Truth (SSOT)', 'RAG AI Architecture', 'NIST AI Guardrails'],
    legendNote: 'Kunci API dan retrieval dokumen hanya berjalan di server-side; AI dilarang melakukan approval finansial otonom.',
  },
  {
    id: 'ansoff-3horizons',
    moduleRef: 'Modul 12',
    title: 'Ansoff Growth Matrix, McKinsey Three Horizons & Stage-Gate',
    subtitle: 'Keseimbangan portofolio inti vs inovasi (70-20-10), pemetaan risiko pasar-produk, dan gerbang uji kelayakan SGR.',
    frameworkNames: ['Ansoff Growth Matrix', 'Three Horizons (70-20-10)', 'Stage-Gate & SGR'],
    legendNote: 'Pastikan bisnis inti H1 lulus Expansion Readiness Check sebelum mengucurkan modal ekspansi H2/H3.',
  },
  {
    id: 'cmmi-radar',
    moduleRef: 'Modul 13',
    title: 'CMMI 5-Level Business Maturity & EFQM RADAR Audit Loop',
    subtitle: 'Tangga evolusi organisasi dari Ad-hoc (Level 1) menuju Optimizing (Level 5) dan audit 4C berbasis bukti.',
    frameworkNames: ['CMMI Maturity 1-5', 'EFQM RADAR & Baldrige', 'ISO 19011 4C Audit'],
    legendNote: 'Kesenjangan paling umum adalah desain Approach tinggi namun Deployment lapangan masih rendah.',
  },
];

export function getBlueprintsForModule(moduleId: string): FrameworkBlueprintMeta[] {
  const map: Record<string, FrameworkBlueprintId[]> = {
    'mod-01': ['vrio-greiner'],
    'mod-02': ['bmc-canvas', 'five-forces-errc'],
    'mod-03': ['star-raci-9box'],
    'mod-04': ['bsc-strategy-map'],
    'mod-05': ['fishbone-pdca'],
    'mod-06': ['vsm-toc-sipoc'],
    'mod-07': ['evm-4dx-scurve'],
    'mod-08': ['finance-ccc-dupont'],
    'mod-09': ['revops-bowtie-nps'],
    'mod-10': ['risk-5x5-3lines'],
    'mod-11': ['tech-rag-guardrail'],
    'mod-12': ['ansoff-3horizons'],
    'mod-13': ['cmmi-radar'],
  };
  const ids = map[moduleId] || ['vrio-greiner'];
  return ALL_FRAMEWORK_BLUEPRINTS.filter((b) => ids.includes(b.id));
}

export function mapFrameworkNameToBlueprint(nameOrCategory: string): FrameworkBlueprintId {
  const s = nameOrCategory.toLowerCase();
  if (s.includes('bmc') || s.includes('business model') || s.includes('value proposition')) return 'bmc-canvas';
  if (s.includes('five forces') || s.includes('pestel') || s.includes('swot') || s.includes('tows') || s.includes('blue ocean')) return 'five-forces-errc';
  if (s.includes('raci') || s.includes('org') || s.includes('competency') || s.includes('star')) return 'star-raci-9box';
  if (s.includes('balanced scorecard') || s.includes('bsc') || s.includes('okr') || s.includes('kpi') || s.includes('hoshin')) return 'bsc-strategy-map';
  if (s.includes('5 whys') || s.includes('fishbone') || s.includes('pdca') || s.includes('dmaic') || s.includes('kaizen') || s.includes('a3')) return 'fishbone-pdca';
  if (s.includes('lean') || s.includes('vsm') || s.includes('apqc') || s.includes('bpmn') || s.includes('sipoc') || s.includes('toc') || s.includes('process')) return 'vsm-toc-sipoc';
  if (s.includes('eos') || s.includes('4dx') || s.includes('rock') || s.includes('evm') || s.includes('scrum') || s.includes('agile') || s.includes('project')) return 'evm-4dx-scurve';
  if (s.includes('finan') || s.includes('dupont') || s.includes('ccc') || s.includes('cost') || s.includes('budget')) return 'finance-ccc-dupont';
  if (s.includes('sales') || s.includes('marketing') || s.includes('nps') || s.includes('customer') || s.includes('revops')) return 'revops-bowtie-nps';
  if (s.includes('risk') || s.includes('iso 31000') || s.includes('coso') || s.includes('governance')) return 'risk-5x5-3lines';
  if (s.includes('tech') || s.includes('ai') || s.includes('digital') || s.includes('data')) return 'tech-rag-guardrail';
  if (s.includes('ansoff') || s.includes('growth') || s.includes('horizon') || s.includes('innovation')) return 'ansoff-3horizons';
  if (s.includes('audit') || s.includes('iso 9001') || s.includes('maturity') || s.includes('efqm')) return 'cmmi-radar';
  return 'vrio-greiner';
}

/* ============================================================================
 * MAIN FRAMEWORK VISUAL DIAGRAM RENDERER
 * ==========================================================================*/
export function FrameworkDiagramCard({
  blueprint,
  onNotify,
}: {
  blueprint: FrameworkBlueprintMeta;
  onNotify?: (msg: string, isError?: boolean) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [callout, setCallout] = useState<string>(blueprint.legendNote);

  useEffect(() => {
    setCallout(blueprint.legendNote);
  }, [blueprint.id, blueprint.legendNote]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800/80 dark:bg-[#0F172A]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-blue-600 dark:text-blue-400">
            <Layers className="h-3.5 w-3.5" />
            {blueprint.moduleRef} · {blueprint.frameworkNames.join(' · ')}
          </div>
          <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
            {blueprint.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{blueprint.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportSvgElement(svgRef.current, `framework-${blueprint.id}.svg`, onNotify)
          }
          className={btnSecondaryCls}
        >
          <Download className="h-3.5 w-3.5" />
          Unduh Diagram (.svg)
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0B1220] p-2">
        <div className="min-w-[840px]">
          <svg
            ref={svgRef}
            viewBox="0 0 1040 430"
            className="w-full h-auto"
            role="img"
            aria-label={blueprint.title}
          >
            <rect x="0" y="0" width="1040" height="430" rx="12" fill="#0B1220" />
            {renderBlueprintGraphic(blueprint.id, setCallout)}
          </svg>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B1220] dark:text-slate-200">
        <span className="font-semibold text-blue-600 dark:text-blue-400">Inspeksi Framework: </span>
        {callout}
      </div>
    </div>
  );
}

/* ============================================================================
 * INDIVIDUAL BESPOKE SVG FRAMEWORK GRAPHICS (14 AUTHENTIC VISUALIZATIONS)
 * ==========================================================================*/
function renderBlueprintGraphic(id: FrameworkBlueprintId, onInspect: (msg: string) => void) {
  switch (id) {
    /* 1. VRIO + GREINER */
    case 'vrio-greiner':
      return (
        <g>
          <text x="24" y="30" fill="#F8FAFC" fontSize="13" fontWeight="700">A. POHON KEPUTUSAN VRIO (BARNEY)</text>
          <text x="560" y="30" fill="#F8FAFC" fontSize="13" fontWeight="700">B. KURVA EVOLUSI & KRISIS GREINER</text>

          {/* Left: VRIO Tree */}
          {[
            { y: 65, q: '1. Valuable (Bernilai)?', no: 'Competitive Disadvantage', cNo: '#F43F5E', info: 'Sumber daya tidak menciptakan nilai atau menurunkan biaya: segera hentikan atau outsourcing.' },
            { y: 150, q: '2. Rare (Langka)?', no: 'Competitive Parity', cNo: '#94A3B8', info: 'Dimiliki semua pesaing (mis. mesin standar): hanya syarat bertahan, bukan pembeda margin.' },
            { y: 235, q: '3. Inimitable (Sulit Ditiru)?', no: 'Temporary Advantage', cNo: '#F59E0B', info: 'Keunggulan sementara; pesaing akan menyalin dalam 6-18 bulan kecuali diperkuat paten/budaya.' },
            { y: 320, q: '4. Organized (Terkelola Sistem)?', no: 'Unused Potential!', cNo: '#FB923C', info: 'Punya aset langka & unik tetapi belum ada SOP/insentif untuk menangkap nilainya.' },
          ].map((row, idx) => (
            <g key={idx} onClick={() => onInspect(row.info)} className="cursor-pointer">
              <rect x="24" y={row.y} width="230" height="54" rx="7" fill="#131C2E" stroke="#3B82F6" strokeWidth="1.4" />
              <text x="36" y={row.y + 31} fill="#F8FAFC" fontSize="11.5" fontWeight="600">{row.q}</text>
              <line x1="254" y1={row.y + 27} x2="310" y2={row.y + 27} stroke={row.cNo} strokeWidth="1.6" />
              <text x="278" y={row.y + 20} fill={row.cNo} fontSize="9.5" fontFamily="JetBrains Mono, monospace">TIDAK</text>
              <rect x="312" y={row.y + 6} width="190" height="42" rx="6" fill="#0F172A" stroke={row.cNo} strokeWidth="1.3" />
              <text x="407" y={row.y + 31} textAnchor="middle" fill={row.cNo} fontSize="10.5" fontWeight="600">{row.no}</text>
              {idx < 3 && (
                <g>
                  <line x1="139" y1={row.y + 54} x2="139" y2={row.y + 85} stroke="#10B981" strokeWidth="2" />
                  <text x="148" y={row.y + 74} fill="#34D399" fontSize="9.5" fontFamily="JetBrains Mono, monospace">YA</text>
                </g>
              )}
            </g>
          ))}
          <g onClick={() => onInspect('Sustained Competitive Advantage tercapai bila aset memenuhi seluruh 4 kriteria V-R-I-O dan terinstitusionalisasi.')} className="cursor-pointer">
            <rect x="24" y="388" width="478" height="30" rx="6" fill="#064E3B" stroke="#10B981" strokeWidth="1.5" />
            <text x="263" y="407" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
              SEMUA YA → SUSTAINED COMPETITIVE ADVANTAGE (KEUNGGULAN BERKELANJUTAN)
            </text>
          </g>

          {/* Right: Greiner Growth Curve */}
          <line x1="565" y1="375" x2="1010" y2="375" stroke="#475569" strokeWidth="1.5" />
          <line x1="565" y1="375" x2="565" y2="65" stroke="#475569" strokeWidth="1.5" />
          <text x="995" y="395" textAnchor="end" fill="#94A3B8" fontSize="10">Usia Organisasi (Age) →</text>
          <text x="556" y="75" textAnchor="end" fill="#94A3B8" fontSize="10" transform="rotate(-90, 556, 75)">Ukuran & Kompleksitas →</text>

          {[
            { x1: 575, y1: 360, x2: 655, y2: 310, phase: '1. Creativity', crisis: 'Krisis Leadership', info: 'Fase 1: Pendiri kewalahan komunikasi informal; solusi adalah menunjuk manajer operasional & sistem dasar.' },
            { x1: 655, y1: 310, x2: 735, y2: 255, phase: '2. Direction', crisis: 'Krisis Autonomy', info: 'Fase 2: Aturan sentralistik terlalu ketat; solusi adalah delegasi otoritas dengan Accountability Chart & anggaran.' },
            { x1: 735, y1: 255, x2: 815, y2: 195, phase: '3. Delegation', crisis: 'Krisis Control', info: 'Fase 3: Manajer cabang lepas kendali; solusi adalah konsolidasi KPI, SOP & audit terstandar.' },
            { x1: 815, y1: 195, x2: 905, y2: 135, phase: '4. Coordination', crisis: 'Krisis Red Tape', info: 'Fase 4: Birokrasi membunuh kecepatan; solusi adalah tim lintas fungsi & platform kolaborasi.' },
            { x1: 905, y1: 135, x2: 995, y2: 82, phase: '5. Collaboration', crisis: 'Krisis Renewal/AI', info: 'Fase 5: Pertumbuhan adaptif lewat inovasi berkelanjutan & kapabilitas dinamis.' },
          ].map((g, i) => (
            <g key={i} onClick={() => onInspect(g.info)} className="cursor-pointer">
              <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} stroke="#38BDF8" strokeWidth="3" />
              <circle cx={g.x2} cy={g.y2} r="6" fill="#F59E0B" stroke="#0B1220" strokeWidth="1.5" />
              <text x={(g.x1 + g.x2) / 2 - 12} y={g.y1 - 8} fill="#E2E8F0" fontSize="9.5" fontWeight="600">{g.phase}</text>
              <text x={g.x2 + 6} y={g.y2 + 16} fill="#FBBF24" fontSize="8.8">{g.crisis}</text>
            </g>
          ))}
        </g>
      );

    /* 2. BUSINESS MODEL CANVAS (9 BLOCKS) */
    case 'bmc-canvas':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">
            BUSINESS MODEL CANVAS (9 BLOK ARSITEKTUR NILAI OSTERWALDER)
          </text>
          {[
            { x: 20, y: 44, w: 190, h: 254, title: '8. Key Partnerships', color: '#38BDF8', sub: 'Pemasok strategis, aliansi, outsourcing non-inti', info: 'Blok Key Partnerships menekan risiko dan beban CapEx melalui kemitraan rantai pasok dan kanal.' },
            { x: 218, y: 44, w: 190, h: 123, title: '7. Key Activities', color: '#38BDF8', sub: 'Produksi, problem solving, operasi platform', info: 'Aktivitas inti harian yang wajib unggul agar Value Proposition terwujud konsisten.' },
            { x: 218, y: 175, w: 190, h: 123, title: '6. Key Resources', color: '#38BDF8', sub: 'Aset fisik, IP/paten, SDM ahli, modal kerja', info: 'Sumber daya VRIO kunci yang menopang aktivitas utama dan distribusi.' },
            { x: 416, y: 44, w: 208, h: 254, title: '2. Value Propositions', color: '#34D399', sub: 'Solusi nyeri pelanggan, kinerja unggul, penghematan biaya/waktu', info: 'Jantung BMC: Alasan spesifik mengapa segmen target memilih Anda daripada seluruh alternatif pesaing.' },
            { x: 632, y: 44, w: 190, h: 123, title: '4. Customer Rel.', color: '#A78BFA', sub: 'Account Mgmt, Self-Service, Komunitas', info: 'Menentukan biaya retensi dan seberapa kuat hubungan menjaga repeat order / NRR.' },
            { x: 632, y: 175, w: 190, h: 123, title: '3. Channels', color: '#A78BFA', sub: 'Direct B2B, Mitra, Digital, Gerai Fisik', info: 'Menghubungkan kesadaran, evaluasi, pembelian, hingga pengiriman purnajual.' },
            { x: 830, y: 44, w: 190, h: 254, title: '1. Customer Segments', color: '#A78BFA', sub: 'ICP spesifik, Mass/Niche, B2B/B2C', info: 'Jangan mulai dari produk—mulailah dari siapa kelompok pelanggan paling menguntungkan dengan kebutuhan mendesak.' },
            { x: 20, y: 308, w: 496, h: 102, title: '9. Cost Structure (Efisiensi)', color: '#F59E0B', sub: 'Fixed Cost (Sewa, Gaji Inti) + Variable Cost (HPP, Komisi, Logistik) -> Kontrol BEP', info: 'Struktur biaya wajib selaras dengan strategi: Cost-Driven (maskapai hemat) vs Value-Driven (layanan premium).' },
            { x: 524, y: 308, w: 496, h: 102, title: '5. Revenue Streams (Penangkapan Nilai)', color: '#10B981', sub: 'Jual Putus, Langganan Berulang (ARR), Sewa/Penggunaan, Lisensi -> LTV:CAC >= 3.0x', info: 'Mengubah nilai yang dirasakan pelanggan menjadi arus kas berulang yang menutup CAC dan biaya tetap.' },
          ].map((b, i) => (
            <g key={i} onClick={() => onInspect(`${b.title}: ${b.info}`)} className="cursor-pointer">
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill="#131C2E" stroke={b.color} strokeWidth="1.4" />
              <text x={b.x + 12} y={b.y + 22} fill={b.color} fontSize="11.5" fontWeight="700">{b.title}</text>
              <foreignObject x={b.x + 12} y={b.y + 30} width={b.w - 24} height={b.h - 38}>
                <div className="text-[11px] leading-relaxed text-slate-300 font-sans">
                  {b.sub}
                </div>
              </foreignObject>
            </g>
          ))}
        </g>
      );

    /* 3. PORTER'S FIVE FORCES + ERRC */
    case 'five-forces-errc':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. PORTER’S FIVE FORCES STRUKTUR INDUSTRI</text>
          <text x="560" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. BLUE OCEAN ERRC MATRIX (VALUE INNOVATION)</text>

          {/* Left: Five Forces Cross */}
          {[
            { x: 185, y: 52, w: 185, h: 62, t: 'Ancaman Pendatang Baru', c: '#F59E0B', info: 'Ditentukan oleh skala ekonomi, kebutuhan modal awal, izin regulasi, dan loyalitas merek.' },
            { x: 20, y: 185, w: 150, h: 74, t: 'Daya Tawar Pemasok', c: '#38BDF8', info: 'Tinggi jika pemasok bahan baku terkonsentrasi/monopoli dan biaya pindah pemasok mahal.' },
            { x: 185, y: 180, w: 185, h: 84, t: 'RIVALITAS EKSISTING (INTI)', c: '#F43F5E', info: 'Sangat tajam jika pertumbuhan pasar melambat, banyak pemain setara, dan produk mudah disamakan.' },
            { x: 385, y: 185, w: 150, h: 74, t: 'Daya Tawar Pembeli', c: '#38BDF8', info: 'Tinggi jika pembeli membeli dalam volume besar, informasi harga transparan, dan switching cost rendah.' },
            { x: 185, y: 332, w: 185, h: 62, t: 'Ancaman Substitusi', c: '#A78BFA', info: 'Produk/teknologi berbeda yang memenuhi fungsi kebutuhan yang sama (mis. rapat Zoom mengganti tiket pesawat).' },
          ].map((f, i) => (
            <g key={i} onClick={() => onInspect(`${f.t}: ${f.info}`)} className="cursor-pointer">
              <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="8" fill="#131C2E" stroke={f.c} strokeWidth="1.5" />
              <foreignObject x={f.x + 8} y={f.y + 10} width={f.w - 16} height={f.h - 20}>
                <div className="flex h-full items-center justify-center text-center text-[11px] font-semibold text-slate-100">
                  {f.t}
                </div>
              </foreignObject>
            </g>
          ))}
          <line x1="277" y1="114" x2="277" y2="180" stroke="#64748B" strokeWidth="1.8" />
          <line x1="277" y1="264" x2="277" y2="332" stroke="#64748B" strokeWidth="1.8" />
          <line x1="170" y1="222" x2="185" y2="222" stroke="#64748B" strokeWidth="1.8" />
          <line x1="370" y1="222" x2="385" y2="222" stroke="#64748B" strokeWidth="1.8" />

          {/* Right: ERRC 4-Quadrant Grid */}
          {[
            { x: 560, y: 54, t: 'ELIMINATE (Hapuskan)', c: '#F43F5E', d: 'Faktor kompetisi standar industri yang mahal tetapi tidak lagi dihargai pelanggan.', info: 'Menurunkan struktur biaya drastis dengan membuang fitur/gerai/proses warisan.' },
            { x: 795, y: 54, t: 'RAISE (Tingkatkan)', c: '#38BDF8', d: 'Faktor penentu kepuasan utama yang dinaikkan jauh melampaui standar pasar.', info: 'Menciptakan keunggulan jelas pada 1-2 dimensi yang paling memengaruhi pilihan beli.' },
            { x: 560, y: 232, t: 'REDUCE (Kurangi)', c: '#F59E0B', d: 'Faktor yang didesain berlebih demi bersaing fitur, dipangkas jauh ke batas cukup.', info: 'Menghemat biaya servis/kompleksitas berlebih tanpa menurunkan inti nilai pelanggan.' },
            { x: 795, y: 232, t: 'CREATE (Ciptakan Baru)', c: '#10B981', d: 'Nilai baru yang belum pernah ditawarkan industri guna menarik non-konsumen.', info: 'Membuka ruang permintaan baru bebas perang harga berdarah (Blue Ocean).' },
          ].map((q, i) => (
            <g key={i} onClick={() => onInspect(`${q.t}: ${q.info}`)} className="cursor-pointer">
              <rect x={q.x} y={q.y} width="225" height="162" rx="8" fill="#131C2E" stroke={q.c} strokeWidth="1.5" />
              <text x={q.x + 12} y={q.y + 24} fill={q.c} fontSize="11.5" fontWeight="700">{q.t}</text>
              <foreignObject x={q.x + 12} y={q.y + 34} width="201" height="118">
                <div className="text-[11px] leading-relaxed text-slate-300">{q.d}</div>
              </foreignObject>
            </g>
          ))}
        </g>
      );

    /* 4. GALBRAITH STAR + RACI + 9-BOX */
    case 'star-raci-9box':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. GALBRAITH STAR MODEL (KESELARASAN 5 PILAR)</text>
          <text x="530" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. 9-BOX TALENT MATRIX & ATURAN RACI</text>

          {/* Star connections */}
          <polygon points="255,75 430,175 365,355 145,355 80,175" fill="none" stroke="#334155" strokeWidth="1.8" />
          <line x1="255" y1="75" x2="365" y2="355" stroke="#1E293B" strokeWidth="1.2" />
          <line x1="255" y1="75" x2="145" y2="355" stroke="#1E293B" strokeWidth="1.2" />
          <line x1="80" y1="175" x2="430" y2="175" stroke="#1E293B" strokeWidth="1.2" />
          <line x1="80" y1="175" x2="365" y2="355" stroke="#1E293B" strokeWidth="1.2" />
          <line x1="430" y1="175" x2="145" y2="355" stroke="#1E293B" strokeWidth="1.2" />

          {[
            { cx: 255, cy: 75, t: '1. STRATEGY', s: 'Arah & Keunggulan', c: '#38BDF8', info: 'Strategy menetapkan Where to Play & How to Win sebelum menggambar bagan organisasi.' },
            { cx: 425, cy: 175, t: '2. STRUCTURE', s: 'Otoritas & RACI', c: '#34D399', info: 'Structure menentukan penempatan kekuasaan, span of control, dan 1 pemilik "A" tunggal.' },
            { cx: 365, cy: 355, t: '3. PROCESSES', s: 'Alur Lintas Unit', c: '#A78BFA', info: 'Processes menghubungkan aliran informasi & S&OP menembus sekat departemen.' },
            { cx: 145, cy: 355, t: '4. REWARDS', s: 'KPI & Insentif', c: '#F59E0B', info: 'Rewards memotivasi perilaku nyata; reward yang salah langsung mematahkan strategi terbaik.' },
            { cx: 85, cy: 175, t: '5. PEOPLE', s: 'Talenta & GWC', c: '#F472B6', info: 'People memastikan kapabilitas SDM (Gets It, Wants It, Capacity) terisi dan siap suksesi.' },
          ].map((p, i) => (
            <g key={i} onClick={() => onInspect(p.info)} className="cursor-pointer">
              <rect x={p.cx - 65} y={p.cy - 24} width="130" height="48" rx="8" fill="#131C2E" stroke={p.c} strokeWidth="1.6" />
              <text x={p.cx} y={p.cy - 3} textAnchor="middle" fill={p.c} fontSize="10.5" fontWeight="700">{p.t}</text>
              <text x={p.cx} y={p.cy + 14} textAnchor="middle" fill="#CBD5E1" fontSize="9.5">{p.s}</text>
            </g>
          ))}

          {/* Right: 9-Box Grid */}
          {[
            { r: 0, c: 0, t: 'Enigma', clr: '#F59E0B', info: 'Potensi tinggi namun kinerja masih rendah: butuh kejelasan peran/coaching intensif.' },
            { r: 0, c: 1, t: 'Growth Employee', clr: '#38BDF8', info: 'Potensi tinggi & kinerja baik: kandidat kuat rotasi proyek strategis.' },
            { r: 0, c: 2, t: 'Future Star (HiPo)', clr: '#10B981', info: 'Prioritas utama Succession Plan Ready Now / 1-2 Years.' },
            { r: 1, c: 0, t: 'Dilemma', clr: '#FB923C', info: 'Perlu evaluasi kecocokan GWC dalam 90 hari.' },
            { r: 1, c: 1, t: 'Core Player', clr: '#38BDF8', info: 'Tulang punggung keandalan operasi rutin perusahaan.' },
            { r: 1, c: 2, t: 'High Performer', clr: '#34D399', info: 'Kinerja top di peran saat ini; pertahankan retensi & kompensasi.' },
            { r: 2, c: 0, t: 'Underperformer', clr: '#F43F5E', info: 'Performance Improvement Plan (PIP) atau penyesuaian posisi.' },
            { r: 2, c: 1, t: 'Effective Spec.', clr: '#94A3B8', info: 'Stabil secara teknis; hindari promosi ke peran manajerial memaksa.' },
            { r: 2, c: 2, t: 'Trusted Expert', clr: '#38BDF8', info: 'Sangat produktif sebagai spesialis senior / mentor teknis.' },
          ].map((box, i) => {
            const x = 560 + box.c * 150;
            const y = 60 + box.r * 92;
            return (
              <g key={i} onClick={() => onInspect(`9-Box [${box.t}]: ${box.info}`)} className="cursor-pointer">
                <rect x={x} y={y} width="142" height="84" rx="6" fill="#131C2E" stroke={box.clr} strokeWidth="1.4" />
                <text x={x + 71} y={y + 45} textAnchor="middle" fill={box.clr} fontSize="11" fontWeight="700">{box.t}</text>
              </g>
            );
          })}
          <text x="560" y="352" fill="#94A3B8" fontSize="10">Kinerja (Performance): Rendah → Tinggi</text>
          <rect x="560" y="366" width="442" height="42" rx="6" fill="#0F172A" stroke="#334155" />
          <text x="781" y="391" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            ATURAN RACI: Tepat 1 "A" per Baris Proses · R = Pelaksana · C = Konsultasi · I = Info
          </text>
        </g>
      );

    /* 5. BALANCED SCORECARD STRATEGY MAP */
    case 'bsc-strategy-map':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">
            BALANCED SCORECARD STRATEGY MAP (KAPLAN & NORTON) + COUNTER-METRIC LOOP
          </text>
          {[
            { y: 50, name: '4. FINANCIAL (Lagging)', c: '#10B981', nodes: ['Pertumbuhan Pendapatan', 'Margin Laba Bersih & ROE', 'Cash Conversion & Produktivitas'], info: 'Perspektif Finansial adalah hasil akhir dari keberhasilan tiga lapisan di bawahnya.' },
            { y: 142, name: '3. CUSTOMER (Value)', c: '#38BDF8', nodes: ['Ketepatan Kirim OTIF', 'Kepuasan & NPS Pelanggan', 'Retensi & NRR Akun Utama'], info: 'Bagaimana segmen sasaran menilai proposisi nilai produk dan layanan kita.' },
            { y: 234, name: '2. INTERNAL PROCESS', c: '#A78BFA', nodes: ['Efisiensi Operasi (OEE)', 'Kualitas & Rendah Scrap', 'Inovasi Produk & SLA SOP'], info: 'Proses internal kritis mana yang harus unggul demi memenuhi janji kepada pelanggan.' },
            { y: 326, name: '1. LEARNING & GROWTH', c: '#F59E0B', nodes: ['Kompetensi & Suksesi SDM', 'Integrasi API & SSOT Data', 'Budaya Kaizen & Akuntabilitas'], info: 'Fondasi Leading Indicator: investasi SDM, teknologi data, dan budaya kerja.' },
          ].map((layer, lIdx) => (
            <g key={lIdx} onClick={() => onInspect(layer.info)} className="cursor-pointer">
              <rect x="20" y={layer.y} width="1000" height="76" rx="8" fill="#131C2E" stroke={layer.c} strokeWidth="1.4" />
              <text x="36" y={layer.y + 42} fill={layer.c} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {layer.name}
              </text>
              {layer.nodes.map((n, nIdx) => {
                const bx = 260 + nIdx * 252;
                return (
                  <g key={nIdx}>
                    <rect x={bx} y={layer.y + 16} width="234" height="44" rx="6" fill="#0B1220" stroke="#334155" />
                    <text x={bx + 117} y={layer.y + 42} textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="600">{n}</text>
                  </g>
                );
              })}
              {lIdx > 0 && (
                <text x="515" y={layer.y - 4} textAnchor="middle" fill="#60A5FA" fontSize="10" fontWeight="700">
                  ▲ MENDORONG SEBAB-AKIBAT ▲
                </text>
              )}
            </g>
          ))}
        </g>
      );

    /* 6. FISHBONE 6M + PDCA */
    case 'fishbone-pdca':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. DIAGRAM ISHIKAWA FISHBONE (6M)</text>
          <text x="720" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. SIKLUS PDCA & VERIFIKASI CAPA</text>

          {/* Fishbone Spine */}
          <line x1="40" y1="220" x2="540" y2="220" stroke="#60A5FA" strokeWidth="3.5" />
          <polygon points="540,213 554,220 540,227" fill="#60A5FA" />
          <rect x="556" y="185" width="136" height="70" rx="8" fill="#450A0A" stroke="#F43F5E" strokeWidth="2" />
          <text x="624" y="216" textAnchor="middle" fill="#FDA4AF" fontSize="11" fontWeight="700">MASALAH /</text>
          <text x="624" y="233" textAnchor="middle" fill="#FDA4AF" fontSize="11" fontWeight="700">DEVIASI KPI</text>

          {[
            { bx: 150, by: 70, sx: 210, sy: 220, t: '1. MAN (SDM)', d: 'Pelatihan, shift, kelelahan', info: 'Man: Cek apakah standar pelatihan dan sertifikasi skill sudah memadai (bukan sekadar menyalahkan staf).' },
            { bx: 310, by: 70, sx: 370, sy: 220, t: '2. MACHINE (Alat)', d: 'Kalibrasi, aus, sensor', info: 'Machine: Periksa jadwal preventive maintenance dan kelayakan instrumen kerja.' },
            { bx: 470, by: 70, sx: 515, sy: 220, t: '3. MATERIAL', d: 'Spesifikasi pemasok, batch', info: 'Material: Audit konsistensi kualitas bahan baku masuk & kondisi penyimpanan.' },
            { bx: 150, by: 370, sx: 210, sy: 220, t: '4. METHOD (SOP)', d: 'Urutan kerja, hold point', info: 'Method: Apakah SOP jelas, mudah diikuti, dan memiliki Poka-Yoke pencegah kesalahan?' },
            { bx: 310, by: 370, sx: 370, sy: 220, t: '5. MEASUREMENT', d: 'Alat ukur, bias data', info: 'Measurement: Pastikan instrumen inspeksi akurat dan tidak terjadi salah baca data.' },
            { bx: 470, by: 370, sx: 515, sy: 220, t: '6. ENVIRONMENT', d: 'Suhu, debu, tata letak', info: 'Mother Nature/Environment: Evaluasi pencahayaan, suhu ruang, kelembapan, dan ergonomi.' },
          ].map((rib, idx) => (
            <g key={idx} onClick={() => onInspect(rib.info)} className="cursor-pointer">
              <line x1={rib.bx} y1={rib.by} x2={rib.sx} y2={rib.sy} stroke="#94A3B8" strokeWidth="2" />
              <rect x={rib.bx - 70} y={rib.by < 220 ? rib.by - 28 : rib.by} width="140" height="44" rx="6" fill="#131C2E" stroke="#38BDF8" strokeWidth="1.3" />
              <text x={rib.bx} y={rib.by < 220 ? rib.by - 10 : rib.by + 18} textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontWeight="700">{rib.t}</text>
              <text x={rib.bx} y={rib.by < 220 ? rib.by + 6 : rib.by + 34} textAnchor="middle" fill="#CBD5E1" fontSize="9">{rib.d}</text>
            </g>
          ))}

          {/* Right: PDCA Wheel */}
          <circle cx="870" cy="225" r="108" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 4" />
          {[
            { x: 750, y: 78, t: 'PLAN', d: 'Pareto + 5 Whys + Hipotesis', c: '#38BDF8', info: 'Plan: Tetapkan target terukur dan hipotesis CAPA berdasarkan akar masalah terverifikasi.' },
            { x: 890, y: 78, t: 'DO', d: 'Pilot CAPA & Catat Bukti', c: '#34D399', info: 'Do: Jalankan tindakan korektif + Poka-Yoke secara terkendali sambil mengumpulkan data.' },
            { x: 890, y: 315, t: 'CHECK', d: 'VoE 30–60 Hari & Tren KPI', c: '#F59E0B', info: 'Check: Uji apakah tren KPI benar-benar membaik melewati ambang aman setelah intervensi.' },
            { x: 750, y: 315, t: 'ACT', d: 'Bakukan ke SOP / Revisi', c: '#A78BFA', info: 'Act: Jika efektif, kunci revisi ke SOP resmi; jika gagal, ulangi siklus PDCA.' },
          ].map((p, i) => (
            <g key={i} onClick={() => onInspect(`${p.t}: ${p.info}`)} className="cursor-pointer">
              <rect x={p.x} y={p.y} width="128" height="62" rx="8" fill="#131C2E" stroke={p.c} strokeWidth="1.6" />
              <text x={p.x + 64} y={p.y + 24} textAnchor="middle" fill={p.c} fontSize="12" fontWeight="700">{p.t}</text>
              <text x={p.x + 64} y={p.y + 44} textAnchor="middle" fill="#CBD5E1" fontSize="9.5">{p.d}</text>
            </g>
          ))}
        </g>
      );

    /* 7. VALUE STREAM MAPPING + TOC + SIPOC */
    case 'vsm-toc-sipoc':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">
            VALUE STREAM MAPPING (VSM) & THEORY OF CONSTRAINTS (BOTTLENECK CONTROL)
          </text>
          {/* Top Info Flow */}
          <rect x="330" y="48" width="380" height="44" rx="6" fill="#172554" stroke="#3B82F6" strokeWidth="1.4" />
          <text x="520" y="75" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700">
            PUSAT KENDALI S&OP / PPIC (ALIRAN INFORMASI & JADWAL TARIK)
          </text>
          <line x1="330" y1="70" x2="110" y2="128" stroke="#3B82F6" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="710" y1="70" x2="920" y2="128" stroke="#3B82F6" strokeWidth="1.3" strokeDasharray="4 3" />

          {/* Process Stations */}
          {[
            { x: 35, title: '1. Order Intake', ct: 'VA: 1.0 Jam', wt: 'Wait: 18 Jam', isBn: false, info: 'Stasiun cepat: cukup jaga kelengkapan syarat order agar tidak cacat masuk.' },
            { x: 240, title: '2. Material Kitting', ct: 'VA: 1.5 Jam', wt: 'Wait: 24 Jam', isBn: false, info: 'Siapkan komponen lengkap sebelum menyentuh mesin Bottleneck (Exploit).' },
            { x: 445, title: '3. BOTTLENECK (OEE)', ct: 'VA: 2.5 Jam', wt: 'Antrean Kritis!', isBn: true, info: 'KENDALA SISTEM (TOC): Satu jam hilang di stasiun ini = satu jam hilang kapasitas seluruh perusahaan!' },
            { x: 650, title: '4. Inline QC Hold', ct: 'VA: 0.5 Jam', wt: 'Wait: 12 Jam', isBn: false, info: 'Inspeksi kualitas mencegah barang cacat terkirim ke pelanggan.' },
            { x: 855, title: '5. Kirim OTIF', ct: 'VA: 0.5 Jam', wt: 'Wait: 20 Jam', isBn: false, info: 'Serah terima pelanggan tepat waktu memicu penagihan cepat.' },
          ].map((st, idx) => (
            <g key={idx} onClick={() => onInspect(`${st.title}: ${st.info}`)} className="cursor-pointer">
              <rect
                x={st.x}
                y="130"
                width="156"
                height="112"
                rx="8"
                fill={st.isBn ? '#451A03' : '#131C2E'}
                stroke={st.isBn ? '#F59E0B' : '#38BDF8'}
                strokeWidth={st.isBn ? 2.4 : 1.4}
              />
              <text x={st.x + 78} y="156" textAnchor="middle" fill={st.isBn ? '#FBBF24' : '#38BDF8'} fontSize="11" fontWeight="700">{st.title}</text>
              <text x={st.x + 78} y="182" textAnchor="middle" fill="#34D399" fontSize="10.5" fontFamily="JetBrains Mono, monospace">{st.ct}</text>
              <text x={st.x + 78} y="205" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="JetBrains Mono, monospace">{st.wt}</text>
              <text x={st.x + 78} y="228" textAnchor="middle" fill="#94A3B8" fontSize="9">{st.isBn ? '▲ FOKUS TOC DI SINI' : 'Subordinasi ke BN'}</text>
              {idx < 4 && (
                <line x1={st.x + 156} y1="186" x2={st.x + 205} y2="186" stroke="#64748B" strokeWidth="2" />
              )}
            </g>
          ))}

          {/* Bottom Sawtooth Lead-Time Timeline */}
          <path
            d="M 35 315 L 185 315 L 185 280 L 240 280 L 240 315 L 395 315 L 395 280 L 445 280 L 445 315 L 601 315 L 601 280 L 650 280 L 650 315 L 806 315 L 806 280 L 855 280 L 855 315 L 1011 315"
            fill="none"
            stroke="#10B981"
            strokeWidth="2.2"
          />
          <rect x="35" y="345" width="976" height="58" rx="8" fill="#0F172A" stroke="#334155" />
          <text x="523" y="370" textAnchor="middle" fill="#E2E8F0" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            TOTAL VALUE-ADDED = 6.0 JAM | TOTAL LEAD TIME = 80.0 JAM | PROCESS CYCLE EFFICIENCY (PCE) = 7.5%
          </text>
          <text x="523" y="390" textAnchor="middle" fill="#94A3B8" fontSize="10">
            Prinsip Lean & SIPOC: Pangkas 8 Waste TIMWOODS di antara stasiun agar Lead Time menyusut tanpa memaksa operator lembur.
          </text>
        </g>
      );

    /* 8. EVM S-CURVE & 4DX */
    case 'evm-4dx-scurve':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. EARNED VALUE MANAGEMENT (KURVA-S PV, EV, AC & EAC)</text>
          <text x="645" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. KASKADE 4DX & WEEKLY L10</text>

          {/* Left S-Curve Axes */}
          <line x1="65" y1="360" x2="585" y2="360" stroke="#475569" strokeWidth="1.5" />
          <line x1="65" y1="360" x2="65" y2="65" stroke="#475569" strokeWidth="1.5" />
          <text x="580" y="382" textAnchor="end" fill="#94A3B8" fontSize="10">Waktu Proyek (Bulan) →</text>
          <text x="54" y="80" textAnchor="end" fill="#94A3B8" fontSize="10" transform="rotate(-90, 54, 80)">Nilai Kumulatif (Rp) →</text>

          {/* Planned Value (PV) Curve */}
          <path d="M 65 360 C 190 340, 350 180, 560 95" fill="none" stroke="#38BDF8" strokeWidth="2.8" />
          {/* Actual Cost (AC) Curve */}
          <path d="M 65 360 C 180 310, 270 215, 360 170" fill="none" stroke="#F43F5E" strokeWidth="2.8" />
          {/* Earned Value (EV) Curve */}
          <path d="M 65 360 C 185 335, 275 265, 360 235" fill="none" stroke="#10B981" strokeWidth="2.8" />
          {/* EAC dashed extension */}
          <path d="M 360 170 L 560 65" fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="5 4" />

          {/* Status Vertical Line at Today (x=360) */}
          <line x1="360" y1="75" x2="360" y2="360" stroke="#64748B" strokeWidth="1.3" strokeDasharray="3 3" />
          <text x="360" y="375" textAnchor="middle" fill="#FBBF24" fontSize="9.5" fontFamily="JetBrains Mono, monospace">HARI INI</text>

          <g onClick={() => onInspect('PV (Planned Value): Nilai pekerjaan yang seharusnya selesai sesuai rencana anggaran jadwal.')} className="cursor-pointer">
            <circle cx="360" cy="198" r="5" fill="#38BDF8" />
            <text x="372" y="196" fill="#38BDF8" fontSize="10" fontWeight="700">PV (Rencana)</text>
          </g>
          <g onClick={() => onInspect('AC (Actual Cost) di atas EV menandakan CPI < 1.0 (Cost Overrun / Boros) — diproyeksikan naik ke EAC.')} className="cursor-pointer">
            <circle cx="360" cy="170" r="5" fill="#F43F5E" />
            <text x="372" y="168" fill="#FDA4AF" fontSize="10" fontWeight="700">AC (Biaya Aktual)</text>
            <text x="510" y="75" fill="#FBBF24" fontSize="10" fontWeight="700">EAC (Overrun!)</text>
          </g>
          <g onClick={() => onInspect('EV (Earned Value) di bawah PV menandakan SPI < 1.0 (Terlambat Jadwal); butuh recovery di Critical Path.')} className="cursor-pointer">
            <circle cx="360" cy="235" r="5" fill="#10B981" />
            <text x="372" y="242" fill="#34D399" fontSize="10" fontWeight="700">EV (Fisik Selesai)</text>
          </g>

          {/* Right: 4DX & Rocks Pulse */}
          {[
            { y: 65, t: '1. Strategic Plan 3Y & Annual (AOP)', c: '#38BDF8', info: 'Rencana tahunan menentukan prioritas investasi & target utama.' },
            { y: 150, t: '2. Quarterly Rocks (Sprint 90 Hari)', c: '#34D399', info: 'Maksimal 3-5 Rocks prioritas dengan Definition of Done jelas & pemilik tunggal.' },
            { y: 235, t: '3. Kanban Tasks & Critical Path', c: '#A78BFA', info: 'Membatasi WIP Limit agar tugas tidak menumpuk setengah jadi.' },
            { y: 320, t: '4. Weekly L10 + IDS (Identify-Discuss-Solve)', c: '#F59E0B', info: 'Rapat mingguan 90 menit khusus memecahkan hambatan proyek & KPI merah.' },
          ].map((b, i) => (
            <g key={i} onClick={() => onInspect(b.info)} className="cursor-pointer">
              <rect x="645" y={b.y} width="370" height="62" rx="8" fill="#131C2E" stroke={b.c} strokeWidth="1.5" />
              <text x="665" y={b.y + 36} fill={b.c} fontSize="11.5" fontWeight="700">{b.t}</text>
            </g>
          ))}
        </g>
      );

    /* 9. FINANCE CCC + DUPONT TREE */
    case 'finance-ccc-dupont':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. CASH CONVERSION CYCLE (CCC = DIO + DSO - DPO)</text>
          <text x="20" y="220" fill="#F8FAFC" fontSize="13" fontWeight="700">B. DUPONT ROE TREE (TIGA TUAS PROFITABILITAS & MODAL)</text>

          {/* Top CCC Timeline */}
          <line x1="40" y1="100" x2="1000" y2="100" stroke="#475569" strokeWidth="2" />
          <g onClick={() => onInspect('DIO (Days Inventory Outstanding): Lama stok mengendap sebelum terjual. Tekan lewat FIFO & Pull Production.')} className="cursor-pointer">
            <rect x="50" y="64" width="380" height="30" rx="5" fill="#1E3A8A" stroke="#38BDF8" />
            <text x="240" y="84" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700">DIO: Stok Mengendap di Gudang (+42 Hari)</text>
          </g>
          <g onClick={() => onInspect('DSO (Days Sales Outstanding): Lama menagih piutang setelah faktur terbit. Tekan lewat termin & invoice cepat.')} className="cursor-pointer">
            <rect x="438" y="64" width="540" height="30" rx="5" fill="#3B0764" stroke="#A78BFA" />
            <text x="708" y="84" textAnchor="middle" fill="#DDD6FE" fontSize="11" fontWeight="700">DSO: Menunggu Pembayaran Piutang Klien (+51 Hari)</text>
          </g>
          <g onClick={() => onInspect('DPO (Days Payable Outstanding): Kredit dari pemasok mengurangi jumlah hari kas kita terikat.')} className="cursor-pointer">
            <rect x="50" y="112" width="310" height="30" rx="5" fill="#064E3B" stroke="#10B981" />
            <text x="205" y="132" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">DPO: Tempo Bayar Pemasok (-35 Hari)</text>
          </g>
          <g onClick={() => onInspect('Cash Conversion Cycle = 42 + 51 - 35 = 58 Hari perusahaan harus membiayai operasi dengan kas kerja sendiri.')} className="cursor-pointer">
            <rect x="368" y="112" width="610" height="30" rx="5" fill="#451A03" stroke="#F59E0B" />
            <text x="673" y="132" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700">CCC = 58 HARI KAS TERIKAT (TARGET: TURUNKAN TERUS!)</text>
          </g>
          <text x="50" y="170" fill="#94A3B8" fontSize="10">Titik 0: Barang Dibeli</text>
          <text x="430" y="170" fill="#94A3B8" fontSize="10">Penjualan Terjadi</text>
          <text x="975" y="170" textAnchor="end" fill="#34D399" fontSize="10">Kas Diterima dari Pelanggan</text>

          {/* Bottom DuPont ROE Tree */}
          <g onClick={() => onInspect('ROE (Return on Equity) = Net Margin x Asset Turnover x Financial Leverage.')} className="cursor-pointer">
            <rect x="40" y="290" width="210" height="72" rx="8" fill="#064E3B" stroke="#10B981" strokeWidth="1.8" />
            <text x="145" y="320" textAnchor="middle" fill="#6EE7B7" fontSize="13" fontWeight="700">ROE (%)</text>
            <text x="145" y="342" textAnchor="middle" fill="#CBD5E1" fontSize="10">Laba Bersih / Ekuitas</text>
          </g>
          <line x1="250" y1="326" x2="335" y2="262" stroke="#64748B" strokeWidth="1.8" />
          <line x1="250" y1="326" x2="335" y2="326" stroke="#64748B" strokeWidth="1.8" />
          <line x1="250" y1="326" x2="335" y2="390" stroke="#64748B" strokeWidth="1.8" />

          {[
            { y: 235, t: '1. Net Profit Margin (Efisiensi)', f: 'Net Income / Revenue', c: '#38BDF8', info: 'Ditingkatkan lewat penetapan harga nilai, penurunan HPP variance, dan disiplin OpEx.' },
            { y: 299, t: '2. Asset Turnover (Produktivitas)', f: 'Revenue / Total Assets', c: '#A78BFA', info: 'Ditingkatkan lewat perputaran stok cepat (DIO rendah), penagihan cepat, dan utilisasi mesin.' },
            { y: 363, t: '3. Equity Multiplier (Leverage)', f: 'Total Assets / Equity', c: '#F59E0B', info: 'Pengungkit utang: menaikkan ROE saat untung namun mempercepat kebangkrutan saat krisis!' },
          ].map((d, i) => (
            <g key={i} onClick={() => onInspect(d.info)} className="cursor-pointer">
              <rect x="335" y={d.y} width="665" height="52" rx="7" fill="#131C2E" stroke={d.c} strokeWidth="1.4" />
              <text x="355" y={d.y + 23} fill={d.c} fontSize="11.5" fontWeight="700">{d.t}</text>
              <text x="355" y={d.y + 40} fill="#CBD5E1" fontSize="10" fontFamily="JetBrains Mono, monospace">{d.f}</text>
            </g>
          ))}
        </g>
      );

    /* 10. REVOPS BOWTIE + NPS */
    case 'revops-bowtie-nps':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">
            REVENUE OPERATIONS (REVOPS) BOWTIE FUNNEL & CLOSED-LOOP NPS
          </text>
          {/* Left Funnel (Acquisition) */}
          <polygon points="40,75 230,110 230,270 40,305" fill="#172554" stroke="#38BDF8" strokeWidth="1.5" />
          <polygon points="236,112 430,145 430,235 236,268" fill="#1E1B4B" stroke="#A78BFA" strokeWidth="1.5" />
          {/* Center Knot (Deal Won) */}
          <rect x="436" y="145" width="168" height="90" rx="8" fill="#064E3B" stroke="#10B981" strokeWidth="2" />
          {/* Right Funnel (Retention & Expansion) */}
          <polygon points="610,145 804,112 804,268 610,235" fill="#131C2E" stroke="#34D399" strokeWidth="1.5" />
          <polygon points="810,110 1000,75 1000,305 810,270" fill="#0F172A" stroke="#10B981" strokeWidth="1.8" />

          {[
            { x: 135, y: 190, t: '1. ATTRACT (MQL)', s: 'ICP & Margin ROAS', info: 'Marketing mendatangkan prospek ICP berbiaya CPL efisien dengan SLA handoff ke Sales.' },
            { x: 333, y: 190, t: '2. CONVERT (SQL)', s: 'MEDDPICC & Velocity', info: 'Sales memverifikasi kebutuhan & anggaran agar Win Rate tinggi dan diskon terkendali.' },
            { x: 520, y: 190, t: 'CLOSED-WON', s: 'Handover <= 48 Jam', info: 'Titik tengah Bowtie: transaksi selesai dan pelanggan mulai menggunakan nilai produk.' },
            { x: 707, y: 190, t: '3. ONBOARD & NPS', s: 'Time-to-Value', info: 'Memastikan pelanggan merasakan manfaat pertama dan memantau skor Detractor (0-6).' },
            { x: 905, y: 190, t: '4. EXPAND (NRR>100%)', s: 'Upsell & Retensi', info: 'Pendapatan berulang dan perluasan akun eksisting mendorong pertumbuhan tanpa CAC baru.' },
          ].map((st, i) => (
            <g key={i} onClick={() => onInspect(`${st.t}: ${st.info}`)} className="cursor-pointer">
              <text x={st.x} y={st.y - 6} textAnchor="middle" fill="#F8FAFC" fontSize="11.5" fontWeight="700">{st.t}</text>
              <text x={st.x} y={st.y + 14} textAnchor="middle" fill="#CBD5E1" fontSize="9.5">{st.s}</text>
            </g>
          ))}

          {/* Bottom NPS Bar */}
          <rect x="40" y="335" width="440" height="62" rx="6" fill="#450A0A" stroke="#F43F5E" />
          <text x="260" y="362" textAnchor="middle" fill="#FDA4AF" fontSize="11" fontWeight="700">DETRACTORS (Skor 0–6): Risiko Churn! SLA Tindak Lanjut 48 Jam</text>
          <text x="260" y="382" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">NPS = %Promoters - %Detractors</text>

          <rect x="488" y="335" width="220" height="62" rx="6" fill="#1E293B" stroke="#F59E0B" />
          <text x="598" y="370" textAnchor="middle" fill="#FCD34D" fontSize="11" fontWeight="700">PASSIVES (Skor 7–8)</text>

          <rect x="716" y="335" width="284" height="62" rx="6" fill="#064E3B" stroke="#10B981" />
          <text x="858" y="362" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">PROMOTERS (Skor 9–10)</text>
          <text x="858" y="382" textAnchor="middle" fill="#CBD5E1" fontSize="9.5">Mesin Referral & Upsell</text>
        </g>
      );

    /* 11. RISK 5x5 MATRIX + THREE LINES OF DEFENSE */
    case 'risk-5x5-3lines':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. PETA RISIKO 5x5 (INHERENT → RESIDUAL)</text>
          <text x="540" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. IIA THREE LINES OF DEFENSE & SoD</text>

          {/* 5x5 Heatmap */}
          {[5, 4, 3, 2, 1].map((lVal, rIdx) =>
            [1, 2, 3, 4, 5].map((iVal, cIdx) => {
              const score = lVal * iVal;
              const fill =
                score >= 15 ? '#7F1D1D' : score >= 9 ? '#78350F' : score >= 5 ? '#1E3A8A' : '#064E3B';
              const stroke =
                score >= 15 ? '#F43F5E' : score >= 9 ? '#F59E0B' : score >= 5 ? '#3B82F6' : '#10B981';
              const x = 68 + cIdx * 76;
              const y = 55 + rIdx * 58;
              return (
                <g key={`${lVal}-${iVal}`} onClick={() => onInspect(`Sel Matriks Risiko Likelihood=${lVal} x Impact=${iVal} = Skor ${score}.`)} className="cursor-pointer">
                  <rect x={x} y={y} width="70" height="52" rx="5" fill={fill} stroke={stroke} strokeWidth="1" />
                  <text x={x + 35} y={y + 30} textAnchor="middle" fill="#F8FAFC" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="700">{score}</text>
                </g>
              );
            })
          )}
          {/* Inherent -> Residual shift vector arrow */}
          <circle cx="407" cy="142" r="10" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2" />
          <text x="407" y="126" textAnchor="middle" fill="#FDA4AF" fontSize="9.5" fontWeight="700">INHERENT (20)</text>
          <line x1="398" y1="150" x2="263" y2="253" stroke="#F8FAFC" strokeWidth="2.4" strokeDasharray="5 3" />
          <circle cx="255" cy="258" r="10" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
          <text x="255" y="283" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontWeight="700">RESIDUAL (6)</text>
          <text x="258" y="375" textAnchor="middle" fill="#94A3B8" fontSize="10">Impact (Dampak: 1 → 5)</text>

          {/* Right: Three Lines of Defense */}
          {[
            { y: 55, t: 'BOARD / KOMITE AUDIT & RISK ACCEPTANCE', s: 'Penetapan Risk Appetite & Persetujuan Risiko Kritis', c: '#38BDF8', info: 'Hanya Dewan/CEO berhak menandatangani Risk Acceptance untuk risiko residual di atas batas.' },
            { y: 145, t: 'LINI 1: MANAJEMEN OPERASIONAL & PEMILIK PROSES', s: 'Menjalankan SOP, Segregation of Duties (SoD) & Kontrol Harian', c: '#34D399', info: 'Lini 1 adalah pertahanan utama: memisahkan pembuat PO, penerima barang, pencatat AP, dan otorisator transfer.' },
            { y: 235, t: 'LINI 2: RISK MANAGEMENT, COMPLIANCE & FINANCE', s: 'Menyusun Risk Register 5x5, Memantau KRI & Menguji Kebijakan', c: '#F59E0B', info: 'Lini 2 mengawal standar 4T (Treat, Transfer, Tolerate, Terminate) dan peringatan dini KRI.' },
            { y: 325, t: 'LINI 3: INTERNAL AUDIT INDEPENDEN', s: 'Uji Sampel Independen Efektivitas Kontrol & BCP/DRP Drill', c: '#A78BFA', info: 'Lini 3 memberi kepastian objektif kepada Dewan tanpa konflik kepentingan operasional.' },
          ].map((ln, i) => (
            <g key={i} onClick={() => onInspect(ln.info)} className="cursor-pointer">
              <rect x="540" y={ln.y} width="475" height="72" rx="8" fill="#131C2E" stroke={ln.c} strokeWidth="1.5" />
              <text x="560" y={ln.y + 28} fill={ln.c} fontSize="11.5" fontWeight="700">{ln.t}</text>
              <text x="560" y={ln.y + 50} fill="#CBD5E1" fontSize="10">{ln.s}</text>
            </g>
          ))}
        </g>
      );

    /* 12. TECH SSOT + RAG AI GUARDRAILS */
    case 'tech-rag-guardrail':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">
            ARSITEKTUR DATA SSOT, FORMULA DETERMINISTIK & RAG AI GOVERNANCE GUARDRAILS
          </text>
          {[
            { x: 30, y: 70, w: 210, h: 270, t: '1. CORE SSOT DATABASE', s: 'Isolasi Per Entitas (companyId)\n• General Ledger & Jurnal\n• KPI, Risk & Issue Register\n• Repository SOP & Dokumen', c: '#38BDF8', info: 'Single Source of Truth menjamin tidak ada angka ganda atau spreadsheet liar antar departemen.' },
            { x: 290, y: 70, w: 230, h: 120, t: '2A. FORMULA ENGINE (Baku)', s: 'Kalkulasi Deterministik 100%\n(P&L, Rasio, Skor KPI, CCC)\nBebas Halusinasi AI', c: '#10B981', info: 'Semua perhitungan numerik wajib diproses Formula Engine deterministik, bukan oleh LLM.' },
            { x: 290, y: 220, w: 230, h: 120, t: '2B. SERVER-SIDE RAG PROXY', s: 'Ambil Konteks Terotorisasi\nKunci API Aman di Server\nSitasi Kode Sumber Wajib', c: '#A78BFA', info: 'RAG menyuntikkan fakta resmi perusahaan saat user bertanya sehingga jawaban AI berbasis bukti.' },
            { x: 575, y: 70, w: 205, h: 270, t: '3. AI GUARDRAILS GATE', s: '• Tolak Eksekusi Kas Otonom\n• Tolak Ubah Jurnal/Kebijakan\n• Pisah [Fakta] vs [Asumsi]\n• Audit Log Setiap Kueri', c: '#F59E0B', info: 'Pagar tata kelola memastikan AI tidak pernah menyetujui pembayaran atau mengedit buku besar otomatis.' },
            { x: 830, y: 70, w: 185, h: 270, t: '4. HUMAN APPROVAL', s: 'Manajer / Direktur\nMeninjau Rekomendasi\n& Eksekusi Workflow Resmi', c: '#34D399', info: 'Human-in-the-Loop mempertahankan akuntabilitas penuh pengambilan keputusan pada pemilik peran manusia.' },
          ].map((b, i) => (
            <g key={i} onClick={() => onInspect(`${b.t}: ${b.info}`)} className="cursor-pointer">
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill="#131C2E" stroke={b.c} strokeWidth="1.6" />
              <text x={b.x + 14} y={b.y + 28} fill={b.c} fontSize="11.5" fontWeight="700">{b.t}</text>
              <foreignObject x={b.x + 14} y={b.y + 38} width={b.w - 28} height={b.h - 48}>
                <div className="whitespace-pre-line text-[10.5px] leading-relaxed text-slate-300">{b.s}</div>
              </foreignObject>
            </g>
          ))}
          <line x1="240" y1="130" x2="290" y2="130" stroke="#10B981" strokeWidth="2" />
          <line x1="240" y1="280" x2="290" y2="280" stroke="#A78BFA" strokeWidth="2" />
          <line x1="520" y1="280" x2="575" y2="280" stroke="#F59E0B" strokeWidth="2" />
          <line x1="780" y1="205" x2="830" y2="205" stroke="#34D399" strokeWidth="2" />
          <text x="520" y="388" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
            4 KLASIFIKASI KEAMANAN DATA: PUBLIC · INTERNAL · CONFIDENTIAL (PII) · RESTRICTED (KREDENSIAL/GAJI)
          </text>
        </g>
      );

    /* 13. ANSOFF + THREE HORIZONS */
    case 'ansoff-3horizons':
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. ANSOFF PRODUCT-MARKET MATRIX</text>
          <text x="530" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. MCKINSEY THREE HORIZONS (70-20-10) & STAGE-GATE</text>

          {[
            { x: 40, y: 65, t: '1. Market Penetration', s: 'Produk Lama · Pasar Lama\n(Risiko Terendah)', c: '#10B981', info: 'Optimalkan pangsa pasar dan frekuensi beli pelanggan eksisting sebelum membakar modal baru.' },
            { x: 265, y: 65, t: '2. Product Development', s: 'Produk Baru · Pasar Lama\n(Risiko Sedang)', c: '#38BDF8', info: 'Tawarkan solusi tambahan kepada basis pelanggan setia yang sudah percaya merek Anda.' },
            { x: 40, y: 230, t: '3. Market Development', s: 'Produk Lama · Pasar Baru\n(Risiko Sedang-Tinggi)', c: '#F59E0B', info: 'Buka cabang kota baru atau segmen baru; wajib lulus Expansion Readiness Check.' },
            { x: 265, y: 230, t: '4. Diversification', s: 'Produk Baru · Pasar Baru\n(Risiko Tertinggi)', c: '#F43F5E', info: 'Wajib melalui MVP/Pilot terpisah dan Stage-Gate ketat agar tidak mengancam kas inti.' },
          ].map((q, i) => (
            <g key={i} onClick={() => onInspect(`${q.t}: ${q.info}`)} className="cursor-pointer">
              <rect x={q.x} y={q.y} width="215" height="150" rx="8" fill="#131C2E" stroke={q.c} strokeWidth="1.5" />
              <text x={q.x + 14} y={q.y + 30} fill={q.c} fontSize="11.5" fontWeight="700">{q.t}</text>
              <foreignObject x={q.x + 14} y={q.y + 42} width="187" height="96">
                <div className="whitespace-pre-line text-[10.5px] leading-relaxed text-slate-300">{q.s}</div>
              </foreignObject>
            </g>
          ))}

          {/* Right: Three Horizons Curves */}
          <line x1="540" y1="285" x2="1005" y2="285" stroke="#475569" strokeWidth="1.5" />
          <line x1="540" y1="285" x2="540" y2="65" stroke="#475569" strokeWidth="1.5" />
          <path d="M 550 110 C 680 95, 800 185, 980 265" fill="none" stroke="#10B981" strokeWidth="2.8" />
          <path d="M 550 265 C 670 250, 760 115, 990 120" fill="none" stroke="#38BDF8" strokeWidth="2.8" />
          <path d="M 550 280 C 750 278, 860 220, 995 75" fill="none" stroke="#A78BFA" strokeWidth="2.8" />

          <g onClick={() => onInspect('Horizon 1 (70% sumber daya): Pertahankan & perluas bisnis inti penghasil laba dan arus kas sekarang.')} className="cursor-pointer">
            <text x="580" y="92" fill="#34D399" fontSize="11" fontWeight="700">H1 · Bisnis Inti (70%)</text>
          </g>
          <g onClick={() => onInspect('Horizon 2 (20% sumber daya): Skalakan bisnis baru yang telah lolos validasi pilot & SGR.')} className="cursor-pointer">
            <text x="760" y="108" fill="#38BDF8" fontSize="11" fontWeight="700">H2 · Bintang Baru (20%)</text>
          </g>
          <g onClick={() => onInspect('Horizon 3 (10% sumber daya): Eksperimen R&D dan opsi model masa depan berbiaya terkendali.')} className="cursor-pointer">
            <text x="900" y="68" fill="#A78BFA" fontSize="11" fontWeight="700">H3 · Opsi (10%)</text>
          </g>

          <rect x="540" y="315" width="465" height="72" rx="8" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.3" />
          <text x="772" y="342" textAnchor="middle" fill="#FBBF24" fontSize="11" fontWeight="700">
            STAGE-GATE: IDE → PILOT MVP → READINESS & SGR CHECK → SCALE
          </text>
          <text x="772" y="364" textAnchor="middle" fill="#CBD5E1" fontSize="9.8">
            SGR = ROE × (1 - Payout) · Jangan membiayai ekspansi di atas SGR tanpa efisiensi kas atau modal baru.
          </text>
        </g>
      );

    /* 14. CMMI STAIRCASE + EFQM RADAR */
    case 'cmmi-radar':
    default:
      return (
        <g>
          <text x="20" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">A. TANGGA KEMATANGAN CMMI (LEVEL 1 → 5)</text>
          <text x="565" y="28" fill="#F8FAFC" fontSize="13" fontWeight="700">B. SIKLUS EFQM RADAR & AUDIT 4C</text>

          {[
            { lvl: 1, t: 'Lv 1: Initial / Ad-hoc', s: 'Reaktif, bergantung individu', c: '#F43F5E', info: 'Level 1: Proses kacau/tidak terdokumentasi; keberhasilan bergantung kepahlawanan staf senior.' },
            { lvl: 2, t: 'Lv 2: Managed', s: 'Pencatatan dasar proyek/unit', c: '#F59E0B', info: 'Level 2: Mulai disiplin mencatat transaksi, kas, dan pengawasan manajer lokal.' },
            { lvl: 3, t: 'Lv 3: Defined', s: 'SOP, RACI & Kamus KPI Baku', c: '#38BDF8', info: 'Level 3: Standar seragam lintas seluruh unit organisasi dan terintegrasi sistem.' },
            { lvl: 4, t: 'Lv 4: Quantitatively Managed', s: 'Kendali Formula & Statistik', c: '#A78BFA', info: 'Level 4: Pengambilan keputusan dikendalikan data terukur, SPC, & audit bukti.' },
            { lvl: 5, t: 'Lv 5: Optimizing', s: 'Self-Correcting & Kaizen', c: '#10B981', info: 'Level 5: Organisasi pembelajar yang otomatis mendeteksi deviasi, belajar, dan berinovasi.' },
          ].map((st, i) => {
            const x = 24 + i * 86;
            const y = 325 - i * 62;
            return (
              <g key={i} onClick={() => onInspect(st.info)} className="cursor-pointer">
                <rect x={x} y={y} width="175" height="54" rx="7" fill="#131C2E" stroke={st.c} strokeWidth="1.6" />
                <text x={x + 12} y={y + 23} fill={st.c} fontSize="11" fontWeight="700">{st.t}</text>
                <text x={x + 12} y={y + 40} fill="#CBD5E1" fontSize="9.5">{st.s}</text>
              </g>
            );
          })}

          {/* Right: EFQM RADAR Wheel */}
          {[
            { y: 65, t: '1. RESULTS (20%) — Tren KPI & Dampak Nyata', c: '#10B981', info: 'Tetapkan hasil finansial, pelanggan, dan mutu yang ingin dicapai sebelum mendesain sistem.' },
            { y: 145, t: '2. APPROACH (25%) — Desain SOP, Rumus & Kebijakan', c: '#38BDF8', info: 'Apakah rancangan metode memiliki landasan logis dan selaras dengan strategi?' },
            { y: 225, t: '3. DEPLOYMENT (35%) — Cakupan Pelaksanaan Lapangan', c: '#F59E0B', info: 'Bobot terbesar (35%): Seberapa merata sistem benar-benar dijalankan di cabang & shift kerja?' },
            { y: 305, t: '4. ASSESSMENT & REFINEMENT (20%) — Audit 4C & CAPA', c: '#A78BFA', info: 'Uji sampel bukti (Criteria-Condition-Cause-Consequence) memicu pembelajaran & penyempurnaan.' },
          ].map((r, i) => (
            <g key={i} onClick={() => onInspect(r.info)} className="cursor-pointer">
              <rect x="565" y={r.y} width="445" height="64" rx="8" fill="#131C2E" stroke={r.c} strokeWidth="1.5" />
              <text x="585" y={r.y + 37} fill={r.c} fontSize="11" fontWeight="700">{r.t}</text>
            </g>
          ))}
        </g>
      );
  }
}
