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
 * EP35 — "Diancam Blacklist Kalau Resign" (24 fps, 1080x1920, 72,976 detik).
 * Format >60 detik (naskah 154 kata; pace 0,507 dtk/kata).
 * Andi Saputra, 27 th, kurir paket di Bogor, 4 tahun kerja,
 * gaji Rp3.900.000/bulan. Bulan lalu ia mengajukan surat resign
 * tertulis 30 hari sebelumnya karena dapat tawaran lebih baik.
 * Kepala cabang memanggilnya: kalau tetap resign, namanya disebar
 * ke semua perusahaan ekspedisi dan surat pengalaman kerja tidak
 * dikasih — ia tidak akan diterima di mana-mana. Danu, rekan satu
 * tim Andi, mendengar ancaman itu; tahun lalu kurir lain diancam
 * sama lalu batal resign. Andi tidak gentar.
 * Hukum: UU 27/2026 Pasal 231 huruf g angka 1 — pemberi kerja yang
 * mengancam pekerja memberi pekerja hak mengajukan PHK; Pasal 241
 * ayat (1): PHK karena ancaman = pesangon 2x + UPMK 1x + UPH
 * (Andi 4 thn: 10 bln gaji). Pasal 231 huruf i — resign sah dengan
 * surat tertulis paling lambat 30 hari sebelumnya, tanpa ikatan
 * dinas. Pasal 242 ayat (1) — resign tetap dapat UPH + uang pisah
 * min. 1 bln gaji (Pasal 233 ayat 2). KUHPerdata Pasal 1602z —
 * paklaring wajib diberi atas permintaan pekerja. UU 27/2026
 * berlaku 28 Okt 2026 (kutip UU 27/2026 saja).
 * JUJUR SOAL HUKUM: kata "blacklist" TIDAK ADA di UU 27/2026 —
 * episode ini tidak mengklaim ada pasal anti-blacklist; ancamannya
 * sendiri adalah pelanggaran (Pasal 231 huruf g).
 * VO: 72,976 dtk (public/voice_over_ep35.mp3).
 * Word timings dari caps_ep35.json (154 kata — jangan ketik ulang
 * timing manual, pakai verbatim dari file itu).
 * 8 shot, batas frame dari word timing aktual: 0/206/396/579/731/
 * 934/1256/1638/1752. Narasi baris 7 (S07, kartu hukum) + baris 8
 * (S08, outro) mengikuti shot boundaries di atas.
 * Kartu hukum S07 langsung pakai dimensi final EP34/EP22 (card left
 * 400, top 60, width 620, font 28, LawItem at 0/90/180/270/360).
 * Render: GitHub Actions.
 * Set: gudang cabang ekspedisi Bogor (rak paket + motor kurir) +
 * meja admin + ruangan kepala cabang + gerbang cabang.
 */

export const EP35_TOTAL = 1752; // 72,976 s @ 24 fps

/** Andi: KARAKTER BARU — jaket kurir hijau tua + celana hitam + rambut
 * hitam + name tag "ANDI". Helm kuning dipegang di tangan (prop). */
const ANDI: Look = { body: "#2f5d3a", limbs: "#8a8f98", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "ANDI" };

/** Pak Prasetyo: kepala cabang, sosok otoritas — kemeja batik cokelat,
 * tanpa name tag. */
const PRASETYO: Look = { body: "#6b4a38", limbs: "#6b4a38", pants: "#1d1d1f", hair: "#1d1d1f" };

/** Danu: kurir rekan satu tim Andi — jaket kurir hijau tua + name tag
 * "DANU". */
const DANU: Look = { body: "#2f5d3a", limbs: "#8a8f98", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "DANU" };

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

/** Motor kurir (siluet, digambar di latar). Titik (0,0) = tengah motor. */
const Motorbike: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <g transform={flip ? "scale(-1,1)" : undefined}>
    <circle cx={-95} cy={55} r={42} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <circle cx={-95} cy={55} r={18} fill="#8a8f98" stroke={C.ink} strokeWidth={4} />
    <circle cx={95} cy={55} r={42} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <circle cx={95} cy={55} r={18} fill="#8a8f98" stroke={C.ink} strokeWidth={4} />
    <path d="M-95,55 L-30,-10 L40,-10 L95,55" fill="none" stroke="#2f5d3a" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-30,-10 L-55,-55 L10,-55" fill="none" stroke="#2f5d3a" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
    <rect x={-10} y={-70} width={90} height={42} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={55} y={-30} width={70} height={44} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <line x1={-55} y1={-55} x2={-75} y2={-85} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
  </g>
);

/** Kotak paket di tangan kurir (holdF). Titik (0,0) = tengah kotak. */
const PackageBox: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-70} y={-60} width={140} height={120} rx={6} fill="#c89b5a" stroke={C.ink} strokeWidth={6} />
    <rect x={-12} y={-60} width={24} height={120} fill="#8a6d3b" stroke={C.ink} strokeWidth={3} />
    <rect x={-44} y={-30} width={88} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-2} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill={C.ink} textAnchor="middle">PAKET</text>
    <text x={0} y={40} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">BOGOR</text>
  </g>
);

/** Helm kuning di tangan Andi (holdB, S01). Titik (0,0) = tengah helm. */
const HelmetProp: React.FC = () => (
  <g transform="rotate(10)">
    <path d="M-62,10 A62,62 0 0 1 62,10 Z" fill="#e2a748" stroke={C.ink} strokeWidth={6} />
    <rect x={-62} y={10} width={124} height={16} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <rect x={-40} y={-34} width={80} height={26} rx={13} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} opacity={0.9} />
  </g>
);

/** Gudang cabang ekspedisi Bogor, pagi (digambar inline): dinding krem +
 * papan nama merah + rak paket + motor kurir di latar. Dinding sampai
 * y=1400. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* papan nama ekspedisi */}
    <rect x={460} y={200} width={500} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={710} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={38} fill="white" textAnchor="middle">EKSPEDISI BOGOR</text>
    <text x={710} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— CABANG BOGOR —</text>
    {/* rak paket kiri */}
    <g>
      <rect x={90} y={640} width={260} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[700, 840, 980, 1120].map((y) => (
        <rect key={y} x={110} y={y} width={220} height={10} fill="#4a3428" />
      ))}
      <rect x={120} y={600} width={90} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={220} y={610} width={70} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={130} y={750} width={80} height={80} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={230} y={740} width={70} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={120} y={890} width={90} height={90} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={220} y={900} width={70} height={80} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} transform="rotate(6 255 940)" />
      <rect x={130} y={1030} width={80} height={80} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* rak paket kanan */}
    <g>
      <rect x={760} y={640} width={230} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[700, 840, 980, 1120].map((y) => (
        <rect key={y} x={780} y={y} width={190} height={10} fill="#4a3428" />
      ))}
      <rect x={790} y={600} width={80} height={90} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={880} y={610} width={70} height={80} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={800} y={750} width={70} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={880} y={740} width={80} height={90} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={790} y={890} width={80} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={890} y={900} width={60} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* motor kurir di latar */}
    <g transform="translate(220,1230) scale(0.85)">
      <Motorbike />
    </g>
    <g transform="translate(880,1230) scale(0.85)">
      <Motorbike flip />
    </g>
  </g>
);

/** Kartu nama di meja: "ANDI — KURIR PAKET". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "ANDI", role = "KURIR PAKET" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Amplop surat resign di tangan Andi (holdF). Titik (0,0) = tengah amplop. */
const ResignEnvelope: React.FC = () => (
  <g>
    <rect x={-110} y={-80} width={220} height={160} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <path d="M-110,-80 L0,10 L110,-80" fill="none" stroke={C.ink} strokeWidth={5} />
    <path d="M-110,80 L-20,0 L110,80" fill="none" stroke={C.ink} strokeWidth={4} opacity={0.5} />
    <text x={0} y={58} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="middle">SURAT RESIGN</text>
  </g>
);

/** Kalender di foreground meja admin (S02). Titik (0,0) = tengah kalender. */
const CalendarCard: React.FC = () => (
  <g transform="rotate(-4)">
    <rect x={-110} y={-130} width={220} height={260} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-110} y={-130} width={220} height={52} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <text x={0} y={-96} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">30 HARI</text>
    {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
      <rect key={`${r}-${c}`} x={-88 + c * 48} y={-56 + r * 48} width={36} height={36} rx={4} fill={r === 3 && c === 1 ? "#e2a748" : "#e8dcc0"} stroke={C.ink} strokeWidth={3} />
    )))}
    <text x={0} y={108} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle">SEBELUMNYA</text>
  </g>
);

/** Meja admin cabang (S02, digambar inline): dinding krem + papan nama +
 * meja + kalender + tumpukan paket. Dinding sampai y=1400. */
const AdminDeskBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* papan nama di dinding */}
    <rect x={120} y={240} width={420} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={330} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle">ADMIN CABANG</text>
    <text x={330} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">EKSPEDISI BOGOR</text>
    {/* jam dinding */}
    <circle cx={880} cy={320} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={880} y1={320} x2={880} y2={284} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={880} y1={320} x2={906} y2={332} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    {/* meja admin */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* tumpukan paket di meja */}
    <g transform="translate(820,1060)">
      <rect x={-60} y={-50} width={120} height={100} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={5} />
      <rect x={-12} y={-50} width={24} height={100} fill="#8a6d3b" stroke={C.ink} strokeWidth={3} />
      <rect x={-50} y={-110} width={100} height={60} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    </g>
  </g>
);

/** HP di tangan Pak Prasetyo (holdF, S03). Titik (0,0) = tengah HP. */
const PhoneProp: React.FC = () => (
  <g transform="rotate(-10)">
    <rect x={-45} y={-85} width={90} height={170} rx={12} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <rect x={-33} y={-65} width={66} height={110} rx={4} fill="#7fb3d5" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-10} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#1d1d1f" textAnchor="middle">NAMA</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#1d1d1f" textAnchor="middle">DISEBAR</text>
    <circle cx={0} cy={66} r={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Ruangan kepala cabang (digambar inline): dinding krem + pintu + meja +
 * papan nama + HP di meja. Dinding sampai y=1400. */
const BranchHeadBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <text x={920} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">PINTU KELUAR</text>
    {/* papan nama di dinding */}
    <rect x={120} y={240} width={460} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={350} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#fdf8ea" textAnchor="middle">KEPALA CABANG</text>
    <text x={350} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">EKSPEDISI BOGOR</text>
    {/* meja kepala cabang */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* HP di meja */}
    <g transform="translate(300,1080) rotate(-8)">
      <rect x={-28} y={-50} width={56} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
      <rect x={-20} y={-38} width={40} height={64} rx={3} fill="#7fb3d5" stroke={C.ink} strokeWidth={2} />
    </g>
    {/* jam dinding */}
    <circle cx={660} cy={420} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={660} y1={420} x2={660} y2={384} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={660} y1={420} x2={686} y2={432} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Map surat pengalaman kerja (S04). Titik (0,0) = tengah map. */
const ExperienceFolder: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-140} y={-170} width={280} height={340} rx={8} fill="#8a6d3b" stroke={C.ink} strokeWidth={6} />
    <rect x={-140} y={-170} width={280} height={56} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-112} y={-80} width={224} height={150} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-30} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">SURAT</text>
    <text x={0} y={2} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">PENGALAMAN</text>
    <text x={0} y={34} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">KERJA</text>
    <text x={0} y={132} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#fdf8ea" textAnchor="middle">ANDI SAPUTRA</text>
  </g>
);

/** Shot 1 (0–206): gudang ekspedisi pagi. Andi di depan motor kurir
 * memegang paket, helm di tangan satunya; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <WarehouseBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="hopeful" lookAt={0.8} holdF={<g transform="translate(30,10)"><PackageBox /></g>} holdB={<g transform="translate(-10,10)"><HelmetProp /></g>} />
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Empat tahun jadi kurir paket
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Bogor, pagi</div>
      </div>
      <KineticText words={["4 TAHUN KERJA", "GAJI 3,9 JT"]} at={100} stagger={3} top={520} fontSize={64} accent={["4 TAHUN KERJA", "GAJI 3,9 JT"]} />
    </Camera>
  );
};

/** Shot 2 (206–396): meja admin. Andi menyerahkan amplop surat resign;
 * kalender 30 hari di foreground; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <AdminDeskBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.08, headTilt: 0.05 }} lookAt={0.8} holdF={<g transform={`translate(30,10) scale(${card})`}><ResignEnvelope /></g>} />
        <g transform="translate(800,1090)">
          <CalendarCard />
        </g>
      </Canvas>
      <KineticText words={["SURAT RESIGN", "30 HARI SEBELUMNYA"]} at={60} stagger={3} top={680} fontSize={56} accent={["SURAT RESIGN", "30 HARI SEBELUMNYA"]} />
    </Camera>
  );
};

/** Shot 3 (396–579): ruangan kepala cabang. Pak Prasetyo stern memegang
 * HP, Andi menunduk di latar; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <BranchHeadBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={ANDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        <Stick x={700} floor={FLOOR} scale={1.05} look={PRASETYO} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} holdF={<g transform="translate(30,10)"><PhoneProp /></g>} />
      </Canvas>
      <KineticText words={["NAMA DISEBAR", "KE SEMUA EKSPEDISI"]} at={70} stagger={3} top={420} fontSize={56} accent={["NAMA DISEBAR", "KE SEMUA EKSPEDISI"]} />
    </Camera>
  );
};

/** Shot 4 (579–731): close-up map surat pengalaman di meja — tangan
 * atasan menahan map; Andi cemas di latar; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const folder = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <BranchHeadBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={ANDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.8} />
        <Stick x={780} floor={FLOOR} scale={1.05} look={PRASETYO} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.5} holdF={<g transform="translate(30,10)"><ExperienceFolder /></g>} />
        {/* map besar di atas meja, di depan karakter (close-up) */}
        <g transform={`translate(540,1180) scale(${0.9 + 0.1 * folder})`} opacity={folder}>
          <ExperienceFolder />
        </g>
      </Canvas>
      <KineticText words={["SURAT PENGALAMAN", "TIDAK DIKASIH"]} at={70} stagger={3} top={420} fontSize={56} accent={["SURAT PENGALAMAN", "TIDAK DIKASIH"]} />
    </Camera>
  );
};

/** Shot 5 (731–934): gudang cabang. Danu cemas memegang paket, menoleh
 * ke arah ruangan kepala cabang; Andi murung di sebelah rak; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <WarehouseBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={380} floor={FLOOR} scale={0.95} look={DANU} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} holdF={<g transform="translate(30,10)"><PackageBox /></g>} />
        <Stick x={780} floor={FLOOR} scale={0.9} look={ANDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="sad" lookAt={0.8} />
        <g transform="translate(300,1330)">
          <NameCard name="DANU" role="KURIR PAKET" />
        </g>
      </Canvas>
      <KineticText words={["DANU MENDENGAR", "ANCAMAN ITU"]} at={60} stagger={3} top={420} fontSize={56} accent={["DANU MENDENGAR", "ANCAMAN ITU"]} />
    </Camera>
  );
};

/** Shot 6 (934–1256): gudang cabang. Andi tegak memegang surat resign,
 * menatap kamera; Pak Prasetyo di latar; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <WarehouseBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={380} floor={FLOOR} scale={1.0} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0 }} mood="determined" lookAt={1} holdF={<g transform="translate(30,10)"><ResignEnvelope /></g>} />
        <Stick x={800} floor={FLOOR} scale={0.9} look={PRASETYO} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.8} />
      </Canvas>
      <KineticText words={["DIANCAM =", "ALASAN PHK"]} at={60} stagger={3} top={420} fontSize={56} accent={["DIANCAM =", "ALASAN PHK"]} />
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

/** Shot 7 (1256–1638): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP34 (left 400, top 60, width 620, font 28). */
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
          look={ANDI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 231</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>DIANCAM SAAT RESIGN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Diancam = alasan PHK
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 231 huruf g angka 1 • mengancam pekerja)</div>
        </LawItem>
        <LawItem at={90}>
          Diancam lalu PHK: pesangon 2×
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 241 ayat 1 • pesangon 2x + UPMK 1x + UPH — Andi 4 thn: 10 bln gaji)</div>
        </LawItem>
        <LawItem at={180}>
          Resign sah: surat 30 hari
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 231 huruf i • tertulis, tanpa ikatan dinas)</div>
        </LawItem>
        <LawItem at={270}>
          Resign tetap dapat hak
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 242 ayat 1 • UPH + uang pisah min. 1 bln gaji — Pasal 233 ayat 2)</div>
        </LawItem>
        <LawItem at={360}>
          Paklaring wajib diberi
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(KUHPerdata Pasal 1602z • atas permintaan pekerja)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Andi jalan di depan gerbang cabang ekspedisi, siang terang. Danu berdiri di gerbang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang cabang ekspedisi di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">EKSPEDISI BOGOR</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <g transform="translate(180,1230) scale(0.85)">
          <Motorbike />
        </g>
        <Stick
          x={880}
          floor={FLOOR}
          scale={0.95}
          look={DANU}
          pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
          mood="hopeful"
          lookAt={0.5}
        />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ANDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–74): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
          Pernah diancam saat resign? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1638–1752): jalan di depan gerbang -> end card. */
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

export const EP35: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 206, words: timedCaptions([["Andi", 0, 560], ["sudah", 560, 880], ["empat", 880, 1440], ["tahun", 1440, 1840], ["jadi", 1840, 2360], ["kurir", 2360, 2780], ["paket", 2780, 3280], ["di", 3280, 3520], ["Bogor.", 3520, 3960], ["Gajinya", 4280, 4920], ["tiga", 4920, 5392], ["juta", 5392, 5864], ["sembilan", 5864, 6336], ["ratus", 6336, 6808], ["ribu", 6808, 7280], ["sebulan.", 7280, 7920]], 0), yellow: ["EMPAT", "TAHUN"] },
    { start: 206, end: 396, words: timedCaptions([["Bulan", 8580, 9060], ["lalu,", 9060, 9460], ["Andi", 9780, 10140], ["mengajukan", 10140, 10700], ["surat", 10700, 11200], ["resign", 11200, 11520], ["tertulis", 11520, 12260], ["tiga", 12260, 12450], ["puluh", 12450, 12640], ["hari", 12640, 13180], ["sebelumnya", 13180, 13880], ["karena", 13880, 14520], ["dapat", 14520, 14940], ["tawaran", 14940, 15360], ["lebih", 15360, 15660], ["baik.", 15660, 15980]], 8580), yellow: ["RESIGN", "TERTULIS"] },
    { start: 396, end: 579, words: timedCaptions([["Kepala", 16500, 16820], ["cabang", 16820, 17240], ["memanggilnya,", 17240, 17900], ["Kalau", 18520, 18840], ["kamu", 18840, 19140], ["tetap", 19140, 19440], ["resign,", 19440, 19840], ["katanya,", 20200, 20580], ["nama", 21140, 21320], ["kamu", 21320, 21620], ["saya", 21620, 21880], ["sebar", 21880, 22280], ["ke", 22280, 22460], ["semua", 22460, 22780], ["perusahaan", 22780, 23540], ["ekspedisi.", 23540, 24140]], 16500), yellow: ["NAMA", "DISEBAR"] },
    { start: 579, end: 731, words: timedCaptions([["Surat", 24140, 25080], ["pengalaman", 25080, 25560], ["kerja", 25560, 26140], ["juga", 26140, 26580], ["tidak", 26580, 26880], ["saya", 26880, 27160], ["kasih,", 27160, 27520], ["kamu", 27940, 28420], ["tidak", 28420, 28680], ["akan", 28680, 28920], ["diterima", 28920, 29400], ["di", 29400, 29580], ["mana-mana.", 29580, 30000]], 24140), yellow: ["TIDAK", "DIKASIH."] },
    { start: 731, end: 934, words: timedCaptions([["Danu,", 30460, 31100], ["rekan", 31400, 31800], ["satu", 31800, 32040], ["tim", 32040, 32240], ["Andi,", 32240, 32640], ["mendengar", 33060, 33480], ["ancaman", 33480, 33840], ["itu.", 33840, 34140], ["Tahun", 34640, 34880], ["lalu,", 34880, 35340], ["kurir", 35600, 35840], ["lain", 35840, 36080], ["diancam", 36080, 36520], ["sama,", 36520, 36880], ["lalu", 37280, 37740], ["batal", 37740, 38080], ["resign.", 38080, 38320]], 30460), yellow: ["DANU,", "ANCAMAN"] },
    { start: 934, end: 1256, words: timedCaptions([["Andi", 38900, 39360], ["tidak", 39360, 39620], ["gentar.", 39620, 40000], ["Menurut", 40520, 40920], ["Undang-Undang", 40920, 41540], ["Nomor", 41540, 41840], ["dua", 41840, 41987], ["puluh", 41987, 42133], ["tujuh", 42133, 42280], ["Tahun", 42280, 42860], ["dua", 42860, 43068], ["ribu", 43068, 43276], ["dua", 43276, 43484], ["puluh", 43484, 43692], ["enam", 43692, 43900], ["Pasal", 44380, 44760], ["dua", 44760, 44980], ["ratus", 44980, 45200], ["tiga", 45200, 45420], ["puluh", 45420, 45640], ["satu", 45640, 45860], ["huruf", 45860, 46300], ["g:", 46300, 46540], ["pemberi", 47060, 47400], ["kerja", 47400, 47760], ["yang", 47760, 47960], ["mengancam", 47960, 48420], ["pekerja,", 48420, 48960], ["memberi", 49240, 49580], ["pekerja", 49580, 50060], ["hak", 50060, 50340], ["mengajukan", 50340, 50840], ["pemutusan", 50840, 51480], ["hubungan", 51480, 51920], ["kerja.", 51920, 52340]], 38900), yellow: ["MENGANCAM", "PEKERJA,"] },
    { start: 1256, end: 1638, words: timedCaptions([["Kalau", 52340, 53020], ["diajukan", 53020, 53680], ["karena", 53680, 53980], ["ancaman,", 53980, 54620], ["pekerja", 55100, 55640], ["berhak", 55640, 56000], ["atas", 56000, 56320], ["pesangon", 56320, 56740], ["dua", 56740, 56960], ["kali,", 56960, 57340], ["penghargaan", 57760, 58400], ["masa", 58400, 58580], ["kerja", 58580, 59000], ["satu", 59000, 59220], ["kali,", 59220, 59580], ["dan", 59960, 60280], ["penggantian", 60280, 60880], ["hak.", 60880, 61140], ["Resign", 61640, 62120], ["pun", 62120, 62320], ["hak", 62320, 62580], ["pekerja:", 62580, 63160], ["cukup", 63620, 63940], ["surat", 63940, 64240], ["tertulis", 64240, 64700], ["tiga", 64700, 64840], ["puluh", 64840, 64980], ["hari", 64980, 65340], ["sebelumnya", 65340, 65960], ["dan", 65960, 66520], ["haknya", 66520, 66940], ["tetap", 66940, 67280], ["dibayar.", 67280, 67780]], 52340), yellow: ["PESANGON", "DUA"] },
    { start: 1638, end: 1752, words: timedCaptions([["Diancam", 68240, 68720], ["saat", 68720, 68940], ["resign,", 68940, 69300], ["jangan", 69880, 70060], ["diam.", 70060, 70380], ["Hakmu", 70940, 71380], ["dilindungi", 71380, 72000], ["undang-undang.", 72000, 72700]], 68240), yellow: ["HAKMU", "UNDANG-UNDANG."] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep35.mp3")} />
      <Sequence durationInFrames={206}>
        <Shot01 dur={206} />
      </Sequence>
      <Sequence from={206} durationInFrames={190}>
        <Shot02 dur={190} />
      </Sequence>
      <Sequence from={396} durationInFrames={183}>
        <Shot03 dur={183} />
      </Sequence>
      <Sequence from={579} durationInFrames={152}>
        <Shot04 dur={152} />
      </Sequence>
      <Sequence from={731} durationInFrames={203}>
        <Shot05 dur={203} />
      </Sequence>
      <Sequence from={934} durationInFrames={322}>
        <Shot06 dur={322} />
      </Sequence>
      <Sequence from={1256} durationInFrames={382}>
        <Shot07 />
      </Sequence>
      <Sequence from={1638}>
        <Shot08 dur={114} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
