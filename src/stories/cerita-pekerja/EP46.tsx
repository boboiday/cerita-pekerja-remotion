import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { CARRY, lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CardboardBox } from "../../kit/Props";
import { CitySkylineBg, OfficeBg } from "../../kit/Backgrounds";

/**
 * EP46 — "Lembur Dihitung dari Gaji Pokok Saja" (24 fps, 1080x1920, 70.417 detik).
 * Format >60 detik (naskah 138 kata). Rian, 31 th, operator pabrik
 * komponen otomotif di Karawang, 5 tahun kerja. Gaji pokok
 * Rp3.200.000 + tunjangan tetap Rp800.000; lembur 20 jam dihitung HRD
 * dari gaji pokok saja. Saksi Sari, rekan satu lini.
 * Hukum: PP 35/2021 PASAL 32 ayat (2) upah sejam 1/173 kali upah
 * sebulan; ayat (3) bila komponen upah terdiri dari upah pokok dan
 * tunjangan tetap, dasar perhitungan upah kerja lembur 100% dari
 * upah. VERBATIM dicek 8 Des 2026 sebelum VO terhadap PDF Lembaran
 * Negara resmi peraturan.go.id (LN 2021 No.45) + metadata JDIH BPK
 * Details/161904 dan JDIH Kemnaker detail/1723, status Berlaku —
 * NO MISMATCH. Aturan 75% ayat (4) tidak berlaku pada struktur gaji
 * cerita dan sengaja tidak disebut. Kartu hukum tanpa klaim sanksi.
 * Angka gaji/lembur/selisih adalah dramatisasi naratif, bukan bunyi
 * pasal dan bukan fakta kasus nyata.
 * VO: 70.417 dtk (public/voice_over_ep46.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, trim pause max 0,4 dtk + atempo 1.05.
 * Word timings dari words46.json (faster-whisper small), caption
 * dikoreksi di make_caps46.py. Total 122 kata terkoreksi.
 * 8 shot, batas frame: 0/165/377/526/680/988/1315/1609/1690.
 * Gerakan: Idle breathing bob + tilt, BgDrift parallax, camera
 * push-in/tracking, KineticText spring, diagram-animation kartu
 * hukum stagger 0/26/52, beat pose menunjuk papan komponen, geleng
 * kepala Sari/Rian, walking cycle S02/S08a. Karakter chibi terkunci:
 * Rian biru #2563eb, HRD charcoal + dasi merah + kacamata, Sari
 * mustard #d97706. Render GitHub Actions.
 */

export const EP46_TOTAL = 1690; // 70.417 s @ 24 fps

const FLOOR = 1400;

/** Gerakan idle (pola EP37/EP38): napas ±4px siklus 48 frame (~2 dtk,
 * sine = easeInOut looping) + miring badan ±1,2° di sekitar titik kaki
 * (x, FLOOR) supaya kaki tetap menapak. `phase` menggeser fase antar
 * karakter supaya tidak bergerak serempak. */
const Idle: React.FC<{ x: number; phase?: number; children: React.ReactNode }> = ({ x, phase = 0, children }) => {
  const frame = useCurrentFrame();
  const t = ((frame + phase) / 48) * Math.PI * 2;
  const bob = Math.sin(t) * 4;
  const tilt = Math.sin(t) * 1.2;
  return <g transform={`translate(0 ${bob.toFixed(2)}) rotate(${tilt.toFixed(2)} ${x} ${FLOOR})`}>{children}</g>;
};

/** Parallax latar: bergerak berlawanan arah dengan napas karakter,
 * ±1px — cukup untuk terasa hidup, terlalu kecil untuk membuka tepi
 * frame. */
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








/** Jam dinding (S03). Titik (0,0) = tengah jam. */
const WallClock: React.FC = () => (
  <g>
    <circle cx={0} cy={0} r={52} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={0} y1={0} x2={0} y2={-34} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={0} x2={26} y2={12} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <circle cx={0} cy={0} r={6} fill="#c0241c" />
  </g>
);







/** Rian: operator pabrik komponen otomotif — kemeja kerja biru + name tag RIAN. */
const RIAN: Look = { body: "#2563eb", shortHair: "#1d1d1f", pants: "#2f3e5c", nameTag: "RIAN" };

/** HRD tanpa nama — setelan charcoal + dasi merah + kacamata + name tag HRD. */
const HRD: Look = { body: "#2b2f36", tie: "#c0241c", shortHair: "#6b675f", glasses: true, pants: "#1d1d1f", nameTag: "HRD" };

/** Sari: rekan satu lini — seragam mustard + name tag SARI. */
const SARI: Look = { body: "#d97706", shortHair: "#2a1a1a", pants: "#1d1d1f", nameTag: "SARI" };

/** HP Rian: slip lembur 20 jam dengan dasar hanya gaji pokok. Titik (0,0) = tengah HP. */
const PhoneSlip: React.FC = () => (
  <g>
    <rect x={-100} y={-180} width={200} height={360} rx={18} fill={C.ink} stroke={C.ink} strokeWidth={6} />
    <rect x={-86} y={-166} width={172} height={332} rx={10} fill="#fdf8ea" />
    <rect x={-86} y={-166} width={172} height={52} fill="#2563eb" />
    <text x={0} y={-132} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">SLIP LEMBUR</text>
    <text x={0} y={-60} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">20 JAM</text>
    <line x1={-66} y1={-30} x2={66} y2={-30} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">DASAR:</text>
    <text x={0} y={52} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">Rp3.200.000</text>
    <text x={0} y={96} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TUNJANGAN 0</text>
    <circle cx={0} cy={140} r={10} fill="#c0241c" />
  </g>
);

/** Papan komponen upah Rian (S03/S04/S07). Titik (0,0) = tengah buku. */
const SalaryBoard: React.FC = () => (
  <g>
    <rect x={-170} y={-130} width={340} height={260} rx={10} fill="#d8b45a" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-110} width={300} height={220} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-66} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">KOMPONEN UPAH</text>
    <text x={-130} y={-14} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>POKOK 3.200.000</text>
    <text x={-130} y={30} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>TUNJANGAN 800.000</text>
    <text x={-130} y={74} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>TOTAL 4.000.000</text>
    <ellipse cx={0} cy={64} rx={150} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Label coret tunjangan (S04). */
const CrossLabel: React.FC = () => (
  <g>
    <text x={0} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#c0241c" textAnchor="middle">TUNJANGAN DICORET</text>
    <ellipse cx={0} cy={-10} rx={190} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Slip lembur benar (S05/S08). Titik (0,0) = tengah kertas. */
const SlipLembur: React.FC = () => (
  <g>
    <rect x={-190} y={-260} width={380} height={520} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-260} width={380} height={56} fill="#2563eb" />
    <text x={0} y={-220} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">SLIP LEMBUR</text>
    <text x={0} y={-162} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">RIAN</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">OPERATOR KOMPONEN</text>
    <line x1={-160} y1={-104} x2={160} y2={-104} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">GAJI POKOK</text>
    <text x={160} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">3.200.000</text>
    <text x={-160} y={-6} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">TUNJANGAN TETAP</text>
    <text x={160} y={-6} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">800.000</text>
    <line x1={-160} y1={36} x2={160} y2={36} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={86} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">DASAR LEMBUR</text>
    <text x={160} y={86} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">4.000.000</text>
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">SESUAI PASAL 32</text>
    <text x={0} y={182} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">POKOK + TUNJANGAN</text>
  </g>
);

/** Lantai pabrik komponen otomotif: dinding krem, papan nama, mesin kiri + kanan, lantai beton. */
const AutoFactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    {/* papan nama pabrik */}
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#2563eb" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={42} fill="white" textAnchor="middle">PABRIK KOMPONEN</text>
    {/* mesin komponen kiri */}
    <g>
      <rect x={60} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={240} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={240} cy={640} r={16} fill={C.ink} />
      {[100, 160, 220, 280, 340, 380].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={90} y={980} width={300} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* mesin komponen kanan */}
    <g>
      <rect x={660} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={840} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={840} cy={640} r={16} fill={C.ink} />
      {[700, 760, 820, 880, 940, 980].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={690} y={980} width={300} height={60} rx={8} fill="#2f7d5a" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* komponen di lantai tengah */}
    <g transform="translate(540,1400)">
      <rect x={-110} y={-90} width={220} height={90} rx={45} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <circle cx={-110} cy={-45} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      <circle cx={110} cy={-45} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* lantai beton */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b8b0a0" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Ruang istirahat (S06): dinding krem, papan nama, meja + kursi,
 * dispenser air, lantai. */
const RestRoomBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#efe6d2" />
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#d97706" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill="white" textAnchor="middle">RUANG ISTIRAHAT</text>
    {/* dispenser kiri */}
    <g>
      <rect x={90} y={900} width={150} height={500} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <rect x={110} y={820} width={110} height={90} rx={8} fill="#9ecfe8" stroke={C.ink} strokeWidth={5} />
      <rect x={130} y={1080} width={70} height={40} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* meja + kursi kanan */}
    <g>
      <rect x={700} y={1080} width={300} height={26} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={730} y={1106} width={22} height={294} fill="#4a3a32" stroke={C.ink} strokeWidth={4} />
      <rect x={948} y={1106} width={22} height={294} fill="#4a3a32" stroke={C.ink} strokeWidth={4} />
      <rect x={720} y={1180} width={120} height={220} rx={10} fill="#2563eb" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Depan pabrik komponen pagi (S08a): fasad + gerbang + papan nama. */
const AutoGateBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    <rect x={140} y={140} width={800} height={110} rx={10} fill="#2563eb" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">PABRIK KOMPONEN</text>
    {/* gerbang */}
    <rect x={240} y={560} width={600} height={840} fill="#7a7568" stroke={C.ink} strokeWidth={7} />
    {[640, 760, 880, 1000, 1120, 1240].map((y) => (
      <line key={y} x1={240} y1={y} x2={840} y2={y} stroke={C.ink} strokeWidth={5} />
    ))}
    <line x1={540} y1={560} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
    {/* pagar kiri-kanan */}
    <rect x={40} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    <rect x={840} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    {/* trotoar + jalan */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Kartu nama: "RIAN — OPERATOR KOMPONEN • KARAWANG". Pola episode sebelumnya:
 * kartu di area atas frame (y 250), bersih dari lengan karakter,
 * jalur jalan, dan properti. */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "RIAN", role = "OPERATOR KOMPONEN • KARAWANG" }) => (
  <g>
    <rect x={0} y={0} width={330} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={165} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={165} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (est 0–141): close-up Rian menatap slip lembur di HP; ekspresi bingung; big text hook. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <AutoFactoryBg />
        </BgDrift>
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.15}
            look={RIAN}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }}
            mood="worried"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.7)"><PhoneSlip /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["LEMBUR 20 JAM", "BAYARAN KURANG"]} at={30} stagger={3} top={420} fontSize={56} accent={["LEMBUR 20 JAM", "BAYARAN KURANG"]} />
    </Camera>
  );
};

/** Shot 2 (est 141–412): lantai pabrik komponen. Rian (determined)
 * WALKING CYCLE menyeberang pabrik di antara mesin; kartu nama
 * di atas (bersih dari lengan/jalur jalan — perbaikan episode sebelumnya); big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, Math.max(1, dur - 1)], [150, 880], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <AutoFactoryBg />
        </BgDrift>
        <Stick
          x={x}
          floor={FLOOR}
          scale={1.0}
          look={RIAN}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
        />
        <g transform="translate(180,250)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["5 TAHUN KERJA", "KARAWANG"]} at={60} stagger={3} top={420} fontSize={56} accent={["5 TAHUN KERJA", "KARAWANG"]} />
    </Camera>
  );
};

/** Shot 3: papan komponen upah besar; Rian menunjuk gaji pokok +
 * tunjangan tetap (beat pose), kamera push-in, idle + drift. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const point = frame < 35 ? 0 : frame < 60 ? interpolate(frame, [35, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.08, headTilt: 0.08 },
    { ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.02, headTilt: -0.03 },
    point,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}><AutoFactoryBg /></BgDrift>
        <g transform="translate(540,760) scale(1.35)"><SalaryBoard /></g>
        <Idle x={540} phase={24}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={RIAN} pose={pose} mood="determined" lookAt={0.7} />
        </Idle>
      </Canvas>
      <KineticText words={["POKOK 3,2 JT", "+ TUNJANGAN 800 RB"]} at={35} stagger={3} top={420} fontSize={52} accent={["POKOK 3,2 JT", "+ TUNJANGAN 800 RB"]} />
    </Camera>
  );
};

/** Shot 4: ruang HRD. HRD mencoret tunjangan pada papan komponen;
 * Rian kaget lalu menatap tegas (beat pose), big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const straighten = frame < 60 ? 0 : frame < 90 ? interpolate(frame, [60, 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.14, headTilt: 0.2 },
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.02, headTilt: -0.02 },
    straighten,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <g transform="translate(140,300)">
          <WallClock />
        </g>
        <g transform="translate(540,690) scale(1.05)"><SalaryBoard /></g>
        <g transform="translate(540,585)"><CrossLabel /></g>
        <line x1={330} y1={650} x2={750} y2={720} stroke="#c0241c" strokeWidth={10} strokeLinecap="round" />
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.95} look={RIAN} pose={pose} mood={straighten > 0.5 ? "determined" : "worried"} lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick
            x={720}
            floor={FLOOR}
            scale={1.05}
            look={HRD}
            pose={{ ...STAND, armF: [1.25, 0.15], armB: [1.25, 0.15], lean: 0.02, headTilt: -0.04 }}
            mood="angry"
            lookAt={0.5}
          />
        </Idle>
      </Canvas>
      <KineticText words={["TUNJANGAN DICORET", "TIDAK DIHITUNG"]} at={60} stagger={3} top={420} fontSize={56} accent={["TUNJANGAN DICORET", "TIDAK DIHITUNG"]} />
    </Camera>
  );
};

/** Shot 5: ruang istirahat. Sari di samping Rian, keduanya
 * menggeleng pelan; Sari menunjukkan slip lemburnya; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const shakeB = Math.sin((frame / 48) * Math.PI * 2) * 0.1;
  const shakeL = Math.sin(((frame + 24) / 48) * Math.PI * 2) * 0.1;
  return (
    <Camera dur={dur} move="tracking-right" amount={60} origin="50% 50%">
      <Canvas bg="#efe6d2">
        <BgDrift phase={24}>
          <RestRoomBg />
        </BgDrift>
        <Idle x={360} phase={12}>
          <Stick
            x={360}
            floor={FLOOR}
            scale={0.95}
            look={RIAN}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.08, headTilt: shakeB }}
            mood="worried"
            lookAt={0.9}
          />
        </Idle>
        <Idle x={700} phase={36}>
          <Stick
            x={700}
            floor={FLOOR}
            scale={0.95}
            look={SARI}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.3], lean: -0.02, headTilt: shakeL }}
            mood="worried"
            lookAt={0.5}
            holdF={<g transform="translate(30,10) scale(0.48)"><SlipLembur /></g>}
          />
        </Idle>
        <g transform="translate(620,250)">
          <NameCard name="SARI" role="REKAN SATU LINI" />
        </g>
      </Canvas>
      <KineticText words={["SARI JUGA", "LEMBUR KECIL"]} at={60} stagger={3} top={420} fontSize={56} accent={["SARI JUGA", "LEMBUR KECIL"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh. 3 item, stagger 0/26/52. Tanpa klaim sanksi. */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52].filter((a) => frame >= a).length - 1;
  const dim = frame < 200 ? idx !== revealed : false;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 18, marginTop: 18, transform: `scale(${interpolate(s, [0, 1], [0.9, 1])})`, opacity: s * (dim ? 0.45 : 1) }}>
      <div style={{ flexShrink: 0, width: 50, height: 50, borderRadius: "50%", background: "#c0241c", color: "white", fontFamily: FONT.title, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 2 }}>✓</div>
      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, lineHeight: 1.25, color: C.ink }}>
        {children}
        {big}
      </div>
    </div>
  );
};

/** Shot 6: kartu hukum. Kamera STATIS — kartu harus
 * stabil dan terbaca. Dimensi episode-episode sebelumnya (left 400, top 60, width 620,
 * font 28); reveal 0/26/52. Rian menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 320). */
const Shot06: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 320 ? 1 : 2;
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
            look={RIAN}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PP 35/2021 PASAL 32</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>UPAH KERJA LEMBUR</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Pasal 32 ayat (2): upah sejam = 1/173 × upah sebulan
        </LawItem>
        <LawItem at={26} idx={1}>
          Pasal 32 ayat (3): bila komponennya upah pokok + tunjangan tetap, dasar lembur 100% dari upah
        </LawItem>
        <LawItem at={52} idx={2}>
          <span style={{ color: "#c0241c", fontWeight: 800 }}>ARTINYA: </span>
          Dasar lembur Rian Rp4.000.000 — bukan Rp3.200.000.
        </LawItem>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 20, color: "#6b675f", marginTop: 18 }}>
          Rumus: (gaji pokok + tunjangan tetap) ÷ 173
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 7: papan hitungan benar; Rian tegas menunjuk dasar Rp4 juta,
 * label coret hilang, kamera push-in + idle/drift. */
const Shot07: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const point = frame < 35 ? 0 : frame < 60 ? interpolate(frame, [35, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.06, headTilt: 0.05 },
    { ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.02, headTilt: -0.03 },
    point,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}><AutoFactoryBg /></BgDrift>
        <g transform="translate(540,760) scale(1.35)"><SalaryBoard /></g>
        <Idle x={540} phase={24}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={RIAN} pose={pose} mood="determined" lookAt={0.7} />
        </Idle>
      </Canvas>
      <KineticText words={["DASAR BENAR", "Rp4.000.000"]} at={35} stagger={3} top={420} fontSize={56} accent={["DASAR BENAR", "Rp4.000.000"]} />
    </Camera>
  );
};

/** Shot 8a (0–40): Rian + Sari jalan di depan pabrik komponen, pagi terang.
 * Rian memegang slip lembur. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <AutoGateBg />
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={SARI}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RIAN}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipLembur /></g>}
        />
      </Canvas>
      <KineticText words={["LEMBURMU", "DIHITUNG DARI APA?"]} at={4} stagger={3} top={420} fontSize={56} accent={["LEMBURMU", "DIHITUNG DARI APA?"]} />
    </Camera>
  );
};

/** Shot 8b (0–49+): end card — brand, kalimat penutup, pertanyaan
 * diskusi, handle. Pola fix EP42: font pertanyaan 46px + <br/>
 * eksplisit + boxSizing border-box supaya tidak terpotong di tepi frame. */
const Shot08b: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = frame < 1 ? 0 : spring({ frame: frame - 1, fps, config: { stiffness: 260, damping: 13 } });
  const line = frame < 8 ? 0 : spring({ frame: frame - 8, fps, config: { stiffness: 260, damping: 13 } });
  const q = frame < 16 ? 0 : spring({ frame: frame - 16, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <AbsoluteFill style={{ background: "#1e2436", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 480, width: "100%", textAlign: "center", transform: `scale(${title})`, opacity: title }}>
        <div style={{ fontFamily: FONT.title, fontSize: 118, color: "white", textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>CERITA PEKERJA</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#c9c4b4", marginTop: 16 }}>SETIAP PEKERJA PUNYA CERITA</div>
      </div>
      <div style={{ position: "absolute", top: 780, width: "100%", textAlign: "center", transform: `scale(${line})`, opacity: line, padding: "0 60px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 56, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Tunjangan tetap ikut jadi dasar lembur. Kecil di slip, besar di dapur rumah.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Lemburmu dihitung dari apa?<br />Cerita di kolom komentar.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8: jalan di depan pabrik -> end card. */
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

export const EP46: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 165, words: timedCaptions([["Rian", 0, 360], ["lembur", 360, 1080], ["20", 1080, 1500], ["jam", 1500, 1900], ["bulan", 1900, 2340], ["ini,", 2340, 2600], ["tapi", 3000, 3400], ["bayaran", 3400, 3920], ["lemburnya", 3920, 4640], ["terasa", 4640, 5120], ["selalu", 5120, 5720], ["kurang.", 5720, 6140]], 0), yellow: ["LEMBUR", "20"] },
    { start: 165, end: 377, words: timedCaptions([["Rian,", 6860, 7540], ["31", 7920, 8480], ["tahun,", 8480, 9100], ["operator", 9660, 10000], ["pabrik", 10000, 10500], ["komponen", 10500, 10960], ["otomotif", 10960, 11720], ["di", 11720, 11920], ["Karawang.", 11920, 12440], ["5", 13000, 13280], ["tahun", 13280, 13660], ["ia", 13660, 14000], ["kerja", 14000, 14360], ["di", 14360, 14480], ["sana.", 14480, 14720]], 6860), yellow: ["KARAWANG", "5"] },
    { start: 377, end: 526, words: timedCaptions([["Gaji", 15720, 16100], ["pokoknya", 16100, 16700], ["3.200.000,", 16700, 18460], ["tunjangan", 18920, 19260], ["tetapnya", 19260, 19840], ["800.000", 19840, 20940], ["sebulan.", 20940, 21580]], 15720), yellow: ["3.200.000", "800.000"] },
    { start: 526, end: 680, words: timedCaptions([["Tapi", 21900, 22380], ["HRD", 22380, 23220], ["menghitung", 23220, 23640], ["lemburnya", 23640, 24300], ["dari", 24300, 24500], ["gaji", 24500, 24740], ["pokok", 24740, 25060], ["saja.", 25060, 25440], ["tunjangan", 26000, 26420], ["tetapnya", 26420, 27080], ["tak", 27080, 27280], ["pernah", 27280, 27540], ["ikut", 27540, 27860], ["dihitung.", 27860, 28320]], 21900), yellow: ["HRD", "TUNJANGAN"] },
    { start: 680, end: 988, words: timedCaptions([["Sari,", 28320, 29380], ["rekan", 29720, 30120], ["satu", 30120, 30400], ["lini,", 30400, 30760], ["juga", 30760, 31340], ["sama.", 31340, 31760], ["Lemburnya", 32260, 32760], ["kecil", 32760, 33080], ["terus,", 33080, 33340], ["padahal", 33920, 34320], ["jamnya", 34320, 34680], ["panjang.", 34680, 35180], ["Mereka", 35580, 35960], ["kira", 35960, 36300], ["memang", 36300, 36640], ["begitu", 36640, 37040], ["aturannya,", 37040, 37740], ["sampai", 38160, 38680], ["Rian", 38680, 38960], ["membaca", 38960, 39460], ["aturan", 39460, 39820], ["lemburnya", 39820, 40340], ["sendiri.", 40340, 40660]], 28320), yellow: ["SARI", "LEMBURNYA"] },
    { start: 988, end: 1315, words: timedCaptions([["Padahal", 41180, 41840], ["Peraturan", 42260, 42740], ["Pemerintah", 42740, 43400], ["Nomor", 43400, 43560], ["35", 43740, 44180], ["Tahun", 44180, 45020], ["2021", 45020, 45680], ["Pasal", 45680, 46920], ["32:", 46920, 47420], ["dasar", 48060, 48580], ["upah", 48580, 48880], ["lembur", 48880, 49180], ["itu", 49180, 49580], ["gaji", 49580, 50040], ["pokok", 50040, 50580], ["ditambah", 50580, 51320], ["tunjangan", 51320, 51700], ["tetap,", 51700, 52220], ["lalu", 52500, 52960], ["dibagi", 52960, 53440], ["173.", 53440, 54780]], 41180), yellow: ["PASAL", "32:"] },
    { start: 1315, end: 1609, words: timedCaptions([["Jadi", 54780, 55700], ["lembur", 56200, 56540], ["Rian", 56540, 56860], ["seharusnya", 56860, 57540], ["dihitung", 57540, 57980], ["dari", 57980, 58240], ["4", 58240, 58580], ["juta,", 58580, 58940], ["bukan", 59340, 59600], ["3.200.000.", 59600, 61140], ["Selisihnya", 61700, 62420], ["ratusan", 62420, 62820], ["ribu", 62820, 63220], ["setiap", 63220, 63560], ["bulan.", 63560, 63900], ["Kecil", 64340, 64720], ["di", 64720, 65000], ["slip,", 65000, 65280], ["besar", 65560, 65900], ["di", 65900, 66140], ["dapur", 66140, 66380], ["rumah.", 66380, 66600]], 54780), yellow: ["4", "3.200.000."] },
    { start: 1609, end: 1690, words: timedCaptions([["Lemburmu", 67040, 67560], ["dihitung", 67560, 67940], ["dari", 67940, 68120], ["apa?", 68120, 68420], ["Cerita", 68880, 69300], ["di", 69300, 69480], ["kolom", 69480, 69680], ["komentar.", 69680, 70060]], 67040), yellow: ["LEMBURMU", "APA?"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep46.mp3")} />
      <Sequence durationInFrames={165}>
        <Shot01 dur={165} />
      </Sequence>
      <Sequence from={165} durationInFrames={212}>
        <Shot02 dur={212} />
      </Sequence>
      <Sequence from={377} durationInFrames={149}>
        <Shot03 dur={149} />
      </Sequence>
      <Sequence from={526} durationInFrames={154}>
        <Shot04 dur={154} />
      </Sequence>
      <Sequence from={680} durationInFrames={308}>
        <Shot05 dur={308} />
      </Sequence>
      <Sequence from={988} durationInFrames={327}>
        <Shot06 dur={327} />
      </Sequence>
      <Sequence from={1315} durationInFrames={294}>
        <Shot07 dur={294} />
      </Sequence>
      <Sequence from={1609}>
        <Shot08 dur={81} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
