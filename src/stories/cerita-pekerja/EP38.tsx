import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { lerpPose, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg } from "../../kit/Backgrounds";

/**
 * EP38 — "Gaji Dipotong Gara-Gara Haid" (24 fps, 1080x1920, 69,886 detik).
 * Format >60 detik (naskah 140 kata narasi / 145 kata caption terkoreksi;
 * pace 0,499 dtk/kata). Intan, 24 th, operator produksi pabrik garmen di
 * Denpasar, 3 tahun kerja, gaji Rp3.800.000/bulan. Hari pertama haid,
 * sakit sampai tidak bisa berdiri — sudah memberitahu atasan sejak pagi,
 * tetap dianggap bolos dan gajinya dipotong 2 hari. Saksi Fitri, rekan
 * satu shift. Atasan Pak Made, supervisor.
 * Hukum: UU 27/2026 Pasal 120 ayat (1) — pekerja perempuan yang haid,
 * merasakan sakit, dan memberitahu pemberi kerja, tidak wajib bekerja
 * paling lama 2 (dua) hari (VERBATIM, cek ulang JDIH 3 Des 2026 ~18:40
 * WIB terhadap teks lengkap UU 27/2026 — SALINAN LN 2026 (179), TLN
 * 7222, halaman JDIH BPK peraturan.bpk.go.id/Details/359755; rumusan
 * sama persis dengan referensi_hukum.txt); Pasal 149 ayat (2) huruf b —
 * upah tetap wajib dibayar untuk sakit haid paling lama 2 hari
 * (VERBATIM, cek yang sama). UU 27/2026 berlaku 28 Okt 2026 (mencabut
 * UU 13/2003). JUJUR SOAL HUKUM: syaratnya cuma dua — merasakan sakit
 * DAN sudah memberitahu pemberi kerja; UU tidak mensyaratkan surat
 * dokter dan tidak menetapkan bentuk/batas waktu pemberitahuan (sumber
 * sekunder, bukan bunyi pasal); episode tidak mengklaim sanksi/denda
 * spesifik untuk potong gaji haid.
 * VO: 69,886 dtk (public/voice_over_ep38.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.07. Kuota hari ini 6/10.
 * Word timings dari words38.json (faster-whisper small, 147 kata) —
 * teks caption DIKOREKSI dari hasil Whisper (bukan verbatim): "height"
 * -> "haid" (4x), "sif" -> "shift", gabung split hyphen (gara-gara,
 * benar-benar, Undang-Undang, undang-undang.), "3 ,800 ribu rupiah"
 * -> "tiga juta delapan ratus ribu rupiah" (timing diinterpolasi).
 * 8 shot, batas frame dari word timing aktual: 0/111/426/637/839/
 * 998/1374/1504/1677.
 * GERAKAN (perintah Avenir 3 Des 18:38 WIB — "pake semua skill motion
 * yg lo punya"): motion-design (3 lapis gerak per shot, easing
 * directional, stagger, 1/3 rule) + stickman-motion (12 prinsip Disney:
 * idle napas, anticipation, follow-through, staging, arcs) +
 * stickman-video-director (3 beat per shot, match cut, gate 3 detik
 * pertama) + better-motion (ease-out enters, exit lebih pendek, stagger
 * 100ms, spring bounce 0) + explainer-video (pacing per beat: brisk
 * problem/stakes, deliberate law, confident payoff; VO-first, caption
 * sinkron dari timing yang sama) + gsap (kurva easing: power2.out,
 * back.out, sine.inOut — diterapkan via spring/interpolate Remotion) +
 * animated-svg (reveal progresif kartu hukum) + remotion-elements/
 * markup/multimedia/interactivity (building blocks kit). YANG TIDAK
 * DIPAKAI (alasan jelas): claude-animated-shorts + inkbeat_shorts (3D,
 * butuh GPU, gaya salah), tgv-horor-twist-motion (tone horor salah),
 * remotion-maps (tidak ada shot peta), diagram-animation (tidak ada
 * shot chart). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52/78/104; beat pose berubah di tengah S02
 * dan S06 (lerpPose + ease-out, 12 frame).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi): Intan (bun + name tag INTAN), Pak Made (kacamata), Fitri
 * (bun + name tag FITRI). Gaya produksi EP31–EP37 (kit Stick).
 * Render: GitHub Actions.
 * Set: lantai produksi pabrik garmen Denpasar (mesin jahit + gulungan
 * kain + benang) + ruang supervisor + gerbang pabrik.
 */

export const EP38_TOTAL = 1677; // 69,886 s @ 24 fps

/** Intan: operator produksi garmen — kemeja kerja rose + sanggul +
 * name tag "INTAN". */
const INTAN: Look = { body: "#a85d6e", bun: true, hair: "#1d1d1f", pants: "#1d1d1f", nameTag: "INTAN" };

/** Pak Made: supervisor, sosok otoritas — kemeja navy + kacamata,
 * tanpa name tag. */
const MADE: Look = { body: "#2f3e5c", glasses: true, pants: "#1d1d1f" };

/** Fitri: rekan satu shift Intan — kemeja kerja biru + sanggul +
 * name tag "FITRI". */
const FITRI: Look = { body: "#5b7a9e", bun: true, hair: "#1d1d1f", pants: "#1d1d1f", nameTag: "FITRI" };

const FLOOR = 1400;

/** Gerakan idle (pola EP37): napas ±4px siklus 48 frame (~2 dtk, sine
 * = easeInOut looping) + miring badan ±1,2° di sekitar titik kaki
 * (x, FLOOR) supaya kaki tetap menapak. `phase` menggeser fase antar
 * karakter supaya tidak bergerak serempak (follow-through: tiap bagian
 * punya waktu tertinggal sendiri). */
const Idle: React.FC<{ x: number; phase?: number; children: React.ReactNode }> = ({ x, phase = 0, children }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) / 48) * Math.PI * 2;
  const bob = Math.sin(t) * 4;
  const tilt = Math.sin(t) * 1.2;
  return <g transform={`translate(0 ${bob.toFixed(2)}) rotate(${tilt.toFixed(2)} ${x} ${FLOOR})`}>{children}</g>;
};

/** Parallax latar: bergerak berlawanan arah dengan napas karakter,
 * ±1px — cukup untuk terasa hidup, terlalu kecil untuk membuka tepi
 * frame (Canvas bg = warna dinding yang sama). */
const BgDrift: React.FC<{ phase?: number; children: React.ReactNode }> = ({ phase = 0, children }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) / 48) * Math.PI * 2;
  const dy = -Math.sin(t) * 1;
  return <g transform={`translate(0 ${dy.toFixed(2)})`}>{children}</g>;
};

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

/** Mesin jahit (siluet, digambar di latar). Titik (0,0) = tengah mesin. */
const SewingMachine: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <g transform={flip ? "scale(-1,1)" : undefined}>
    <rect x={-130} y={30} width={260} height={18} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-120} y={48} width={18} height={60} fill="#4a3428" />
    <rect x={102} y={48} width={18} height={60} fill="#4a3428" />
    <path d="M-110,30 L-110,-60 L40,-60 L40,30" fill="none" stroke="#3a3a3f" strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={-70} cy={-60} r={26} fill="#8a8f98" stroke={C.ink} strokeWidth={5} />
    <rect x={20} y={-30} width={60} height={60} rx={6} fill="#c89b5a" stroke={C.ink} strokeWidth={5} />
    <line x1={50} y1={30} x2={50} y2={-6} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    <path d="M50,-6 L50,30" stroke="#e2a748" strokeWidth={4} />
  </g>
);

/** Gulungan kain di rak (latar). Titik (0,0) = kiri atas rak. */
const FabricRolls: React.FC = () => (
  <g>
    <rect x={0} y={0} width={260} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    {[60, 200, 340, 480].map((y) => (
      <rect key={y} x={20} y={y} width={220} height={10} fill="#4a3428" />
    ))}
    <circle cx={60} cy={-40} r={38} fill="#a85d6e" stroke={C.ink} strokeWidth={5} />
    <circle cx={150} cy={-40} r={38} fill="#5b7a9e" stroke={C.ink} strokeWidth={5} />
    <circle cx={230} cy={-40} r={38} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    <circle cx={60} cy={100} r={38} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    <circle cx={150} cy={100} r={38} fill="#a85d6e" stroke={C.ink} strokeWidth={5} />
    <circle cx={230} cy={100} r={38} fill="#5b7a9e" stroke={C.ink} strokeWidth={5} />
    <circle cx={60} cy={240} r={38} fill="#5b7a9e" stroke={C.ink} strokeWidth={5} />
    <circle cx={150} cy={240} r={38} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    <circle cx={60} cy={380} r={38} fill="#a85d6e" stroke={C.ink} strokeWidth={5} />
    <circle cx={150} cy={380} r={38} fill="#5b7a9e" stroke={C.ink} strokeWidth={5} />
  </g>
);

/** Slip gaji (S01 hold + S04 close-up). Titik (0,0) = tengah slip.
 * Dua baris potongan dilingkari merah. */
const PaySlip: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-150} y={-200} width={300} height={400} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-200} width={300} height={56} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <text x={0} y={-164} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
    <text x={-120} y={-100} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>INTAN — OPERATOR</text>
    <text x={-120} y={-66} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">Gaji: Rp3.800.000</text>
    <line x1={-120} y1={-40} x2={120} y2={-40} stroke={C.ink} strokeWidth={3} />
    <text x={-120} y={0} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>Potong hari 1</text>
    <text x={120} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="end">-Rp126.667</text>
    <ellipse cx={0} cy={-8} rx={140} ry={30} fill="none" stroke="#c0241c" strokeWidth={5} />
    <text x={-120} y={48} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>Potong hari 2</text>
    <text x={120} y={48} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="end">-Rp126.667</text>
    <ellipse cx={0} cy={40} rx={140} ry={30} fill="none" stroke="#c0241c" strokeWidth={5} />
    <line x1={-120} y1={80} x2={120} y2={80} stroke={C.ink} strokeWidth={3} />
    <text x={-120} y={120} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink}>Diterima:</text>
    <text x={120} y={120} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="end">Rp3.546.666</text>
    <text x={0} y={168} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">DENPASAR • NOV 2026</text>
  </g>
);

/** Lantai produksi pabrik garmen Denpasar, pagi (digambar inline):
 * dinding krem + papan nama merah + jendela + mesin jahit + rak kain.
 * Dinding sampai y=1400. */
const GarmentBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* papan nama pabrik */}
    <rect x={460} y={200} width={500} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={710} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="white" textAnchor="middle">PABRIK GARMEN</text>
    <text x={710} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— DENPASAR —</text>
    {/* rak kain kiri */}
    <g transform="translate(90,640)">
      <FabricRolls />
    </g>
    {/* rak kain kanan */}
    <g transform="translate(730,640)">
      <FabricRolls />
    </g>
    {/* mesin jahit di latar */}
    <g transform="translate(220,1230) scale(0.85)">
      <SewingMachine />
    </g>
    <g transform="translate(880,1230) scale(0.85)">
      <SewingMachine flip />
    </g>
    {/* gulungan benang di lantai */}
    <circle cx={520} cy={1330} r={26} fill="#a85d6e" stroke={C.ink} strokeWidth={4} />
    <circle cx={580} cy={1330} r={26} fill="#5b7a9e" stroke={C.ink} strokeWidth={4} />
    <circle cx={550} cy={1290} r={26} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Ruang supervisor (digambar inline): dinding krem gelap + pintu +
 * meja + papan nama + jam dinding. Dinding sampai y=1400. */
const SupervisorBg: React.FC = () => (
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
    <text x={350} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#fdf8ea" textAnchor="middle">SUPERVISOR</text>
    <text x={350} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">PABRIK GARMEN DENPASAR</text>
    {/* meja supervisor */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* tumpukan kain di meja */}
    <g transform="translate(300,1080)">
      <rect x={-70} y={-30} width={140} height={30} rx={4} fill="#a85d6e" stroke={C.ink} strokeWidth={4} />
      <rect x={-60} y={-58} width={120} height={30} rx={4} fill="#5b7a9e" stroke={C.ink} strokeWidth={4} />
      <rect x={-50} y={-86} width={100} height={30} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* jam dinding */}
    <circle cx={660} cy={420} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={660} y1={420} x2={660} y2={384} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={660} y1={420} x2={686} y2={432} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Kartu nama di meja: "INTAN — OPERATOR PRODUKSI". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "INTAN", role = "OPERATOR PRODUKSI" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–111): lantai produksi pabrik garmen Denpasar pagi. Intan
 * (shocked) memegang slip gaji; big text. Gate 3 detik: push-in jalan
 * dari frame 0 + bubble pop frame 48 + KineticText frame 48. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 48 ? 0 : spring({ frame: frame - 48, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <BgDrift>
          <GarmentBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={INTAN} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="shocked" lookAt={0.8} holdF={<g transform="translate(30,10) scale(0.62)"><PaySlip /></g>} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Gaji dipotong gara-gara haid?
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Slip gaji, pagi</div>
      </div>
      <KineticText words={["HAID =", "POTONG GAJI?"]} at={48} stagger={3} top={520} fontSize={64} accent={["HAID =", "POTONG GAJI?"]} />
    </Camera>
  );
};

/** Shot 2 (111–426): lantai produksi. Intan (worried, tangan memegang
 * perut) bicara ke Pak Made; BEAT di frame 150: Intan menengadah
 * (lerpPose ease-out 12 frame — anticipation -> tegak). Kamera
 * tracking-right mengikuti arah pandang Intan -> Made. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beatT = interpolate(frame, [150, 162], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const poseIntan: Pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 },
    { ...STAND, armF: [0.4, 0.5], armB: [0.2, 0.4], lean: 0.04, headTilt: 0.05 },
    beatT
  );
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={24}>
          <GarmentBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={330}>
          <Stick x={330} floor={FLOOR} scale={0.95} look={INTAN} pose={poseIntan} mood="worried" lookAt={0.9} />
        </Idle>
        <Idle x={760} phase={24}>
          <Stick x={760} floor={FLOOR} scale={1.05} look={MADE} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["SUDAH BILANG", "SEJAK PAGI"]} at={70} stagger={3} top={420} fontSize={56} accent={["SUDAH BILANG", "SEJAK PAGI"]} />
    </Camera>
  );
};

/** Shot 3 (426–637): ruang supervisor. Pak Made (angry) menunjuk ke
 * arah pintu, Intan menunduk di latar; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <BgDrift phase={12}>
          <SupervisorBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.8} look={INTAN} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={MADE} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["TETAP MASUK", "ATAU DIPOTONG"]} at={70} stagger={3} top={420} fontSize={56} accent={["TETAP MASUK", "ATAU DIPOTONG"]} />
    </Camera>
  );
};

/** Shot 4 (637–839): close-up slip gaji — dua baris potongan
 * dilingkari merah. Slip melayang halus (±3px, siklus 3 dtk); Intan
 * cemas di kanan menatap slip; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const floatY = Math.sin((frame / 72) * Math.PI * 2) * 3;
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#2f2122">
        <rect x={0} y={0} width={1080} height={1400} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <rect x={0} y={1400} width={1080} height={14} fill="#0d0f16" />
        <g transform={`translate(480,1050) scale(1.05) translate(0 ${floatY.toFixed(2)})`}>
          <PaySlip />
        </g>
        <Idle x={880} phase={12}>
          <Stick x={880} floor={FLOOR} scale={0.75} look={INTAN} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.1, headTilt: 0.15 }} mood="worried" lookAt={0.9} />
        </Idle>
      </Canvas>
      <KineticText words={["2 HARI", "DIPOTONG"]} at={60} stagger={3} top={300} fontSize={56} accent={["2 HARI", "DIPOTONG"]} />
    </Camera>
  );
};

/** Shot 5 (839–998): lantai produksi. Fitri (worried) menunjuk meja
 * kerja Intan yang kosong; Intan memegang perut di sebelah mesin
 * jahit; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="tracking-left" amount={120} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift>
          <GarmentBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={FITRI} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <Idle x={780} phase={24}>
          <Stick x={780} floor={FLOOR} scale={0.9} look={INTAN} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.8} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard name="FITRI" role="OPERATOR PRODUKSI" />
        </g>
      </Canvas>
      <KineticText words={["FITRI MELIHAT", "SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["FITRI MELIHAT", "SENDIRI"]} />
    </Camera>
  );
};

/** Shot 6 (998–1374): lantai produksi. Intan tegak menatap kamera;
 * BEAT di frame 180: Intan meluruskan badan (lean 0,12 -> 0,
 * lerpPose ease-out 12 frame — dari menahan sakit ke determined);
 * Pak Made di latar; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beatT = interpolate(frame, [180, 192], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const poseIntan: Pose = lerpPose(
    { ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.12, headTilt: 0.18 },
    { ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0, headTilt: 0 },
    beatT
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={24}>
          <GarmentBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={1.0} look={INTAN} pose={poseIntan} mood="determined" lookAt={1} />
        </Idle>
        <Idle x={800} phase={24}>
          <Stick x={800} floor={FLOOR} scale={0.9} look={MADE} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.8} />
        </Idle>
      </Canvas>
      <KineticText words={["PASAL 120:", "TIDAK WAJIB KERJA"]} at={60} stagger={3} top={420} fontSize={56} accent={["PASAL 120:", "TIDAK WAJIB KERJA"]} />
    </Camera>
  );
};

/** Item kartu hukum: centang muncul progresif mengikuti narasi
 * (spring ease-out-back; stagger 26 frame ~1,08 dtk antar item —
 * mengikuti tempo VO, bukan stagger UI 100ms). */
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

/** Shot 7 (1374–1504): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi final EP34/EP35/EP36/EP37 (left 400, top 60,
 * width 620, font 28); reveal 0/26/52/78/104 karena shot 130 frame.
 * Intan tetap bernapas (Idle) di kiri kartu. */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 55 ? 0 : frame < 110 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Idle x={250}>
          <Stick
            x={250}
            floor={FLOOR}
            scale={0.95}
            look={INTAN}
            pose={{ ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: pointY === 2 ? 0 : -0.04 }}
            mood="determined"
            lookAt={1}
          />
        </Idle>
      </svg>
      <div
        style={{
          position: "absolute", left: 400, top: 60, width: 620, background: C.paper, border: `5px solid ${C.ink}`,
          boxShadow: "10px 12px 0 rgba(0,0,0,0.45)", padding: "20px 32px 24px", transform: `scale(${cardIn})`, opacity: cardIn,
        }}
      >
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 120 + 149</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>HAID SAKIT = TIDAK WAJIB KERJA</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Tidak wajib kerja 2 hari
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 120 ayat 1 • haid + sakit + sudah memberitahu)</div>
        </LawItem>
        <LawItem at={26}>
          Upah tetap dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 2 huruf b • sakit haid paling lama 2 hari)</div>
        </LawItem>
        <LawItem at={52}>
          Syaratnya cuma 2
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 120 • merasakan sakit + memberitahu pemberi kerja)</div>
        </LawItem>
        <LawItem at={78}>
          Potong gaji = langgar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 149 ayat 2 huruf b • upah dua hari itu wajib dibayar)</div>
        </LawItem>
        <LawItem at={104}>
          Bukan bolos
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 120 • izin haid bukan alpa)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Intan jalan di depan gerbang pabrik garmen, siang
 * terang. Fitri berdiri di gerbang (napas Idle). */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang pabrik garmen di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">PABRIK GARMEN DENPASAR</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={FITRI}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={INTAN}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–133): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Haid bukan alasan potong gaji.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah dipotong gaji gara-gara izin haid? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1504–1677): jalan di depan gerbang -> end card. */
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

export const EP38: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 111, words: timedCaptions([["Gaji", 0, 520], ["dipotong", 520, 1140], ["cuma", 1140, 1380], ["gara-gara", 1380, 1900], ["haid,", 1900, 2320], ["itu", 2720, 3120], ["melanggar", 3120, 3600], ["hukum.", 3600, 4220]], 0), yellow: ["GAJI", "HAID"] },
    { start: 111, end: 426, words: timedCaptions([["Intan,", 4640, 5080], ["operator", 5280, 5520], ["produksi", 5520, 6140], ["di", 6140, 6260], ["Denpasar,", 6260, 6940], ["sudah", 7220, 7480], ["bilang", 7480, 7800], ["ke", 7800, 8000], ["atasannya,", 8000, 8580], ["Hari", 9040, 9220], ["pertama", 9220, 9480], ["haid,", 9480, 9960], ["perutnya", 10380, 10700], ["sakit", 10700, 11160], ["sampai", 11160, 11420], ["tidak", 11420, 11660], ["bisa", 11660, 11900], ["berdiri.", 11900, 12280], ["Tiga", 12760, 12940], ["tahun", 12940, 13320], ["ia", 13320, 13540], ["kerja", 13540, 13840], ["di", 13840, 13960], ["sana,", 13960, 14240], ["gajinya", 14820, 15160], ["tiga", 15160, 15450], ["juta", 15450, 15740], ["delapan", 15740, 16030], ["ratus", 16030, 16320], ["ribu", 16320, 16610], ["rupiah", 16610, 16900], ["sebulan.", 16900, 17420]], 4640), yellow: ["HAID", "SAKIT"] },
    { start: 426, end: 637, words: timedCaptions([["Atasannya", 17760, 18340], ["tidak", 18340, 18640], ["peduli.", 18640, 19040], ["Intan", 19800, 20300], ["disuruh", 20300, 20720], ["tetap", 20720, 20980], ["masuk,", 20980, 21340], ["kalau", 21820, 22020], ["tidak,", 22020, 22340], ["dianggap", 22820, 23300], ["bolos", 23300, 23840], ["dan", 23840, 24040], ["gajinya", 24040, 24480], ["dipotong", 24480, 25040], ["dua", 25040, 25180], ["hari.", 25180, 25520]], 17760), yellow: ["BOLOS", "DIPOTONG"] },
    { start: 637, end: 839, words: timedCaptions([["Dua", 26560, 26920], ["hari", 26920, 27140], ["itu", 27140, 27440], ["benar-benar", 27440, 27980], ["dipotong", 27980, 28420], ["dari", 28420, 28600], ["gajinya.", 28600, 29020], ["Padahal", 29020, 30080], ["Intan", 30080, 30500], ["sudah", 30500, 30700], ["memberitahu", 30700, 31300], ["sejak", 31300, 31600], ["pagi,", 31600, 31980], ["persis", 32320, 32740], ["seperti", 32740, 33000], ["yang", 33000, 33200], ["diminta", 33200, 33520], ["aturan.", 33520, 33880]], 26560), yellow: ["DUA", "DIPOTONG"] },
    { start: 839, end: 998, words: timedCaptions([["Fitri,", 34960, 35720], ["rekan", 36140, 36360], ["satu", 36360, 36620], ["shift", 36620, 36780], ["Intan,", 36780, 37240], ["melihat", 37580, 37900], ["sendiri", 37900, 38120], ["Intan", 38120, 38700], ["menahan", 38700, 38940], ["sakit", 38940, 39380], ["di", 39380, 39540], ["meja", 39540, 39740], ["kerja", 39740, 40120], ["sebelum", 40120, 40540], ["akhirnya", 40540, 40900], ["pulang.", 40900, 41260]], 34960), yellow: ["FITRI", "MELIHAT"] },
    { start: 998, end: 1374, words: timedCaptions([["Padahal,", 41580, 42340], ["aturannya", 42580, 42960], ["jelas.", 42960, 43400], ["Menurut", 43980, 44460], ["Undang-Undang", 44460, 45080], ["nomor", 45080, 45380], ["27", 45380, 45880], ["tahun", 45880, 46500], ["2026,", 46500, 47620], ["pasal", 48080, 48480], ["120,", 48480, 48960], ["pekerja", 49880, 50360], ["perempuan", 50360, 50840], ["yang", 50840, 51080], ["haid", 51080, 51360], ["dan", 51360, 51580], ["merasakan", 51580, 52000], ["sakit,", 52000, 52580], ["lalu", 52860, 53220], ["memberitahu", 53220, 53760], ["pemberi", 53760, 54120], ["kerja,", 54120, 54640], ["tidak", 54960, 55140], ["wajib", 55140, 55540], ["pekerja", 55540, 56020], ["paling", 56020, 56400], ["lama", 56400, 56700], ["dua", 56700, 56920], ["hari.", 56920, 57260]], 41580), yellow: ["PASAL", "HAID"] },
    { start: 1374, end: 1504, words: timedCaptions([["Dan", 57260, 57900], ["pasal", 57900, 58340], ["149,", 58340, 59480], ["upah", 60020, 60360], ["dua", 60360, 60500], ["hari", 60500, 60760], ["itu", 60760, 61060], ["tetap", 61060, 61560], ["wajib", 61560, 61840], ["dibayar.", 61840, 62360]], 57260), yellow: ["UPAH", "DIBAYAR"] },
    { start: 1504, end: 1677, words: timedCaptions([["Intan", 62680, 63120], ["menyimpan", 63120, 63580], ["slip", 63580, 63800], ["gaji", 63800, 64240], ["dan", 64240, 64380], ["bukti", 64380, 64720], ["potongannya.", 64720, 65260], ["Haid", 65680, 66080], ["bukan", 66080, 66300], ["alasan", 66300, 66720], ["potong", 66720, 67040], ["gaji.", 67040, 67480], ["Hakmu", 67760, 68200], ["sudah", 68200, 68440], ["diatur", 68440, 68860], ["undang-undang.", 68860, 69540]], 62680), yellow: ["HAID", "HAKMU"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep38.mp3")} />
      <Sequence durationInFrames={111}>
        <Shot01 dur={111} />
      </Sequence>
      <Sequence from={111} durationInFrames={315}>
        <Shot02 dur={315} />
      </Sequence>
      <Sequence from={426} durationInFrames={211}>
        <Shot03 dur={211} />
      </Sequence>
      <Sequence from={637} durationInFrames={202}>
        <Shot04 dur={202} />
      </Sequence>
      <Sequence from={839} durationInFrames={159}>
        <Shot05 dur={159} />
      </Sequence>
      <Sequence from={998} durationInFrames={376}>
        <Shot06 dur={376} />
      </Sequence>
      <Sequence from={1374} durationInFrames={130}>
        <Shot07 />
      </Sequence>
      <Sequence from={1504}>
        <Shot08 dur={173} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
