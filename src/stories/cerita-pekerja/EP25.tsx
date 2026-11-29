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
 * EP25 — "Perusahaan Bangkrut" (24 fps, 1080x1920, 71,11 detik).
 * Format >60 detik (naskah 146 kata, pita 140–150; pace 0,487 dtk/kata).
 * Fajar, 31 th, operator produksi pabrik sepatu Tangerang, 5 tahun kerja:
 * pabrik dinyatakan pailit, semua mesin disita; gaji 2 bulan belum dibayar
 * Rp9.600.000, pesangon Rp28.800.000 + UPMK Rp9.600.000 belum dibayar —
 * total hampir Rp50.000.000.
 * Saksi: Sari, 27 th, rekan operator — gajinya juga belum dibayar 2 bulan,
 * tabungannya tinggal untuk seminggu.
 * Hukum: UU 27/2026 Pasal 151 ayat (2) (upah didahulukan sebelum semua
 * kreditur) + ayat (3) (hak lain di atas semua kreditur kecuali pemegang
 * hak jaminan kebendaan) + Pasal 231 huruf f (pailit = alasan PHK) +
 * Pasal 240 (PHK karena pailit: pesangon 1x + UPMK 1x + UPH) + Pasal 232
 * ayat (2) huruf f (5 tahun = pesangon 6 bulan) + ayat (3) huruf a
 * (5 tahun = UPMK 2 bulan) + UU 37/2004 Pasal 39 (kurator + upah = utang
 * harta pailit) + Pasal 115 (tagihan didaftarkan ke kurator).
 * CAVEAT (lihat research.txt): pailit TIDAK berarti semua hak otomatis
 * terbayar penuh — tergantung hasil pemberesan/lelang aset; pesangon/UPMK/
 * UPH berada DI BAWAH kreditur separatis, hanya UPAH yang di atas
 * separatis; tagihan HARUS didaftarkan ke kurator.
 * VO: Sulafat 71,11 dtk (public/voice_over_ep25.mp3; raw 87,47 dtk, trim
 * jeda max 0,3 dtk -> 81,76 dtk, atempo 1,15). 6 baris, semua model
 * gemini-2.5-flash-preview-tts (baris 2 sempat 429 lalu berhasil di-retry).
 * Word timings dari alignment.json faster-whisper small (136 token;
 * koreksi: "pilot"->pailit x2, "pesangun"->pesangon, "tanggerang,"->
 * "Tangerang.", digit -> kata terucap, token 52 "rupiah" halusinasi
 * Whisper di-DROP, "Undang"+"-undang"->"Undang-Undang").
 * 8 shot, 3 beat per shot, match cuts, 3-second hook gate di S01,
 * tracking shot penuh di S02, arc 5 tahap, beat saksi Sari (S05).
 * Render: GitHub Actions. Set: gerbang pabrik (digambar inline) + jalan
 * Tangerang (parallax) + ruang produksi pabrik sepatu (FactoryBg digambar
 * inline — kit TIDAK punya PabrikBg; mesin jahit + segel DISITA) + rumah
 * malam (HomeInteriorBg night).
 * Kartu hukum S07 langsung pakai dimensi final EP22 (top 60, font 28,
 * margin 18, padding 20/24) — pelajaran bug overlap EP21/EP22.
 * Mood "calm" BUKAN mood valid di kit — S03 memakai hopeful -> worried.
 */

export const EP25_TOTAL = 1707; // 71,11 s @ 24 fps

/** Fajar: kemeja biru kerja pabrik + name tag "FAJAR". */
const FAJAR: Look = { body: "#2e5f7a", pants: "#1d1d1f", nameTag: "FAJAR" };
/** Sari: kemeja krem + name tag "SARI". */
const SARI: Look = { body: "#c9a86a", pants: "#1d1d1f", nameTag: "SARI" };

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

/** Ruang produksi pabrik sepatu (digambar inline — kit tidak punya PabrikBg):
 * deret mesin jahit + segel DISITA. Dinding sampai y=1400 (lantai digambar shot). */
const FactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8e0d0" />
    {/* jendela atas */}
    {[140, 420, 700].map((x) => (
      <g key={x}>
        <rect x={x} y={120} width={200} height={150} fill="#bcd3e0" stroke={C.ink} strokeWidth={5} />
        <line x1={x + 100} y1={120} x2={x + 100} y2={270} stroke={C.ink} strokeWidth={4} />
        <line x1={x} y1={195} x2={x + 200} y2={195} stroke={C.ink} strokeWidth={4} />
      </g>
    ))}
    {/* deret meja mesin jahit */}
    {[0, 1].map((row) => (
      <g key={row} transform={`translate(0,${row * 420})`}>
        <rect x={60} y={560} width={960} height={24} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={80} y={584} width={920} height={180} fill="#4a3428" />
        {/* mesin jahit 1 */}
        <g transform="translate(240,560)">
          <rect x={-70} y={-90} width={140} height={90} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <rect x={50} y={-90} width={20} height={90} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <line x1={60} y1={0} x2={60} y2={30} stroke={C.ink} strokeWidth={4} />
        </g>
        {/* mesin jahit 2 */}
        <g transform="translate(560,560)">
          <rect x={-70} y={-90} width={140} height={90} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <rect x={50} y={-90} width={20} height={90} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <line x1={60} y1={0} x2={60} y2={30} stroke={C.ink} strokeWidth={4} />
        </g>
        {/* mesin jahit 3 */}
        <g transform="translate(860,560)">
          <rect x={-70} y={-90} width={140} height={90} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <rect x={50} y={-90} width={20} height={90} fill="#3a3a3f" stroke={C.ink} strokeWidth={4} />
          <line x1={60} y1={0} x2={60} y2={30} stroke={C.ink} strokeWidth={4} />
        </g>
        {/* segel DISITA di meja */}
        <g transform="translate(540,520)">
          <rect x={-90} y={-24} width={180} height={48} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-6 -0 0)" />
          <text x={0} y={8} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle" transform="rotate(-6 0 0)">DISITA</text>
        </g>
      </g>
    ))}
    {/* tumpukan kardus sepatu di lantai */}
    <rect x={80} y={1290} width={120} height={110} fill="#b98a4a" stroke={C.ink} strokeWidth={4} />
    <rect x={210} y={1310} width={90} height={90} fill="#c89a5a" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Surat dari pengadilan (di tangan S01, di meja S06). Titik (0,0) = tengah surat. */
const CourtLetter: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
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
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">PENGADILAN NIAGA</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">PUTUSAN PAILIT</text>
      <line x1={-150} y1={-100} x2={150} y2={-100} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={-40} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PT SEPATU TANGERANG</text>
      <text x={0} y={0} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">DINYATAKAN PAILIT</text>
      <rect x={-140} y={50} width={280} height={70} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 85)" />
      <text x={0} y={96} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle" transform="rotate(-4 0 85)">PAILIT</text>
      <text x={0} y={170} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">SELURUH ASET DISITA</text>
    </g>
  );
};

/** Slip gaji Fajar: gaji Rp4.800.000, tunggakan 2 bulan Rp9.600.000. */
const PaySlip: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <line x1={-18} y1={-24} x2={18} y2={-24} stroke={C.ink} strokeWidth={3} />
        <line x1={-18} y1={-10} x2={18} y2={-10} stroke={C.ink} strokeWidth={3} />
        <line x1={-18} y1={8} x2={18} y2={8} stroke="#c0241c" strokeWidth={4} />
        <line x1={-18} y1={22} x2={18} y2={22} stroke="#c0241c" strokeWidth={4} />
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
      <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">FAJAR — OPERATOR</text>
      <text x={0} y={-90} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">GAJI Rp4.800.000</text>
      <line x1={-150} y1={-60} x2={150} y2={-60} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={-10} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">TUNGGAKAN 2 BULAN</text>
      <text x={0} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#c0241c" textAnchor="middle">Rp9.600.000</text>
      <text x={0} y={88} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">BELUM DIBAYAR</text>
      <line x1={-150} y1={120} x2={150} y2={120} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={170} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">5 TAHUN KERJA</text>
    </g>
  );
};

/** Surat tagihan untuk kurator (di tangan S06/S08a). Titik (0,0) = tengah surat. */
const ClaimLetter: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
        <line x1={-18} y1={-24} x2={18} y2={-24} stroke={C.ink} strokeWidth={3} />
        <line x1={-18} y1={-10} x2={18} y2={-10} stroke={C.ink} strokeWidth={3} />
        <line x1={-18} y1={8} x2={18} y2={8} stroke="#c0241c" strokeWidth={4} />
      </g>
    );
  }
  return (
    <g>
      <rect x={-180} y={-240} width={360} height={480} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
      <rect x={-180} y={-240} width={360} height={62} rx={10} fill="#1d1d1f" />
      <rect x={-180} y={-198} width={360} height={20} fill="#1d1d1f" />
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">SURAT TAGIHAN</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">KEPADA KURATOR</text>
      <line x1={-150} y1={-100} x2={150} y2={-100} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={-40} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">GAJI 2 BULAN</text>
      <text x={0} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">Rp9.600.000</text>
      <text x={0} y={60} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PESANGON + UPMK</text>
      <text x={0} y={100} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">Rp38.400.000</text>
      <line x1={-150} y1={140} x2={150} y2={140} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={180} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TOTAL ± Rp48.000.000</text>
    </g>
  );
};

/** Dompet tipis (di meja S01, di tangan S05). Titik (0,0) = tengah dompet. */
const Wallet: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-30} y={-20} width={60} height={40} rx={6} fill="#6b3a2a" stroke={C.ink} strokeWidth={4} />
        <rect x={-30} y={-6} width={60} height={8} fill="#4a2a1e" />
      </g>
    );
  }
  return (
    <g>
      <rect x={-80} y={-50} width={160} height={100} rx={12} fill="#6b3a2a" stroke={C.ink} strokeWidth={5} />
      <rect x={-80} y={-14} width={160} height={18} fill="#4a2a1e" />
      <rect x={-58} y={-78} width={44} height={40} rx={4} fill="#3f7a4a" stroke={C.ink} strokeWidth={3} transform="rotate(-8 -36 -58)" />
      <circle cx={58} cy={28} r={12} fill="#e2a748" stroke={C.ink} strokeWidth={3} />
    </g>
  );
};

/** Map cokelat berlabel PASAL 151 (di meja S06, di tangan S08a). */
const PasalFolder: React.FC<{ big?: boolean }> = ({ big = false }) => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={6} />
    <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#6b4423" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">PASAL</text>
    <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">151</text>
    <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
  </g>
);

/** Kartu nama di meja: "FAJAR — OPERATOR PRODUKSI" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "FAJAR", role = "OPERATOR PRODUKSI" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–214): gerbang pabrik pagi. Fajar menatap surat pengadilan; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–40f): Fajar di gerbang, surat di tangan. Beat 2 (40–100f): stempel PAILIT muncul. Beat 3 (100–214f): big text.
  const showLetter = frame >= 40;
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#f7f1e3">
        <MorningSky />
        {/* gerbang pabrik + papan nama + spanduk DITUTUP */}
        <rect x={0} y={900} width={1080} height={500} fill="#5c564a" />
        <rect x={120} y={760} width={840} height={180} fill="#23282e" stroke={C.ink} strokeWidth={6} />
        <text x={540} y={850} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill="#fdf8ea" textAnchor="middle">PABRIK SEPATU</text>
        <text x={540} y={900} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#c9c4b4" textAnchor="middle">TANGERANG</text>
        <g transform="translate(540,720)">
          <rect x={-220} y={-30} width={440} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} transform="rotate(-2 0 0)" />
          <text x={0} y={12} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle" transform="rotate(-2 0 0)">DITUTUP — DISITA</text>
        </g>
        {/* surat pengadilan besar di kanan bawah (papan gerbang tetap terlihat) */}
        <g transform="translate(720,1180) scale(0.8)">
          <CourtLetter />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={320} floor={FLOOR} scale={0.95} look={FAJAR} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.06 }} mood={frame < 100 ? "worried" : "shocked"} lookAt={0.5} holdF={showLetter ? <CourtLetter mini /> : undefined} />
      </Canvas>
      {/* bubble angka PAILIT (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 34, color: "#c0241c", lineHeight: 1.25 }}>
          Pabrik dinyatakan pailit
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>semua mesin disita • 5 tahun kerja</div>
      </div>
      <KineticText words={["PABRIK", "PAILIT"]} at={100} stagger={3} top={520} fontSize={80} accent={["PABRIK", "PAILIT"]} />
    </Camera>
  );
};

/** Shot 2 (214–447): tracking shot jalan pagi Tangerang. Fajar menyeberang penuh kiri -> kanan, parallax 2 lapis, gerbang pabrik di kanan. */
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
        {/* gerbang pabrik sepatu */}
        <g>
          <rect x={760} y={1080} width={260} height={320} fill="#23282e" stroke={C.ink} strokeWidth={5} />
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">PABRIK</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">SEPATU</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={FAJAR} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} />
      </Canvas>
      <KineticText words={["OPERATOR,", "5 TAHUN"]} at={60} stagger={3} top={680} fontSize={64} accent={["OPERATOR,", "5 TAHUN"]} />
    </Camera>
  );
};

/** Shot 3 (447–571): ruang produksi sepi. Fajar menatap mesin yang disegel; slip gaji di tangan. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  // Beat tenang (0–60f): hopeful — "calm" bukan Mood valid di kit.
  const m = frame < 60 ? "hopeful" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <FactoryBg />
        {/* meja + slip gaji di atasnya */}
        <rect x={300} y={1180} width={420} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={320} y={1206} width={380} height={194} fill="#4a3428" />
        <g transform="translate(620,1150) scale(0.7)">
          <PaySlip />
        </g>
        <g transform="translate(480,1280)">
          <NameCard name="FAJAR" role="OPERATOR PRODUKSI" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={340}
          floor={FLOOR}
          scale={0.95}
          look={FAJAR}
          pose={{ ...STAND, armF: [0.9, 0.4], armB: [0.3, 0.5], lean: 0.08, headTilt: frame >= 60 ? 0.12 : 0 }}
          mood={m}
          lookAt={0.8}
          holdF={frame >= 60 ? <PaySlip mini /> : undefined}
        />
        <Stick x={820} floor={FLOOR} scale={0.95} look={SARI} pose={{ ...STAND, armF: [0.2, 0.1], armB: [0.2, 0.1], lean: -0.03, headTilt: -0.08 }} mood="worried" lookAt={-0.8} />
      </Canvas>
      <KineticText words={["GAJI", "2 BULAN", "BELUM DIBAYAR"]} at={60} stagger={3} top={420} fontSize={64} accent={["GAJI", "2 BULAN", "BELUM DIBAYAR"]} />
    </Camera>
  );
};

/** Shot 4 (571–834): close-up rumah malam. Fajar menghitung di slip gaji — hampir lima puluh juta. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–60f): slip gaji besar. Beat 2 (60f+): bubble hitungan muncul.
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 120 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#f7f1e3">
        <HomeInteriorBg night />
        {/* slip gaji di meja + dompet tipis */}
        <g transform="translate(430,1120)">
          <PaySlip />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={FAJAR} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} holdF={<PaySlip mini />} />
      </Canvas>
      {/* bubble hitungan (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Rp9,6 jt + Rp28,8 jt + Rp9,6 jt
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>gaji 2 bulan + pesangon + UPMK</div>
      </div>
      <KineticText words={["HAMPIR", "50 JUTA"]} at={40} stagger={3} top={520} fontSize={88} accent={["50 JUTA"]} />
    </Camera>
  );
};

/** Shot 5 (834–1104): Sari di ruang produksi sepi menunjukkan dompet tipis — "Sari juga sama". */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 85 ? "resigned" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <FactoryBg />
        <g transform="translate(480,1280)">
          <NameCard name="SARI" role="REKAN OPERATOR" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={FAJAR} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.15} look={SARI} pose={{ ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.06 }} mood={mood} lookAt={-0.6} holdF={frame >= 40 ? <Wallet mini /> : undefined} />
      </Canvas>
      <KineticText words={["SARI", "JUGA", "SAMA"]} at={30} stagger={3} top={420} fontSize={88} accent={["SAMA"]} />
    </Camera>
  );
};

/** Shot 6 (1104–1263): meja malam. Fajar mengangkat surat tagihan untuk kurator; big text kinetik. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  // Beat 1 (0–50f): jalan masuk ke meja. Beat 2 (50–159f): angkat surat tagihan + big text.
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.0, 0.25], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <HomeInteriorBg night />
        {/* meja + lampu meja + surat tagihan */}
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
          look={FAJAR}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <ClaimLetter mini /> : undefined}
        />
      </Canvas>
      <KineticText words={["UPAH", "DIDAHULUKAN"]} at={50} stagger={3} top={420} fontSize={88} accent={["DIDAHULUKAN"]} />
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

/** Shot 7 (1263–1399): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  // Fajar menunjuk item 1-2 (0–50f), lalu 3-4 (50–100f), item 5 tercentang (100f+).
  const pointY = frame < 50 ? 0 : frame < 100 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      {/* Fajar kiri menunjuk kartu */}
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={FAJAR}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PASAL 151</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>UU 27/2026 · UPAH DIDAHULUKAN</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Upah yang belum dibayar didahulukan sebelum SEMUA kreditur
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(UU 27/2026 Pasal 151 ayat 2)</div>
        </LawItem>
        <LawItem at={25}>
          PHK karena pailit: pesangon 1× + UPMK 1× + UPH
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 240)</div>
        </LawItem>
        <LawItem at={50}>
          Masa kerja 5 tahun = pesangon 6 bulan + UPMK 2 bulan upah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 232)</div>
        </LawItem>
        <LawItem at={75}>
          Tagihan wajib didaftarkan ke kurator
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(UU 37/2004 Pasal 115)</div>
        </LawItem>
        <LawItem at={100}>
          Gaji 2 bln Rp9,6 jt + pesangon Rp28,8 jt + UPMK Rp9,6 jt ≈ Rp49 jt
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Fajar jalan kembali ke pabrik membawa surat tagihan + map pasal. */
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
          look={FAJAR}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><PasalFolder /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–198): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Pailit bukan berarti hak hilang — itu hakmu.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah ngalamin perusahaan bangkrut atau gaji nunggak berbulan-bulan? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1399–1707): kembali ke pabrik -> end card. */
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

export const EP25: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 214, words: timedCaptions([["Fajar", 0, 700], ["menatap", 700, 1380], ["surat", 1380, 1820], ["dari", 1820, 2160], ["pengadilan:", 2160, 2700], ["pabrik", 3120, 3500], ["tempatnya", 3500, 4100], ["bekerja", 4100, 4620], ["lima", 4620, 5020], ["tahun", 5020, 5320], ["dinyatakan", 5320, 6200], ["pailit,", 6200, 6660], ["dan", 6660, 7220], ["semua", 7220, 7600], ["mesin", 7600, 8040], ["disita.", 8040, 8540]], 0), yellow: ["PAILIT", "DISITA"] },
    { start: 214, end: 447, words: timedCaptions([["Fajar,", 8900, 9580], ["tiga", 9580, 10100], ["puluh", 10100, 10400], ["satu", 10400, 10600], ["tahun,", 10600, 10940], ["operator", 11420, 11820], ["produksi", 11820, 12320], ["di", 12320, 12500], ["pabrik", 12500, 12760], ["sepatu", 12760, 13140], ["Tangerang.", 13140, 13640], ["Gaji", 14000, 14340], ["empat", 14340, 14656], ["juta", 14656, 14972], ["delapan", 14972, 15288], ["ratus", 15288, 15604], ["ribu", 15604, 15920], ["rupiah", 15920, 16240], ["sebulan,", 16240, 16740], ["sudah", 17020, 17280], ["lima", 17280, 17520], ["tahun", 17520, 17720], ["di", 17720, 17960], ["sana.", 17960, 18160]], 8900), yellow: ["LIMA", "TAHUN"] },
    { start: 447, end: 571, words: timedCaptions([["Dua", 18640, 18900], ["bulan", 18900, 19380], ["gajinya", 19380, 20000], ["belum", 20000, 20300], ["dibayar", 20300, 20920], ["sembilan", 21260, 21684], ["juta", 21684, 22108], ["enam", 22108, 22532], ["ratus", 22532, 22956], ["ribu", 22956, 23380], ["rupiah.", 23380, 23800]], 18640), yellow: ["DUA", "BULAN"] },
    { start: 571, end: 834, words: timedCaptions([["Ditambah", 23800, 24660], ["pesangon", 24660, 25240], ["dua", 25240, 25657], ["puluh", 25657, 26074], ["delapan", 26074, 26491], ["juta", 26491, 26909], ["delapan", 26909, 27326], ["ratus", 27326, 27743], ["ribu", 27743, 28160], ["dan", 28240, 28260], ["uang", 28260, 28600], ["penghargaan", 28600, 29220], ["masa", 29220, 29420], ["kerja", 29420, 29880], ["sembilan", 29880, 30304], ["juta", 30304, 30728], ["enam", 30728, 31152], ["ratus", 31152, 31576], ["ribu", 31576, 32000], ["rupiah,", 32000, 32240], ["total", 32240, 32520], ["hampir", 32520, 33200], ["lima", 33200, 33390], ["puluh", 33390, 33580], ["juta", 33580, 34100], ["rupiah.", 34100, 34520]], 23800), yellow: ["LIMA", "PULUH"] },
    { start: 834, end: 1104, words: timedCaptions([["Di", 34760, 34960], ["ruang", 34960, 35280], ["produksi", 35280, 35800], ["yang", 35800, 36040], ["sudah", 36040, 36320], ["sepi,", 36320, 36880], ["Sari", 37420, 37700], ["cuma", 37700, 38060], ["menggeleng.", 38060, 38800], ["Dua", 38800, 39067], ["puluh", 39067, 39333], ["tujuh", 39333, 39600], ["tahun,", 39600, 40340], ["gajinya", 40840, 41280], ["juga", 41280, 41580], ["belum", 41580, 41760], ["dibayar", 41760, 42300], ["dua", 42300, 42500], ["bulan,", 42500, 42960], ["dan", 43480, 43760], ["tabungannya", 43760, 44440], ["tinggal", 44440, 44960], ["untuk", 44960, 45140], ["seminggu.", 45140, 45740]], 34760), yellow: ["SARI", "SEMINGGU"] },
    { start: 1104, end: 1263, words: timedCaptions([["Undang-Undang", 46020, 46860], ["Nomor", 46860, 47280], ["dua", 47280, 47460], ["puluh", 47460, 47640], ["tujuh", 47640, 47820], ["Tahun", 47820, 48620], ["dua", 48620, 48872], ["ribu", 48872, 49124], ["dua", 49124, 49376], ["puluh", 49376, 49628], ["enam,", 49628, 49880], ["Pasal", 49880, 50660], ["seratus", 50660, 50970], ["lima", 50970, 51280], ["puluh", 51280, 51590], ["satu", 51590, 51900], ["ayat", 51900, 52360], ["dua.", 52360, 52620]], 46020), yellow: ["NOMOR", "PASAL"] },
    { start: 1263, end: 1399, words: timedCaptions([["Upah", 52620, 53320], ["pekerja", 53320, 53800], ["yang", 53800, 54020], ["belum", 54020, 54260], ["dibayar", 54260, 54900], ["didahulukan", 54900, 55760], ["pembayarannya", 55760, 56480], ["sebelum", 56480, 57060], ["semua", 57060, 57380], ["kreditor.", 57380, 57980]], 52620), yellow: ["UPAH", "KREDITUR"] },
    { start: 1399, end: 1707, words: timedCaptions([["Fajar", 58300, 58860], ["kembali", 58860, 59340], ["keesokan", 59340, 59920], ["harinya", 59920, 60380], ["dengan", 60380, 60840], ["slip", 60840, 61200], ["gaji,", 61200, 61700], ["surat", 62080, 62380], ["perjanjian", 62380, 62900], ["kerja,", 62900, 63560], ["dan", 63580, 63740], ["surat", 63740, 64160], ["tagihan", 64160, 64660], ["untuk", 64660, 65000], ["kurator.", 65000, 65460], ["Pailit", 65820, 66140], ["bukan", 66140, 66560], ["berarti", 66560, 67020], ["hak", 67020, 67180], ["hilang", 67180, 67620], ["itu", 67880, 68100], ["haknya", 68100, 68600], ["Karena", 68600, 69080], ["setiap", 69080, 69620], ["pekerja", 69620, 70020], ["punya", 70020, 70380], ["cerita.", 70380, 70800]], 58300), yellow: ["KURATOR", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep25.mp3")} />
      <Sequence durationInFrames={214}>
        <Shot01 dur={214} />
      </Sequence>
      <Sequence from={214} durationInFrames={233}>
        <Shot02 dur={233} />
      </Sequence>
      <Sequence from={447} durationInFrames={124}>
        <Shot03 dur={124} />
      </Sequence>
      <Sequence from={571} durationInFrames={263}>
        <Shot04 dur={263} />
      </Sequence>
      <Sequence from={834} durationInFrames={270}>
        <Shot05 dur={270} />
      </Sequence>
      <Sequence from={1104} durationInFrames={159}>
        <Shot06 dur={159} />
      </Sequence>
      <Sequence from={1263} durationInFrames={136}>
        <Shot07 />
      </Sequence>
      <Sequence from={1399}>
        <Shot08 dur={308} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
