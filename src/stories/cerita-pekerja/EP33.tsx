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
 * EP33 — "Serikat Dilarang di Pabrik" (24 fps, 1080x1920, 73,02 detik).
 * Format >60 detik (naskah 159 kata; pace 0,46 dtk/kata).
 * Hadi Gunawan, 33 th, operator pabrik garmen di Makassar, 7 tahun kerja,
 * gaji Rp3.800.000/bulan. Tiga bulan lalu ia bergabung dengan serikat
 * pekerja pabrik — mereka menuntut satu hal: lembur dibayar sesuai
 * aturan. Minggu lalu mandor memanggilnya: keluar dari serikat, atau
 * bersiap dimutasi ke gudang. Kalau bertahan, surat pemecatannya sudah
 * disiapkan. Sinta, operator di sebelah mesin Hadi, mendengar semuanya.
 * Hukum: UU 27/2026 Pasal 230 ayat (1) huruf g — mendirikan, menjadi
 * anggota dan/atau pengurus serikat pekerja BUKAN alasan PHK. Ayat (2):
 * PHK karena alasan itu batal demi hukum dan perusahaan wajib
 * mempekerjakan kembali pekerjanya. Pasal 169: dilarang menghalangi
 * pekerja ikut serikat dengan PHK, mutasi, atau intimidasi. Pasal 291
 * ayat (1): menghalangi serikat dipidana max 5 tahun penjara. Pasal 294
 * ayat (1): tidak mempekerjakan kembali dipidana max 2 tahun penjara.
 * UU 27/2026 berlaku 28 Okt 2026 (kutip UU 27/2026 saja).
 * VO: Sulafat 73,02 dtk (public/voice_over_ep33.mp3).
 * Word timings dari ep33-captions.json (159 kata, digenerate script —
 * jangan ketik ulang timing manual).
 * 8 shot, batas frame dari word timing aktual (bukan estimasi
 * storyboard): 0/211/411/607/776/986/1489/1650/1753.
 * Kartu hukum S07 langsung pakai dimensi final EP22 (top 60,
 * font 28, margin 18, padding 20/24). Render: GitHub Actions.
 * Set: lini produksi pabrik garmen Makassar (mesin jahit berderet +
 * gulungan kain + jendela pagi) + sudut istirahat + ruangan mandor
 * (meja + papan nama + pintu) + meja mandor + buku UU + timbangan
 * keadilan + gerbang pabrik.
 */

export const EP33_TOTAL = 1753; // 73,02 s @ 24 fps

/** Hadi: KARAKTER BARU — apron pabrik merah di atas kemeja kerja biru
 * + celana hitam + rambut hitam + name tag "HADI". */
const HADI: Look = { body: "#c0241c", limbs: "#28518b", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "HADI" };

/** Mandor: sosok otoritas — serba hitam, tanpa name tag. */
const MANDOR: Look = { body: "#1d1d1f", limbs: "#1d1d1f", pants: "#1d1d1f", hair: "#1d1d1f" };

/** Sinta: operator perempuan — apron merah di atas kaos krem + rambut
 * diikat (bun) + name tag "SINTA". */
const SINTA: Look = { body: "#c0241c", limbs: "#fdf8ea", pants: "#1d1d1f", hair: "#1d1d1f", bun: true, nameTag: "SINTA" };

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

/** Lini produksi pabrik garmen Makassar, pagi (digambar inline): dinding
 * krem + jendela pagi + mesin jahit berderet + gulungan kain.
 * Dinding sampai y=1400. */
const GarmentFactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    <circle cx={330} cy={300} r={5} fill="#fdf8ea" />
    <circle cx={180} cy={330} r={5} fill="#fdf8ea" />
    {/* papan nama pabrik */}
    <rect x={480} y={200} width={480} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={720} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill="white" textAnchor="middle">PABRIK GARMEN</text>
    <text x={720} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— MAKASSAR —</text>
    {/* mesin jahit berderet di latar */}
    {[140, 430, 720].map((x, i) => (
      <g key={x} transform={`translate(${x},940)`}>
        <rect x={-110} y={0} width={220} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={-100} y={26} width={200} height={134} fill="#5c4033" />
        <rect x={-70} y={-90} width={120} height={70} rx={8} fill={["#28518b", "#c0241c", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={5} />
        <rect x={-70} y={-20} width={14} height={40} fill="#1d1d1f" stroke={C.ink} strokeWidth={3} />
        <rect x={-30} y={-30} width={90} height={14} rx={7} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
      </g>
    ))}
    {/* gulungan kain */}
    <g transform="translate(920,1180)">
      <circle cx={0} cy={0} r={64} fill="#28518b" stroke={C.ink} strokeWidth={6} />
      <circle cx={0} cy={0} r={22} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
      <circle cx={-90} cy={30} r={52} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
      <circle cx={-90} cy={30} r={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    </g>
  </g>
);

/** Mesin jahit di atas meja (digambar SETELAH Stick supaya operator
 * berdiri di baliknya). Titik (0,0) = tengah meja. */
const SewingMachine: React.FC = () => (
  <g>
    <rect x={-190} y={0} width={380} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-170} y={26} width={340} height={224} fill="#5c4033" />
    <rect x={-170} y={26} width={340} height={10} fill="#c0241c" />
    {/* badan mesin */}
    <rect x={-120} y={-120} width={200} height={90} rx={10} fill="#28518b" stroke={C.ink} strokeWidth={5} />
    <rect x={-120} y={-120} width={200} height={26} rx={10} fill="#1d4a7a" />
    <circle cx={60} cy={-75} r={22} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <rect x={-130} y={-40} width={16} height={70} fill="#1d1d1f" stroke={C.ink} strokeWidth={3} />
    <line x1={-122} y1={30} x2={-122} y2={0} stroke="#c0c0c0" strokeWidth={4} />
    {/* kain di bawah jarum */}
    <rect x={-60} y={-6} width={150} height={22} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={3} />
    <rect x={-60} y={16} width={150} height={10} rx={5} fill="#fdf8ea" stroke={C.ink} strokeWidth={2} />
  </g>
);

/** Gulungan kain kecil di tangan Hadi (holdF). Titik (0,0) = tengah gulungan. */
const FabricRoll: React.FC = () => (
  <g transform="rotate(18)">
    <rect x={-70} y={-26} width={140} height={52} rx={26} fill="#28518b" stroke={C.ink} strokeWidth={5} />
    <circle cx={70} cy={0} r={26} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <circle cx={70} cy={0} r={10} fill="#c0241c" stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Kartu nama di meja: "HADI — OPERATOR GARMEN". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "HADI", role = "OPERATOR GARMEN" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Kartu anggota serikat di tangan Hadi (holdF, S02). Titik (0,0) = tengah kartu. */
const UnionCard: React.FC = () => (
  <g>
    <rect x={-150} y={-200} width={300} height={400} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-200} width={300} height={72} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <rect x={-150} y={-138} width={300} height={10} fill="#c0241c" />
    <text x={0} y={-152} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">KARTU ANGGOTA SERIKAT</text>
    <text x={0} y={-84} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">SERIKAT PEKERJA</text>
    <text x={0} y={-50} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">PABRIK MAKASSAR</text>
    <line x1={-120} y1={-16} x2={120} y2={-16} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <text x={0} y={36} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">Nama: Hadi Gunawan</text>
    <text x={0} y={76} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">Anggota sejak:</text>
    <text x={0} y={112} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">3 bulan lalu</text>
    {/* stempel SAH */}
    <g transform="translate(0,160) rotate(-8)">
      <rect x={-56} y={-26} width={112} height={52} rx={8} fill="none" stroke="#c0241c" strokeWidth={5} />
      <text x={0} y={12} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#c0241c" textAnchor="middle">SAH</text>
    </g>
  </g>
);

/** Ruangan mandor (digambar inline): dinding krem + pintu setengah
 * terbuka + meja + papan nama. Dinding sampai y=1400. */
const MandorOfficeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu setengah terbuka di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <text x={920} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">PINTU KELUAR</text>
    {/* papan nama di dinding */}
    <rect x={120} y={240} width={420} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={330} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle">RUANG MANDOR</text>
    <text x={330} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">PABRIK GARMEN MAKASSAR</text>
    {/* meja mandor */}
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

/** Amplop surat di tangan mandor (holdF, S04). Titik (0,0) = tengah amplop. */
const Envelope: React.FC = () => (
  <g>
    <rect x={-110} y={-80} width={220} height={160} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <path d="M-110,-80 L0,10 L110,-80" fill="none" stroke={C.ink} strokeWidth={5} />
    <path d="M-110,80 L-20,0 L110,80" fill="none" stroke={C.ink} strokeWidth={4} opacity={0.5} />
    <text x={0} y={58} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">SURAT PHK</text>
  </g>
);

/** Timbangan keadilan + cap stempel + surat di atas meja (S06).
 * Diadaptasi dari latar klimaks episode sebelumnya. */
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
    {/* cap stempel merah "PASAL 230" */}
    <g transform="translate(300,1060) rotate(-10)">
      <rect x={-110} y={-40} width={220} height={80} rx={8} fill="none" stroke="#c0241c" strokeWidth={6} />
      <text x={0} y={16} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">PASAL 230</text>
    </g>
  </g>
);

/** Buku UU berlabel UU 27/2026 PASAL 230 (di tangan S06). */
const Pasal230Book: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
        <rect x={-28} y={-40} width={56} height={16} rx={4} fill="#8a1a12" />
        <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">230</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
      <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#8a1a12" stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={11} fill="#fdf8ea" textAnchor="middle">UU 27/2026</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">230</text>
      <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
      <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** Shot 1 (0–211): lini produksi pagi. Hadi di depan mesin jahit memegang
 * gulungan kain; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <GarmentFactoryBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={HADI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="hopeful" lookAt={0.8} holdF={<g transform="translate(30,10)"><FabricRoll /></g>} />
        <g transform="translate(540,1180)">
          <SewingMachine />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Tujuh tahun di mesin jahit
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>pabrik garmen • Makassar, pagi</div>
      </div>
      <KineticText words={["7 TAHUN KERJA", "GAJI 3,8 JT"]} at={100} stagger={3} top={520} fontSize={64} accent={["7 TAHUN KERJA", "GAJI 3,8 JT"]} />
    </Camera>
  );
};

/** Shot 2 (211–411): sudut istirahat. Hadi memegang kartu anggota serikat;
 * big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
        {/* poster serikat di dinding */}
        <rect x={140} y={220} width={320} height={420} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
        <text x={300} y={330} fontFamily={FONT.mono} fontWeight={800} fontSize={36} fill="#fdf8ea" textAnchor="middle">SERIKAT</text>
        <text x={300} y={380} fontFamily={FONT.mono} fontWeight={800} fontSize={36} fill="#fdf8ea" textAnchor="middle">PEKERJA</text>
        <text x={300} y={450} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#f7c9c4" textAnchor="middle">BERSATU • KUAT</text>
        <line x1={180} y1={500} x2={420} y2={500} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
        <text x={300} y={560} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#fdf8ea" textAnchor="middle">LEMBUR DIBAYAR</text>
        <text x={300} y={596} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#fdf8ea" textAnchor="middle">SESUAI ATURAN</text>
        {/* meja istirahat */}
        <rect x={620} y={1120} width={380} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={640} y={1146} width={340} height={254} fill="#4a3428" />
        {/* selebaran di meja */}
        <g transform="translate(720,1080) rotate(-6)">
          <rect x={-60} y={-40} width={120} height={80} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
          <line x1={-42} y1={-18} x2={42} y2={-18} stroke={C.ink} strokeWidth={3} opacity={0.4} />
          <line x1={-42} y1={6} x2={42} y2={6} stroke={C.ink} strokeWidth={3} opacity={0.4} />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={HADI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.02, headTilt: -0.04 }} mood="determined" lookAt={0.8} holdF={<g transform={`translate(30,10) scale(${card})`}><UnionCard /></g>} />
      </Canvas>
      <KineticText words={["GABUNG SERIKAT", "TUNTUT LEMBUR"]} at={60} stagger={3} top={680} fontSize={56} accent={["GABUNG SERIKAT", "TUNTUT LEMBUR"]} />
    </Camera>
  );
};

/** Shot 3 (411–607): ruangan mandor. Hadi cemas berdiri di depan mandor
 * yang menunjuk ke arah pintu; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <MandorOfficeBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#8a877f" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={380} floor={FLOOR} scale={0.95} look={HADI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: -0.03, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.05} look={MANDOR} pose={{ ...STAND, armF: [1.35, 0.1], armB: [0.2, 0.1], lean: 0.04, headTilt: -0.06 }} mood="angry" lookAt={0.5} />
      </Canvas>
      <KineticText words={["KELUAR SERIKAT", "ATAU DIMUTASI"]} at={60} stagger={3} top={420} fontSize={56} accent={["KELUAR SERIKAT", "ATAU DIMUTASI"]} />
    </Camera>
  );
};

/** Shot 4 (607–776): close-up meja mandor. Mandor memegang amplop, Hadi
 * menunduk di latar; stempel SURAT PHK + big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stamp = frame < 55 ? 0 : spring({ frame: frame - 55, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <rect x={0} y={0} width={1080} height={1400} fill="#39424e" />
        {/* meja mandor */}
        <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={HADI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        <Stick x={700} floor={FLOOR} scale={1.05} look={MANDOR} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} holdF={<g transform="translate(30,10)"><Envelope /></g>} />
      </Canvas>
      {/* stempel merah */}
      <div style={{ position: "absolute", top: 660, left: "50%", transform: `translateX(-50%) rotate(-8deg) scale(${stamp})`, opacity: stamp, border: "8px solid #c0241c", borderRadius: 16, padding: "18px 36px", background: "rgba(192,36,28,0.08)" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 56, color: "#c0241c", letterSpacing: 2 }}>SURAT PHK</div>
      </div>
      <KineticText words={["SURAT PHK", "SUDAH SIAP"]} at={70} stagger={3} top={1020} fontSize={56} accent={["SURAT PHK", "SUDAH SIAP"]} />
    </Camera>
  );
};

/** Shot 5 (776–986): lini produksi. Sinta cemas menoleh dari mesinnya ke
 * arah ruangan mandor; Hadi berjalan kembali ke mesinnya; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const walking = frame < 60;
  const x = walking ? interpolate(frame, [0, 60], [950, 700], { extrapolateRight: "clamp" }) : 700;
  const pose: Pose = walking
    ? walk((950 - x) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.02, headTilt: 0.1 };
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <GarmentFactoryBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={300} floor={FLOOR} scale={0.95} look={SINTA} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: frame < 60 ? 0 : 0.15 }} mood="worried" lookAt={1} />
        <Stick x={x} floor={FLOOR} scale={0.95} look={HADI} pose={pose} mood={walking ? "worried" : "sad"} lookAt={0.8} />
        <g transform="translate(300,1180)">
          <SewingMachine />
        </g>
        <g transform="translate(700,1180)">
          <SewingMachine />
        </g>
        <g transform="translate(300,1330)">
          <NameCard name="SINTA" role="OPERATOR GARMEN" />
        </g>
      </Canvas>
      <KineticText words={["SINTA MENDENGAR", "SEMUANYA"]} at={60} stagger={3} top={420} fontSize={56} accent={["SINTA MENDENGAR", "SEMUANYA"]} />
    </Camera>
  );
};

/** Shot 6 (986–1489): klimaks. Hadi jalan masuk lalu mengangkat buku UU
 * 27/2026 PASAL 230; timbangan keadilan + cap PASAL 230 di latar. */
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
          {frame < 50 ? <Pasal230Book big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={HADI}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <Pasal230Book /> : undefined}
        />
      </Canvas>
      <KineticText words={["BUKAN ALASAN", "PEMECATAN"]} at={50} stagger={3} top={420} fontSize={64} accent={["BUKAN ALASAN", "PEMECATAN"]} />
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

/** Shot 7 (1489–1650): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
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
          look={HADI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>SERIKAT ≠ ALASAN PHK</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Jadi anggota serikat ≠ dipecat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 g • bukan alasan PHK)</div>
        </LawItem>
        <LawItem at={20}>
          Dilarang halangi serikat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 169 • PHK, mutasi, intimidasi)</div>
        </LawItem>
        <LawItem at={40}>
          PHK karena serikat = batal
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2 • wajib pekerjakan kembali)</div>
        </LawItem>
        <LawItem at={60}>
          Menghalangi = pidana 5 tahun
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 291 ayat 1 • penjara max 5 tahun)</div>
        </LawItem>
        <LawItem at={80}>
          Tak dipekerjakan = pidana
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 294 ayat 1 • max 2 tahun penjara)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Hadi jalan di depan gerbang pabrik garmen, siang terang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang pabrik di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">PABRIK GARMEN MAKASSAR</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={HADI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–63): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
          Pernah diancam karena ikut serikat? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1650–1753): jalan di depan gerbang -> end card. */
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

export const EP33: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 211, words: timedCaptions([["Hadi", 0, 400],["sudah", 400, 840],["tujuh", 840, 1300],["tahun", 1300, 1560],["bekerja", 1560, 2120],["di", 2120, 2280],["pabrik", 2280, 2580],["garmen", 2580, 2900],["ini,", 2900, 3240],["di", 3520, 3680],["Makassar.", 3680, 4140],["Gajinya", 4800, 5320],["tiga", 5320, 5740],["juta", 5740, 6160],["delapan", 6160, 6580],["ratus", 6580, 7000],["ribu", 7000, 7420],["sebulan.", 7420, 7940]], 0), yellow: ["TUJUH", "TAHUN"] },
    { start: 211, end: 411, words: timedCaptions([["Tiga", 8800, 9180],["bulan", 9180, 9440],["lalu,", 9440, 9800],["Hadi", 10120, 10400],["bergabung", 10400, 10920],["dengan", 10920, 11180],["serikat", 11180, 11520],["pekerja", 11520, 11900],["pabrik.", 11900, 12240],["Mereka", 12900, 13220],["menuntut", 13220, 13580],["satu", 13580, 13800],["hal,", 13800, 14080],["lembur", 14580, 14900],["dibayar", 14900, 15480],["sesuai", 15480, 15900],["aturan.", 15900, 16220]], 8800), yellow: ["SERIKAT", "LEMBUR"] },
    { start: 411, end: 607, words: timedCaptions([["Minggu", 17120, 17540],["lalu,", 17540, 17900],["mandor", 18200, 18520],["memanggil", 18520, 18920],["Hadi", 18920, 19180],["ke", 19180, 19360],["ruangannya.", 19360, 19760],["Pilihannya", 20340, 20860],["cuma", 20860, 21140],["dua,", 21140, 21360],["keluar", 21960, 22260],["dari", 22260, 22500],["serikat", 22500, 22880],["atau", 22880, 23420],["bersiap", 23420, 23900],["dimutasi", 23900, 24380],["ke", 24380, 24580],["gudang.", 24580, 24900]], 17120), yellow: ["MANDOR", "DIMUTASI"] },
    { start: 607, end: 776, words: timedCaptions([["Kata", 25280, 25580],["mandor,", 25580, 26040],["serikat", 26420, 26820],["hanya", 26820, 27120],["bikin", 27120, 27420],["ribut.", 27420, 27760],["Kalau", 27760, 28460],["Hadi", 28460, 28780],["tetap", 28780, 29060],["bertahan,", 29060, 29500],["surat", 29960, 30200],["pemecatannya", 30200, 30780],["sudah", 30780, 31020],["disiapkan.", 31020, 31540]], 25280), yellow: ["SURAT", "PEMECATANNYA"] },
    { start: 776, end: 986, words: timedCaptions([["Sinta,", 32340, 32900],["operator", 33300, 33640],["di", 33640, 33940],["sebelah", 33940, 34200],["mesin", 34200, 34440],["Hadi", 34440, 34700],["mendengar", 34700, 35500],["semuanya.", 35500, 35880],["Tahun", 36680, 36980],["lalu,", 36980, 37320],["Yusuf,", 37700, 38060],["pengurus", 38380, 38680],["serikat", 38680, 39000],["dipecat", 39000, 39700],["begitu", 39700, 39920],["saja.", 39920, 40240]], 32340), yellow: ["SINTA", "DIPECAT"] },
    { start: 986, end: 1489, words: timedCaptions([["Hadi", 41100, 41440],["tidak", 41440, 41660],["takut,", 41660, 42100],["karena", 42480, 42780],["menurut", 42780, 43200],["Undang-undang", 43200, 43820],["nomor", 43820, 44140],["dua", 44140, 44247],["puluh", 44247, 44353],["tujuh", 44353, 44460],["tahun", 44460, 45140],["dua", 45140, 45336],["ribu", 45336, 45532],["dua", 45532, 45728],["puluh", 45728, 45924],["enam", 45924, 46120],["pasal", 46120, 46920],["dua", 46920, 47010],["ratus", 47010, 47100],["tiga", 47100, 47190],["puluh", 47190, 47280],["ayat", 47280, 48200],["satu", 48200, 48520],["huruf", 48520, 48840],["g:", 48840, 49060],["mendirikan", 49620, 50060],["menjadi", 50060, 50700],["anggota", 50700, 51160],["atau", 51160, 51760],["pengurus", 51760, 52240],["serikat", 52240, 52480],["pekerja", 52480, 52960],["bukan", 52960, 53460],["alasan", 53460, 53900],["pemecatan.", 53900, 54540],["Pemutusan", 54540, 55400],["hubungan", 55400, 55780],["kerja", 55780, 56200],["karena", 56200, 56460],["alasan", 56460, 56840],["itu", 56840, 57160],["batal", 57160, 57760],["demi", 57760, 57940],["hukum,", 57940, 58340],["dan", 58460, 58860],["perusahaan", 58860, 59540],["wajib", 59540, 59960],["mempekerjakan", 59960, 60540],["kembali", 60540, 60900],["pekerjanya.", 60900, 61560]], 41100), yellow: ["BUKAN", "PEMECATAN."] },
    { start: 1489, end: 1650, words: timedCaptions([["Artinya,", 62060, 62600],["ancaman", 62960, 63280],["mandor", 63280, 63600],["itu", 63600, 63840],["tidak", 63840, 64140],["punya", 64140, 64440],["kekuatan", 64440, 64800],["hukum,", 64800, 65220],["Hadi", 65580, 65780],["tetap", 65780, 66100],["bekerja,", 66100, 66520],["dan", 66520, 66920],["serikat", 66920, 67320],["tetap", 67320, 67720],["berdiri.", 67720, 68040]], 62060), yellow: ["ANCAMAN", "HUKUM,"] },
    { start: 1650, end: 1753, words: timedCaptions([["Kalau", 68740, 68920],["kamu", 68920, 69140],["diancam", 69140, 69660],["karena", 69660, 69820],["ikut", 69820, 70140],["serikat,", 70140, 70460],["jangan", 70760, 70840],["mundur,", 70840, 71260],["hakmu", 71500, 71880],["dilindungi", 71880, 72400],["undang-undang.", 72400, 72900]], 68740), yellow: ["HAKMU", "UNDANG-UNDANG."] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep33.mp3")} />
      <Sequence durationInFrames={211}>
        <Shot01 dur={211} />
      </Sequence>
      <Sequence from={211} durationInFrames={200}>
        <Shot02 dur={200} />
      </Sequence>
      <Sequence from={411} durationInFrames={196}>
        <Shot03 dur={196} />
      </Sequence>
      <Sequence from={607} durationInFrames={169}>
        <Shot04 dur={169} />
      </Sequence>
      <Sequence from={776} durationInFrames={210}>
        <Shot05 dur={210} />
      </Sequence>
      <Sequence from={986} durationInFrames={503}>
        <Shot06 dur={503} />
      </Sequence>
      <Sequence from={1489} durationInFrames={161}>
        <Shot07 />
      </Sequence>
      <Sequence from={1650}>
        <Shot08 dur={103} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
