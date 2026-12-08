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
 * EP47 — "Pesangon Dicicil Bertahun-tahun" (24 fps, 1080x1920, 70.292 detik).
 * Wati, 42 th, operator pabrik makanan di Manado, 12 tahun kerja.
 * Di-PHK, pesangon dicicil sepihak bertahun-tahun tanpa kesepakatan
 * yang ia tandatangani. Saksi Ratih, rekan satu lini.
 * Hukum: PP 35/2021 Pasal 40 ayat (1) verbatim: pengusaha wajib
 * membayar uang pesangon dan/atau uang penghargaan masa kerja, dan
 * uang penggantian hak yang seharusnya diterima. Dicek 8 Des 2026
 * sebelum VO terhadap PDF Lembaran Negara resmi peraturan.go.id
 * (LN 2021 No.45) + metadata JDIH Kemnaker detail/1723 status
 * Berlaku. Nuansa cicilan perlu kesepakatan bersama adalah praktik/
 * kesepakatan para pihak, BUKAN bunyi Pasal 40; kartu hukum tidak
 * mengklaim semua cicilan dilarang dan tanpa klaim sanksi.
 * VO: 70.292 dtk (public/voice_over_ep47.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, trim pause max 0,4 dtk + atempo 1.15.
 * Word timings dari words47.json (faster-whisper small), caption
 * dikoreksi di make_caps47.py. Total 135 kata terkoreksi.
 * 8 shot, batas frame: 0/143/308/503/814/1077/1365/1608/1687.
 * Gerakan: Idle breathing bob + tilt, BgDrift parallax, camera
 * push-in/tracking, KineticText spring, diagram-animation kartu
 * hukum stagger 0/26/52, beat pose menunjuk jadwal cicilan, geleng
 * kepala Ratih/Wati, walking cycle S02/S08a. Karakter chibi terkunci:
 * Wati teal #0f766e, HRD charcoal + dasi merah + kacamata, Ratih
 * mustard #d97706. Render GitHub Actions.
 */

export const EP47_TOTAL = 1687; // 70.292 s @ 24 fps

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








/** Wati: operator pabrik makanan — seragam teal + name tag WATI. */
const WATI: Look = { body: "#0f766e", shortHair: "#1d1d1f", pants: "#2f3e5c", nameTag: "WATI" };

/** HRD tanpa nama — setelan charcoal + dasi merah + kacamata + name tag HRD. */
const HRD: Look = { body: "#2b2f36", tie: "#c0241c", shortHair: "#6b675f", glasses: true, pants: "#1d1d1f", nameTag: "HRD" };

/** Ratih: rekan satu lini — seragam mustard + name tag RATIH. */
const RATIH: Look = { body: "#d97706", shortHair: "#2a1a1a", pants: "#1d1d1f", nameTag: "RATIH" };

/** HP Wati: jadwal cicilan pesangon bertahun-tahun. Titik (0,0) = tengah HP. */
const CalendarCicilan: React.FC = () => (
  <g>
    <rect x={-100} y={-180} width={200} height={360} rx={18} fill={C.ink} stroke={C.ink} strokeWidth={6} />
    <rect x={-86} y={-166} width={172} height={332} rx={10} fill="#fdf8ea" />
    <rect x={-86} y={-166} width={172} height={52} fill="#2563eb" />
    <text x={0} y={-132} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">PESANGON</text>
    <text x={0} y={-60} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">DICICIL</text>
    <line x1={-66} y1={-30} x2={66} y2={-30} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">CARA BAYAR:</text>
    <text x={0} y={52} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">SEDIKIT DEMI</text>
    <text x={0} y={96} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">SEDIKIT</text>
    <circle cx={0} cy={140} r={10} fill="#c0241c" />
  </g>
);

/** Papan jadwal cicilan pesangon (S03/S04/S07). Titik (0,0) = tengah buku. */
const ScheduleBoard: React.FC = () => (
  <g>
    <rect x={-170} y={-130} width={340} height={260} rx={10} fill="#d8b45a" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-110} width={300} height={220} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-66} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">JADWAL CICILAN</text>
    <text x={-130} y={-14} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>BULAN 1  •••</text>
    <text x={-130} y={30} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>BULAN 2  •••</text>
    <text x={-130} y={74} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>TAHUN-TAHUN •••</text>
    <ellipse cx={0} cy={64} rx={150} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Label tanpa kesepakatan (S04). */
const NoSignLabel: React.FC = () => (
  <g>
    <text x={0} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#c0241c" textAnchor="middle">TANPA KESEPAKATAN</text>
    <ellipse cx={0} cy={-10} rx={190} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Surat hak pesangon (S05/S08). Titik (0,0) = tengah kertas. */
const SlipPesangon: React.FC = () => (
  <g>
    <rect x={-190} y={-260} width={380} height={520} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-260} width={380} height={56} fill="#2563eb" />
    <text x={0} y={-220} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">PESANGON</text>
    <text x={0} y={-162} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">WATI</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">OPERATOR MAKANAN</text>
    <line x1={-160} y1={-104} x2={160} y2={-104} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">MASA KERJA</text>
    <text x={160} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">12 TAHUN</text>
    <text x={-160} y={-6} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">HAK PESANGON</text>
    <text x={160} y={-6} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">WAJIB DIBAYAR</text>
    <line x1={-160} y1={36} x2={160} y2={36} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={86} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f">CARA BAYAR</text>
    <text x={160} y={86} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#6b675f" textAnchor="end">DICICIL</text>
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">TANPA KESEPAKATAN</text>
    <text x={0} y={182} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">BUKAN TANDA TANGAN WATI</text>
  </g>
);

/** Lantai pabrik makanan: dinding krem, papan nama, mesin kiri + kanan, lantai beton. */
const FoodFactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    {/* papan nama pabrik */}
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#2563eb" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={42} fill="white" textAnchor="middle">PABRIK MAKANAN</text>
    {/* mesin makanan kiri */}
    <g>
      <rect x={60} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={240} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={240} cy={640} r={16} fill={C.ink} />
      {[100, 160, 220, 280, 340, 380].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={90} y={980} width={300} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* mesin makanan kanan */}
    <g>
      <rect x={660} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={840} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={840} cy={640} r={16} fill={C.ink} />
      {[700, 760, 820, 880, 940, 980].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={690} y={980} width={300} height={60} rx={8} fill="#2f7d5a" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* kemasan di lantai tengah */}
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

/** Depan pabrik makanan pagi (S08a): fasad + gerbang + papan nama. */
const FoodGateBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    <rect x={140} y={140} width={800} height={110} rx={10} fill="#2563eb" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">PABRIK MAKANAN</text>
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

/** Kartu nama: "WATI — OPERATOR MAKANAN • KARAWANG". Pola episode sebelumnya:
 * kartu di area atas frame (y 250), bersih dari lengan karakter,
 * jalur jalan, dan properti. */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "WATI", role = "OPERATOR MAKANAN • KARAWANG" }) => (
  <g>
    <rect x={0} y={0} width={330} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={165} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={165} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (est 0–141): close-up Wati menatap jadwal cicilan di HP; ekspresi bingung; big text hook. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <FoodFactoryBg />
        </BgDrift>
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.15}
            look={WATI}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }}
            mood="worried"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.7)"><CalendarCicilan /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["PESANGON DICICIL", "BERTAHUN-TAHUN"]} at={30} stagger={3} top={420} fontSize={56} accent={["PESANGON DICICIL", "BERTAHUN-TAHUN"]} />
    </Camera>
  );
};

/** Shot 2 (est 141–412): lantai pabrik makanan. Wati (determined)
 * WALKING CYCLE menyeberang pabrik di antara mesin; kartu nama
 * di atas (bersih dari lengan/jalur jalan — perbaikan episode sebelumnya); big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, Math.max(1, dur - 1)], [150, 880], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <FoodFactoryBg />
        </BgDrift>
        <Stick
          x={x}
          floor={FLOOR}
          scale={1.0}
          look={WATI}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
        />
        <g transform="translate(180,250)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["12 TAHUN KERJA", "MANADO"]} at={60} stagger={3} top={420} fontSize={56} accent={["12 TAHUN KERJA", "MANADO"]} />
    </Camera>
  );
};

/** Shot 3: papan komponen upah besar; Wati menunjuk jadwal cicilan (beat pose), kamera push-in, idle + drift. */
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
        <BgDrift phase={12}><FoodFactoryBg /></BgDrift>
        <g transform="translate(540,650) scale(1.2)"><ScheduleBoard /></g>
        <Idle x={540} phase={24}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={WATI} pose={pose} mood="determined" lookAt={0.7} />
        </Idle>
      </Canvas>
      <KineticText words={["DIBAYAR SEDIKIT", "DEMI SEDIKIT"]} at={35} stagger={3} top={420} fontSize={52} accent={["DIBAYAR SEDIKIT", "DEMI SEDIKIT"]} />
    </Camera>
  );
};

/** Shot 4: ruang HRD. HRD menunjukkan jadwal cicilan sepihak;
 * Wati kaget lalu menatap tegas (beat pose), big text. */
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
        <g transform="translate(540,760) scale(0.95)"><ScheduleBoard /></g>
        <g transform="translate(540,615)"><NoSignLabel /></g>
        <line x1={360} y1={720} x2={720} y2={790} stroke="#c0241c" strokeWidth={10} strokeLinecap="round" />
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.95} look={WATI} pose={pose} mood={straighten > 0.5 ? "determined" : "worried"} lookAt={0.8} />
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
      <KineticText words={["TANPA TANDA TANGAN", "DISURUH MENUNGGU"]} at={60} stagger={3} top={420} fontSize={56} accent={["TANPA TANDA TANGAN", "DISURUH MENUNGGU"]} />
    </Camera>
  );
};

/** Shot 5: ruang istirahat. Ratih di samping Wati, keduanya
 * menggeleng pelan; Ratih menunjukkan jadwal cicilannya; big text. */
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
            look={WATI}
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
            look={RATIH}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.3], lean: -0.02, headTilt: shakeL }}
            mood="worried"
            lookAt={0.5}
            holdF={<g transform="translate(30,10) scale(0.48)"><SlipPesangon /></g>}
          />
        </Idle>
        <g transform="translate(620,250)">
          <NameCard name="RATIH" role="REKAN SATU LINI" />
        </g>
      </Canvas>
      <KineticText words={["RATIH JUGA", "CICILAN SAMA"]} at={60} stagger={3} top={420} fontSize={56} accent={["RATIH JUGA", "CICILAN SAMA"]} />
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
 * font 28); reveal 0/26/52. Wati menunjuk kartu mengikuti narasi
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
            look={WATI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PP 35/2021 PASAL 40</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>HAK AKIBAT PHK</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Pasal 40 ayat (1): pengusaha wajib membayar uang pesangon dan/atau uang penghargaan masa kerja, dan uang penggantian hak yang seharusnya diterima.
        </LawItem>
        <LawItem at={26} idx={1}>
          Ayat (2)–(3): besaran pesangon dan penghargaan masa kerja ditentukan menurut masa kerja.
        </LawItem>
        <LawItem at={52} idx={2}>
          <span style={{ color: "#c0241c", fontWeight: 800 }}>ARTINYA: </span>
          Hak Wati wajib dibayar. Cicilan sepihak bukan kesepakatan.
        </LawItem>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 20, color: "#6b675f", marginTop: 18 }}>
          Cicilan perlu disepakati bersama, bukan diputuskan sepihak.
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 7: papan jadwal cicilan; Wati tegas menunjuknya, kamera push-in + idle/drift. */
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
        <BgDrift phase={12}><FoodFactoryBg /></BgDrift>
        <g transform="translate(540,650) scale(1.2)"><ScheduleBoard /></g>
        <Idle x={540} phase={24}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={WATI} pose={pose} mood="determined" lookAt={0.7} />
        </Idle>
      </Canvas>
      <KineticText words={["DISEPAKATI BERSAMA", "BUKAN SEPIHAK"]} at={35} stagger={3} top={420} fontSize={56} accent={["DISEPAKATI BERSAMA", "BUKAN SEPIHAK"]} />
    </Camera>
  );
};

/** Shot 8a (0–40): Wati + Ratih jalan di depan pabrik makanan, pagi terang.
 * Wati memegang surat hak pesangon. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <FoodGateBg />
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={RATIH}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={WATI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipPesangon /></g>}
        />
      </Canvas>
      <KineticText words={["PESANGONMU", "PERNAH DICICIL?"]} at={4} stagger={3} top={420} fontSize={56} accent={["PESANGONMU", "PERNAH DICICIL?"]} />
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
        <div style={{ fontFamily: FONT.title, fontSize: 56, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Pesangon adalah hak. Cicilan harus disepakati, bukan diputuskan sepihak.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pesangonmu pernah dicicil juga?<br />Cerita di kolom komentar.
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

export const EP47: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 143, words: timedCaptions([["Wati", 0, 320], ["sudah", 320, 860], ["di-PHK,", 860, 1580], ["tapi", 1740, 2420], ["pesangonnya", 2420, 3460], ["dicicil", 3460, 3940], ["perusahaan", 3940, 4740], ["bertahun-tahun.", 4740, 5620]], 0), yellow: ["DI-PHK,", "DICICIL"] },
    { start: 143, end: 308, words: timedCaptions([["Wati,", 5940, 6340], ["42", 6820, 7340], ["tahun,", 7340, 7800], ["operator", 8360, 8660], ["pabrik", 8660, 9080], ["makanan", 9080, 9520], ["di", 9520, 9860], ["Manado.", 9860, 10140], ["12", 10480, 10960], ["Tahun", 10960, 11440], ["ia", 11440, 11720], ["kerja", 11720, 12060], ["di", 12060, 12160], ["sana.", 12160, 12380]], 5940), yellow: ["MANADO.", "12"] },
    { start: 308, end: 503, words: timedCaptions([["Saat", 12840, 13260], ["hubungan", 13260, 13620], ["kerjanya", 13620, 14000], ["berakhir,", 14000, 14600], ["perusahaan", 15040, 15640], ["mengakui", 15640, 16120], ["hak", 16120, 16360], ["pesangonnya,", 16360, 17060], ["tetapi", 17280, 17960], ["membayarnya", 17960, 18860], ["sedikit", 18860, 19340], ["demi", 19340, 19540], ["sedikit", 19540, 19920], ["setiap", 19920, 20360], ["bulan.", 20360, 20680]], 12840), yellow: ["PESANGONNYA,", "SETIAP"] },
    { start: 503, end: 814, words: timedCaptions([["Tidak", 20940, 21400], ["ada", 21400, 21720], ["kesepakatan", 21720, 22420], ["cicilan", 22420, 22920], ["yang", 22920, 23260], ["pernah", 23260, 23640], ["Wati", 23640, 24000], ["tandatangani.", 24000, 24740], ["Ia", 25240, 25740], ["hanya", 25740, 25980], ["disuruh", 25980, 26380], ["menunggu,", 26380, 26900], ["bulan", 27240, 27800], ["demi", 27800, 28060], ["bulan,", 28060, 28640], ["sementara", 29060, 29480], ["kebutuhan", 29480, 29940], ["rumah", 29940, 30240], ["tetap", 30240, 30680], ["jalan", 30680, 31040], ["dan", 31040, 31640], ["pekerjaan", 31640, 32160], ["baru", 32160, 32420], ["belum", 32420, 32720], ["juga", 32720, 32960], ["dapat.", 32960, 33240]], 20940), yellow: ["TIDAK", "TANDATANGANI."] },
    { start: 814, end: 1077, words: timedCaptions([["Ratih,", 33900, 34500], ["rekan", 34720, 34980], ["satu", 34980, 35220], ["lini,", 35220, 35500], ["juga", 35500, 36040], ["menerima", 36040, 36460], ["cicilan", 36460, 36840], ["yang", 36840, 37020], ["sama.", 37020, 37320], ["Mereka", 37900, 38240], ["kira", 38240, 38480], ["perusahaan", 38480, 39220], ["memang", 39220, 39380], ["boleh", 39380, 39720], ["menentukan", 39720, 40200], ["sendiri", 40200, 40600], ["caranya,", 40600, 41160], ["sampai", 41600, 42040], ["Wati", 42040, 42720], ["membaca", 42720, 43160], ["aturan", 43160, 43480], ["pesangonnya", 43480, 44100], ["sendiri.", 44100, 44460]], 33900), yellow: ["RATIH,", "PESANGONNYA"] },
    { start: 1077, end: 1365, words: timedCaptions([["Padahal", 44880, 45680], ["Peraturan", 45900, 46280], ["Pemerintah", 46280, 46840], ["Nomor", 46840, 47160], ["35", 47160, 47860], ["Tahun", 48300, 48560], ["2021,", 48560, 49360], ["Pasal", 50340, 50640], ["40:", 50640, 51040], ["pengusaha", 51880, 52280], ["wajib", 52280, 52720], ["membayar", 52720, 53140], ["uang", 53140, 53340], ["pesangon", 53340, 53880], ["dan", 53880, 54420], ["hak", 54420, 54640], ["lain", 54640, 54960], ["yang", 54960, 55160], ["seharusnya", 55160, 55700], ["diterima", 55700, 56060], ["pekerja.", 56060, 56620]], 44880), yellow: ["PASAL", "40:"] },
    { start: 1365, end: 1608, words: timedCaptions([["Cicilan", 56860, 57520], ["hanya", 57520, 58000], ["masuk", 58000, 58280], ["akal", 58280, 58800], ["bila", 58800, 59080], ["memang", 59080, 59280], ["disepakati", 59280, 59880], ["bersama,", 59880, 60300], ["bukan", 60740, 61200], ["diputuskan", 61200, 61760], ["sepihak,", 61760, 62300], ["lalu", 62640, 62840], ["digantung", 62840, 63360], ["bertahun-tahun", 63360, 64200], ["tanpa", 64200, 64620], ["kepastian", 64620, 65140], ["kapan", 65140, 65540], ["haknya", 65540, 65880], ["lunas", 65880, 66180], ["dibayar.", 66180, 66660]], 56860), yellow: ["DISEPAKATI", "SEPIHAK,"] },
    { start: 1608, end: 1687, words: timedCaptions([["Pesangonmu", 67000, 67560], ["pernah", 67560, 67780], ["dicicil", 67780, 68180], ["juga?", 68180, 68460], ["Cerita", 68960, 69300], ["di", 69300, 69440], ["kolom", 69440, 69640], ["komentar.", 69640, 70000]], 67000), yellow: ["PESANGONMU", "DICICIL"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep47.mp3")} />
      <Sequence durationInFrames={143}>
        <Shot01 dur={143} />
      </Sequence>
      <Sequence from={143} durationInFrames={165}>
        <Shot02 dur={165} />
      </Sequence>
      <Sequence from={308} durationInFrames={195}>
        <Shot03 dur={195} />
      </Sequence>
      <Sequence from={503} durationInFrames={311}>
        <Shot04 dur={311} />
      </Sequence>
      <Sequence from={814} durationInFrames={263}>
        <Shot05 dur={263} />
      </Sequence>
      <Sequence from={1077} durationInFrames={288}>
        <Shot06 dur={288} />
      </Sequence>
      <Sequence from={1365} durationInFrames={243}>
        <Shot07 dur={243} />
      </Sequence>
      <Sequence from={1608}>
        <Shot08 dur={79} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
