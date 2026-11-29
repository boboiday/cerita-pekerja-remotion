import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera, Parallax, ParallaxLayer } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg, HomeInteriorBg, SkylineFar, SkylineNear } from "../../kit/Backgrounds";

/**
 * EP26 — "Magang Seperti Karyawan Tetap" (24 fps, 1080x1920, 73,03 detik).
 * Format >60 detik (naskah 150 kata, pita 140–150; pace 0,487 dtk/kata).
 * Reno, 22 th, lulusan SMK, magang di perusahaan distributor Solo, 7 bulan:
 * kerja seperti karyawan tetap (target sama, jam sama, lembur sampai 21:00,
 * tutup gudang sendirian) tapi uang saku cuma Rp800.000/bulan, tanpa
 * pembimbing, tanpa program pelatihan, tanpa jaminan sosial, tanpa sertifikat.
 * Yang dia pegang cuma surat penerimaan magang satu lembar — tidak pernah
 * ada Perjanjian Pemagangan.
 * Saksi: Laras, 26 th, karyawan tetap bagian gudang — gajinya Rp3.500.000
 * untuk pekerjaan yang sama persis.
 * Hukum: Permenaker 6/2020 Pasal 10 ayat (3) (magang tanpa Perjanjian
 * Pemagangan = tidak sah, status peserta berubah menjadi pekerja
 * perusahaan) + Pasal 10 ayat (1)–(2) (wajib perjanjian, isinya) +
 * Pasal 11 (hak sejak jadi peserta) + Pasal 13 (hak peserta: bimbingan,
 * uang saku, jaminan sosial, sertifikat) + Pasal 2 (maks 20%) +
 * Pasal 5 ayat (5) (maks 1 tahun) + Pasal 8 (larangan magang ulang) +
 * UU 13/2003 Pasal 22 ayat (3) (penguat).
 * CAVEAT (lihat research.txt): beban/jam kerja berat saja TIDAK otomatis
 * mengubah status — yang mengubah status adalah tidak adanya Perjanjian
 * Pemagangan; perusahaan BOLEH memanfaatkan hasil kerja peserta
 * (Pasal 15); tidak ada batas minimum uang saku; perubahan status tidak
 * otomatis = karyawan tetap (PKWTT).
 * VO: Sulafat 73,03 dtk (public/voice_over_ep26.mp3; raw 86,48 dtk, trim
 * jeda max 0,4 dtk -> 81,50 dtk, atempo 1,116). 6 baris, semua model
 * gemini-2.5-flash-preview-tts (tanpa 429 — kuota hari ini masih cukup).
 * Word timings dari alignment.json faster-whisper small (144 token;
 * koreksi: "Renault"->Reno x3, digit -> kata terucap, "Ketenaga"+
 * "Kerjaan"->"Ketenagakerjaan", ("3",",500")->"tiga juta lima ratus").
 * 8 shot, beat saksi Laras (S05), kartu hukum S07 langsung pakai dimensi
 * final EP22 (top 60, font 28, margin 18, padding 20/24).
 * Render: GitHub Actions. Set: gudang distributor Solo (digambar inline —
 * rak kardus + rolling door + papan target; kit TIDAK punya GudangBg) +
 * jalan Solo (parallax) + meja malam (HomeInteriorBg night).
 */

export const EP26_TOTAL = 1753; // 73,03 s @ 24 fps

/** Reno: rompi hijau gudang + name tag "RENO". */
const RENO: Look = { body: "#5b7a3f", pants: "#1d1d1f", nameTag: "RENO" };
/** Laras: kemeja krem + name tag "LARAS". */
const LARAS: Look = { body: "#c9a86a", pants: "#1d1d1f", nameTag: "LARAS" };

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

/** Matahari pagi + langit krem (dipakai S02/S08a). */
const MorningSky: React.FC = () => (
  <g>
    <circle cx={880} cy={250} r={92} fill="#db483b" opacity={0.9} />
    <circle cx={350} cy={280} r={52} fill="#f5f2e8" />
  </g>
);

/** Gudang distributor Solo (digambar inline — kit tidak punya GudangBg):
 * rak kardus + rolling door + papan target kiriman. Dinding sampai y=1400
 * (lantai digambar shot). */
const WarehouseBg: React.FC<{ night?: boolean }> = ({ night = false }) => {
  const wall = night ? "#3a3630" : "#e8e0d0";
  const shelf = night ? "#4a3428" : "#6b4a38";
  const box1 = night ? "#6b5232" : "#b98a4a";
  const box2 = night ? "#5c452a" : "#c89a5a";
  const win = night ? "#2a3550" : "#bcd3e0";
  return (
    <g>
      <rect x={0} y={0} width={1080} height={1400} fill={wall} />
      {/* jendela atas */}
      {[140, 700].map((x) => (
        <g key={x}>
          <rect x={x} y={120} width={200} height={150} fill={win} stroke={C.ink} strokeWidth={5} />
          <line x1={x + 100} y1={120} x2={x + 100} y2={270} stroke={C.ink} strokeWidth={4} />
          <line x1={x} y1={195} x2={x + 200} y2={195} stroke={C.ink} strokeWidth={4} />
        </g>
      ))}
      {/* rak kardus kiri */}
      {[0, 1].map((row) => (
        <g key={row} transform={`translate(0,${row * 400})`}>
          <rect x={60} y={560} width={480} height={24} fill={shelf} stroke={C.ink} strokeWidth={5} />
          <rect x={80} y={430} width={130} height={130} fill={box1} stroke={C.ink} strokeWidth={4} />
          <rect x={220} y={460} width={110} height={100} fill={box2} stroke={C.ink} strokeWidth={4} />
          <rect x={340} y={440} width={120} height={120} fill={box1} stroke={C.ink} strokeWidth={4} />
          <line x1={80} y1={495} x2={210} y2={495} stroke={C.ink} strokeWidth={3} opacity={0.5} />
          <line x1={340} y1={500} x2={460} y2={500} stroke={C.ink} strokeWidth={3} opacity={0.5} />
        </g>
      ))}
      {/* rolling door kanan */}
      <g transform="translate(820,480)">
        <rect x={-130} y={-180} width={260} height={560} fill={night ? "#4a4a52" : "#8a8f96"} stroke={C.ink} strokeWidth={5} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={-130} y1={-100 + i * 80} x2={130} y2={-100 + i * 80} stroke={C.ink} strokeWidth={3} opacity={0.6} />
        ))}
        <rect x={-130} y={380} width={260} height={26} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      </g>
      {/* papan target kiriman */}
      <g transform="translate(620,700)">
        <rect x={-140} y={-90} width={280} height={180} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
        <text x={0} y={-52} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">TARGET KIRIMAN</text>
        <line x1={-110} y1={-30} x2={110} y2={-30} stroke={C.ink} strokeWidth={3} opacity={0.5} />
        <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">HARI INI: 120 KARDUS</text>
        <text x={0} y={52} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="middle">HARUS SELESAI</text>
      </g>
      {/* tumpukan kardus di lantai */}
      <rect x={80} y={1290} width={120} height={110} fill={box1} stroke={C.ink} strokeWidth={4} />
      <rect x={210} y={1310} width={90} height={90} fill={box2} stroke={C.ink} strokeWidth={4} />
    </g>
  );
};

/** Jam dinding gudang — menunjukkan 21:00 (dipakai S01). Titik (0,0) = tengah jam. */
const WallClock: React.FC = () => (
  <g>
    <circle cx={0} cy={0} r={90} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <circle cx={0} cy={0} r={8} fill={C.ink} />
    <line x1={0} y1={0} x2={0} y2={-58} stroke={C.ink} strokeWidth={7} />
    <line x1={0} y1={0} x2={-48} y2={0} stroke={C.ink} strokeWidth={7} />
    <text x={0} y={130} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">21:00</text>
  </g>
);

/** Surat penerimaan magang satu lembar (di tangan S06/S08a). Titik (0,0) = tengah surat. */
const AcceptanceLetter: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <line x1={-18} y1={-24} x2={18} y2={-24} stroke={C.ink} strokeWidth={3} />
        <line x1={-18} y1={-10} x2={18} y2={-10} stroke={C.ink} strokeWidth={3} />
        <rect x={-18} y1={4} width={36} height={18} rx={3} fill="#c0241c" />
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
      <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">SURAT PENERIMAAN</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">MAGANG</text>
      <line x1={-150} y1={-100} x2={150} y2={-100} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={-40} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PT DISTRIBUTOR SOLO</text>
      <text x={0} y={0} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">RENO — LULUSAN SMK</text>
      <rect x={-140} y={50} width={280} height={70} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 85)" />
      <text x={0} y={96} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle" transform="rotate(-4 0 85)">DITERIMA</text>
      <text x={0} y={170} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TANPA PERJANJIAN MAGANG</text>
    </g>
  );
};

/** Amplop uang saku Reno: Rp800.000 (di meja S04). Titik (0,0) = tengah amplop. */
const AllowanceEnvelope: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-30} y={-20} width={60} height={40} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <line x1={-30} y1={-20} x2={0} y2={0} stroke={C.ink} strokeWidth={3} />
        <line x1={30} y1={-20} x2={0} y2={0} stroke={C.ink} strokeWidth={3} />
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-120} width={360} height={240} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <line x1={-180} y1={-120} x2={0} y2={0} stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-120} x2={0} y2={0} stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-44} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">UANG SAKU</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">Rp800.000</text>
      <text x={0} y={56} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">SEBULAN — 7 BULAN MAGANG</text>
    </g>
  );
};

/** Map cokelat berlabel PASAL 10 (di meja S06, di tangan S08a). */
const PasalFolder: React.FC<{ big?: boolean }> = ({ big = false }) => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={6} />
    <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#6b4423" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">PASAL</text>
    <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">10</text>
    <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
  </g>
);

/** Kartu nama di meja: "RENO — ANAK MAGANG" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "RENO", role = "ANAK MAGANG" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–143): gudang distributor malam. Reno menutup rolling door sendirian, jam dinding 21:00; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–60f): Reno di rolling door. Beat 2 (60f+): bubble muncul. Beat 3 (100f+): big text.
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#f7f1e3">
        <WarehouseBg night />
        {/* jam dinding 21:00 */}
        <g transform="translate(270,330)">
          <WallClock />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#4a463c" />
        <rect x={0} y={1400} width={1080} height={14} fill="#33302a" />
        <Stick x={780} floor={FLOOR} scale={0.95} look={RENO} pose={{ ...STAND, armF: [1.1, 0.2], armB: [0.2, 0.1], lean: 0.06, headTilt: 0.1 }} mood={frame < 100 ? "tired" : "resigned"} lookAt={0.5} />
      </Canvas>
      {/* bubble (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 34, color: "#c0241c", lineHeight: 1.25 }}>
          Tutup gudang sendirian jam 9 malam
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>magang 7 bulan • uang saku Rp800 ribu</div>
      </div>
      <KineticText words={["JAM 9 MALAM,", "MASIH DI GUDANG"]} at={100} stagger={3} top={520} fontSize={72} accent={["JAM 9 MALAM,", "MASIH DI GUDANG"]} />
    </Camera>
  );
};

/** Shot 2 (143–447): tracking shot jalan pagi Solo. Reno menyeberang penuh kiri -> kanan, parallax 2 lapis, papan DISTRIBUTOR di kanan. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, dur], [80, 1000], { extrapolateRight: "clamp" });
  const pose = { ...walk((x - 80) / walkCycle(0.9, 0.95), 0.9), headTilt: 0 };
  const lookRight = frame > 130;
  return (
    <Camera dur={dur} move="static" blur>
      <Canvas bg="#f7f1e3">
        <MorningSky />
        <Parallax dur={dur}>
          <ParallaxLayer speed={260}>
            <SkylineFar />
          </ParallaxLayer>
          <ParallaxLayer speed={620}>
            <SkylineNear />
          </ParallaxLayer>
        </Parallax>
        {/* jalan + trotoar */}
        <rect x={0} y={1400} width={1080} height={520} fill="#3a3a3f" />
        <rect x={0} y={1400} width={1080} height={16} fill="#5c564a" />
        <rect x={0} y={1460} width={1080} height={10} fill="#e2a748" strokeDasharray="40 30" />
        {/* papan distributor Solo */}
        <g>
          <rect x={760} y={1080} width={260} height={320} fill="#23282e" stroke={C.ink} strokeWidth={5} />
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">DISTRIBUTOR</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">SOLO</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={RENO} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} />
      </Canvas>
      <KineticText words={["ANAK MAGANG,", "7 BULAN"]} at={60} stagger={3} top={680} fontSize={64} accent={["ANAK MAGANG,", "7 BULAN"]} />
    </Camera>
  );
};

/** Shot 3 (447–740): gudang distributor siang. Reno mengangkat kardus ke rak, papan target di latar; Laras bekerja di latar. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  // Beat tenang (0–60f): hopeful — "calm" bukan Mood valid di kit.
  const m = frame < 60 ? "hopeful" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <WarehouseBg />
        {/* meja + amplop uang saku di atasnya */}
        <rect x={300} y={1180} width={420} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={320} y={1206} width={380} height={194} fill="#4a3428" />
        <g transform="translate(620,1150) scale(0.7)">
          <AllowanceEnvelope />
        </g>
        <g transform="translate(430,1330)">
          <NameCard name="RENO" role="ANAK MAGANG" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={340}
          floor={FLOOR}
          scale={0.95}
          look={RENO}
          pose={{ ...STAND, armF: [0.9, 0.4], armB: [0.3, 0.5], lean: 0.08, headTilt: frame >= 60 ? 0.12 : 0 }}
          mood={m}
          lookAt={0.8}
          holdF={frame >= 60 ? <AllowanceEnvelope mini /> : undefined}
        />
        <Stick x={820} floor={FLOOR} scale={0.95} look={LARAS} pose={{ ...STAND, armF: [0.2, 0.1], armB: [0.2, 0.1], lean: -0.03, headTilt: -0.08 }} mood="worried" lookAt={-0.8} />
      </Canvas>
      <KineticText words={["TARGET SAMA,", "JAM SAMA"]} at={60} stagger={3} top={420} fontSize={64} accent={["TARGET SAMA,", "JAM SAMA"]} />
    </Camera>
  );
};

/** Shot 4 (740–821): close-up meja gudang. Reno menghitung uang saku di amplop — Rp800 ribu vs Rp3,5 juta. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–25f): amplop besar. Beat 2 (25f+): bubble hitungan muncul.
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 40 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#f7f1e3">
        <HomeInteriorBg night />
        {/* amplop uang saku di meja */}
        <g transform="translate(540,1120)">
          <AllowanceEnvelope />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={RENO} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} holdF={<AllowanceEnvelope mini />} />
      </Canvas>
      {/* bubble hitungan (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Rp800 rb vs Rp3,5 jt
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>uang saku vs gaji karyawan tetap</div>
      </div>
      <KineticText words={["800 RIBU", "VS 3,5 JUTA"]} at={30} stagger={3} top={520} fontSize={80} accent={["800 RIBU", "VS 3,5 JUTA"]} />
    </Camera>
  );
};

/** Shot 5 (821–1012): Laras di gudang yang sudah sepi, menggeleng sambil menunjuk tumpukan kardus yang dikerjakan Reno sendirian. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 85 ? "resigned" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <WarehouseBg />
        <g transform="translate(480,1280)">
          <NameCard name="LARAS" role="KARYAWAN TETAP" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={RENO} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.15} look={LARAS} pose={{ ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.06 }} mood={mood} lookAt={-0.6} />
      </Canvas>
      <KineticText words={["KERJA", "YANG SAMA"]} at={30} stagger={3} top={420} fontSize={88} accent={["SAMA"]} />
    </Camera>
  );
};

/** Shot 6 (1012–1164): meja malam. Reno mengangkat surat penerimaan satu lembar; big text kinetik. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  // Beat 1 (0–50f): jalan masuk ke meja. Beat 2 (50–152f): angkat surat penerimaan + big text.
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.0, 0.25], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <HomeInteriorBg night />
        {/* meja + lampu meja + surat penerimaan */}
        <rect x={180} y={1150} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={200} y={1176} width={680} height={224} fill="#4a3428" />
        <rect x={780} y={980} width={14} height={170} fill={C.ink} />
        <path d="M787,980 L700,930 L874,930 Z" fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
        <circle cx={787} cy={975} r={26} fill="#ffe9a8" opacity={0.85} />
        <g transform="translate(560,1090)">
          {frame < 50 ? <PasalFolder big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RENO}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <AcceptanceLetter mini /> : undefined}
        />
      </Canvas>
      <KineticText words={["TANPA", "PERJANJIAN", "PEKERJA"]} at={50} stagger={3} top={420} fontSize={80} accent={["PEKERJA"]} />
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

/** Shot 7 (1164–1332): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  // Reno menunjuk item 1-2 (0–50f), lalu 3-4 (50–100f), item 5 tercentang (100f+).
  const pointY = frame < 50 ? 0 : frame < 100 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      {/* Reno kiri menunjuk kartu */}
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={RENO}
          pose={{ ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: pointY === 2 ? 0 : -0.04 }}
          mood="determined"
          lookAt={1}
        />
      </svg>
      {/* kartu hukum krem */}
      <div
        style={{
          position: "absolute", left: 400, top: 60, width: 620, background: C.paper, border: `5px solid ${C.ink}`,
          boxShadow: "10px 12px 0 rgba(0,0,0,0.45)", padding: "20px 32px 24px", transform: `scale(${cardIn})`, opacity: cardIn,
        }}
      >
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PASAL 10</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PERMENAKER 6/2020 · MAGANG BUKAN PEKERJA</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Magang = pelatihan, bukan hubungan kerja — wajib ada pembimbing &amp; program
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Permenaker 6/2020 Pasal 1 angka 1 + Pasal 13)</div>
        </LawItem>
        <LawItem at={25}>
          Magang wajib pakai Perjanjian Pemagangan tertulis
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 10 ayat 1)</div>
        </LawItem>
        <LawItem at={50}>
          Tanpa perjanjian = tidak sah, status jadi pekerja perusahaan
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 10 ayat 3 + UU 13/2003 Pasal 22 ayat 3)</div>
        </LawItem>
        <LawItem at={75}>
          Peserta berhak: bimbingan, uang saku, jaminan sosial, sertifikat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 13)</div>
        </LawItem>
        <LawItem at={100}>
          Maksimal 1 tahun, maksimal 20% dari jumlah pekerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 5 ayat 5 + Pasal 2)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Reno jalan kembali membawa surat penerimaan + map pasal. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 110], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={110} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RENO}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><PasalFolder /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–311): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Magang itu tempat belajar, bukan tenaga kerja murah.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah magang tapi kerja seperti karyawan tetap? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1332–1753): kembali -> end card. */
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

export const EP26: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 143, words: timedCaptions([["Reno", 0, 560], ["menutup", 560, 920], ["gudang", 920, 1380], ["sendirian", 1380, 2000], ["jam", 2000, 2260], ["sembilan", 2260, 2560], ["malam", 2560, 3380], ["padahal", 3380, 4060], ["statusnya", 4060, 4700], ["cuma", 4700, 4940], ["anak", 4940, 5180], ["magang.", 5180, 5720]], 0), yellow: ["GUDANG", "MAGANG"] },
    { start: 143, end: 447, words: timedCaptions([["Reno,", 5960, 6740], ["dua", 6740, 6980], ["puluh", 6980, 7220], ["dua", 7220, 7460], ["tahun,", 7460, 8160], ["lulusan", 8820, 9320], ["SMK,", 9320, 9940], ["magang", 10400, 10940], ["di", 10940, 11100], ["perusahaan", 11100, 11840], ["distributor", 11840, 12340], ["Solo.", 12340, 12800], ["Uang", 13300, 13540], ["saku", 13540, 13960], ["delapan", 13960, 14240], ["ratus", 14240, 14520], ["ribu", 14520, 15240], ["rupiah", 15240, 15600], ["sebulan,", 15600, 16160], ["sudah", 16500, 17000], ["tujuh", 17000, 17220], ["bulan", 17220, 17640], ["di", 17640, 17800], ["sana.", 17800, 18020]], 5960), yellow: ["SOLO", "BULAN"] },
    { start: 447, end: 740, words: timedCaptions([["Setiap", 18620, 19060], ["hari", 19060, 19480], ["dia", 19760, 19920], ["kerja", 19920, 20300], ["seperti", 20300, 20540], ["karyawan", 20540, 21040], ["tetap", 21040, 21640], ["target", 21860, 22080], ["sama,", 22080, 22500], ["jam", 23140, 23320], ["sama,", 23320, 23780], ["lembur", 24380, 24660], ["sama.", 24660, 24980], ["Tapi", 25460, 25660], ["tidak", 25660, 25860], ["ada", 25860, 26120], ["pembimbing,", 26120, 26640], ["tidak", 27060, 27300], ["ada", 27300, 27540], ["program", 27540, 27840], ["pelatihan,", 27840, 28560], ["tidak", 28560, 29200], ["ada", 29200, 29460], ["jaminan", 29460, 29900], ["sosial.", 29900, 30420]], 18620), yellow: ["TETAP", "LEMBUR"] },
    { start: 740, end: 821, words: timedCaptions([["Di", 30820, 31000], ["gudang", 31000, 31340], ["yang", 31340, 31480], ["sudah", 31480, 31700], ["sepi,", 31700, 32160], ["Laras", 32700, 33000], ["cuma", 33000, 33220], ["menggeleng.", 33220, 33780]], 30820), yellow: ["LARAS", "MENGGELENG"] },
    { start: 821, end: 1012, words: timedCaptions([["Dua", 34220, 34347], ["puluh", 34347, 34473], ["enam", 34473, 34600], ["tahun,", 34600, 35360], ["karyawan", 35880, 36240], ["tetap", 36240, 36620], ["di", 36620, 36740], ["sana,", 36740, 37020], ["gajinya", 37580, 37980], ["tiga", 37980, 38290], ["juta", 38290, 38600], ["lima", 38600, 38910], ["ratus", 38910, 39220], ["ribu", 39220, 39720], ["untuk", 40320, 40680], ["pekerjaan", 40680, 41280], ["yang", 41280, 41380], ["sama.", 41380, 41660]], 34220), yellow: ["SAMA", "RIBU"] },
    { start: 1012, end: 1164, words: timedCaptions([["Peraturan", 42180, 42620], ["Menteri", 42620, 43080], ["Ketenagakerjaan", 43080, 44140], ["Nomor", 44140, 44480], ["enam", 44480, 44740], ["Tahun", 44740, 45180], ["dua", 45180, 45300], ["ribu", 45300, 45420], ["dua", 45420, 45540], ["puluh", 45540, 45660], ["enam,", 45660, 45780], ["Pasal", 46580, 46920], ["sepuluh", 46920, 47180], ["ayat", 47180, 47740], ["tiga.", 47740, 48020]], 42180), yellow: ["NOMOR", "PASAL"] },
    { start: 1164, end: 1332, words: timedCaptions([["Magang", 48500, 48900], ["tanpa", 48900, 49220], ["perjanjian", 49220, 49760], ["pemagangan", 49760, 50400], ["dianggap", 50400, 50980], ["tidak", 50980, 51160], ["sah,", 51160, 51500], ["dan", 51500, 52120], ["status", 52120, 52440], ["peserta", 52440, 52900], ["berubah", 52900, 53480], ["menjadi", 53480, 53860], ["pekerja", 53860, 54420], ["perusahaan.", 54420, 55200]], 48500), yellow: ["PERJANJIAN", "PEKERJA"] },
    { start: 1332, end: 1753, words: timedCaptions([["Reno", 55500, 56040], ["datang", 56040, 56380], ["keesokan", 56380, 56860], ["harinya", 56860, 57300], ["membawa", 57300, 57860], ["surat", 57860, 58280], ["penerimaannya", 58280, 58960], ["cuma", 59320, 59620], ["satu", 59620, 59820], ["lembar,", 59820, 60220], ["tanpa", 60480, 60860], ["perjanjian,", 60860, 61560], ["tanpa", 61840, 62200], ["program", 62200, 62540], ["pelatihan.", 62540, 63140], ["Magang", 63460, 63840], ["itu", 63840, 64080], ["tempat", 64080, 64500], ["belajar,", 64500, 64980], ["bukan", 65220, 65540], ["tenaga", 65540, 65940], ["kerja", 65940, 66260], ["murah.", 66260, 66680], ["Pernah", 67000, 67300], ["magang", 67300, 67640], ["tapi", 67640, 67840], ["kerja", 67840, 68240], ["seperti", 68240, 68420], ["karyawan", 68420, 68860], ["tetap?", 68860, 69320], ["Ceritain", 69500, 69920], ["di", 69920, 70060], ["komen.", 70060, 70280], ["Karena", 70740, 71000], ["setiap", 71000, 71500], ["pekerja", 71500, 71940], ["punya", 71940, 72300], ["cerita.", 72300, 72780]], 55500), yellow: ["BELAJAR", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep26.mp3")} />
      <Sequence durationInFrames={143}>
        <Shot01 dur={143} />
      </Sequence>
      <Sequence from={143} durationInFrames={304}>
        <Shot02 dur={304} />
      </Sequence>
      <Sequence from={447} durationInFrames={293}>
        <Shot03 dur={293} />
      </Sequence>
      <Sequence from={740} durationInFrames={81}>
        <Shot04 dur={81} />
      </Sequence>
      <Sequence from={821} durationInFrames={191}>
        <Shot05 dur={191} />
      </Sequence>
      <Sequence from={1012} durationInFrames={152}>
        <Shot06 dur={152} />
      </Sequence>
      <Sequence from={1164} durationInFrames={168}>
        <Shot07 />
      </Sequence>
      <Sequence from={1332}>
        <Shot08 dur={421} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
