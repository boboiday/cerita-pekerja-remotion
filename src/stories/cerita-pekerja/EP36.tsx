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
 * EP36 — "Dilarang Salat di Jam Kerja" (24 fps, 1080x1920, 74,629 detik).
 * Format >60 detik (naskah 140 kata; pace 0,533 dtk/kata).
 * Fauzi, 32 th, operator pabrik makanan di Malang, 6 tahun kerja,
 * gaji Rp4.000.000/bulan. Setiap Zuhur ia salat di musala pabrik saat
 * jam istirahat — 15 menit, lalu kembali bekerja. Suatu hari mandor
 * memanggilnya: mulai besok tidak boleh salat di jam kerja, kalau
 * ketahuan salat lagi, dipecat. Wawan, rekan satu lini Fauzi, mendengar
 * ancaman itu; tahun lalu pekerja lain ditegur sama lalu takut salat
 * di pabrik. Fauzi tidak gentar.
 * Hukum: UU 27/2026 Pasal 230 ayat (1) huruf c — pemberi kerja
 * dilarang melakukan PHK dengan alasan pekerja "menjalankan ibadah
 * yang diperintahkan agamanya" (VERBATIM, cek JDIH 2 Des 2026 ~20:40
 * WIB terhadap teks resmi UU 27/2026, LN 2026 (179), TLN 7222);
 * Pasal 230 ayat (2) — PHK dengan alasan itu BATAL DEMI HUKUM dan
 * pemberi kerja wajib mempekerjakan kembali pekerja yang
 * bersangkutan. UU 27/2026 berlaku 28 Okt 2026 (kutip UU 27/2026
 * saja, mencabut UU 13/2003).
 * JUJUR SOAL HUKUM: Pasal 230 ayat (1) huruf c melarang PHK *karena*
 * ibadah — TIDAK ada kalimat "perusahaan wajib menyediakan waktu
 * salat". Episode ini tidak mengklaim itu; salat Fauzi di JAM
 * ISTIRAHAT (15 menit, bukan jam produksi), jadi sudutnya bersih.
 * VO: 74,629 dtk (public/voice_over_ep36.mp3).
 * Word timings dari caps_ep36.json (149 kata — jangan ketik ulang
 * timing manual, pakai verbatim dari file itu).
 * 8 shot, batas frame dari word timing aktual: 0/188/405/658/896/
 * 1132/1473/1672/1792. Narasi baris 7 (S07, kartu hukum) + baris 8
 * (S08, outro) mengikuti shot boundaries di atas.
 * Kartu hukum S07 langsung pakai dimensi final EP34/EP35 (card left
 * 400, top 60, width 620, font 28) tapi item reveal dirapatkan ke
 * 0/40/80/120/160 karena shot S07 hanya 199 frame (EP35: 382).
 * Render: GitHub Actions.
 * Set: lini produksi pabrik makanan Malang (konveyor + mesin) +
 * musala pabrik + ruangan mandor + gerbang pabrik.
 */

export const EP36_TOTAL = 1792; // 74,629 s @ 24 fps

/** Fauzi: KARAKTER BARU — seragam pabrik putih + topi jaring rambut
 * (cap putih) + sarung tangan, rambut hitam pendek, name tag "FAUZI".
 * Jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi. */
const FAUZI: Look = { body: "#f2f0ea", limbs: "#d8d2c2", pants: "#1d1d1f", hair: "#1d1d1f", cap: "#fdf8ea", nameTag: "FAUZI" };

/** Pak Hendro: mandor, sosok otoritas — kemeja biru gelap + topi
 * seragam, tanpa name tag. */
const HENDRO: Look = { body: "#37455c", limbs: "#37455c", pants: "#1d1d1f", hair: "#1d1d1f", cap: "#232f47" };

/** Wawan: operator rekan satu lini Fauzi — seragam pabrik putih +
 * topi jaring, name tag "WAWAN". */
const WAWAN: Look = { body: "#f2f0ea", limbs: "#d8d2c2", pants: "#1d1d1f", hair: "#1d1d1f", cap: "#fdf8ea", nameTag: "WAWAN" };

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

/** Lini produksi pabrik makanan Malang, pagi (digambar inline): dinding
 * krem + papan nama merah + konveyor + mesin + jendela. Dinding sampai
 * y=1400. */
const FactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* papan nama pabrik */}
    <rect x={440} y={200} width={520} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={700} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="white" textAnchor="middle">PABRIK MAKANAN</text>
    <text x={700} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— MALANG —</text>
    {/* mesin kiri */}
    <g>
      <rect x={90} y={700} width={240} height={420} rx={8} fill="#8f969b" stroke={C.ink} strokeWidth={6} />
      <rect x={110} y={730} width={200} height={120} rx={6} fill="#e4e9ec" stroke={C.ink} strokeWidth={4} />
      <circle cx={160} cy={790} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      <circle cx={240} cy={790} r={22} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={110} y={880} width={200} height={60} rx={6} fill="#5f6440" stroke={C.ink} strokeWidth={4} />
      <rect x={130} y={980} width={160} height={80} rx={6} fill="#37455c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* mesin kanan */}
    <g>
      <rect x={750} y={700} width={240} height={420} rx={8} fill="#8f969b" stroke={C.ink} strokeWidth={6} />
      <rect x={770} y={730} width={200} height={120} rx={6} fill="#e4e9ec" stroke={C.ink} strokeWidth={4} />
      <circle cx={820} cy={790} r={22} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <circle cx={900} cy={790} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      <rect x={770} y={880} width={200} height={60} rx={6} fill="#5f6440" stroke={C.ink} strokeWidth={4} />
      <rect x={790} y={980} width={160} height={80} rx={6} fill="#37455c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* konveyor di tengah latar */}
    <g>
      <rect x={360} y={1080} width={360} height={70} fill="#4a4f5d" stroke={C.ink} strokeWidth={5} />
      {[390, 450, 510, 570, 630, 690].map((cx) => (
        <circle key={cx} cx={cx} cy={1115} r={16} fill="#8f969b" stroke={C.ink} strokeWidth={3} />
      ))}
      <rect x={390} y={1020} width={80} height={60} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={500} y={1010} width={90} height={70} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={610} y={1025} width={70} height={55} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
    </g>
  </g>
);

/** Musala pabrik (digambar inline): dinding krem kehijauan + lengkung
 * mihrab + sajadah + jam dinding menunjukkan Zuhur. Dinding sampai
 * y=1400. */
const MusalaBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#dce8d8" />
    {/* lengkung mihrab */}
    <path d="M340,1400 L340,700 A200,200 0 0 1 740,700 L740,1400 Z" fill="#2f5d3a" stroke={C.ink} strokeWidth={6} />
    <path d="M400,1400 L400,740 A140,140 0 0 1 680,740 L680,1400 Z" fill="#e8dcc0" stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={560} r={46} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    {/* jam dinding: jarum di angka 12 (Zuhur) */}
    <circle cx={880} cy={320} r={52} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={880} y1={320} x2={880} y2={278} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={880} y1={320} x2={880} y2={352} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <text x={880} y={430} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">ZUHUR</text>
    {/* papan kecil: JAM ISTIRAHAT */}
    <rect x={120} y={260} width={300} height={84} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <text x={270} y={316} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">JAM ISTIRAHAT</text>
    {/* sajadah di lantai */}
    <g>
      <rect x={380} y={1180} width={320} height={220} rx={8} fill="#2f5d3a" stroke={C.ink} strokeWidth={6} />
      <rect x={400} y={1200} width={280} height={180} rx={6} fill="#3f7a4a" stroke={C.ink} strokeWidth={4} />
      <path d="M470,1380 L470,1300 A70,70 0 0 1 610,1300 L610,1380 Z" fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    </g>
  </g>
);

/** Ruangan mandor (digambar inline): dinding krem gelap + pintu +
 * papan jadwal shift + meja. Dinding sampai y=1400. */
const MandorBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <text x={920} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">PINTU KELUAR</text>
    {/* papan jadwal shift */}
    <rect x={120} y={240} width={460} height={180} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={350} y={300} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#fdf8ea" textAnchor="middle">JADWAL SHIFT</text>
    <text x={350} y={352} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#c9c4b4" textAnchor="middle">LINI 1 — MALANG</text>
    <text x={350} y={396} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#e2a748" textAnchor="middle">07.00 – 16.00</text>
    {/* meja mandor */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* jam dinding */}
    <circle cx={660} cy={520} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={660} y1={520} x2={660} y2={484} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={660} y1={520} x2={686} y2={532} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Kartu nama di meja: "FAUZI — OPERATOR PABRIK". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "FAUZI", role = "OPERATOR PABRIK" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Kotak makanan di tangan operator (holdF). Titik (0,0) = tengah kotak. */
const FoodBox: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-70} y={-60} width={140} height={120} rx={6} fill="#c89b5a" stroke={C.ink} strokeWidth={6} />
    <rect x={-12} y={-60} width={24} height={120} fill="#8a6d3b" stroke={C.ink} strokeWidth={3} />
    <rect x={-44} y={-30} width={88} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-2} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill={C.ink} textAnchor="middle">MAKANAN</text>
    <text x={0} y={40} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">MALANG</text>
  </g>
);

/** Kartu absensi bersih (S04). Titik (0,0) = tengah kartu. */
const AttendanceCard: React.FC = () => (
  <g transform="rotate(-4)">
    <rect x={-140} y={-170} width={280} height={340} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-140} y={-170} width={280} height={56} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <text x={0} y={-134} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">KARTU ABSENSI</text>
    {["SENIN", "SELASA", "RABU", "KAMIS"].map((d, i) => (
      <g key={d}>
        <text x={-100} y={-60 + i * 56} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>{d}</text>
        <text x={110} y={-60 + i * 56} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#2f5d3a" textAnchor="middle">✓</text>
      </g>
    ))}
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle">FAUZI — 6 TAHUN</text>
  </g>
);

/** Shot 1 (0–188): lini produksi pagi. Fauzi di depan konveyor memegang
 * kotak makanan; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <FactoryBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={FAUZI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="hopeful" lookAt={0.8} holdF={<g transform="translate(30,10)"><FoodBox /></g>} />
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Enam tahun jadi operator
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Pabrik makanan Malang, pagi</div>
      </div>
      <KineticText words={["6 TAHUN KERJA", "GAJI 4 JT"]} at={100} stagger={3} top={520} fontSize={64} accent={["6 TAHUN KERJA", "GAJI 4 JT"]} />
    </Camera>
  );
};

/** Shot 2 (188–405): musala pabrik. Fauzi salat di atas sajadah, mata
 * terpejam, tangan terlipat; jam dinding Zuhur; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#dce8d8">
        <MusalaBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9c4b0" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a9a80" />
        <Stick x={540} floor={FLOOR} scale={0.95} look={FAUZI} pose={{ ...STAND, armF: [0.45, 0.35], armB: [0.45, 0.35], lean: 0.08, headTilt: 0.12 }} eyesClosed lookAt={0.5} />
      </Canvas>
      <KineticText words={["SALAT ZUHUR", "JAM ISTIRAHAT"]} at={60} stagger={3} top={680} fontSize={56} accent={["SALAT ZUHUR", "JAM ISTIRAHAT"]} />
    </Camera>
  );
};

/** Shot 3 (405–658): ruangan mandor. Pak Hendro stern menunjuk ke arah
 * pintu, Fauzi menunduk di latar; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <MandorBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={FAUZI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        <Stick x={700} floor={FLOOR} scale={1.05} look={HENDRO} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
      </Canvas>
      <KineticText words={["TIDAK BOLEH SALAT", "DI JAM KERJA"]} at={70} stagger={3} top={420} fontSize={56} accent={["TIDAK BOLEH SALAT", "DI JAM KERJA"]} />
    </Camera>
  );
};

/** Shot 4 (658–896): close-up kartu absensi bersih di meja — Fauzi
 * cemas di latar; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <MandorBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={0.8} look={FAUZI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.8} />
        <Stick x={780} floor={FLOOR} scale={1.05} look={HENDRO} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        {/* kartu absensi besar di atas meja, di depan karakter (close-up) */}
        <g transform={`translate(540,1180) scale(${0.9 + 0.1 * card})`} opacity={card}>
          <AttendanceCard />
        </g>
      </Canvas>
      <KineticText words={["TIDAK PERNAH TELAT", "TIDAK PERNAH BOLOS"]} at={70} stagger={3} top={420} fontSize={56} accent={["TIDAK PERNAH TELAT", "TIDAK PERNAH BOLOS"]} />
    </Camera>
  );
};

/** Shot 5 (896–1132): lini produksi. Wawan cemas memegang kotak,
 * menoleh ke arah ruangan mandor; Fauzi murung di sebelah mesin;
 * big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <FactoryBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={380} floor={FLOOR} scale={0.95} look={WAWAN} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} holdF={<g transform="translate(30,10)"><FoodBox /></g>} />
        <Stick x={780} floor={FLOOR} scale={0.9} look={FAUZI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="sad" lookAt={0.8} />
        <g transform="translate(300,1330)">
          <NameCard name="WAWAN" role="OPERATOR PABRIK" />
        </g>
      </Canvas>
      <KineticText words={["WAWAN MENDENGAR", "ANCAMAN ITU"]} at={60} stagger={3} top={420} fontSize={56} accent={["WAWAN MENDENGAR", "ANCAMAN ITU"]} />
    </Camera>
  );
};

/** Shot 6 (1132–1473): lini produksi. Fauzi tegak menatap kamera;
 * Pak Hendro di latar; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <FactoryBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={380} floor={FLOOR} scale={1.0} look={FAUZI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0 }} mood="determined" lookAt={1} />
        <Stick x={800} floor={FLOOR} scale={0.9} look={HENDRO} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.8} />
      </Canvas>
      <KineticText words={["SALAT =", "ALASAN PHK?"]} at={60} stagger={3} top={420} fontSize={56} accent={["SALAT =", "ALASAN PHK?"]} />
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

/** Shot 7 (1473–1672): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP34/EP35 (left 400, top 60, width 620, font 28); reveal dirapatkan 0/40/80/120/160 karena shot 199 frame. */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 100 ? 0 : frame < 160 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={FAUZI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PHK KARENA IBADAH</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          PHK karena ibadah dilarang
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 huruf c • menjalankan ibadah yang diperintahkan agamanya)</div>
        </LawItem>
        <LawItem at={40}>
          PHK itu batal demi hukum
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2 • batal demi hukum)</div>
        </LawItem>
        <LawItem at={80}>
          Wajib dipekerjakan kembali
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2 • pemberi kerja wajib mempekerjakan kembali pekerja yang bersangkutan)</div>
        </LawItem>
        <LawItem at={120}>
          10 alasan PHK terlarang
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 • sakit, ibadah, menikah, hamil, serikat, dst — ibadah salah satunya)</div>
        </LawItem>
        <LawItem at={160}>
          Salat di jam istirahat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Fakta cerita • 15 menit, bukan jam produksi — sudutnya bersih)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Fauzi jalan di depan gerbang pabrik makanan, siang terang. Wawan berdiri di gerbang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang pabrik makanan di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">PABRIK MAKANAN MALANG</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
          {/* musala kecil di latar */}
          <g>
            <rect x={700} y={1240} width={180} height={160} fill="#2f5d3a" stroke={C.ink} strokeWidth={5} />
            <path d="M700,1240 A90,90 0 0 1 880,1240 Z" fill="#3f7a4a" stroke={C.ink} strokeWidth={5} />
            <circle cx={790} cy={1150} r={10} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
            <rect x={770} y={1300} width={40} height={100} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
          </g>
        </g>
        <Stick
          x={880}
          floor={FLOOR}
          scale={0.95}
          look={WAWAN}
          pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
          mood="hopeful"
          lookAt={0.5}
        />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={FAUZI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
      <KineticText words={["DILARANG SALAT", "JANGAN DIAM"]} at={10} stagger={3} top={420} fontSize={56} accent={["DILARANG SALAT", "JANGAN DIAM"]} />
    </Camera>
  );
};

/** Shot 8b (0–80): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
          Pernah dilarang ibadah di tempat kerja? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1672–1792): jalan di depan gerbang -> end card. */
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

// __CAPS__

export const EP36: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 188, words: timedCaptions([["Fauzi", 0, 640], ["sudah", 640, 1100], ["enam", 1100, 1480], ["tahun", 1480, 1800], ["jadi", 1800, 2180], ["operator", 2180, 2740], ["pabrik", 2740, 3120], ["makanan", 3120, 3580], ["di", 3580, 3840], ["Malang.", 3840, 4260], ["Gajinya", 4680, 5280], ["empat", 5280, 5860], ["juta", 5860, 6140], ["rupiah", 6140, 6480], ["sebulan.", 6480, 7080]], 0), yellow: ["ENAM", "TAHUN"] },
    { start: 188, end: 405, words: timedCaptions([["Setiap", 7820, 8320], ["Zuhur,", 8320, 8860], ["ia", 9260, 9480], ["salat", 9480, 9940], ["di", 9940, 10160], ["musala", 10160, 10380], ["pabrik", 10380, 10860], ["saat", 10860, 11180], ["jam", 11180, 11460], ["istirahat.", 11460, 12080], ["Lima", 12640, 12770], ["belas", 12770, 12900], ["menit", 12900, 13360], ["saja,", 13360, 13640], ["lalu", 14120, 14560], ["ia", 14560, 14840], ["kembali", 14840, 15220], ["bekerja.", 15220, 15780]], 7820), yellow: ["SALAT", "ISTIRAHAT"] },
    { start: 405, end: 658, words: timedCaptions([["Suatu", 16880, 17340], ["hari,", 17340, 17760], ["mandor", 18300, 18640], ["memanggilnya.", 18640, 19380], ["Mulai", 19980, 20320], ["besok,", 20320, 20780], ["tidak", 20980, 21160], ["boleh", 21160, 21500], ["salat", 21500, 21920], ["di", 21920, 22040], ["jam", 22040, 22180], ["kerja,", 22180, 22620], ["katanya.", 22900, 23320], ["Kalau", 24040, 24360], ["ketahuan", 24360, 24820], ["salat", 24820, 25200], ["lagi,", 25200, 25520], ["kamu", 25920, 26160], ["saya", 26160, 26460], ["pecat.", 26460, 26860]], 16880), yellow: ["TIDAK", "BOLEH"] },
    { start: 658, end: 896, words: timedCaptions([["Fauzi", 27420, 28080], ["terdiam.", 28080, 28700], ["Ia", 28700, 29880], ["tidak", 29880, 30060], ["pernah", 30060, 30340], ["telat,", 30340, 30820], ["tidak", 31220, 31420], ["pernah", 31420, 31700], ["bolos.", 31700, 32280], ["Salatnya", 32900, 33480], ["pun", 33480, 33700], ["di", 33700, 33920], ["jam", 33920, 34060], ["istirahat,", 34060, 34720], ["bukan", 34980, 35300], ["di", 35300, 35520], ["jam", 35520, 35700], ["produksi.", 35700, 36160]], 27420), yellow: ["TIDAK", "PERNAH"] },
    { start: 896, end: 1132, words: timedCaptions([["Wawan,", 37340, 37920], ["rekan", 38420, 38740], ["satu", 38740, 39040], ["lini", 39040, 39300], ["Fauzi,", 39300, 39720], ["mendengar", 39720, 40260], ["ancaman", 40260, 40620], ["itu.", 40620, 40980], ["Tahun", 41800, 42120], ["lalu,", 42120, 42500], ["pekerja", 42940, 43360], ["lain", 43360, 43580], ["ditegur", 43580, 43980], ["sama,", 43980, 44280], ["lalu", 44840, 45240], ["takut", 45240, 45640], ["salat", 45640, 45920], ["di", 45920, 46040], ["pabrik.", 46040, 46360]], 37340), yellow: ["WAWAN", "ANCAMAN"] },
    { start: 1132, end: 1473, words: timedCaptions([["Fauzi", 47180, 47800], ["tidak", 47800, 48040], ["gentar.", 48040, 48540], ["Menurut", 49360, 49760], ["Undang-Undang", 49760, 50020], ["Nomor", 50340, 50480], ["dua", 50620, 50773], ["puluh", 50773, 50927], ["tujuh", 50927, 51080], ["Tahun", 51080, 51660], ["dua", 51660, 51836], ["ribu", 51836, 52012], ["dua", 52012, 52188], ["puluh", 52188, 52364], ["enam,", 52364, 52540], ["Pasal", 53080, 53420], ["dua", 53420, 53525], ["ratus", 53525, 53630], ["tiga", 53630, 53735], ["puluh", 53735, 53840], ["ayat", 53840, 54560], ["satu", 54560, 54900], ["huruf", 54900, 55200], ["c:", 55200, 55440], ["pemberi", 55440, 56360], ["kerja", 56360, 56660], ["dilarang", 56660, 56820], ["memecat", 57160, 57520], ["pekerja", 57520, 58040], ["karena", 58040, 58380], ["menjalankan", 58380, 59060], ["ibadah", 59060, 59540], ["yang", 59540, 59720], ["diperintahkan", 59720, 60360], ["agamanya.", 60360, 60940]], 47180), yellow: ["IBADAH", "AGAMANYA"] },
    { start: 1473, end: 1672, words: timedCaptions([["PHK", 61360, 61920], ["karena", 61920, 62180], ["ibadah", 62180, 62860], ["batal", 63120, 63540], ["demi", 63540, 63740], ["hukum,", 63740, 64200], ["dan", 64620, 64900], ["perusahaan", 64900, 65720], ["wajib", 65720, 66220], ["mempekerjakan", 66220, 66840], ["kembali", 66840, 67300], ["pekerja", 67300, 67960], ["yang", 67960, 68080], ["bersangkutan.", 68080, 68660]], 61360), yellow: ["BATAL", "HUKUM"] },
    { start: 1672, end: 1792, words: timedCaptions([["Dilarang", 69660, 70180], ["salat", 70180, 70560], ["di", 70560, 70700], ["jam", 70700, 70860], ["kerja,", 70860, 71320], ["jangan", 71640, 71980], ["diam.", 71980, 72280], ["Hakmu", 72920, 73360], ["dilindungi", 73360, 73880], ["undang-undang.", 73880, 74120]], 69660), yellow: ["JANGAN", "DIAM"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep36.mp3")} />
      <Sequence durationInFrames={188}>
        <Shot01 dur={188} />
      </Sequence>
      <Sequence from={188} durationInFrames={217}>
        <Shot02 dur={217} />
      </Sequence>
      <Sequence from={405} durationInFrames={253}>
        <Shot03 dur={253} />
      </Sequence>
      <Sequence from={658} durationInFrames={238}>
        <Shot04 dur={238} />
      </Sequence>
      <Sequence from={896} durationInFrames={236}>
        <Shot05 dur={236} />
      </Sequence>
      <Sequence from={1132} durationInFrames={341}>
        <Shot06 dur={341} />
      </Sequence>
      <Sequence from={1473} durationInFrames={199}>
        <Shot07 />
      </Sequence>
      <Sequence from={1672}>
        <Shot08 dur={120} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
