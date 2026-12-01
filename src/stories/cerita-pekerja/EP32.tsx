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
 * EP32 — "Cuti Bersama Potong Cuti Tahunan" (24 fps, 1080x1920, 72,53 detik).
 * Format >60 detik (naskah 148 kata; pace 0,49 dtk/kata).
 * Sari Wijaya, 26 th, kasir toko elektronik di Surabaya, 2 tahun kerja,
 * gaji Rp4.200.000/bulan. Sejak awal tahun ia sudah menghitung: 12 hari
 * cuti tahunan untuk pulang kampung menemui ibunya. Lalu HRD mengumumkan
 * cuti bersama 4 hari — dipotong dari jatah cutinya. 12 − 4 = 8. Rencana
 * pulang 10 hari langsung berantakan. Kata HRD, sudah biasa. Padahal
 * aturannya sudah berubah.
 * Hukum: UU 27/2026 Pasal 118 ayat (6) — cuti bersama yang ditetapkan
 * pemerintah pusat TIDAK mengurangi hak cuti tahunan pekerja. Ayat (5):
 * cuti tahunan paling sedikit 12 hari kerja setelah 12 bulan kerja
 * terus-menerus. Pasal 282 ayat (1): pemberi kerja yang tidak memberikan
 * waktu istirahat dan cuti (Pasal 118 ayat 1, 2, atau 5) dipidana paling
 * lama 1 tahun penjara dan/atau denda paling banyak kategori II
 * (Rp10 juta). Aturan lama SE Menaker M/3/HK.04/IV/2022 (cuti bersama
 * dipotong dari cuti tahunan) sudah dibalik. UU 27/2026 berlaku
 * 28 Okt 2026 (kutip UU 27/2026 saja).
 * VO: Sulafat 72,53 dtk (public/voice_over_ep32.mp3).
 * Word timings dari alignment.json faster-whisper small (144 token;
 * koreksi: "undang"+"-undang"->Undang-undang, "di"+"kurangi"->dikurangi,
 * "sari"->Sari, digit -> kata terucap: 12, 4, 26, 2, 12, 4, 8, 10, 27,
 * 2026, 118, 6, 12, 1, 12 — rentang waktu token digit dibagi rata ke kata
 * hasil ekspansi; total caption 156 kata).
 * 8 shot, batas frame dari word timing aktual (bukan estimasi
 * storyboard): 0/165/327/498/653/820/1332/1500/1741.
 * Kartu hukum S07 langsung pakai dimensi final EP22 (top 60,
 * font 28, margin 18, padding 20/24). Render: GitHub Actions.
 * Set: kos pagi Sari (tempat tidur + kalender dinding + jendela pagi)
 * + papan pengumuman HRD full-text + toko elektronik Surabaya (rak TV/HP
 * + meja kasir) + kalender dicoret + formulir + meja + HP + buku UU
 * + timbangan keadilan.
 */

export const EP32_TOTAL = 1741; // 72,53 s @ 24 fps

/** Sari: KARAKTER BARU — apron toko merah di atas kaos putih + celana hitam
 * + rambut hitam + name tag "SARI". Kit tidak punya ponytail/apron:
 * body merah = apron, limbs putih = lengan kaos, bun = rambut diikat
 * ke belakang (pendekatan terdekat untuk kuncir kuda). */
const SARI: Look = { body: "#c0241c", limbs: "#fdf8ea", pants: "#1d1d1f", hair: "#1d1d1f", bun: true, nameTag: "SARI" };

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

/** Kalender dinding kecil (S01): grid 7x4, beberapa tanggal dicoret merah. Titik (0,0) = tengah kalender. */
const WallCalendar: React.FC<{ crossed?: number[] }> = ({ crossed = [3, 9, 12, 18] }) => (
  <g>
    <rect x={-130} y={-170} width={260} height={340} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-130} y={-170} width={260} height={56} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <rect x={-130} y={-124} width={260} height={10} fill="#c0241c" />
    <text x={0} y={-132} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">2026</text>
    {Array.from({ length: 28 }).map((_, i) => {
      const col = i % 7;
      const row = Math.floor(i / 7);
      const cx = -104 + col * 32;
      const cy = -92 + row * 40;
      const isCrossed = crossed.includes(i + 1);
      return (
        <g key={i}>
          <rect x={cx} y={cy} width={26} height={32} fill={isCrossed ? "#f7e8b0" : "#fdf8ea"} stroke={C.ink} strokeWidth={2} />
          <text x={cx + 13} y={cy + 23} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill={C.ink} textAnchor="middle">{i + 1}</text>
          {isCrossed ? (
            <g stroke="#c0241c" strokeWidth={4} strokeLinecap="round">
              <line x1={cx + 2} y1={cy + 2} x2={cx + 24} y2={cy + 30} />
              <line x1={cx + 24} y1={cy + 2} x2={cx + 2} y2={cy + 30} />
            </g>
          ) : null}
        </g>
      );
    })}
  </g>
);

/** Kos Sari, pagi (digambar inline): dinding krem + jendela pagi + tempat tidur + kalender dinding. Dinding sampai y=1400. */
const KosBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    <circle cx={330} cy={300} r={5} fill="#fdf8ea" />
    <circle cx={180} cy={330} r={5} fill="#fdf8ea" />
    {/* kalender dinding */}
    <g transform="translate(760,380)">
      <WallCalendar crossed={[3, 9, 12]} />
    </g>
    {/* tempat tidur */}
    <rect x={80} y={1150} width={560} height={90} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
    <rect x={80} y={1150} width={560} height={40} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={100} y={1080} width={180} height={70} rx={20} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={80} y={1240} width={560} height={160} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    {/* poster kecil di dinding */}
    <rect x={880} y={620} width={120} height={160} rx={6} fill="#28518b" stroke={C.ink} strokeWidth={5} />
    <text x={940} y={700} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">PULANG</text>
    <text x={940} y={740} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">KAMPUNG</text>
  </g>
);

/** Pena merah di tangan Sari (holdF). Titik (0,0) = tengah pena. */
const RedPen: React.FC = () => (
  <g transform="rotate(24)">
    <rect x={-70} y={-9} width={140} height={18} rx={9} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <path d="M70,-9 L94,0 L70,9 Z" fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Toko elektronik Surabaya (digambar inline): rak TV + rak HP + papan nama. Dinding sampai y=1400. */
const StoreBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* lampu langit-langit */}
    {[180, 540, 900].map((x) => (
      <rect key={x} x={x - 90} y={60} width={180} height={36} rx={18} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    ))}
    {/* papan nama toko */}
    <rect x={240} y={140} width={600} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={206} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill="white" textAnchor="middle">TOKO ELEKTRONIK</text>
    <text x={540} y={272} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— SURABAYA —</text>
    {/* rak TV kiri */}
    <g>
      <rect x={60} y={340} width={380} height={760} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[480, 700, 920].map((y) => (
        <rect key={y} x={60} y={y} width={380} height={18} fill="#4a3428" stroke={C.ink} strokeWidth={4} />
      ))}
      {[380, 600, 820].map((y, i) => (
        <g key={y}>
          <rect x={90 + (i % 2) * 40} y={y - 90} width={280} height={120} rx={6} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
          <rect x={104 + (i % 2) * 40} y={y - 78} width={252} height={96} fill={i % 2 ? "#7fb3d5" : "#5d93c9"} stroke={C.ink} strokeWidth={3} />
          <text x={230 + (i % 2) * 40} y={y - 20} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">TV {32 + i * 11}&quot;</text>
        </g>
      ))}
    </g>
    {/* rak HP kanan */}
    <g>
      <rect x={640} y={340} width={380} height={760} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[480, 700, 920].map((y) => (
        <rect key={y} x={640} y={y} width={380} height={18} fill="#4a3428" stroke={C.ink} strokeWidth={4} />
      ))}
      {[390, 500, 610, 720, 830, 940].map((y, i) => (
        <rect key={y} x={680 + (i % 3) * 110} y={y - 66} width={56} height={96} rx={8} fill={["#28518b", "#c0241c", "#3f7a4a"][i % 3]} stroke={C.ink} strokeWidth={4} />
      ))}
      {/* label harga */}
      <rect x={680} y={500} width={90} height={34} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
      <text x={725} y={524} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill={C.ink} textAnchor="middle">2,5 JT</text>
      <rect x={880} y={730} width={90} height={34} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
      <text x={925} y={754} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill={C.ink} textAnchor="middle">1,8 JT</text>
    </g>
    {/* jam dinding toko */}
    <circle cx={540} cy={420} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={540} y1={420} x2={540} y2={384} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={540} y1={420} x2={566} y2={432} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Scanner barcode di tangan Sari (holdF). Titik (0,0) = tengah scanner. */
const Scanner: React.FC = () => (
  <g>
    <rect x={-30} y={-52} width={60} height={70} rx={10} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-20} y={-42} width={40} height={26} rx={4} fill="#c0241c" />
    <rect x={-14} y={18} width={28} height={44} rx={6} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
    <line x1={-24} y1={18} x2={-40} y2={34} stroke="#c0241c" strokeWidth={4} strokeLinecap="round" />
    <line x1={-12} y1={20} x2={-22} y2={34} stroke="#c0241c" strokeWidth={4} strokeLinecap="round" />
    <line x1={0} y1={20} x2={-4} y2={36} stroke="#c0241c" strokeWidth={4} strokeLinecap="round" />
  </g>
);

/** Meja kasir (digambar SETELAH Stick supaya Sari berdiri di baliknya). */
const CashierCounter: React.FC = () => (
  <g>
    <rect x={140} y={1150} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1176} width={760} height={224} fill="#5c4033" />
    <rect x={180} y={1200} width={720} height={10} fill="#c0241c" />
    {/* mesin kasir di atas meja */}
    <g transform="translate(250,1100)">
      <rect x={-70} y={-50} width={140} height={100} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
      <rect x={-54} y={-38} width={108} height={56} fill="#7fb3d5" stroke={C.ink} strokeWidth={3} />
      <text x={0} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">12.000</text>
    </g>
    {/* struk keluar dari mesin */}
    <g transform="translate(360,1060) rotate(4)">
      <rect x={-34} y={-60} width={68} height={110} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
      <line x1={-22} y1={-36} x2={22} y2={-36} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-22} y1={-16} x2={22} y2={-16} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-22} y1={4} x2={10} y2={4} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    </g>
  </g>
);

/** Kartu nama di meja: "SARI — KASIR TOKO". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "SARI", role = "KASIR TOKO" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Kalender besar dengan hari dicoret + kertas "12 − 4 = 8" (S04). */
const CrossedCalendarBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* kalender besar di dinding */}
    <g transform="translate(540,480)">
      <rect x={-330} y={-300} width={660} height={600} rx={12} fill="#fdf8ea" stroke={C.ink} strokeWidth={7} />
      <rect x={-330} y={-300} width={660} height={90} rx={12} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
      <rect x={-330} y={-220} width={660} height={10} fill="#c0241c" />
      <text x={0} y={-240} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill="#fdf8ea" textAnchor="middle">CUTI TAHUNAN 2026</text>
      {Array.from({ length: 12 }).map((_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const cx = -264 + col * 160;
        const cy = -160 + row * 140;
        const isCrossed = [0, 1, 2, 3].includes(i);
        return (
          <g key={i}>
            <rect x={cx} y={cy} width={130} height={110} fill={isCrossed ? "#f7e8b0" : "#fdf8ea"} stroke={C.ink} strokeWidth={4} />
            <text x={cx + 65} y={cy + 68} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill={C.ink} textAnchor="middle">{i + 1}</text>
            {isCrossed ? (
              <g stroke="#c0241c" strokeWidth={9} strokeLinecap="round">
                <line x1={cx + 8} y1={cy + 8} x2={cx + 122} y2={cy + 102} />
                <line x1={cx + 122} y1={cy + 8} x2={cx + 8} y2={cy + 102} />
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
    {/* kertas hitungan di bawah kalender */}
    <g transform="translate(540,1010)">
      <rect x={-260} y={-60} width={520} height={120} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <text x={0} y={22} fontFamily={FONT.mono} fontWeight={800} fontSize={56} fill="#c0241c" textAnchor="middle">12 − 4 = 8</text>
    </g>
  </g>
);

/** Formulir cuti kecil di tangan Sari (holdF). Titik (0,0) = tengah formulir. */
const CutiFormMini: React.FC = () => (
  <g>
    <rect x={-70} y={-90} width={140} height={180} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={-70} y={-90} width={140} height={30} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-68} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill="#fdf8ea" textAnchor="middle">FORMULIR CUTI</text>
    <line x1={-50} y1={-30} x2={50} y2={-30} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <line x1={-50} y1={0} x2={50} y2={0} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <line x1={-50} y1={30} x2={50} y2={30} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    <text x={0} y={70} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#c0241c" textAnchor="middle">8 HARI</text>
  </g>
);

/** HP di tangan Sari (S05, holdF). Titik (0,0) = tengah HP. */
const Phone: React.FC = () => (
  <g>
    <rect x={-34} y={-58} width={68} height={116} rx={10} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-26} y={-46} width={52} height={84} rx={6} fill="#bfe3f2" />
    <text x={0} y={-14} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill="#28518b" textAnchor="middle">UU 27/2026</text>
    <text x={0} y={8} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill="#28518b" textAnchor="middle">PASAL 118</text>
    <text x={0} y={28} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">AYAT 6</text>
  </g>
);

/** Formulir cuti + pena tak disentuh (S05). Titik (0,0) = tengah formulir. */
const CutiForm: React.FC = () => (
  <g>
    <rect x={-190} y={-250} width={380} height={500} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-250} width={380} height={64} rx={10} fill="#c0241c" />
    <rect x={-190} y={-206} width={380} height={20} fill="#c0241c" />
    <text x={0} y={-206} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">FORMULIR CUTI</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">CUTI TAHUNAN — 8 HARI</text>
    <line x1={-140} y1={-80} x2={140} y2={-80} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={-40} x2={140} y2={-40} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={0} x2={140} y2={0} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={40} x2={140} y2={40} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <text x={0} y={110} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TANDA TANGAN:</text>
    <rect x={-120} y={140} width={240} height={60} rx={6} fill="none" stroke="#c0241c" strokeWidth={4} strokeDasharray="12 8" />
    <text x={0} y={180} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#c0241c" textAnchor="middle">BELUM DIISI</text>
  </g>
);

/** Pena tergeletak di samping formulir (S05). Titik (0,0) = tengah pena. */
const Pen: React.FC = () => (
  <g transform="rotate(18)">
    <rect x={-90} y={-10} width={180} height={20} rx={10} fill="#28518b" stroke={C.ink} strokeWidth={4} />
    <path d="M90,-10 L118,0 L90,10 Z" fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Timbangan keadilan + cap stempel + surat di atas meja (S06). */
const JusticeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#2f2122" />
    {/* timbangan keadilan di latar */}
    <g transform="translate(540,420)">
      <rect x={-8} y={-160} width={16} height={320} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={-190} y={-160} width={380} height={16} rx={8} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <circle cx={0} cy={-160} r={18} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <line x1={-180} y1={-144} x2={-240} y2={-60} stroke={C.ink} strokeWidth={4} />
      <line x1={-180} y1={-144} x2={-120} y2={-60} stroke={C.ink} strokeWidth={4} />
      <path d="M-240,-60 A60,60 0 0 0 -120,-60 Z" fill="#c9a86a" stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-144} x2={120} y2={-60} stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-144} x2={240} y2={-60} stroke={C.ink} strokeWidth={4} />
      <path d="M120,-60 A60,60 0 0 0 240,-60 Z" fill="#c9a86a" stroke={C.ink} strokeWidth={4} />
      <rect x={-90} y={160} width={180} height={20} rx={6} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* meja */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* surat di atas meja */}
    <g transform="translate(760,1060) rotate(6)">
      <rect x={-70} y={-90} width={140} height={180} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <line x1={-50} y1={-50} x2={50} y2={-50} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={-20} x2={50} y2={-20} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={10} x2={50} y2={10} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    </g>
    {/* cap stempel merah "12 HARI" */}
    <g transform="translate(300,1060) rotate(-10)">
      <rect x={-100} y={-40} width={200} height={80} rx={8} fill="none" stroke="#c0241c" strokeWidth={6} />
      <text x={0} y={16} fontFamily={FONT.mono} fontWeight={800} fontSize={36} fill="#c0241c" textAnchor="middle">12 HARI</text>
    </g>
  </g>
);

/** Buku UU berlabel UU 27/2026 PASAL 118 (di tangan S06). */
const Pasal118Book: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
        <rect x={-28} y={-40} width={56} height={16} rx={4} fill="#8a1a12" />
        <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">118</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
      <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#8a1a12" stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={11} fill="#fdf8ea" textAnchor="middle">UU 27/2026</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">118</text>
      <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
      <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** Shot 1 (0–165): kos pagi. Sari duduk di tepi tempat tidur menandai kalender dengan pena merah; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <KosBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={SARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="hopeful" lookAt={0.8} holdF={<g transform="translate(30,10)"><RedPen /></g>} />
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Dua belas hari cuti tahunan
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>kos Sari • Surabaya, pagi</div>
      </div>
      <KineticText words={["DUA BELAS HARI", "CUTI TAHUNAN"]} at={100} stagger={3} top={520} fontSize={64} accent={["DUA BELAS HARI", "CUTI TAHUNAN"]} />
    </Camera>
  );
};

/** Shot 2 (165–327): papan pengumuman HRD penuh — header merah, kertas putih + stempel "DIPOTONG 4 HARI". */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p1 = frame < 10 ? 0 : spring({ frame: frame - 10, fps, config: { stiffness: 260, damping: 13 } });
  const stamp = frame < 55 ? 0 : spring({ frame: frame - 55, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="static">
      <AbsoluteFill style={{ background: "#8a5a34" }}>
        {/* papan pengumuman */}
        <div style={{ position: "absolute", top: 180, left: 60, width: 960, background: "#fdf8ea", borderRadius: 12, boxShadow: "0 10px 0 rgba(0,0,0,0.35)", overflow: "hidden", transform: `scale(${p1})`, opacity: p1 }}>
          <div style={{ background: "#c0241c", padding: "26px 34px", display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ width: 72, height: 72, borderRadius: "50%", background: "white", color: "#c0241c", fontFamily: FONT.mono, fontWeight: 800, fontSize: 36, display: "flex", alignItems: "center", justifyContent: "center" }}>!</div>
            <div>
              <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 42, color: "white" }}>PENGUMUMAN HRD</div>
              <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 26, color: "#f7c9c4" }}>toko elektronik • Surabaya</div>
            </div>
          </div>
          <div style={{ padding: "36px 40px" }}>
            <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 38, color: C.ink, lineHeight: 1.4 }}>
              Bulan ini ada cuti bersama 4 hari — dipotong dari jatah cuti tahunan.
            </div>
            <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 26, color: "#6b675f", marginTop: 18 }}>Berlaku untuk semua karyawan toko.</div>
          </div>
        </div>
        {/* stempel merah */}
        <div style={{ position: "absolute", top: 660, left: "50%", transform: `translateX(-50%) rotate(-8deg) scale(${stamp})`, opacity: stamp, border: "8px solid #c0241c", borderRadius: 16, padding: "18px 36px", background: "rgba(192,36,28,0.08)" }}>
          <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 56, color: "#c0241c", letterSpacing: 2 }}>DIPOTONG 4 HARI</div>
        </div>
      </AbsoluteFill>
      <KineticText words={["DIPOTONG", "4 HARI"]} at={70} stagger={3} top={1020} fontSize={56} accent={["DIPOTONG", "4 HARI"]} />
    </Camera>
  );
};

/** Shot 3 (327–498): toko elektronik Surabaya. Sari di balik meja kasir memegang scanner; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <StoreBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#8a877f" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={SARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.02, headTilt: frame < 90 ? 0 : -0.06 }} mood={frame < 90 ? "hopeful" : "determined"} lookAt={0.8} holdF={<g transform="translate(30,10)"><Scanner /></g>} />
        <CashierCounter />
        <g transform="translate(760,1100)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["KASIR TOKO,", "2 TAHUN KERJA"]} at={60} stagger={3} top={680} fontSize={56} accent={["KASIR TOKO,", "2 TAHUN KERJA"]} />
    </Camera>
  );
};

/** Shot 4 (498–653): kalender dicoret merah. Sari menatap kalender memegang formulir cuti; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const form = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <CrossedCalendarBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={330} floor={FLOOR} scale={0.95} look={SARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: -0.03, headTilt: 0.12 }} mood="sad" lookAt={0.8} holdF={<g transform={`translate(30,10) scale(${form})`}><CutiFormMini /></g>} />
      </Canvas>
      <KineticText words={["12 − 4 = 8,", "RENCANA BATAL"]} at={60} stagger={3} top={420} fontSize={56} accent={["12 − 4 = 8,", "RENCANA BATAL"]} />
    </Camera>
  );
};

/** Shot 5 (653–820): meja Sari. HP di tangan, formulir + pena tak disentuh di
 * foreground; Sari duduk, kalender di latar. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#2f2122">
        <rect x={0} y={0} width={1080} height={1400} fill="#39424e" />
        {/* kalender kecil di latar */}
        <g transform="translate(850,330)">
          <WallCalendar crossed={[3, 9, 12, 18]} />
        </g>
        {/* meja */}
        <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
        <g transform="translate(540,880)">
          <CutiForm />
        </g>
        <g transform="translate(830,1180)">
          <Pen />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={1.05} look={SARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.08 }} mood="determined" lookAt={1} holdF={<g transform="translate(30,10)"><Phone /></g>} />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Kata HRD, sudah biasa
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>tapi aturannya sudah berubah</div>
      </div>
      <KineticText words={["SUDAH BIASA?", "ATURAN BERUBAH"]} at={30} stagger={3} top={520} fontSize={64} accent={["SUDAH BIASA?", "ATURAN BERUBAH"]} />
    </Camera>
  );
};

/** Shot 6 (820–1332): klimaks. Sari jalan masuk lalu mengangkat buku UU 27/2026
 * PASAL 118; timbangan keadilan + cap 12 HARI di latar. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <JusticeBg />
        <g transform="translate(560,1090)">
          {frame < 50 ? <Pasal118Book big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={SARI}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <Pasal118Book /> : undefined}
        />
      </Canvas>
      <KineticText words={["TIDAK MENGURANGI", "HAK CUTI"]} at={50} stagger={3} top={420} fontSize={64} accent={["TIDAK MENGURANGI", "HAK CUTI"]} />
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

/** Shot 7 (1332–1500): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 50 ? 0 : frame < 100 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={SARI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 118 · 282</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>CUTI BERSAMA ≠ POTONG CUTI TAHUNAN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Cuti tahunan min. 12 hari
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 5 • setelah 12 bulan kerja)</div>
        </LawItem>
        <LawItem at={20}>
          Cuti bersama ≠ potong cuti
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 6 • tidak mengurangi hak)</div>
        </LawItem>
        <LawItem at={40}>
          Aturan lama sudah berubah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(SE Menaker 2022 • dulu dipotong, kini tidak)</div>
        </LawItem>
        <LawItem at={60}>
          Tidak beri cuti = pidana
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 282 ayat 1 • max 1 tahun penjara)</div>
        </LawItem>
        <LawItem at={80}>
          Denda kategori II
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 282 ayat 1 • max Rp10 juta)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Sari jalan di depan toko elektronik, siang terang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 110], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={110} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* etalase kaca toko di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#bfe3f2" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={120} y={1020} width={160} height={120} rx={6} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
          <rect x={134} y={1032} width={132} height={96} fill="#7fb3d5" stroke={C.ink} strokeWidth={3} />
          <rect x={660} y={1240} width={90} height={130} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
          <rect x={790} y={1240} width={90} height={130} rx={8} fill="#28518b" stroke={C.ink} strokeWidth={4} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">TOKO ELEKTRONIK SURABAYA</text>
        </g>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={SARI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
      <KineticText words={["HAKMU TETAP", "DUA BELAS HARI"]} at={30} stagger={3} top={520} fontSize={52} accent={["HAKMU TETAP", "DUA BELAS HARI"]} />
    </Camera>
  );
};

/** Shot 8b (0–131): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Hakmu tetap dua belas hari.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Cuti tahunanmu pernah dipotong cuti bersama? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1500–1741): kembali -> end card. */
const Shot08: React.FC<{ dur: number }> = () => (
  <>
    <Sequence durationInFrames={110}>
      <Shot08a />
    </Sequence>
    <Sequence from={110}>
      <Shot08b />
    </Sequence>
  </>
);

export const EP32: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 165, words: timedCaptions([["Sari", 0, 340], ["sudah", 340, 660], ["menghitungnya", 660, 1380], ["sejak", 1380, 1820], ["awal", 1820, 2100], ["tahun,", 2100, 2380], ["Dua", 2880, 3050], ["belas", 3050, 3220], ["hari", 3220, 3740], ["cuti", 3740, 4080], ["tahunan", 4080, 4660], ["untuk", 4660, 5200], ["pulang", 5200, 5540], ["kampung", 5540, 5980], ["menemui", 5980, 6400], ["ibunya,", 6400, 6860]], 0), yellow: ["DUA", "BELAS"] },
    { start: 165, end: 327, words: timedCaptions([["lalu", 7100, 7640], ["datang", 7640, 7980], ["pengumuman", 7980, 8500], ["dari", 8500, 8720], ["HRD,", 8720, 9240], ["bulan", 9700, 10020], ["ini", 10020, 10260], ["ada", 10260, 10500], ["cuti", 10500, 10780], ["bersama", 10780, 11160], ["empat", 11160, 11400], ["hari,", 11400, 11780], ["dipotong", 12120, 12620], ["dari", 12620, 12820], ["jatah", 12820, 13180], ["cutinya.", 13180, 13620]], 7100), yellow: ["CUTI", "BERSAMA"] },
    { start: 327, end: 498, words: timedCaptions([["Sari", 14040, 14320], ["Wijaya,", 14320, 14780], ["dua", 15180, 15307], ["puluh", 15307, 15433], ["enam", 15433, 15560], ["tahun,", 15560, 16100], ["kasir", 16560, 16880], ["toko", 16880, 17120], ["elektronik", 17120, 17720], ["di", 17720, 17840], ["Surabaya.", 17840, 18260], ["Sudah", 18740, 19080], ["dua", 19080, 19220], ["tahun,", 19220, 19600], ["ia", 19840, 19980], ["bekerja", 19980, 20400], ["di", 20400, 20520], ["sana.", 20520, 20760]], 14040), yellow: ["KASIR", "TOKO"] },
    { start: 498, end: 653, words: timedCaptions([["Dua", 20760, 21160], ["belas", 21160, 21560], ["dikurangi", 21560, 22520], ["empat,", 22520, 22960], ["tinggal", 23280, 23660], ["delapan,", 23660, 24100], ["rencana", 24620, 25020], ["pulang", 25020, 25360], ["sepuluh", 25360, 25620], ["hari", 25620, 26040], ["langsung", 26040, 26580], ["berantakan,", 26580, 27200]], 20760), yellow: ["DELAPAN", "BERANTAKAN"] },
    { start: 653, end: 820, words: timedCaptions([["kata", 27600, 27880], ["HRD", 27880, 28360], ["sudah", 28360, 28720], ["biasa.", 28720, 29220], ["Cuti", 29800, 30060], ["bersama", 30060, 30520], ["memang", 30520, 30800], ["dipotong", 30800, 31380], ["dari", 31380, 31560], ["cuti", 31560, 31840], ["tahunan,", 31840, 32300], ["tapi", 32600, 32980], ["aturannya", 32980, 33520], ["sudah", 33520, 33740], ["berubah.", 33740, 34160]], 27600), yellow: ["HRD", "BERUBAH"] },
    { start: 820, end: 1332, words: timedCaptions([["Karena", 34540, 34880], ["menurut", 34880, 35440], ["Undang-undang", 35440, 36040], ["nomor", 36040, 36340], ["dua", 36340, 36500], ["puluh", 36500, 36660], ["tujuh", 36660, 36820], ["tahun", 36820, 37380], ["dua", 37380, 37596], ["ribu", 37596, 37812], ["dua", 37812, 38028], ["puluh", 38028, 38244], ["enam", 38244, 38460], ["pasal", 38460, 39300], ["seratus", 39300, 39547], ["delapan", 39547, 39793], ["belas", 39793, 40040], ["ayat", 40040, 40640], ["enam,", 40640, 40940], ["cuti", 41400, 41680], ["bersama", 41680, 42080], ["yang", 42080, 42340], ["ditetapkan", 42340, 42900], ["Pemerintah", 42900, 43380], ["Pusat", 43380, 43800], ["tidak", 43800, 44420], ["mengurangi", 44420, 44980], ["hak", 44980, 45280], ["cuti", 45280, 45620], ["tahunan", 45620, 46060], ["pekerja.", 46060, 46540], ["Artinya", 46540, 47520], ["jatah", 47520, 48580], ["cuti", 48580, 48900], ["Sari", 48900, 49240], ["tetap", 49240, 49920], ["Dua", 49920, 50170], ["belas", 50170, 50420], ["hari", 50420, 50860], ["penuh,", 50860, 51240], ["cuti", 51520, 51900], ["bersama", 51900, 52280], ["itu", 52280, 52680], ["libur", 52680, 53500], ["tambahan", 53500, 54120], ["bukan", 54120, 54760], ["potongan.", 54760, 55480]], 34540), yellow: ["TIDAK", "MENGURANGI"] },
    { start: 1332, end: 1500, words: timedCaptions([["Perusahaan", 55820, 56540], ["yang", 56540, 56700], ["tidak", 56700, 57080], ["memberikan", 57080, 57700], ["cuti", 57700, 58060], ["tahunan", 58060, 58700], ["itu", 58700, 59180], ["bisa", 59180, 59660], ["dipidana", 59660, 60280], ["paling", 60280, 60820], ["lama", 60820, 61180], ["satu", 61180, 61680], ["tahun", 61680, 62060], ["penjara.", 62060, 62520]], 55820), yellow: ["DIPIDANA", "PENJARA"] },
    { start: 1500, end: 1741, words: timedCaptions([["Jadi", 62900, 63260], ["kalau", 63260, 64000], ["cuti", 64000, 64440], ["tahunanmu", 64440, 65000], ["dipotong", 65000, 65640], ["cuti", 65640, 65960], ["bersama,", 65960, 66440], ["jangan", 66920, 67100], ["diam", 67100, 67340], ["saja,", 67340, 67760], ["tanyakan", 68200, 68800], ["mana", 68800, 69340], ["dasarnya,", 69340, 69880], ["hakmu", 70300, 70800], ["tetap", 70800, 71520], ["Dua", 71520, 71730], ["belas", 71730, 71940], ["hari.", 71940, 72300]], 62900), yellow: ["HAKMU", "DUA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep32.mp3")} />
      <Sequence durationInFrames={165}>
        <Shot01 dur={165} />
      </Sequence>
      <Sequence from={165} durationInFrames={162}>
        <Shot02 dur={162} />
      </Sequence>
      <Sequence from={327} durationInFrames={171}>
        <Shot03 dur={171} />
      </Sequence>
      <Sequence from={498} durationInFrames={155}>
        <Shot04 dur={155} />
      </Sequence>
      <Sequence from={653} durationInFrames={167}>
        <Shot05 dur={167} />
      </Sequence>
      <Sequence from={820} durationInFrames={512}>
        <Shot06 dur={512} />
      </Sequence>
      <Sequence from={1332} durationInFrames={168}>
        <Shot07 />
      </Sequence>
      <Sequence from={1500}>
        <Shot08 dur={241} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
