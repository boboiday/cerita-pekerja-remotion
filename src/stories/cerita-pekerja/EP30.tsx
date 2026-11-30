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
 * EP30 — "Takut Membela Hak Sendiri" (24 fps, 1080x1920, 73,01 detik).
 * Format >60 detik (naskah 142 kata, pita 140–150; pace 0,49 dtk/kata).
 * Dedi Santoso, 38 th, operator mesin jahit pabrik garmen di Bekasi,
 * 12 tahun kerja, gaji Rp5.500.000/bulan. Setiap bulan lembur 20 jam,
 * tapi kolom lembur di slip gaji selalu nol — sudah 3 bulan.
 * Saksi: Agus, rekan operator — bulan lalu mengadu ke Disnaker soal
 * lembur, besoknya langsung dipecat.
 * Hukum: UU 27/2026 Pasal 230 ayat (1) huruf h (dilarang PHK karena
 * pekerja mengadukan pemberi kerja ke pihak berwajib mengenai tindak
 * pidana kejahatan) + ayat (2) (PHK itu batal demi hukum, pemberi
 * kerja wajib mempekerjakan kembali) + Pasal 313 (UU 27/2026 berlaku
 * 28 Okt 2026, mencabut UU 13/2003 — koreksi atas riset EP29).
 * Hitungan episode: 20 jam lembur/bulan x 3 bulan = 60 jam tidak dibayar.
 * VO: Sulafat 73,01 dtk (public/voice_over_ep30.mp3). 6 baris.
 * Word timings dari alignment.json faster-whisper small (137 token;
 * koreksi: "Dedy"->Dedi, "mesh"->mess, "kedi senakar"->ke Disnaker,
 * "dilaci"->di laci, "diam"+"-diam."->diam-diam., "itulah"->itu,
 * "undang"+"-undang"->Undang-undang, "2"+"-nya"->2-nya,
 * digit -> kata terucap: 38, 12, 20, 5.500.000, 27, 2026, 230).
 * 8 shot, beat saksi Agus (S04), kartu hukum S07 langsung pakai
 * dimensi final EP22 (top 60, font 28, margin 18, padding 20/24).
 * Render: GitHub Actions. Set: mess pabrik garmen Bekasi malam
 * (digambar inline — loker + jam dinding + jendela malam) + jalan pagi
 * Bekasi (parallax) + koridor pabrik + meja malam (HomeInteriorBg night).
 */

export const EP30_TOTAL = 1752; // 73,01 s @ 24 fps

/** Dedi: model Dedi — helm safety putih + rompi abu-abu + dasi hitam + name tag "DEDI". */
const DEDI: Look = { body: "#7a7a82", pants: "#1d1d1f", helmet: "#f2f2f2", tie: "#1d1d1f", nameTag: "DEDI" };
/** Agus: model pendukung pekerja — kemeja putih, tanpa helm + name tag "AGUS". */
const AGUS: Look = { body: "#e8e2d4", pants: "#1d1d1f", nameTag: "AGUS" };
/** HRD: jas gelap + dasi merah + name tag "HRD". */
const HRD: Look = { body: "#2f3e5c", pants: "#1d1d1f", tie: "#b3352b", nameTag: "HRD" };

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

/** Mess pabrik garmen malam (digambar inline): dinding + loker + jendela malam + jam dinding. Dinding sampai y=1400. */
const MessBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#39424e" />
    {/* loker di dinding kiri */}
    {[40, 190, 340].map((x) => (
      <g key={x}>
        <rect x={x} y={180} width={130} height={420} rx={6} fill="#5c6a72" stroke={C.ink} strokeWidth={5} />
        <line x1={x} y1={380} x2={x + 130} y2={380} stroke={C.ink} strokeWidth={3} opacity={0.5} />
        <rect x={x + 52} y={220} width={26} height={40} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
        <rect x={x + 52} y={420} width={26} height={40} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
      </g>
    ))}
    {/* jendela malam */}
    <rect x={780} y={200} width={240} height={300} fill="#1e2436" stroke={C.ink} strokeWidth={6} />
    <line x1={900} y1={200} x2={900} y2={500} stroke={C.ink} strokeWidth={4} />
    <line x1={780} y1={350} x2={1020} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={850} cy={260} r={26} fill="#f5f2e8" />
    <circle cx={950} cy={300} r={4} fill="#f5f2e8" />
    <circle cx={820} cy={330} r={4} fill="#f5f2e8" />
    <circle cx={970} cy={420} r={4} fill="#f5f2e8" />
    {/* jam dinding shift malam */}
    <circle cx={600} cy={300} r={64} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={600} y1={300} x2={600} y2={256} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={600} y1={300} x2={636} y2={316} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    {/* bangku mess */}
    <rect x={60} y={980} width={300} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={80} y={1006} width={24} height={180} fill="#4a3428" />
    <rect x={316} y={1006} width={24} height={180} fill="#4a3428" />
  </g>
);

/** Meja kayu mess (digambar di depan karakter). Titik (0,0) = tengah atas meja. */
const MessTable: React.FC = () => (
  <g>
    <rect x={-360} y={0} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-340} y={26} width={680} height={224} fill="#4a3428" />
    <rect x={-300} y={26} width={16} height={224} fill="#3a2818" />
    <rect x={284} y={26} width={16} height={224} fill="#3a2818" />
  </g>
);

/** Slip gaji Dedi: kolom lembur selalu nol. Titik (0,0) = tengah kertas. */
const SlipGaji: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-40} y={-56} width={80} height={112} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <text x={0} y={-30} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill={C.ink} textAnchor="middle">SLIP</text>
        <text x={0} y={-12} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill={C.ink} textAnchor="middle">GAJI</text>
        <text x={0} y={26} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#c0241c" textAnchor="middle">Rp0</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
      <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">GAJI POKOK</text>
      <text x={0} y={-80} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">Rp5,5 jt</text>
      <text x={0} y={-10} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">LEMBUR 20 JAM/BULAN</text>
      <text x={0} y={50} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill="#c0241c" textAnchor="middle">Rp0</text>
      <line x1={-120} y1={90} x2={120} y2={90} stroke={C.ink} strokeWidth={3} opacity={0.35} />
      <text x={0} y={140} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">KOLOM LEMBUR: NOL</text>
      <text x={0} y={180} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c0241c" textAnchor="middle">3 BULAN BERTURUT-TURUT</text>
    </g>
  );
};

/** Koridor pabrik (digambar inline): dinding + pintu HRD di ujung + lampu langit-langit. */
const CorridorBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#b9b0a0" />
    <rect x={0} y={0} width={1080} height={220} fill="#8a877f" />
    {/* lampu langit-langit */}
    {[180, 540, 900].map((x) => (
      <rect key={x} x={x - 90} y={60} width={180} height={36} rx={18} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    ))}
    {/* pintu-pintu koridor */}
    <rect x={120} y={560} width={200} height={840} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <circle cx={290} cy={1000} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <rect x={760} y={480} width={240} height={920} fill="#462f21" stroke={C.ink} strokeWidth={6} />
    <rect x={790} y={520} width={180} height={70} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={880} y={568} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill={C.ink} textAnchor="middle">HRD</text>
    <circle cx={770} cy={960} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    {/* garis lantai koridor */}
    <line x1={0} y1={1400} x2={1080} y2={1400} stroke={C.ink} strokeWidth={6} />
  </g>
);

/** Laci meja terbuka dengan slip gaji di dalamnya (S05). Titik (0,0) = tengah atas laci. */
const Drawer: React.FC = () => (
  <g>
    <rect x={-220} y={0} width={440} height={150} rx={8} fill="#4a3428" stroke={C.ink} strokeWidth={6} />
    <rect x={-220} y={0} width={440} height={40} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-40} y={14} width={80} height={14} rx={7} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
    <g transform="translate(0,-30) rotate(-6)">
      <SlipGaji mini />
    </g>
  </g>
);

/** Map merah berlabel UU 27/2026 PASAL 230 (di meja S06, di tangan S06/S08a). */
const Pasal230Folder: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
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

/** Tas kerja Dedi (S02/S08a). Titik (0,0) = tengah atas tas. */
const WorkBag: React.FC = () => (
  <g>
    <path d="M-22,0 Q-22,-34 0,-34 Q22,-34 22,0" fill="none" stroke={C.ink} strokeWidth={6} />
    <rect x={-34} y={0} width={68} height={78} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-34} y={0} width={68} height={18} rx={8} fill="#3a3a3f" />
  </g>
);

/** Kartu nama di meja: "DEDI — OPERATOR MESIN JAHIT" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "DEDI", role = "OPERATOR MESIN JAHIT" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–173): mess pabrik garmen malam. Dedi menatap slip gaji; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#2f2122">
        <MessBg />
        <Stick x={400} floor={FLOOR} scale={0.95} look={DEDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood={frame < 80 ? "worried" : "shocked"} lookAt={0.8} />
        <g transform="translate(540,1150)">
          <MessTable />
        </g>
        <g transform="translate(700,1060) scale(0.55)">
          <SlipGaji />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Lembur tiga bulan tak pernah dibayar
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>mess pabrik garmen • Bekasi</div>
      </div>
      <KineticText words={["LEMBUR 3 BULAN", "= NOL?"]} at={100} stagger={3} top={520} fontSize={72} accent={["LEMBUR 3 BULAN", "= NOL?"]} />
    </Camera>
  );
};

/** Shot 2 (173–398): tracking shot jalan pagi Bekasi. Dedi jalan penuh kiri ->
 * kanan membawa tas kerja, parallax 2 lapis, gerbang pabrik + papan "GARMENT". */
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
        <rect x={0} y={1400} width={1080} height={520} fill="#3a3a3f" />
        <rect x={0} y={1400} width={1080} height={16} fill="#5c564a" />
        <rect x={0} y={1460} width={1080} height={10} fill="#e2a748" strokeDasharray="40 30" />
        <g>
          <rect x={760} y={1080} width={260} height={320} fill="#23282e" stroke={C.ink} strokeWidth={5} />
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">GARMENT</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">BEKASI</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={DEDI} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} holdF={<g transform="translate(30,10)"><WorkBag /></g>} />
      </Canvas>
      <KineticText words={["OPERATOR,", "12 TAHUN KERJA"]} at={60} stagger={3} top={680} fontSize={56} accent={["OPERATOR,", "12 TAHUN KERJA"]} />
    </Camera>
  );
};

/** Shot 3 (398–537): meja Dedi di mess, close-up slip gaji. Bubble angka
 * "20 JAM/BULAN → Rp0". */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 40 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#2f2122">
        <MessBg />
        <g transform="translate(540,1120)">
          <SlipGaji />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={DEDI} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          20 JAM/BULAN → Rp0
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>kolom lembur di slip gaji selalu nol</div>
      </div>
      <KineticText words={["KOLOM LEMBUR", "SELALU NOL"]} at={30} stagger={3} top={520} fontSize={64} accent={["KOLOM LEMBUR", "SELALU NOL"]} />
    </Camera>
  );
};

/** Shot 4 (537–755): koridor pabrik, pintu HRD di ujung. Dedi ragu di depan
 * pintu HRD; Agus berjalan menjauh dengan sedih. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 100 ? "scared" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CorridorBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={380}
          floor={FLOOR}
          scale={0.95}
          look={DEDI}
          pose={{ ...STAND, armF: [1.2, 0.15], armB: [0.2, 0.1], lean: -0.03, headTilt: 0.12 }}
          mood={mood}
          lookAt={0.8}
        />
        <Stick x={820} floor={FLOOR} scale={0.9} look={AGUS} pose={{ ...walk(0.35, 0.7), headTilt: 0.08 }} mood="sad" lookAt={-0.6} />
      </Canvas>
      <KineticText words={["AGUS MENGADU,", "BESOKNYA DIPECAT"]} at={60} stagger={3} top={420} fontSize={52} accent={["AGUS MENGADU,", "BESOKNYA DIPECAT"]} />
    </Camera>
  );
};

/** Shot 5 (755–874): mess, laci meja Dedi. Dedi menyimpan slip gaji ke laci. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 60 ? "determined" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#2f2122">
        <MessBg />
        <g transform="translate(540,1150)">
          <MessTable />
        </g>
        <g transform="translate(540,1240)">
          <Drawer />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={380} floor={FLOOR} scale={1.0} look={DEDI} pose={{ ...STAND, armF: [0.7, 0.5], armB: [0.2, 0.1], lean: 0.1, headTilt: 0.08 }} mood={mood} lookAt={0.8} />
      </Canvas>
      <KineticText words={["BUKTI", "DI LACI"]} at={30} stagger={3} top={520} fontSize={64} accent={["BUKTI", "DI LACI"]} />
    </Camera>
  );
};

/** Shot 6 (874–1284): meja malam. Dedi mengangkat map UU 27/2026 PASAL 230; big text kinetik. */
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
          {frame < 50 ? <Pasal230Folder big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={DEDI}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <Pasal230Folder /> : undefined}
        />
      </Canvas>
      <KineticText words={["DIPECAT KARENA", "MELAPOR = BATAL"]} at={50} stagger={3} top={420} fontSize={52} accent={["DIPECAT KARENA", "MELAPOR = BATAL"]} />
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

/** Shot 7 (1284–1462): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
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
          look={DEDI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PHK KARENA MELAPOR · BATAL DEMI HUKUM</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Mengadu ke pihak berwajib soal pelanggaran: hak pekerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(UU 27/2026 Pasal 230 ayat 1 huruf h)</div>
        </LawItem>
        <LawItem at={20}>
          PHK karena pekerja mengadu: dilarang
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1)</div>
        </LawItem>
        <LawItem at={40}>
          PHK itu batal demi hukum
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2)</div>
        </LawItem>
        <LawItem at={60}>
          Perusahaan wajib mempekerjakan kembali
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 2)</div>
        </LawItem>
        <LawItem at={80}>
          UU 27/2026 berlaku 28 Okt 2026, cabut UU 13/2003
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 313 + JDIH BPK)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Dedi jalan pulang siang hari membawa slip gaji. */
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
          look={DEDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><SlipGaji mini /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–180): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Takut itu yang membuatmu diam.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah takut membela hakmu sendiri? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1462–1752): kembali -> end card. */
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

export const EP30: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 173, words: timedCaptions([["Dedi", 0, 420], ["menatap", 420, 1020], ["slip", 1020, 1260], ["gajinya", 1260, 1880], ["di", 1880, 2220], ["mess", 2220, 2560], ["pabrik", 2560, 2940], ["Bekasi,", 2940, 3420], ["lembur", 4000, 4480], ["tiga", 4480, 4920], ["bulan", 4920, 5360], ["tak", 5360, 5640], ["pernah", 5640, 5980], ["dibayar.", 5980, 6620]], 0), yellow: ["MESS", "LEMBUR"] },
    { start: 173, end: 398, words: timedCaptions([["Dedi,", 7200, 7780], ["tiga", 8040, 8210], ["puluh", 8210, 8370], ["delapan", 8370, 8540], ["tahun,", 8540, 9220], ["operator", 9700, 10060], ["mesin", 10060, 10540], ["jahit,", 10540, 10940], ["dua", 11340, 11470], ["belas", 11470, 11600], ["tahun", 11600, 12080], ["di", 12080, 12280], ["sini.", 12280, 12500], ["Gajinya", 13060, 13540], ["lima", 13540, 13800], ["juta", 13800, 14060], ["lima", 14060, 14490], ["ratus", 14490, 14920], ["ribu", 14920, 15460], ["sebulan.", 15460, 15980]], 7200), yellow: ["OPERATOR", "SEBULAN"] },
    { start: 398, end: 537, words: timedCaptions([["Setiap", 16580, 17120], ["bulan", 17120, 17520], ["ia", 17520, 17780], ["lembur", 17780, 18180], ["dua", 18180, 18410], ["puluh", 18410, 18640], ["jam,", 18640, 18980], ["tapi", 19420, 19820], ["di", 19820, 20040], ["slip", 20040, 20240], ["gaji,", 20240, 20740], ["kolom", 20920, 21180], ["lembur", 21180, 21520], ["selalu", 21520, 22040], ["nol.", 22040, 22360]], 16580), yellow: ["LEMBUR", "NOL"] },
    { start: 537, end: 755, words: timedCaptions([["Ia", 22360, 22900], ["ingin", 22900, 23260], ["mengadu", 23260, 23740], ["ke", 23740, 24020], ["Disnaker,", 24020, 24540], ["tapi", 24960, 25420], ["ingat", 25420, 26000], ["Agus.", 26000, 26500], ["Bulan", 27040, 27360], ["lalu", 27360, 27660], ["Agus", 27660, 28060], ["mengadu", 28060, 28480], ["soal", 28480, 28820], ["lembur,", 28820, 29140], ["besoknya", 29140, 30060], ["langsung", 30060, 30460], ["dipecat.", 30460, 30920]], 22360), yellow: ["DISNAKER", "DIPECAT"] },
    { start: 755, end: 874, words: timedCaptions([["Ia", 31460, 31740], ["simpan", 31740, 32060], ["slip", 32060, 32320], ["gaji", 32320, 32700], ["itu", 32700, 32940], ["di", 32940, 33160], ["laci,", 33160, 33380], ["bukti", 33920, 34240], ["yang", 34240, 34420], ["ia", 34420, 34620], ["kumpulkan", 34620, 35200], ["diam-diam.", 35200, 35880]], 31460), yellow: ["LACI", "BUKTI"] },
    { start: 874, end: 1284, words: timedCaptions([["Takut", 36400, 36820], ["itu", 36820, 37320], ["yang", 37320, 37500], ["membuat", 37500, 37840], ["Dedi", 37840, 38140], ["diam", 38140, 38460], ["selama", 38460, 38940], ["tiga", 38940, 39360], ["bulan.", 39360, 39780], ["Padahal", 39780, 40820], ["Undang-undang", 40820, 41640], ["dua", 41640, 41770], ["puluh", 41770, 41910], ["tujuh", 41910, 42040], ["tahun", 42040, 42780], ["dua", 42780, 43010], ["ribu", 43010, 43240], ["dua", 43240, 43480], ["puluh", 43480, 43710], ["enam,", 43710, 43940], ["Pasal", 44460, 44880], ["dua", 44880, 45000], ["ratus", 45000, 45120], ["tiga", 45120, 45240], ["puluh", 45240, 45360], ["ayat", 45360, 46380], ["satu", 46380, 46760], ["huruf", 46760, 47120], ["h,", 47120, 47360], ["melarang", 47800, 48220], ["perusahaan", 48220, 49000], ["memecat", 49000, 49420], ["pekerja", 49420, 50000], ["karena", 50000, 50540], ["mengadukan", 50540, 51160], ["pelanggaran", 51160, 51860], ["ke pihak", 51860, 52280], ["berwajib.", 52280, 52880]], 36400), yellow: ["PASAL", "MELARANG"] },
    { start: 1284, end: 1462, words: timedCaptions([["Ayat", 53500, 53900], ["2-nya", 53900, 54320], ["tegas,", 54320, 54620], ["PHK", 55160, 55600], ["seperti", 55600, 55820], ["itu", 55820, 56300], ["batal", 56300, 56840], ["demi", 56840, 57040], ["hukum,", 57040, 57480], ["perusahaan", 57860, 58580], ["wajib", 58580, 59060], ["mempekerjakan", 59060, 59800], ["kembali.", 59800, 60280]], 53500), yellow: ["BATAL", "HUKUM"] },
    { start: 1462, end: 1752, words: timedCaptions([["Dedi", 60900, 61360], ["akhirnya", 61360, 62020], ["berani", 62020, 62420], ["bicara", 62420, 62900], ["dan", 62900, 63500], ["gajinya", 63500, 64060], ["dibayar", 64060, 64720], ["lunas.", 64720, 65180], ["Pernah", 65180, 66560], ["takut", 66560, 66980], ["membela", 66980, 67340], ["hakmu", 67340, 67680], ["sendiri?", 67680, 68040], ["Ceritain", 68600, 69080], ["di", 69080, 69220], ["komen.", 69220, 69480], ["Karena", 70320, 70700], ["setiap", 70700, 71160], ["pekerja", 71160, 71640], ["punya", 71640, 72120], ["cerita.", 72120, 72780]], 60900), yellow: ["LUNAS", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep30.mp3")} />
      <Sequence durationInFrames={173}>
        <Shot01 dur={173} />
      </Sequence>
      <Sequence from={173} durationInFrames={225}>
        <Shot02 dur={225} />
      </Sequence>
      <Sequence from={398} durationInFrames={139}>
        <Shot03 dur={139} />
      </Sequence>
      <Sequence from={537} durationInFrames={218}>
        <Shot04 dur={218} />
      </Sequence>
      <Sequence from={755} durationInFrames={119}>
        <Shot05 dur={119} />
      </Sequence>
      <Sequence from={874} durationInFrames={410}>
        <Shot06 dur={410} />
      </Sequence>
      <Sequence from={1284} durationInFrames={178}>
        <Shot07 />
      </Sequence>
      <Sequence from={1462}>
        <Shot08 dur={290} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
