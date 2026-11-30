import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera, Parallax, ParallaxLayer } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg, HomeInteriorBg, OfficeBg, SkylineFar, SkylineNear } from "../../kit/Backgrounds";

/**
 * EP29 — "Dipaksa Memalsukan Laporan" (24 fps, 1080x1920, ~73 detik).
 * Format >60 detik (naskah 148 kata, pita 140–150; pace ~0,49 dtk/kata).
 * Putri Maharani, 26 th, staf admin startup di Bandung, 2 tahun kerja,
 * gaji Rp4.200.000/bulan. Atasannya Pak Bram menyuruhnya mengubah
 * laporan kuartal tiga: penjualan asli Rp850 juta ditulis Rp1,2 miliar,
 * stok hilang 120 unit ditulis nol. Laporan itu dipakai untuk
 * investor/audit.
 * Saksi: Rina, staf admin senior di meja sebelah — tahun lalu disuruh
 * hal yang sama dan menurut.
 * Hukum: KUHP Pasal 263 ayat (1) (membuat/memalsu surat = penjara
 * paling lama 6 tahun) + ayat (2) (memakai surat palsu seolah asli =
 * hukuman sama) + Pasal 55 ayat (1) (yang menyuruh ikut dihukum) +
 * UU 13/2003 Pasal 169 (disuruh melanggar hukum: pekerja berhak minta
 * PHK dengan pesangon) + Pasal 153 ayat (1) huruf h (PHK karena
 * mengadukan tindak pidana atasan = batal demi hukum) + ayat (2)
 * (wajib mempekerjakan kembali).
 * Hitungan episode: Rp1.200.000.000 − Rp850.000.000 = Rp350.000.000
 * selisih yang digelembungkan; stok hilang 120 unit ditulis 0.
 * VO: Sulafat ~73 dtk (public/voice_over_ep29.mp3). 6 baris.
 * Word timings dari alignment.json faster-whisper small.
 * 8 shot, beat saksi Rina (S05), kartu hukum S07 langsung pakai
 * dimensi final EP22 (top 60, font 28, margin 18, padding 20/24).
 * Render: GitHub Actions. Set: kantor startup Bandung (OfficeBg +
 * meja + laptop + map) + jalan pagi Bandung (parallax) + meja malam
 * (HomeInteriorBg night).
 */

export const EP29_TOTAL = 1752; // 73,02 s @ 24 fps (VO 73.017 s)

/** Putri: model Putri — rambut panjang hitam (bun kit) + kacamata +
 * blazer hitam + name tag "PUTRI" (satu-satunya karakter berkacamata). */
const PUTRI: Look = { body: "#1d1d1f", pants: "#1d1d1f", bun: true, hair: "#2a1a12", glasses: true, nameTag: "PUTRI" };
/** Rina: model Wulan (hood/hijab krem) + baju teal, beda dari Putri. */
const RINA: Look = { body: "#2e7d7b", pants: "#1d1d1f", hood: "#e8dcc0", nameTag: "RINA" };
/** Pak Bram: jas gelap + dasi merah + name tag "PAK BRAM". */
const PAKBRAM: Look = { body: "#2f3e5c", pants: "#1d1d1f", tie: "#b3352b", nameTag: "PAK BRAM" };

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

/** Laptop di meja Putri (S01): layar menampilkan laporan Q3. Titik (0,0) = tengah laptop. */
const Laptop: React.FC = () => (
  <g>
    <rect x={-150} y={-110} width={300} height={200} rx={10} fill="#23282e" stroke={C.ink} strokeWidth={6} />
    <rect x={-132} y={-92} width={264} height={164} rx={4} fill="#bfe3f2" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-52} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle">LAPORAN Q3</text>
    <line x1={-100} y1={-24} x2={100} y2={-24} stroke={C.ink} strokeWidth={3} opacity={0.5} />
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">Rp850 jt</text>
    <text x={0} y={48} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#c0241c" textAnchor="middle">→ Rp1,2 M ?</text>
    <rect x={-190} y={90} width={380} height={18} rx={6} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
  </g>
);

/** Tumpukan map di meja (S01/S05). */
const FolderStack: React.FC = () => (
  <g>
    <rect x={-90} y={-70} width={180} height={24} rx={4} fill="#8a5a34" stroke={C.ink} strokeWidth={4} transform="rotate(-3 0 -58)" />
    <rect x={-90} y={-44} width={180} height={24} rx={4} fill="#2e7d7b" stroke={C.ink} strokeWidth={4} transform="rotate(2 0 -32)" />
    <rect x={-90} y={-18} width={180} height={24} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-2 0 -6)" />
    <rect x={-90} y={8} width={180} height={24} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} transform="rotate(3 0 20)" />
  </g>
);

/** Laporan kuartal tiga di atas meja (S03): angka asli dicoret, angka palsu ditulis. Titik (0,0) = tengah kertas. */
const LaporanQ3: React.FC = () => (
  <g>
    <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
    <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
    <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">LAPORAN Q3</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PENJUALAN</text>
    <text x={0} y={-80} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">Rp850 jt</text>
    <line x1={-120} y1={-96} x2={120} y2={-64} stroke="#c0241c" strokeWidth={8} />
    <text x={0} y={-10} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#c0241c" textAnchor="middle">Rp1,2 M</text>
    <text x={0} y={50} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">STOK HILANG 120 UNIT</text>
    <text x={0} y={90} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">→ 0</text>
    <rect x={-140} y={130} width={280} height={64} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 162)" />
    <text x={0} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle" transform="rotate(-4 0 172)">UNTUK INVESTOR</text>
  </g>
);

/** Laporan tahun lalu Rina (S05): sudah ditandatangani. Titik (0,0) = tengah kertas. */
const LaporanLalu: React.FC = () => (
  <g>
    <rect x={-110} y={-140} width={220} height={280} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} transform="rotate(-4 0 0)" />
    <text x={0} y={-100} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle" transform="rotate(-4 0 -100)">LAPORAN</text>
    <text x={0} y={-70} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle" transform="rotate(-4 0 -70)">TAHUN LALU</text>
    <line x1={-80} y1={-40} x2={80} y2={-40} stroke={C.ink} strokeWidth={3} opacity={0.5} transform="rotate(-4 0 -40)" />
    <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle" transform="rotate(-4 0 10)">DIPALSUKAN</text>
    <text x={0} y={50} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle" transform="rotate(-4 0 50)">SUDAH DITANDATANGANI</text>
    <line x1={-70} y1={90} x2={70} y2={90} stroke={C.ink} strokeWidth={3} opacity={0.5} transform="rotate(-4 0 90)" />
    <text x={0} y={120} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle" transform="rotate(-4 0 120)">RINA — 2025</text>
  </g>
);

/** Map cokelat berlabel KUHP PASAL 263 (di meja S06, di tangan S08a). */
const KuhpFolder: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#8a5a34" stroke={C.ink} strokeWidth={4} />
        <rect x={-28} y={-40} width={56} height={16} rx={4} fill="#6b4423" />
        <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">263</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={6} />
      <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#6b4423" stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={13} fill="#fdf8ea" textAnchor="middle">KUHP</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">263</text>
      <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
      <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** Tas kerja Putri (S02/S08a). Titik (0,0) = tengah atas tas. */
const WorkBag: React.FC = () => (
  <g>
    <path d="M-22,0 Q-22,-34 0,-34 Q22,-34 22,0" fill="none" stroke={C.ink} strokeWidth={6} />
    <rect x={-34} y={0} width={68} height={78} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-34} y={0} width={68} height={18} rx={8} fill="#3a3a3f" />
  </g>
);

/** Kartu nama di meja: "PUTRI — STAF ADMIN" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "PUTRI", role = "STAF ADMIN" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);
/** Shot 1: meja kerja kantor startup Bandung. Putri menatap laptop;
 * big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#f7f1e3">
        <OfficeBg />
        <Stick x={400} floor={FLOOR} scale={0.95} look={PUTRI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood={frame < 80 ? "worried" : "shocked"} lookAt={0.8} />
        <g transform="translate(540,1150)">
          <rect x={-360} y={0} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
          <rect x={-340} y={26} width={680} height={224} fill="#4a3428" />
        </g>
        <g transform="translate(700,1060) scale(0.55)">
          <Laptop />
        </g>
        <g transform="translate(330,1080) scale(0.9)">
          <FolderStack />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Laporan penjualan yang harus ia ubah
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>meja kerja kantor startup • Bandung</div>
      </div>
      <KineticText words={["LAPORAN PALSU", "= 6 TAHUN?"]} at={100} stagger={3} top={520} fontSize={72} accent={["LAPORAN PALSU", "= 6 TAHUN?"]} />
    </Camera>
  );
};

/** Shot 2: tracking shot jalan pagi Bandung. Putri jalan penuh kiri ->
 * kanan membawa tas kerja, parallax 2 lapis, papan "STARTUP". */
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
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">STARTUP</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">BANDUNG</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={PUTRI} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} holdF={<g transform="translate(30,10)"><WorkBag /></g>} />
      </Canvas>
      <KineticText words={["STAF ADMIN,", "2 TAHUN KERJA"]} at={60} stagger={3} top={680} fontSize={56} accent={["STAF ADMIN,", "2 TAHUN KERJA"]} />
    </Camera>
  );
};

/** Shot 3: ruang kerja siang. Putri berhadapan dengan Pak Bram,
 * laporan kuartal tiga di atas meja. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const m = frame < 60 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <OfficeBg />
        <rect x={300} y={1180} width={420} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={320} y={1206} width={380} height={194} fill="#4a3428" />
        <g transform="translate(600,1120) scale(0.5)">
          <LaporanQ3 />
        </g>
        <g transform="translate(430,1330)">
          <NameCard name="PUTRI" role="STAF ADMIN" />
        </g>
        <g transform="translate(640,1330)">
          <NameCard name="PAK BRAM" role="ATASAN" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={340}
          floor={FLOOR}
          scale={0.95}
          look={PUTRI}
          pose={{ ...STAND, armF: [0.9, 0.4], armB: [0.3, 0.5], lean: 0.08, headTilt: frame >= 60 ? 0.12 : 0 }}
          mood={m}
          lookAt={0.8}
        />
        <Stick x={820} floor={FLOOR} scale={0.95} look={PAKBRAM} pose={{ ...STAND, armF: [1.2, 0.15], armB: [0.2, 0.1], lean: -0.03, headTilt: -0.08 }} mood="angry" lookAt={-0.8} />
      </Canvas>
      <KineticText words={["TULIS", "1,2 MILIAR"]} at={60} stagger={3} top={420} fontSize={56} accent={["TULIS", "1,2 MILIAR"]} />
    </Camera>
  );
};

/** Shot 4: close-up meja Putri. Putri membandingkan dua angka —
 * bubble "Rp850 jt → Rp1,2 M". */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 40 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#f7f1e3">
        <OfficeBg />
        <g transform="translate(540,1120)">
          <LaporanQ3 />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={PUTRI} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Rp850 jt → Rp1,2 M
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>penjualan asli vs angka yang disuruh tulis</div>
      </div>
      <KineticText words={["SELISIH", "350 JUTA"]} at={30} stagger={3} top={520} fontSize={64} accent={["SELISIH", "350 JUTA"]} />
    </Camera>
  );
};

/** Shot 5: Rina di meja sebelah, menggeleng sambil menunjuk laporan
 * tahun lalu. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 85 ? "sad" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <OfficeBg />
        <g transform="translate(540,1100) scale(0.8)">
          <LaporanLalu />
        </g>
        <g transform="translate(480,1280)">
          <NameCard name="RINA" role="STAF ADMIN SENIOR" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={PUTRI} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.15} look={RINA} pose={{ ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.06 }} mood={mood} lookAt={-0.6} />
      </Canvas>
      <KineticText words={["RINA DULU", "MENURUT"]} at={30} stagger={3} top={420} fontSize={60} accent={["MENURUT"]} />
    </Camera>
  );
};

/** Shot 6: meja malam. Putri mengangkat map KUHP PASAL 263; big text kinetik. */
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
          {frame < 50 ? <KuhpFolder big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={PUTRI}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <KuhpFolder /> : undefined}
        />
      </Canvas>
      <KineticText words={["YANG TANDA TANGAN", "YANG KENA"]} at={50} stagger={3} top={420} fontSize={52} accent={["YANG TANDA TANGAN", "YANG KENA"]} />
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

/** Shot 7: kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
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
          look={PUTRI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>KUHP PASAL 263</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>MEMALSU SURAT · MAKS 6 TAHUN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Memalsu surat: penjara paling lama 6 tahun
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(KUHP Pasal 263 ayat 1)</div>
        </LawItem>
        <LawItem at={25}>
          Memakai surat palsu seolah asli: hukuman yang sama
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 263 ayat 2)</div>
        </LawItem>
        <LawItem at={50}>
          Yang menyuruh ikut dihukum
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 55 ayat 1)</div>
        </LawItem>
        <LawItem at={75}>
          Disuruh melanggar hukum: pekerja berhak minta PHK dengan pesangon
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(UU 13/2003 Pasal 169)</div>
        </LawItem>
        <LawItem at={100}>
          Dipecat karena mengadukan tindak pidana atasan: batal demi hukum
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 153 ayat 1 huruf h + ayat 2)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a: Putri jalan kembali membawa laporannya yang asli. */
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
          look={PUTRI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><KuhpFolder mini /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b: end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Laporan palsu bukan tugas, itu jebakan.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah disuruh memalsukan laporan? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8: kembali -> end card. */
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

export const EP29: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 134, words: timedCaptions([["Putri", 0, 600], ["menatap", 600, 1140], ["layar", 1140, 1420], ["laptop", 1420, 1780], ["di", 1780, 1960], ["kantor", 1960, 2200], ["Bandung", 2200, 2640], ["laporan", 3040, 3520], ["penjualan", 3520, 4180], ["yang", 4180, 4320], ["harus", 4320, 4680], ["ia", 4680, 4880], ["ubah.", 4880, 5280]], 0), yellow: ["LAPORAN", "BANDUNG"] },
    { start: 134, end: 343, words: timedCaptions([["Putri,", 5580, 6120], ["dua", 6500, 6660], ["puluh", 6660, 6820], ["enam", 6820, 6980], ["tahun,", 6980, 7740], ["staf", 8160, 8420], ["admin,", 8420, 8920], ["dua", 9320, 9520], ["tahun", 9520, 9900], ["di", 9900, 10100], ["sini.", 10100, 10380], ["Gajinya", 10980, 11500], ["empat", 11860, 12176], ["juta", 12176, 12492], ["dua", 12492, 12808], ["ratus", 12808, 13124], ["ribu", 13124, 13440], ["sebulan.", 13440, 14000]], 5580), yellow: ["TAHUN", "SEBULAN"] },
    { start: 343, end: 414, words: timedCaptions([["Pak", 14300, 14520], ["Bram", 14520, 14820], ["menyodorkan", 14820, 15520], ["laporan", 15520, 15980], ["kuartal", 15980, 16360], ["tiga.", 16360, 16680]], 14300), yellow: ["BRAM", "TIGA"] },
    { start: 414, end: 605, words: timedCaptions([["Penjualan", 17240, 17900], ["delapan", 18060, 18295], ["ratus", 18295, 18530], ["lima", 18530, 18765], ["puluh", 18765, 19000], ["juta,", 19000, 19520], ["suruh", 19940, 20200], ["tulis", 20200, 20480], ["satu", 20480, 20713], ["koma", 20713, 20947], ["dua", 20947, 21180], ["miliar.", 21180, 21640], ["Stok", 22020, 22300], ["hilang", 22300, 22760], ["seratus", 22760, 22927], ["dua", 22927, 23093], ["puluh", 23093, 23260], ["unit,", 23260, 23880], ["suruh", 24280, 24600], ["tulis", 24600, 24940], ["nol.", 24940, 25220]], 17240), yellow: ["JUTA", "NOL"] },
    { start: 605, end: 794, words: timedCaptions([["Rina", 25220, 26140], ["di", 26140, 26360], ["meja", 26360, 26640], ["sebelah", 26640, 27220], ["menggeleng", 27220, 27700], ["pelan.", 27700, 28180], ["Tahun", 29000, 29340], ["lalu,", 29340, 29820], ["Rina", 30120, 30380], ["disuruh", 30380, 30740], ["hal", 30740, 30940], ["yang", 30940, 31100], ["sama,", 31100, 31420], ["dan", 32060, 32260], ["ia", 32260, 32500], ["menurut.", 32500, 33080]], 25220), yellow: ["RINA", "MENURUT"] },
    { start: 794, end: 1101, words: timedCaptions([["KUHP", 33080, 34140], ["Pasal", 34140, 34600], ["dua", 34600, 34852], ["ratus", 34852, 35104], ["enam", 35104, 35356], ["puluh", 35356, 35608], ["tiga", 35608, 35860], ["yang", 35860, 36540], ["memalsukan", 36540, 37120], ["dan", 37120, 37460], ["yang", 37460, 37660], ["memakai", 37660, 38120], ["surat", 38120, 38460], ["palsu", 38460, 38920], ["sama-sama", 38920, 39700], ["bisa", 39700, 39960], ["dipenjara", 39960, 40480], ["paling", 40480, 40900], ["lama", 40900, 41160], ["enam", 41160, 41580], ["tahun.", 41580, 41900], ["Disuruh", 42360, 42820], ["atasan", 42820, 43160], ["bukan", 43160, 43500], ["pembelaan,", 43500, 44120], ["yang", 44760, 44820], ["tanda", 44820, 45080], ["tangan", 45080, 45460], ["yang", 45460, 45600], ["kena.", 45600, 45880]], 33080), yellow: ["KUHP", "KENA"] },
    { start: 1101, end: 1471, words: timedCaptions([["UU", 45880, 46680], ["tiga", 46680, 46910], ["belas", 46910, 47140], ["tahun", 47140, 47540], ["dua", 47540, 47760], ["ribu", 47760, 47980], ["tiga,", 47980, 48200], ["Pasal", 48620, 49000], ["seratus", 49000, 49245], ["enam", 49245, 49490], ["puluh", 49490, 49735], ["sembilan:", 49735, 49980], ["disuruh", 50200, 50860], ["melanggar", 50860, 51240], ["hukum,", 51240, 51620], ["pekerja", 51960, 52360], ["berhak", 52360, 52680], ["minta", 52680, 53000], ["putus", 53000, 53400], ["hubungan", 53400, 53780], ["kerja", 53780, 54140], ["dengan", 54140, 54340], ["pesangon.", 54340, 54900], ["Pasal", 55260, 55760], ["seratus", 55760, 55960], ["lima", 55960, 56160], ["puluh", 56160, 56360], ["tiga:", 56360, 56560], ["dipecat", 56960, 57460], ["karena", 57460, 57760], ["mengadukan", 57760, 58280], ["tindak", 58280, 58700], ["pidana", 58700, 58980], ["atasan,", 58980, 59460], ["batal", 59820, 60220], ["demi", 60220, 60420], ["hukum.", 60420, 60840]], 45880), yellow: ["PESANGON", "HUKUM"] },
    { start: 1471, end: 1752, words: timedCaptions([["Putri", 61280, 61860], ["menolak,", 61860, 62660], ["laporan", 63000, 63400], ["palsu", 63400, 63920], ["bukan", 63920, 64140], ["tugas,", 64140, 64840], ["itu", 65240, 65480], ["jebakan.", 65480, 66080], ["Pernah", 66620, 67020], ["disuruh", 67020, 67620], ["memalsukan", 67620, 68080], ["laporan?", 68080, 68640], ["Ceritain", 69100, 69540], ["di", 69540, 69680], ["komen.", 69680, 69880], ["Karena", 70320, 70700], ["setiap", 70700, 71160], ["pekerja", 71160, 71640], ["punya", 71640, 72120], ["cerita.", 72120, 72560]], 61280), yellow: ["JEBAKAN", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep29.mp3")} />
      <Sequence durationInFrames={134}>
        <Shot01 dur={134} />
      </Sequence>
      <Sequence from={134} durationInFrames={209}>
        <Shot02 dur={209} />
      </Sequence>
      <Sequence from={343} durationInFrames={71}>
        <Shot03 dur={71} />
      </Sequence>
      <Sequence from={414} durationInFrames={191}>
        <Shot04 dur={191} />
      </Sequence>
      <Sequence from={605} durationInFrames={189}>
        <Shot05 dur={189} />
      </Sequence>
      <Sequence from={794} durationInFrames={307}>
        <Shot06 dur={307} />
      </Sequence>
      <Sequence from={1101} durationInFrames={370}>
        <Shot07 />
      </Sequence>
      <Sequence from={1471}>
        <Shot08 dur={281} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
