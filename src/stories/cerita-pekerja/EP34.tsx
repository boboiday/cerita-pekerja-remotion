import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg } from "../../kit/Backgrounds";

/**
 * EP34 — "PHK Saat Sakit" (24 fps, 1080x1920, 73,02 detik).
 * Format >60 detik (naskah 149 kata; pace 0,49 dtk/kata).
 * Rudi Hartono, 38 th, operator mesin percetakan di Palembang, 9 tahun kerja,
 * gaji Rp4.200.000/bulan. Tiga bulan lalu ia jatuh sakit — surat dokter
 * lengkap, bulan demi bulan. Bulan pertama gajinya dipotong setengah. Bulan
 * kedua HRD memanggilnya: terima surat pemecatan, atau dianggap mengundurkan
 * diri. Kata HRD perusahaan tidak bisa menunggu orang sakit; kalau menolak,
 * namanya dicoret dari daftar karyawan. Dewi, rekan satu shift Rudi,
 * menyimpan semua surat dokter. Hukum: UU 27/2026 Pasal 230 ayat (1) huruf a
 * — sakit menurut keterangan dokter selama belum 12 bulan BUKAN alasan PHK.
 * Ayat (2): PHK karena alasan itu batal demi hukum dan perusahaan wajib
 * mempekerjakan kembali pekerjanya. Pasal 149 ayat (3): upah sakit tetap
 * dibayar 100% 4 bulan pertama, 75% 4 bulan kedua, 50% 4 bulan ketiga, 25%
 * bulan selanjutnya. Pasal 230 ayat (1) huruf j + Pasal 231 huruf m +
 * Pasal 246 (pesangon 2x bila sakit akibat kecelakaan kerja lewat 12 bulan).
 * UU 27/2026 berlaku 28 Okt 2026 (kutip UU 27/2026 saja).
 * VO: Sulafat 73,02 dtk (public/voice_over_ep34.mp3).
 * Word timings dari ep34-captions.json (158 kata, digenerate script —
 * jangan ketik ulang timing manual).
 * 8 shot, batas frame dari word timing aktual (bukan estimasi
 * storyboard): 0/180/351/465/576/779/970/1637/1753. Narasi baris 3
 * dipecah S03/S04; baris 6+7 digabung di S07 (kartu hukum).
 * Kartu hukum S07 langsung pakai dimensi final EP22 (top 60,
 * font 28, margin 18, padding 20/24). Render: GitHub Actions.
 * Set: percetakan Palembang (mesin cetak + tumpukan kertas) + kamar Rudi
 * + meja kerja + ruangan HRD + papan daftar karyawan + lini percetakan
 * + gerbang percetakan.
 */

export const EP34_TOTAL = 1753; // 73,02 s @ 24 fps

/** Rudi: KARAKTER BARU — apron percetakan abu-abu gelap di atas kemeja
 * kerja abu-abu + celana hitam + rambut hitam + name tag "RUDI". */
const RUDI: Look = { body: "#4a4a4a", limbs: "#8a8f98", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "RUDI" };

/** HRD: sosok otoritas — serba hitam, tanpa name tag. */
const HRD: Look = { body: "#1d1d1f", limbs: "#1d1d1f", pants: "#1d1d1f", hair: "#1d1d1f" };

/** Dewi: operator perempuan — apron abu-abu di atas kaos krem + rambut
 * diikat (bun) + name tag "DEWI". */
const DEWI: Look = { body: "#4a4a4a", limbs: "#fdf8ea", pants: "#1d1d1f", hair: "#1d1d1f", bun: true, nameTag: "DEWI" };

const FLOOR = 1400;

/** Word timings dari alignment (ms, absolut). startMs relatif ke awal shot. */
const timedCaptions = (words: [string, number, number][], lineStartMs: number): Caption[] =>
  words.map(([w, s, e], i) => ({
    text: (i ? " " : "") + w,
    startMs: Math.round(s - lineStartMs),
    endMs: Math.round(e - lineStartMs),
    timestampMs: Math.round((s + e) / 2 - lineStartMs),
    confidence: null,
  }));

/** SVG canvas dalam ruang piksel komposisi. */
const Canvas: React.FC<{ children?: React.ReactNode; bg?: string }> = ({ children, bg = "#1e2436" }) => {
  const { width, height } = useVideoConfig();
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
      <StickDefs />
      {children}
    </svg>
  );
};

/** Percetakan Palembang, pagi (digambar inline): dinding krem + papan nama
 * merah + mesin cetak berderet + tumpukan kertas. Dinding sampai y=1400. */
const PrintShopBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    <circle cx={330} cy={300} r={5} fill="#fdf8ea" />
    <circle cx={180} cy={330} r={5} fill="#fdf8ea" />
    {/* papan nama percetakan */}
    <rect x={460} y={200} width={500} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={710} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={38} fill="white" textAnchor="middle">PERCETAKAN</text>
    <text x={710} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— PALEMBANG —</text>
    {/* mesin cetak berderet di latar */}
    {[140, 430, 720].map((x, i) => (
      <g key={x} transform={`translate(${x},940)`}>
        <rect x={-110} y={0} width={220} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={-100} y={26} width={200} height={134} fill="#5c4033" />
        <rect x={-70} y={-90} width={120} height={70} rx={8} fill={["#4a4a4a", "#c0241c", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={5} />
        <circle cx={-10} cy={-55} r={22} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
        <circle cx={40} cy={-55} r={22} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <rect x={-30} y={-30} width={90} height={14} rx={7} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
      </g>
    ))}
    {/* tumpukan kertas */}
    <g transform="translate(920,1180)">
      <rect x={-70} y={-80} width={140} height={160} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <line x1={-50} y1={-50} x2={50} y2={-50} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={-20} x2={50} y2={-20} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={10} x2={50} y2={10} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <rect x={-90} y={-40} width={120} height={120} rx={4} fill="#e8dcc0" stroke={C.ink} strokeWidth={5} />
    </g>
  </g>
);

/** Mesin cetak di atas meja (digambar SETELAH Stick supaya operator
 * berdiri di baliknya). Titik (0,0) = tengah meja. */
const PrintingPress: React.FC = () => (
  <g>
    <rect x={-190} y={0} width={380} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-170} y={26} width={340} height={224} fill="#5c4033" />
    <rect x={-170} y={26} width={340} height={10} fill="#c0241c" />
    {/* badan mesin cetak */}
    <rect x={-120} y={-120} width={200} height={90} rx={10} fill="#4a4a4a" stroke={C.ink} strokeWidth={5} />
    <rect x={-120} y={-120} width={200} height={26} rx={10} fill="#2e2e2e" />
    <circle cx={-40} cy={-75} r={22} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <circle cx={20} cy={-75} r={22} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <circle cx={60} cy={-75} r={14} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <rect x={-130} y={-40} width={16} height={70} fill="#1d1d1f" stroke={C.ink} strokeWidth={3} />
    {/* kertas keluar dari mesin */}
    <rect x={-60} y={-6} width={150} height={22} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <line x1={-40} y1={5} x2={70} y2={5} stroke={C.ink} strokeWidth={3} opacity={0.4} />
  </g>
);

/** Lembar kertas di tangan Rudi (holdF). Titik (0,0) = tengah kertas. */
const PaperSheet: React.FC = () => (
  <g transform="rotate(-8)">
    <rect x={-60} y={-80} width={120} height={160} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <line x1={-40} y1={-50} x2={40} y2={-50} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <line x1={-40} y1={-20} x2={40} y2={-20} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <line x1={-40} y1={10} x2={40} y2={10} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <line x1={-40} y1={40} x2={10} y2={40} stroke={C.ink} strokeWidth={3} opacity={0.4} />
  </g>
);

/** Kartu nama di meja: "RUDI — OPERATOR CETAK". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "RUDI", role = "OPERATOR CETAK" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Surat keterangan dokter di tangan Rudi (holdF, S02). Titik (0,0) = tengah surat. */
const DoctorLetter: React.FC = () => (
  <g>
    <rect x={-150} y={-200} width={300} height={400} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-200} width={300} height={72} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <rect x={-150} y={-138} width={300} height={10} fill="#c0241c" />
    <text x={0} y={-152} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#fdf8ea" textAnchor="middle">SURAT KETERANGAN DOKTER</text>
    <text x={0} y={-84} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">RUDI HARTONO</text>
    <text x={0} y={-50} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">Operator Percetakan</text>
    <line x1={-120} y1={-16} x2={120} y2={-16} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <text x={0} y={36} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">Istirahat total:</text>
    <text x={0} y={76} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">3 bulan</text>
    <text x={0} y={116} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">Surat dokter lengkap</text>
    {/* stempel SAH */}
    <g transform="translate(0,160) rotate(-8)">
      <rect x={-56} y={-26} width={112} height={52} rx={8} fill="none" stroke="#c0241c" strokeWidth={5} />
      <text x={0} y={12} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#c0241c" textAnchor="middle">SAH</text>
    </g>
  </g>
);

/** Kamar Rudi (S02, digambar inline): dinding krem + jendela + tempat tidur
 * + meja kecil + botol obat. Dinding sampai y=1400. */
const BedroomBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* tempat tidur */}
    <rect x={120} y={1080} width={840} height={40} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={140} y={980} width={800} height={100} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={140} y={980} width={800} height={30} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <rect x={160} y={900} width={220} height={80} rx={30} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    {/* meja kecil + botol obat */}
    <rect x={820} y={1120} width={200} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={840} y={1146} width={160} height={254} fill="#4a3428" />
    <g transform="translate(900,1080)">
      <rect x={-22} y={-60} width={44} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      <rect x={-10} y={-76} width={20} height={18} fill="#1d1d1f" stroke={C.ink} strokeWidth={3} />
    </g>
    <g transform="translate(960,1090)">
      <rect x={-18} y={-50} width={36} height={50} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
      <rect x={-8} y={-64} width={16} height={16} fill="#28518b" stroke={C.ink} strokeWidth={3} />
    </g>
  </g>
);

/** Slip gaji di tangan Rudi (holdF, S03). Titik (0,0) = tengah slip. */
const Payslip: React.FC = () => (
  <g>
    <rect x={-140} y={-110} width={280} height={220} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <text x={0} y={-72} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">SLIP GAJI</text>
    <line x1={-110} y1={-52} x2={110} y2={-52} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <text x={0} y={-8} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill={C.ink} textAnchor="middle">Rp 4.200.000</text>
    <line x1={-110} y1={8} x2={110} y2={8} stroke="#c0241c" strokeWidth={6} />
    <text x={0} y={62} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#c0241c" textAnchor="middle">Rp 2.100.000</text>
    <text x={0} y={96} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c0241c" textAnchor="middle">DIPOTONG 50%</text>
  </g>
);

/** Kalkulator di atas meja (S03). Titik (0,0) = tengah kalkulator. */
const Calculator: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-70} y={-90} width={140} height={180} rx={10} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-50} y={-70} width={100} height={40} rx={4} fill="#8fd0a0" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-42} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#1d1d1f" textAnchor="middle">50%</text>
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
      <rect key={`${r}-${c}`} x={-50 + c * 36} y={-10 + r * 36} width={28} height={28} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={2} />
    )))}
  </g>
);

/** Ruangan HRD (digambar inline): dinding krem + pintu + meja + papan nama.
 * Dinding sampai y=1400. */
const HrdOfficeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <text x={920} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">PINTU KELUAR</text>
    {/* papan nama di dinding */}
    <rect x={120} y={240} width={420} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={330} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle">RUANG HRD</text>
    <text x={330} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">PERCETAKAN PALEMBANG</text>
    {/* meja HRD */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* tumpukan kertas di meja */}
    <g transform="translate(300,1080) rotate(-4)">
      <rect x={-70} y={-50} width={140} height={100} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
      <line x1={-50} y1={-24} x2={50} y2={-24} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={2} x2={50} y2={2} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={28} x2={20} y2={28} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    </g>
    {/* jam dinding */}
    <circle cx={660} cy={420} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={660} y1={420} x2={660} y2={384} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={660} y1={420} x2={686} y2={432} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Amplop surat di tangan HRD (holdF, S04). Titik (0,0) = tengah amplop. */
const Envelope: React.FC = () => (
  <g>
    <rect x={-110} y={-80} width={220} height={160} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <path d="M-110,-80 L0,10 L110,-80" fill="none" stroke={C.ink} strokeWidth={5} />
    <path d="M-110,80 L-20,0 L110,80" fill="none" stroke={C.ink} strokeWidth={4} opacity={0.5} />
    <text x={0} y={58} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">SURAT PHK</text>
  </g>
);

/** Papan daftar karyawan (S05, digambar inline): papan putih + 4 nama,
 * nama Rudi dicoret merah. Dinding sampai y=1400. */
const ListBoardBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* papan putih besar */}
    <rect x={80} y={180} width={620} height={760} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={7} />
    <text x={390} y={280} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill={C.ink} textAnchor="middle">DAFTAR KARYAWAN</text>
    <line x1={130} y1={310} x2={650} y2={310} stroke={C.ink} strokeWidth={4} />
    <text x={130} y={400} fontFamily={FONT.mono} fontWeight={700} fontSize={34} fill={C.ink}>1. BUDI — MEKANIK</text>
    <text x={130} y={500} fontFamily={FONT.mono} fontWeight={700} fontSize={34} fill={C.ink}>2. SITI — ADMIN</text>
    <text x={130} y={600} fontFamily={FONT.mono} fontWeight={700} fontSize={34} fill={C.ink}>3. RUDI — OPERATOR</text>
    <line x1={120} y1={588} x2={660} y2={612} stroke="#c0241c" strokeWidth={10} />
    <text x={130} y={700} fontFamily={FONT.mono} fontWeight={700} fontSize={34} fill={C.ink}>4. LINA — PACKING</text>
    <text x={130} y={880} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#c0241c">DICORET: TIDAK BISA MENUNGGU</text>
    {/* jam dinding */}
    <circle cx={880} cy={320} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={880} y1={320} x2={880} y2={284} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={880} y1={320} x2={906} y2={332} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    {/* tumpukan kertas di kanan */}
    <g transform="translate(880,1180)">
      <rect x={-70} y={-80} width={140} height={160} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <line x1={-50} y1={-50} x2={50} y2={-50} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={-20} x2={50} y2={-20} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={10} x2={50} y2={10} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    </g>
  </g>
);

/** Map surat dokter di tangan Dewi (holdF, S06). Titik (0,0) = tengah map. */
const DoctorFolder: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-110} y={-140} width={220} height={280} rx={8} fill="#8a6d3b" stroke={C.ink} strokeWidth={5} />
    <rect x={-110} y={-140} width={220} height={48} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={4} />
    <rect x={-88} y={-60} width={176} height={120} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-16} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle">SURAT</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle">DOKTER</text>
    <text x={0} y={110} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#fdf8ea" textAnchor="middle">RUDI HARTONO</text>
  </g>
);

/** Shot 1 (0–180): percetakan pagi. Rudi di depan mesin cetak memegang
 * lembar kertas; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <PrintShopBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={RUDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="hopeful" lookAt={0.8} holdF={<g transform="translate(30,10)"><PaperSheet /></g>} />
        <g transform="translate(540,1180)">
          <PrintingPress />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Sembilan tahun di percetakan
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Palembang, pagi</div>
      </div>
      <KineticText words={["9 TAHUN KERJA", "GAJI 4,2 JT"]} at={100} stagger={3} top={520} fontSize={64} accent={["9 TAHUN KERJA", "GAJI 4,2 JT"]} />
    </Camera>
  );
};

/** Shot 2 (180–351): kamar Rudi. Rudi duduk di tepi tempat tidur memegang
 * surat dokter; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BedroomBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={RUDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.12, headTilt: 0.15 }} mood="sad" lookAt={0.8} holdF={<g transform={`translate(30,10) scale(${card})`}><DoctorLetter /></g>} />
      </Canvas>
      <KineticText words={["SAKIT 3 BULAN", "SURAT DOKTER LENGKAP"]} at={60} stagger={3} top={680} fontSize={56} accent={["SAKIT 3 BULAN", "SURAT DOKTER LENGKAP"]} />
    </Camera>
  );
};

/** Shot 3 (351–465): meja kerja. Rudi cemas memegang slip gaji;
 * kalkulator di meja; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
        {/* rak arsip di latar */}
        <rect x={120} y={220} width={320} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
        {[280, 420, 560].map((y) => (
          <rect key={y} x={140} y={y} width={280} height={10} fill="#4a3428" />
        ))}
        {[260, 400, 540, 680].map((y) => (
          <rect key={y} x={150} y={y} width={90} height={110} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
        ))}
        <text x={280} y={760} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#fdf8ea" textAnchor="middle">ARSIP GAJI</text>
        {/* meja kerja */}
        <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
        <rect x={0} y={1400} width={1080} height={520} fill="#8a877f" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={RUDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.08, headTilt: 0.12 }} mood="worried" lookAt={0.8} holdF={<g transform="translate(30,10)"><Payslip /></g>} />
        <g transform="translate(760,1090)">
          <Calculator />
        </g>
      </Canvas>
      <KineticText words={["GAJI DIPOTONG", "SETENGAH"]} at={60} stagger={3} top={420} fontSize={56} accent={["GAJI DIPOTONG", "SETENGAH"]} />
    </Camera>
  );
};

/** Shot 4 (465–576): ruangan HRD. HRD marah memegang amplop, Rudi
 * menunduk di latar; stempel SURAT PHK + big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stamp = frame < 55 ? 0 : spring({ frame: frame - 55, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <HrdOfficeBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={RUDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        <Stick x={700} floor={FLOOR} scale={1.05} look={HRD} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} holdF={<g transform="translate(30,10)"><Envelope /></g>} />
      </Canvas>
      {/* stempel merah */}
      <div style={{ position: "absolute", top: 660, left: "50%", transform: `translateX(-50%) rotate(-8deg) scale(${stamp})`, opacity: stamp, border: "8px solid #c0241c", borderRadius: 16, padding: "18px 36px", background: "rgba(192,36,28,0.08)" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 56, color: "#c0241c", letterSpacing: 2 }}>SURAT PHK</div>
      </div>
      <KineticText words={["TERIMA PHK", "ATAU RESIGN"]} at={70} stagger={3} top={1020} fontSize={56} accent={["TERIMA PHK", "ATAU RESIGN"]} />
    </Camera>
  );
};

/** Shot 5 (576–779): papan daftar karyawan. HRD menunjuk nama Rudi yang
 * dicoret merah; Rudi menunduk di latar; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <ListBoardBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#8a877f" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={RUDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.05} look={HRD} pose={{ ...STAND, armF: [1.35, 0.1], armB: [0.2, 0.1], lean: 0.04, headTilt: -0.06 }} mood="angry" lookAt={0.5} />
      </Canvas>
      <KineticText words={["NAMA DICORET", "DARI DAFTAR"]} at={60} stagger={3} top={420} fontSize={56} accent={["NAMA DICORET", "DARI DAFTAR"]} />
    </Camera>
  );
};

/** Shot 6 (779–970): lini percetakan. Dewi cemas memegang map surat dokter;
 * Rudi murung di mesin sebelah; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <PrintShopBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={380} floor={FLOOR} scale={0.95} look={DEWI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} holdF={<g transform="translate(30,10)"><DoctorFolder /></g>} />
        <Stick x={780} floor={FLOOR} scale={0.9} look={RUDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="sad" lookAt={0.8} />
        <g transform="translate(380,1180)">
          <PrintingPress />
        </g>
        <g transform="translate(780,1180)">
          <PrintingPress />
        </g>
        <g transform="translate(300,1330)">
          <NameCard name="DEWI" role="OPERATOR CETAK" />
        </g>
      </Canvas>
      <KineticText words={["DEWI SIMPAN", "SEMUA SURAT"]} at={60} stagger={3} top={420} fontSize={56} accent={["DEWI SIMPAN", "SEMUA SURAT"]} />
    </Camera>
  );
};

/** Item kartu hukum: centang muncul progresif mengikuti narasi. */
const LawItem: React.FC<{ at: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 18, marginTop: 18, transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})`, opacity: s }}>
      <div style={{ flexShrink: 0, width: 50, height: 50, borderRadius: "50%", background: "#c0241c", color: "white", fontFamily: FONT.title, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 2 }}>✓</div>
      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, lineHeight: 1.25, color: C.ink }}>
        {children}
        {big}
      </div>
    </div>
  );
};

/** Shot 7 (970–1637): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 400 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={RUDI}
          pose={{ ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: pointY === 2 ? 0 : -0.04 }}
          mood="determined"
          lookAt={1}
        />
      </svg>
      <div
        style={{
          position: "absolute", left: 400, top: 60, width: 620, background: C.paper, border: `5px solid ${C.ink}`,
          boxShadow: "10px 12px 0 rgba(0,0,0,0.45)", padding: "20px 32px 24px", transform: `scale(${cardIn})`, opacity: cardIn,
        }}
      >
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 230</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>SAKIT ≠ ALASAN PHK</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Sakit &lt;12 bln ≠ dipecat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 a • bukan alasan PHK)</div>
        </LawItem>
        <LawItem at={90}>
          Upah sakit tetap dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 3 • 100% 4 bln pertama)</div>
        </LawItem>
        <LawItem at={180}>
          PHK karena sakit = batal
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2 • wajib pekerjakan kembali)</div>
        </LawItem>
        <LawItem at={270}>
          Sakit kerja = dilindungi
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 j • disabilitas/kecelakaan kerja)</div>
        </LawItem>
        <LawItem at={360}>
          Lewat 12 bln? Pekerja ajukan
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 231 m + 246 • pesangon 2x)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Rudi jalan di depan gerbang percetakan, siang terang. Dewi berdiri di gerbang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang percetakan di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">PERCETAKAN PALEMBANG</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <Stick
          x={880}
          floor={FLOOR}
          scale={0.95}
          look={DEWI}
          pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
          mood="hopeful"
          lookAt={0.5}
        />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RUDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–76): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
const Shot08b: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = frame < 2 ? 0 : spring({ frame: frame - 2, fps, config: { stiffness: 260, damping: 13 } });
  const line = frame < 18 ? 0 : spring({ frame: frame - 18, fps, config: { stiffness: 260, damping: 13 } });
  const q = frame < 36 ? 0 : spring({ frame: frame - 36, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <AbsoluteFill style={{ background: "#1e2436", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 480, width: "100%", textAlign: "center", transform: `scale(${title})`, opacity: title }}>
        <div style={{ fontFamily: FONT.title, fontSize: 118, color: "white", textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>CERITA PEKERJA</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#c9c4b4", marginTop: 16 }}>SETIAP PEKERJA PUNYA CERITA</div>
      </div>
      <div style={{ position: "absolute", top: 780, width: "100%", textAlign: "center", transform: `scale(${line})`, opacity: line, padding: "0 60px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Hakmu dilindungi undang-undang.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah dipecat atau diancam PHK saat sakit? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1637–1753): jalan di depan gerbang -> end card. */
const Shot08: React.FC<{ dur: number }> = () => (
  <>
    <Sequence durationInFrames={40}>
      <Shot08a />
    </Sequence>
    <Sequence from={40}>
      <Shot08b />
    </Sequence>
  </>
);

export const EP34: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 180, words: timedCaptions([["Rudi", 0, 380], ["sudah", 380, 800], ["sembilan", 800, 1160], ["tahun", 1160, 1660], ["bekerja", 1660, 2220], ["di", 2220, 2360], ["percetakan", 2360, 2800], ["ini,", 2800, 3140], ["di", 3500, 3660], ["Palembang,", 3660, 4160], ["gajinya", 4600, 5060], ["empat", 5060, 5364], ["juta", 5364, 5668], ["dua", 5668, 5972], ["ratus", 5972, 6276], ["ribu", 6276, 6580], ["sebulan.", 6580, 7120]], 0), yellow: ["SEMBILAN", "TAHUN"] },
    { start: 180, end: 351, words: timedCaptions([["Tiga", 7500, 7720], ["bulan", 7720, 8020], ["lalu,", 8020, 8400], ["Rudi", 8700, 8840], ["jatuh", 8840, 9180], ["sakit.", 9180, 9620], ["Dokter", 9900, 10260], ["menyuruhnya", 10260, 10820], ["istirahat,", 10820, 11460], ["surat", 11820, 12080], ["keterangannya", 12080, 12580], ["lengkap,", 12580, 12980], ["bulan", 13300, 13640], ["demi", 13640, 13820], ["bulan.", 13820, 14280]], 7500), yellow: ["SAKIT", "DOKTER"] },
    { start: 351, end: 465, words: timedCaptions([["Bulan", 14640, 14900], ["pertama,", 14900, 15140], ["gajinya", 15520, 15760], ["dipotong", 15760, 16180], ["setengah.", 16180, 16660], ["Bulan", 17000, 17280], ["kedua,", 17280, 17640], ["HRD", 17960, 18340], ["memanggilnya.", 18340, 18960]], 14640), yellow: ["DIPOTONG", "SETENGAH"] },
    { start: 465, end: 576, words: timedCaptions([["Pilihannya", 19360, 19800], ["cuma", 19800, 20000], ["satu,", 20000, 20380], ["terima", 20820, 21080], ["surat", 21080, 21420], ["pemecatan", 21420, 22060], ["atau", 22060, 22540], ["dianggap", 22540, 23100], ["mengundurkan", 23100, 23580], ["diri.", 23580, 23980]], 19360), yellow: ["SURAT", "PEMECATAN"] },
    { start: 576, end: 779, words: timedCaptions([["Kata", 23980, 24580], ["HRD,", 24580, 25180], ["perusahaan", 25660, 26380], ["tidak", 26380, 26600], ["bisa", 26600, 27000], ["menunggu", 27000, 27440], ["orang", 27440, 27640], ["sakit.", 27640, 28140], ["Kalau", 28400, 28640], ["Rudi", 28640, 28920], ["menolak,", 28920, 29520], ["namanya", 29860, 30260], ["dicoret", 30260, 30700], ["dari", 30700, 31020], ["daftar", 31020, 31440], ["karyawan.", 31440, 31900]], 23980), yellow: ["DICORET", "KARYAWAN."] },
    { start: 779, end: 970, words: timedCaptions([["Dewi,", 32440, 32920], ["rekan", 33300, 33580], ["satu", 33580, 33860], ["shift", 33860, 34100], ["Rudi,", 34100, 34400], ["menyimpan", 34840, 35340], ["semua", 35340, 35640], ["surat", 35640, 36000], ["dokter.", 36000, 36420], ["Tahun", 36740, 37020], ["lalu,", 37020, 37400], ["rekan", 37820, 38080], ["lain", 38080, 38300], ["dipecat", 38300, 38780], ["dengan", 38780, 39080], ["cara", 39080, 39440], ["yang", 39440, 39640], ["sama.", 39640, 39880]], 32440), yellow: ["DEWI,", "SURAT"] },
    { start: 970, end: 1637, words: timedCaptions([["Rudi", 40400, 40660], ["tidak", 40660, 40920], ["gentar,", 40920, 41360], ["karena", 41720, 42000], ["menurut", 42000, 42640], ["Undang-undang", 42640, 43200], ["nomor", 43200, 43500], ["dua", 43500, 43640], ["puluh", 43640, 43780], ["tujuh", 43780, 43920], ["tahun", 43920, 44600], ["dua", 44600, 44816], ["ribu", 44816, 45032], ["dua", 45032, 45248], ["puluh", 45248, 45464], ["enam", 45464, 45680], ["pasal", 46200, 46560], ["dua", 46560, 46650], ["ratus", 46650, 46740], ["tiga", 46740, 46830], ["puluh", 46830, 46920], ["ayat", 46920, 47760], ["satu", 47760, 48080], ["huruf", 48080, 48480], ["a:", 48480, 48720], ["pekerja", 48720, 49520], ["yang", 49520, 49640], ["sakit", 49640, 50060], ["menurut", 50060, 50460], ["keterangan", 50460, 50800], ["dokter,", 50800, 51300], ["selama", 51700, 52000], ["belum", 52000, 52240], ["dua", 52240, 52450], ["belas", 52450, 52660], ["bulan,", 52660, 53120], ["tidak", 53380, 53620], ["boleh", 53620, 53880], ["dipecat.", 53880, 54660], ["Pemutusan", 54740, 55440], ["hubungan", 55440, 55980], ["kerja", 55980, 56460], ["karena", 56460, 56760], ["alasan", 56760, 57240], ["itu", 57240, 57640], ["batal", 57640, 58300], ["demi", 58300, 58500], ["hukum,", 58500, 58980], ["perusahaan", 59280, 60080], ["wajib", 60080, 60520], ["mempekerjakan", 60520, 61240], ["kembali", 61240, 61700], ["pekerjanya.", 61700, 62360], ["Selama", 62840, 63120], ["sakit,", 63120, 63680], ["upahnya", 63940, 64500], ["tetap", 64500, 64880], ["dibayar", 64880, 65380], ["seratus", 65380, 66040], ["persen", 66040, 66600], ["empat", 66600, 67180], ["bulan", 67180, 67460], ["pertama.", 67460, 67720]], 40400), yellow: ["TIDAK", "DIPECAT."] },
    { start: 1637, end: 1753, words: timedCaptions([["Kalau", 68220, 68460], ["kamu", 68460, 68780], ["dipecat", 68780, 69240], ["saat", 69240, 69440], ["sakit,", 69440, 69980], ["jangan", 70200, 70380], ["diam.", 70380, 70700], ["Hakmu", 71140, 71580], ["dilindungi", 71580, 72200], ["undang-undang.", 72200, 72780]], 68220), yellow: ["HAKMU", "UNDANG-UNDANG."] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep34.mp3")} />
      <Sequence durationInFrames={180}>
        <Shot01 dur={180} />
      </Sequence>
      <Sequence from={180} durationInFrames={171}>
        <Shot02 dur={171} />
      </Sequence>
      <Sequence from={351} durationInFrames={114}>
        <Shot03 dur={114} />
      </Sequence>
      <Sequence from={465} durationInFrames={111}>
        <Shot04 dur={111} />
      </Sequence>
      <Sequence from={576} durationInFrames={203}>
        <Shot05 dur={203} />
      </Sequence>
      <Sequence from={779} durationInFrames={191}>
        <Shot06 dur={191} />
      </Sequence>
      <Sequence from={970} durationInFrames={667}>
        <Shot07 />
      </Sequence>
      <Sequence from={1637}>
        <Shot08 dur={116} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
