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
 * EP28 — "THR Tidak Dibayar" (24 fps, 1080x1920, 73,01 detik).
 * Format >60 detik (naskah 150 kata, pita 140–150; pace 0,49 dtk/kata).
 * Bambang Riyanto, 38 th, kuli bangunan di Jakarta, 8 bulan kerja di
 * proyek apartemen, upah Rp3.600.000/bulan. Lebaran tinggal 3 hari,
 * amplop gajiannya kosong — tanpa THR. Mandor bilang kuli harian tidak
 * dapat THR, THR cuma buat karyawan tetap — padahal Bambang tidak
 * pernah absen, tidak pernah telat, lembur paling sering.
 * Saksi: Slamet, kuli senior di proyek yang sama — tahun lalu juga
 * tidak dapat THR dengan alasan yang sama.
 * Hukum: Permenaker 6/2016 Pasal 2 ayat (1) (masa kerja 1 bulan sudah
 * berhak THR) + Pasal 3 ayat (1) huruf b (kurang dari 12 bulan =
 * proporsional, masa kerja/12 x 1 bulan upah) + Pasal 3 ayat (3)
 * huruf b (pekerja harian lepas: upah 1 bulan = rata-rata upah tiap
 * bulan) + Pasal 5 ayat (4) (wajib dibayar paling lambat H-7 hari
 * raya) + Pasal 10 & PP 36/2021 Pasal 62 (telat kena denda 5%, THR
 * pokok tetap wajib dibayar).
 * Hitungan episode: 8/12 x Rp3.600.000 = Rp2.400.000. Denda telat
 * 5% x Rp2.400.000 = Rp120.000.
 * VO: Sulafat 73,01 dtk (public/voice_over_ep28.mp3). 6 baris.
 * Word timings dari alignment.json faster-whisper small (134 token;
 * koreksi: "amplok"->amplop, "selamat"->Slamet x2, "Permanakar"->
 * Permenaker, "kerjasa"->kerja, "kesihan."->kasihan., "THRmu"->THR-mu,
 * digit -> kata terucap).
 * 8 shot, beat saksi Slamet (S05), kartu hukum S07 langsung pakai
 * dimensi final EP22 (top 60, font 28, margin 18, padding 20/24).
 * Render: GitHub Actions. Set: bedeng proyek Jakarta (digambar inline
 * — dinding papan kayu + meja + helm + karung semen) + jalan pagi
 * Jakarta (parallax) + meja malam (HomeInteriorBg night).
 */

export const EP28_TOTAL = 1752; // 73,01 s @ 24 fps

/** Bambang: helm proyek kuning + kaos kerja putih + name tag "BAMBANG". */
const BAMBANG: Look = { body: "#e8e2d4", pants: "#1d1d1f", helmet: "#e2a748", nameTag: "BAMBANG" };
/** Slamet: model Dedi (helm putih + rompi abu-abu + dasi hitam), baju lebih gelap + name tag "SLAMET". */
const SLAMET: Look = { body: "#7a7a82", pants: "#1d1d1f", helmet: "#f2f2f2", tie: "#1d1d1f", nameTag: "SLAMET" };
/** Mandor: jaket biru gelap + dasi merah + helm merah + name tag "MANDOR". */
const MANDOR: Look = { body: "#2f3e5c", pants: "#1d1d1f", tie: "#b3352b", helmet: "#c0241c", nameTag: "MANDOR" };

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

/** Bedeng proyek Jakarta (digambar inline): dinding papan kayu + meja
 * kayu + helm proyek + karung semen. Dinding sampai y=1400. */
const BedengBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#a08050" />
    {/* papan kayu horizontal */}
    {[0, 140, 280, 420, 560, 700, 840, 980, 1120, 1260].map((y) => (
      <g key={y}>
        <rect x={0} y={y} width={1080} height={140} fill={y % 280 === 0 ? "#9a7448" : "#a08050"} />
        <line x1={0} y1={y} x2={1080} y2={y} stroke="#6b4a28" strokeWidth={4} opacity={0.6} />
      </g>
    ))}
    {/* paku + sambungan papan */}
    {[270, 540, 810].map((x) => (
      <line key={x} x1={x} y1={0} x2={x} y2={1400} stroke="#6b4a28" strokeWidth={3} opacity={0.4} />
    ))}
    {/* jendela kecil bedeng */}
    <rect x={820} y={220} width={200} height={180} fill="#bfe3f2" stroke={C.ink} strokeWidth={6} />
    <line x1={920} y1={220} x2={920} y2={400} stroke={C.ink} strokeWidth={4} />
    <line x1={820} y1={310} x2={1020} y2={310} stroke={C.ink} strokeWidth={4} />
    {/* poster proyek di dinding */}
    <rect x={60} y={240} width={220} height={140} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} transform="rotate(-2 170 310)" />
    <text x={170} y={300} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle" transform="rotate(-2 170 300)">PROYEK</text>
    <text x={170} y={340} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle" transform="rotate(-2 170 340)">APARTEMEN</text>
  </g>
);

/** Meja kayu bedeng (digambar di depan karakter). Titik (0,0) = tengah atas meja. */
const BedengTable: React.FC = () => (
  <g>
    <rect x={-360} y={0} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-340} y={26} width={680} height={224} fill="#4a3428" />
    <rect x={-300} y={26} width={16} height={224} fill="#3a2818" />
    <rect x={284} y={26} width={16} height={224} fill="#3a2818" />
  </g>
);

/** Amplop gaji kosong: THR Rp0 (di meja S01/S04, di tangan S06).
 * Titik (0,0) = tengah amplop. */
const EmptyEnvelope: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-30} y={-20} width={60} height={40} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <line x1={-30} y1={-20} x2={0} y2={0} stroke={C.ink} strokeWidth={3} />
        <line x1={30} y1={-20} x2={0} y2={0} stroke={C.ink} strokeWidth={3} />
        <text x={0} y={16} fontFamily={FONT.mono} fontWeight={800} fontSize={12} fill="#c0241c" textAnchor="middle">Rp0</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-120} width={360} height={240} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <line x1={-180} y1={-120} x2={0} y2={0} stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-120} x2={0} y2={0} stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-44} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">AMPLOP GAJI</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#c0241c" textAnchor="middle">THR Rp0</text>
      <text x={0} y={56} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">KOSONG — LEBARAN 3 HARI LAGI</text>
    </g>
  );
};

/** Daftar gaji di meja mandor (S03). Titik (0,0) = tengah kertas. */
const DaftarGaji: React.FC = () => (
  <g>
    <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
    <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
    <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">DAFTAR GAJI</text>
    {[["BAMBANG", "Rp3,6 jt"], ["SLAMET", "Rp3,4 jt"], ["JOKO", "Rp3,5 jt"]].map(([n, g], i) => (
      <g key={n}>
        <text x={-150} y={-120 + i * 56} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill={C.ink}>{n}</text>
        <text x={150} y={-120 + i * 56} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill={C.ink} textAnchor="end">{g}</text>
        <line x1={-150} y1={-104 + i * 56} x2={150} y2={-104 + i * 56} stroke={C.ink} strokeWidth={2} opacity={0.35} />
      </g>
    ))}
    <rect x={-140} y={60} width={280} height={70} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 95)" />
    <text x={0} y={106} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle" transform="rotate(-4 0 106)">THR: TIDAK DAPAT</text>
    <text x={0} y={180} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle">HANYA KARYAWAN TETAP</text>
  </g>
);

/** Kalender Lebaran tahun lalu (S05). Titik (0,0) = tengah kalender. */
const KalenderLebaran: React.FC = () => (
  <g>
    <rect x={-130} y={-160} width={260} height={320} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} transform="rotate(-3 0 0)" />
    <rect x={-130} y={-160} width={260} height={52} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={5} transform="rotate(-3 0 0)" />
    <text x={0} y={-122} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle" transform="rotate(-3 0 -122)">LEBARAN</text>
    <text x={0} y={-60} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle" transform="rotate(-3 0 -60)">TAHUN LALU</text>
    <text x={0} y={20} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill={C.ink} textAnchor="middle" transform="rotate(-3 0 20)">THR</text>
    <text x={0} y={80} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill="#c0241c" textAnchor="middle" transform="rotate(-3 0 80)">Rp0</text>
    <line x1={-90} y1={-100} x2={90} y2={140} stroke="#c0241c" strokeWidth={8} transform="rotate(-3 0 20)" />
  </g>
);

/** Map cokelat berlabel PERMENAKER 6/2016 (di meja S06, di tangan S08a). */
const PermenakerFolder: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#8a5a34" stroke={C.ink} strokeWidth={4} />
        <rect x={-28} y={-40} width={56} height={16} rx={4} fill="#6b4423" />
        <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">6/16</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={6} />
      <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#6b4423" stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill="#fdf8ea" textAnchor="middle">PERMENAKER</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">6/2016</text>
      <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
      <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** Tumpukan karung semen (S05, bedeng sebelah). */
const SemenSacks: React.FC = () => (
  <g>
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${i * 12}, ${-i * 52})`}>
        <rect x={-110} y={-52} width={220} height={52} rx={10} fill="#b9b0a0" stroke={C.ink} strokeWidth={5} />
        <text x={0} y={-18} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle">SEMEN</text>
      </g>
    ))}
  </g>
);

/** Bekal Bambang (S02/S08a). Titik (0,0) = tengah atas tas. */
const BekalBag: React.FC = () => (
  <g>
    <path d="M-22,0 Q-22,-34 0,-34 Q22,-34 22,0" fill="none" stroke={C.ink} strokeWidth={6} />
    <rect x={-34} y={0} width={68} height={78} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <rect x={-34} y={0} width={68} height={18} rx={8} fill="#6b4423" />
  </g>
);

/** Kartu nama di meja: "BAMBANG — KULI BANGUNAN" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "BAMBANG", role = "KULI BANGUNAN" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–130): bedeng proyek Jakarta. Bambang menatap amplop
 * gajian kosong; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#f7f1e3">
        <BedengBg />
        <Stick x={400} floor={FLOOR} scale={0.95} look={BAMBANG} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood={frame < 80 ? "worried" : "shocked"} lookAt={0.8} />
        <g transform="translate(540,1150)">
          <BedengTable />
        </g>
        <g transform="translate(700,1060) scale(0.55)">
          <EmptyEnvelope />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Amplop gajian kosong — tanpa THR
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>bedeng proyek apartemen • Jakarta</div>
      </div>
      <KineticText words={["THR =", "NOL RUPIAH?"]} at={100} stagger={3} top={520} fontSize={72} accent={["THR =", "NOL RUPIAH?"]} />
    </Camera>
  );
};

/** Shot 2 (130–366): tracking shot jalan pagi Jakarta. Bambang jalan
 * penuh kiri -> kanan membawa bekal, parallax 2 lapis, pagar seng +
 * papan "PROYEK APARTEMEN". */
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
        {/* pagar seng proyek */}
        <rect x={0} y={1080} width={1080} height={320} fill="#7a8a94" stroke={C.ink} strokeWidth={5} />
        {[0, 180, 360, 540, 720, 900].map((px) => (
          <line key={px} x1={px} y1={1080} x2={px} y2={1400} stroke="#5c6a72" strokeWidth={4} />
        ))}
        {/* jalan + trotoar */}
        <rect x={0} y={1400} width={1080} height={520} fill="#3a3a3f" />
        <rect x={0} y={1400} width={1080} height={16} fill="#5c564a" />
        <rect x={0} y={1460} width={1080} height={10} fill="#e2a748" strokeDasharray="40 30" />
        {/* papan proyek apartemen */}
        <g>
          <rect x={760} y={1080} width={260} height={320} fill="#23282e" stroke={C.ink} strokeWidth={5} />
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">PROYEK</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">APARTEMEN</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={BAMBANG} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} holdF={<g transform="translate(30,10)"><BekalBag /></g>} />
      </Canvas>
      <KineticText words={["KULI BANGUNAN,", "8 BULAN KERJA"]} at={60} stagger={3} top={680} fontSize={56} accent={["KULI BANGUNAN,", "8 BULAN KERJA"]} />
    </Camera>
  );
};

/** Shot 3 (366–550): bedeng siang. Bambang berhadapan dengan mandor,
 * daftar gaji di atas meja. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const m = frame < 60 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <BedengBg />
        <rect x={300} y={1180} width={420} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={320} y={1206} width={380} height={194} fill="#4a3428" />
        <g transform="translate(600,1120) scale(0.5)">
          <DaftarGaji />
        </g>
        <g transform="translate(430,1330)">
          <NameCard name="BAMBANG" role="KULI BANGUNAN" />
        </g>
        <g transform="translate(640,1330)">
          <NameCard name="MANDOR" role="PENGAWAS PROYEK" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={340}
          floor={FLOOR}
          scale={0.95}
          look={BAMBANG}
          pose={{ ...STAND, armF: [0.9, 0.4], armB: [0.3, 0.5], lean: 0.08, headTilt: frame >= 60 ? 0.12 : 0 }}
          mood={m}
          lookAt={0.8}
        />
        <Stick x={820} floor={FLOOR} scale={0.95} look={MANDOR} pose={{ ...STAND, armF: [1.2, 0.15], armB: [0.2, 0.1], lean: -0.03, headTilt: -0.08 }} mood="angry" lookAt={-0.8} />
      </Canvas>
      <KineticText words={["KULI HARIAN", "NGGAK DAPAT THR"]} at={60} stagger={3} top={420} fontSize={48} accent={["KULI HARIAN", "NGGAK DAPAT THR"]} />
    </Camera>
  );
};

/** Shot 4 (550–673): close-up meja bedeng. Bambang menghitung isi
 * amplop — Rp3,6 jt, THR Rp0. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 40 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#f7f1e3">
        <BedengBg />
        <g transform="translate(540,1120)">
          <EmptyEnvelope />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={BAMBANG} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} holdF={<EmptyEnvelope mini />} />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Rp3,6 jt — THR Rp0
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>upah sebulan, 8 bulan kerja</div>
      </div>
      <KineticText words={["8 BULAN KERJA,", "THR NOL"]} at={30} stagger={3} top={520} fontSize={64} accent={["8 BULAN KERJA,", "THR NOL"]} />
    </Camera>
  );
};

/** Shot 5 (673–870): Slamet di bedeng sebelah, menggeleng sambil
 * menunjuk kalender Lebaran tahun lalu. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 85 ? "sad" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <BedengBg />
        <g transform="translate(880,1240)">
          <SemenSacks />
        </g>
        <g transform="translate(540,1100) scale(0.8)">
          <KalenderLebaran />
        </g>
        <g transform="translate(480,1280)">
          <NameCard name="SLAMET" role="KULI SENIOR" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={BAMBANG} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.15} look={SLAMET} pose={{ ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.06 }} mood={mood} lookAt={-0.6} />
      </Canvas>
      <KineticText words={["SLAMET JUGA", "NGGAK DAPAT"]} at={30} stagger={3} top={420} fontSize={60} accent={["NGGAK DAPAT"]} />
    </Camera>
  );
};

/** Shot 6 (870–1162): meja malam. Bambang mengangkat map PERMENAKER
 * 6/2016; big text kinetik. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.0, 0.25], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <HomeInteriorBg night />
        <rect x={180} y={1150} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={200} y={1176} width={680} height={224} fill="#4a3428" />
        <rect x={780} y={980} width={14} height={170} fill={C.ink} />
        <path d="M787,980 L700,930 L874,930 Z" fill="#ffe9a8" stroke={C.ink} strokeWidth={5} />
        <circle cx={787} cy={975} r={26} fill="#ffe9a8" opacity={0.85} />
        <g transform="translate(560,1090)">
          {frame < 50 ? <PermenakerFolder big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={BAMBANG}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <PermenakerFolder /> : undefined}
        />
      </Canvas>
      <KineticText words={["1 BULAN KERJA", "= BERHAK THR"]} at={50} stagger={3} top={420} fontSize={56} accent={["1 BULAN KERJA", "= BERHAK THR"]} />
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

/** Shot 7 (1162–1457): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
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
          look={BAMBANG}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PERMENAKER 6/2016</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>THR · 1 BULAN KERJA SUDAH BERHAK</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Masa kerja 1 bulan sudah berhak THR
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Permenaker 6/2016 Pasal 2 ayat 1)</div>
        </LawItem>
        <LawItem at={25}>
          Kurang dari 12 bulan, THR proporsional: masa kerja/12 × 1 bulan upah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 3 ayat 1 huruf b)</div>
        </LawItem>
        <LawItem at={50}>
          Pekerja harian lepas: upah 1 bulan = rata-rata upah tiap bulan
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 3 ayat 3 huruf b)</div>
        </LawItem>
        <LawItem at={75}>
          THR wajib dibayar paling lambat 7 hari sebelum hari raya
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 5 ayat 4)</div>
        </LawItem>
        <LawItem at={100}>
          Telat bayar kena denda 5% — THR pokok tetap wajib dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 10 + PP 36/2021 Pasal 62)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Bambang jalan kembali membawa hitungannya. */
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
          look={BAMBANG}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><PermenakerFolder mini /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–185): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>THR itu hak, bukan belas kasihan.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah THR-mu tidak dibayar? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1457–1752): kembali -> end card. */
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

export const EP28: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 130, words: timedCaptions([["Bambang", 0, 560], ["menatap", 560, 1280], ["amplop", 1280, 1620], ["gajian", 1620, 2200], ["di", 2200, 2400], ["bedeng", 2400, 2840], ["kosong", 2840, 3800], ["tanpa", 3800, 4380], ["THR.", 4380, 5080]], 0), yellow: ["AMPLOP", "THR"] },
    { start: 130, end: 366, words: timedCaptions([["Bambang,", 5400, 5960], ["tiga", 6120, 6333], ["puluh", 6333, 6547], ["delapan", 6547, 6760], ["tahun.", 6760, 7620], ["kuli", 8100, 8280], ["bangunan", 8280, 8860], ["di", 8860, 9080], ["Jakarta.", 9080, 9600], ["delapan", 10020, 10280], ["bulan", 10280, 10820], ["di", 10820, 11160], ["proyek", 11160, 11520], ["ini", 11520, 11760], ["upah", 11760, 12560], ["tiga", 12560, 12916], ["juta", 12916, 13272], ["enam", 13272, 13628], ["ratus", 13628, 13984], ["ribu", 13984, 14340], ["sebulan.", 14340, 15000]], 5400), yellow: ["JAKARTA", "BULAN"] },
    { start: 366, end: 550, words: timedCaptions([["Lebaran", 15240, 15900], ["tinggal", 15900, 16360], ["tiga", 16360, 16580], ["hari,", 16580, 17040], ["Mandor", 17400, 17820], ["bilang,", 17820, 18200], ["kuli", 18660, 18860], ["harian", 18860, 19360], ["tidak", 19360, 19720], ["dapat", 19720, 19980], ["THR,", 19980, 20700], ["cuma", 20980, 21340], ["buat", 21340, 21720], ["karyawan", 21720, 22140], ["tetap.", 22140, 22760]], 15240), yellow: ["MANDOR", "TETAP"] },
    { start: 550, end: 673, words: timedCaptions([["Padahal", 22900, 23580], ["Bambang", 23940, 24280], ["tak", 24280, 24460], ["pernah", 24460, 24740], ["absen,", 24740, 25260], ["tak", 25640, 25760], ["pernah", 25760, 26040], ["telat,", 26040, 26540], ["lembur", 26940, 27300], ["paling", 27300, 27560], ["sering.", 27560, 28040]], 22900), yellow: ["ABSEN", "TELAT"] },
    { start: 673, end: 870, words: timedCaptions([["Di", 28040, 28580], ["bedeng", 28580, 28920], ["sebelah,", 28920, 29660], ["Slamet", 29940, 30420], ["menggeleng.", 30420, 31060], ["Tahun", 31320, 31640], ["lalu,", 31640, 32140], ["Slamet", 32560, 32980], ["juga", 32980, 33220], ["tidak", 33220, 33420], ["dapat", 33420, 33680], ["THR.", 33680, 34260], ["Alasannya", 34580, 35200], ["sama.", 35200, 35700]], 28040), yellow: ["SLAMET", "THR"] },
    { start: 870, end: 1162, words: timedCaptions([["Permenaker", 36240, 36900], ["enam", 36900, 37200], ["tahun", 37200, 37640], ["dua", 37640, 37820], ["ribu", 37820, 38000], ["enam", 38000, 38180], ["belas,", 38180, 38360], ["Pasal", 39160, 39460], ["dua", 39460, 39720], ["dan", 39720, 39980], ["tiga.", 39980, 40340], ["Satu", 40960, 41220], ["bulan", 41220, 41500], ["kerja", 41500, 41940], ["saja", 41940, 42360], ["sudah", 42360, 42700], ["berhak", 42700, 43120], ["THR.", 43120, 43740], ["delapan", 44100, 44460], ["bulan", 44460, 45080], ["berarti", 45080, 45840], ["delapan", 45840, 46620], ["per", 46620, 46980], ["dua", 46980, 47210], ["belas", 47210, 47440], ["gaji.", 47440, 47900]], 36240), yellow: ["PERMENAKER", "GAJI"] },
    { start: 1162, end: 1457, words: timedCaptions([["delapan", 48400, 48820], ["per", 48820, 49040], ["dua", 49040, 49200], ["belas", 49200, 49360], ["dari", 49360, 49940], ["tiga", 49940, 50340], ["juta", 50340, 50740], ["enam", 50740, 51140], ["ratus", 51140, 51540], ["ribu,", 51540, 51940], ["dua", 51940, 52288], ["juta", 52288, 52636], ["empat", 52636, 52984], ["ratus", 52984, 53332], ["ribu.", 53332, 53680], ["THR", 53680, 54920], ["wajib", 54920, 55500], ["dibayar", 55500, 56000], ["paling", 56000, 56360], ["lambat", 56360, 56860], ["tujuh", 56860, 57180], ["hari", 57180, 57560], ["sebelum", 57560, 57920], ["hari", 57920, 58080], ["raya.", 58080, 58420], ["Telat", 58860, 59300], ["kena", 59300, 59580], ["denda", 59580, 59920], ["lima", 59920, 60320], ["persen.", 60320, 60720]], 48400), yellow: ["DENDA", "LIMA"] },
    { start: 1457, end: 1752, words: timedCaptions([["Bambang", 60720, 61580], ["datang", 61580, 62180], ["membawa", 62180, 62620], ["hitungannya.", 62620, 63360], ["THR", 63760, 64320], ["itu", 64320, 64560], ["hak,", 64560, 64980], ["bukan", 65160, 65640], ["belas", 65640, 65980], ["kasihan.", 65980, 66580], ["Pernah", 66860, 67300], ["THR-mu", 67300, 67900], ["tidak", 67900, 68140], ["dibayar?", 68140, 68680], ["Ceritain", 68940, 69420], ["di", 69420, 69580], ["komen.", 69580, 69800], ["Karena", 70220, 70560], ["setiap", 70560, 71160], ["pekerja", 71160, 71720], ["punya", 71720, 72140], ["cerita.", 72140, 72640]], 60720), yellow: ["HAK", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep28.mp3")} />
      <Sequence durationInFrames={130}>
        <Shot01 dur={130} />
      </Sequence>
      <Sequence from={130} durationInFrames={236}>
        <Shot02 dur={236} />
      </Sequence>
      <Sequence from={366} durationInFrames={184}>
        <Shot03 dur={184} />
      </Sequence>
      <Sequence from={550} durationInFrames={123}>
        <Shot04 dur={123} />
      </Sequence>
      <Sequence from={673} durationInFrames={197}>
        <Shot05 dur={197} />
      </Sequence>
      <Sequence from={870} durationInFrames={292}>
        <Shot06 dur={292} />
      </Sequence>
      <Sequence from={1162} durationInFrames={295}>
        <Shot07 />
      </Sequence>
      <Sequence from={1457}>
        <Shot08 dur={295} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
