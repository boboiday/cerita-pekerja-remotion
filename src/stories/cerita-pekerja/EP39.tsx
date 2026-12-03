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
 * EP39 — "Dilarang Menyusui di Jam Kerja" (24 fps, 1080x1920, 69,989 detik).
 * Format >60 detik (naskah 143 kata narasi / 145 token incl. 2 em dash;
 * pace 0,489 dtk/kata). Lestari, 29 th, operator pabrik elektronik di
 * Cikarang, 4 tahun kerja, gaji Rp4.100.000/bulan, anak 5 bulan masih
 * menyusui. Dilarang pompa ASI di jam kerja, tidak ada ruang laktasi —
 * disuruh memompa di toilet, lalu ditegur karena dianggap buang-buang
 * waktu kerja. Tiga bulan begitu, ASI seret, bayi minum formula. Saksi
 * Nia, rekan satu mesin. Atasan Pak Hartono, supervisor.
 * Hukum: UU 27/2026 Pasal 122 — pekerja perempuan yang masih menyusui
 * harus diberi kesempatan dan fasilitas yang layak untuk laktasi selama
 * waktu kerja (VERBATIM, cek ulang JDIH 3 Des 2026 ~20:47 WIB terhadap
 * teks lengkap UU 27/2026 — SALINAN LN 2026 (179), TLN 7222, halaman
 * JDIH BPK peraturan.bpk.go.id/Details/359755; rumusan sama persis
 * dengan referensi_hukum.txt); Pasal 114 ayat (1) huruf b — pemberi
 * kerja wajib menyediakan ruang dan fasilitas laktasi serta kesempatan
 * menyusui selama waktu kerja (VERBATIM, cek yang sama); Pasal 114
 * ayat (2) huruf b — dilarang mengurangi hak pekerja perempuan karena
 * kegiatan menyusui (VERBATIM, cek yang sama). Pasal 230 ayat (1)
 * huruf e (PHK karena menyusui = batal) dikutip di kartu hukum saja.
 * UU 27/2026 berlaku 28 Okt 2026 (mencabut UU 13/2003). JUJUR SOAL
 * HUKUM: UU tidak menetapkan durasi/jumlah waktu pompa — "setiap tiga
 * jam" di narasi adalah kebiasaan Lestari, bukan bunyi pasal; episode
 * tidak mengklaim sanksi/denda dan tidak mengklaim waktu pompa wajib
 * dibayar sebagai upah.
 * VO: 69,989 dtk (public/voice_over_ep39.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.107. Kuota hari ini 9/10.
 * Word timings dari words39.json (faster-whisper small, 148 kata) —
 * teks caption DIKOREKSI dari hasil Whisper (bukan verbatim): "Pompah"
 * -> "Pompa", "asi" -> "ASI", "di"+"larang," -> "dilarang?", "5" ->
 * "lima", "3" -> "tiga", "memompah" -> "memompa" (2x), "buang"+"-buang"
 * -> "buang-buang", "asinya" -> "ASI-nya", "lestari" -> "Lestari",
 * "sembunyi"+"-sembunyi" -> "sembunyi-sembunyi", "kudang." ->
 * "gudang.", "Undang"+"-Undang" -> "Undang-Undang", "di"+"larang" ->
 * "dilarang", "fotogudang" -> "foto"+"gudang" (timing dibelah),
 * "jatwal" -> "jadwal", "Undang"+"-Undang." -> "undang-undang.";
 * digit dipertahankan (EP38 pattern): "27", "2026,", "122,", "114,".
 * 8 shot, batas frame dari word timing aktual: 0/111/308/438/647/
 * 798/932/1506/1680.
 * GERAKAN (perintah Avenir 3 Des 18:38 WIB — "pake semua skill motion
 * yg lo punya", pola EP38): motion-design (3 lapis gerak per shot,
 * easing directional, stagger, 1/3 rule) + stickman-motion (12 prinsip
 * Disney: idle napas, anticipation, follow-through, staging, arcs) +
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
 * (lerpPose + ease-out, 12 frame); S07 Lestari menunjuk kartu mengikuti
 * narasi (pointY 0/1/2).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan): Lestari (bun + name tag LESTARI), Pak Hartono
 * (kacamata), Nia (bun + name tag NIA). Gaya produksi EP31–EP38
 * (kit Stick). Render: GitHub Actions.
 * Set: lantai produksi pabrik elektronik Cikarang (mesin + konveyor +
 * rak komponen) + koridor (pintu toilet) + gudang (rak + botol formula)
 * + gerbang pabrik.
 */

export const EP39_TOTAL = 1680; // 69,989 s @ 24 fps

/** Lestari: operator pabrik elektronik — kemeja kerja teal + sanggul +
 * name tag "LESTARI". */
const LESTARI: Look = { body: "#3d7a6e", bun: true, hair: "#1d1d1f", pants: "#1d1d1f", nameTag: "LESTARI" };

/** Pak Hartono: supervisor, sosok otoritas — kemeja cokelat + kacamata,
 * tanpa name tag. */
const HARTONO: Look = { body: "#7a4a2b", glasses: true, pants: "#1d1d1f" };

/** Nia: rekan satu mesin Lestari — kemeja kerja hijau + sanggul +
 * name tag "NIA". */
const NIA: Look = { body: "#3f6b4f", bun: true, hair: "#1d1d1f", pants: "#1d1d1f", nameTag: "NIA" };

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

/** Pompa ASI (S01 hold + S06 latar). Titik (0,0) = tengah botol. */
const BreastPump: React.FC = () => (
  <g>
    {/* botol */}
    <rect x={-34} y={-10} width={68} height={110} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={-34} y={30} width={68} height={34} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={54} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill="#fdf8ea" textAnchor="middle">ASI</text>
    {/* corong */}
    <path d="M-34,-10 L-58,-78 L58,-78 L34,-10" fill="#e8dcc0" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    {/* gagang pompa */}
    <rect x={-8} y={-130} width={16} height={56} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <circle cx={0} cy={-140} r={14} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    {/* garis isi */}
    <line x1={-20} y1={76} x2={20} y2={76} stroke="#3d7a6e" strokeWidth={4} />
  </g>
);

/** Foto bayi kecil dalam bingkai (S02 di meja). Titik (0,0) = tengah. */
const BabyPhoto: React.FC = () => (
  <g>
    <rect x={-52} y={-66} width={104} height={132} rx={6} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-42} y={-56} width={84} height={112} fill="#f7e8b0" />
    <circle cx={0} cy={-14} r={26} fill="#f2c9a0" stroke={C.ink} strokeWidth={4} />
    <circle cx={-9} cy={-18} r={3.5} fill={C.ink} />
    <circle cx={9} cy={-18} r={3.5} fill={C.ink} />
    <path d="M-10,0 Q0,10 10,0" fill="none" stroke={C.ink} strokeWidth={3.5} strokeLinecap="round" />
    <path d="M-30,-6 Q0,22 30,-6 L30,44 L-30,44 Z" fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Jam dinding (S03). Titik (0,0) = tengah jam. */
const WallClock: React.FC = () => (
  <g>
    <circle cx={0} cy={0} r={52} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={0} y1={0} x2={0} y2={-34} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={0} x2={26} y2={12} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <circle cx={0} cy={0} r={6} fill="#c0241c" />
  </g>
);

/** Botol susu formula di rak (S05). Titik (0,0) = tengah botol. */
const FormulaBottle: React.FC = () => (
  <g>
    <rect x={-30} y={-70} width={60} height={140} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={-30} y={-14} width={60} height={44} fill="#5b7a9e" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">FORMULA</text>
    <rect x={-14} y={-96} width={28} height={26} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Mesin perakitan elektronik (siluet, latar). Titik (0,0) = tengah. */
const AssemblyMachine: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <g transform={flip ? "scale(-1,1)" : undefined}>
    <rect x={-130} y={30} width={260} height={18} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-120} y={48} width={18} height={60} fill="#4a3428" />
    <rect x={102} y={48} width={18} height={60} fill="#4a3428" />
    <rect x={-110} y={-70} width={220} height={100} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
    <rect x={-90} y={-50} width={60} height={40} rx={4} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    <rect x={-10} y={-50} width={60} height={40} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={70} y={-50} width={40} height={40} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <circle cx={-70} cy={-90} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <circle cx={70} cy={-90} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    {/* papan sirkuit di konveyor */}
    <rect x={-40} y={-6} width={80} height={36} rx={4} fill="#2f6b4f" stroke={C.ink} strokeWidth={4} />
    <line x1={-30} y1={6} x2={30} y2={6} stroke="#e2a748" strokeWidth={3} />
    <line x1={-30} y1={18} x2={10} y2={18} stroke="#e2a748" strokeWidth={3} />
  </g>
);

/** Rak komponen elektronik (latar). Titik (0,0) = kiri atas rak. */
const ComponentShelf: React.FC = () => (
  <g>
    <rect x={0} y={0} width={260} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    {[60, 200, 340, 480].map((y) => (
      <rect key={y} x={20} y={y} width={220} height={10} fill="#4a3428" />
    ))}
    <rect x={50} y={-40} width={70} height={40} rx={4} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    <rect x={140} y={-40} width={70} height={40} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={50} y={100} width={70} height={40} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={140} y={100} width={70} height={40} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <circle cx={85} cy={240} r={30} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <circle cx={175} cy={240} r={30} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    <rect x={50} y={380} width={160} height={40} rx={4} fill="#5b7a9e" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Lantai produksi pabrik elektronik Cikarang, pagi (digambar inline):
 * dinding krem + papan nama merah + jendela + mesin perakitan + rak.
 * Dinding sampai y=1400. */
const ElectronicsBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* papan nama pabrik */}
    <rect x={460} y={200} width={500} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={710} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="white" textAnchor="middle">PABRIK ELEKTRONIK</text>
    <text x={710} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— CIKARANG —</text>
    {/* rak komponen kiri */}
    <g transform="translate(90,640)">
      <ComponentShelf />
    </g>
    {/* rak komponen kanan */}
    <g transform="translate(730,640)">
      <ComponentShelf />
    </g>
    {/* mesin perakitan di latar */}
    <g transform="translate(220,1230) scale(0.85)">
      <AssemblyMachine />
    </g>
    <g transform="translate(880,1230) scale(0.85)">
      <AssemblyMachine flip />
    </g>
    {/* kotak komponen di lantai */}
    <rect x={500} y={1300} width={60} height={60} rx={4} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    <rect x={570} y={1300} width={60} height={60} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={535} y={1250} width={60} height={60} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Koridor pabrik (S04, digambar inline): dinding krem gelap + pintu
 * toilet + papan petunjuk. Dinding sampai y=1400. */
const CorridorBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu toilet di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <rect x={800} y={210} width={240} height={64} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <text x={920} y={254} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">TOILET</text>
    {/* papan nama koridor */}
    <rect x={120} y={240} width={460} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={350} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#fdf8ea" textAnchor="middle">KORIDOR</text>
    <text x={350} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">PABRIK ELEKTRONIK CIKARANG</text>
    {/* jam dinding */}
    <g transform="translate(660,420)">
      <WallClock />
    </g>
    {/* papan larangan di dinding */}
    <rect x={120} y={480} width={300} height={140} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <text x={270} y={536} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">DILARANG</text>
    <text x={270} y={576} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink} textAnchor="middle">MEMOMPA DI SINI</text>
  </g>
);

/** Gudang pabrik (S01 + S05, digambar inline): dinding gelap + rak
 * besar + kotak-kotak + lampu gantung. Dinding sampai y=1400. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#2f2a26" />
    {/* lampu gantung */}
    <line x1={540} y1={0} x2={540} y2={120} stroke={C.ink} strokeWidth={6} />
    <circle cx={540} cy={160} r={60} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={160} r={34} fill="#f7e8b0" />
    {/* rak besar kiri */}
    <rect x={80} y={420} width={300} height={700} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    {[520, 660, 800, 940].map((y) => (
      <rect key={y} x={100} y={y} width={260} height={10} fill="#4a3428" />
    ))}
    <rect x={120} y={440} width={100} height={70} rx={4} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    <rect x={240} y={440} width={100} height={70} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={120} y={580} width={100} height={70} rx={4} fill="#5b7a9e" stroke={C.ink} strokeWidth={4} />
    <rect x={240} y={580} width={220} height={70} rx={4} fill="#8a5a34" stroke={C.ink} strokeWidth={4} />
    {/* rak besar kanan */}
    <rect x={700} y={420} width={300} height={700} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    {[520, 660, 800, 940].map((y) => (
      <rect key={y} x={720} y={y} width={260} height={10} fill="#4a3428" />
    ))}
    <rect x={740} y={440} width={100} height={70} rx={4} fill="#3d7a6e" stroke={C.ink} strokeWidth={4} />
    <rect x={860} y={440} width={100} height={70} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    {/* botol formula di rak kanan */}
    <g transform="translate(790,600)">
      <FormulaBottle />
    </g>
    <rect x={740} y={720} width={220} height={70} rx={4} fill="#2f6b7a" stroke={C.ink} strokeWidth={4} />
    {/* kotak di lantai */}
    <rect x={460} y={1240} width={160} height={160} rx={6} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <line x1={460} y1={1320} x2={620} y2={1320} stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Kartu nama di meja: "LESTARI — OPERATOR ELEKTRONIK". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "LESTARI", role = "OPERATOR ELEKTRONIK" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–111): gudang pabrik elektronik Cikarang. Lestari
 * (worried) memegang pompa ASI; big text. Gate 3 detik: push-in jalan
 * dari frame 0 + bubble pop frame 48 + KineticText frame 48. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 48 ? 0 : spring({ frame: frame - 48, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#2f2a26">
        <BgDrift>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#241f1c" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120d0a" />
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={LESTARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="worried" lookAt={0.8} holdF={<g transform="translate(30,10) scale(0.62)"><BreastPump /></g>} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Pompa ASI di jam kerja dilarang?
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Gudang pabrik, pagi</div>
      </div>
      <KineticText words={["POMPA ASI =", "DILARANG?"]} at={48} stagger={3} top={520} fontSize={64} accent={["POMPA ASI =", "DILARANG?"]} />
    </Camera>
  );
};

/** Shot 2 (111–308): lantai produksi. Lestari (determined) di meja
 * kerja, foto bayi kecil di samping; BEAT di frame 134: Lestari
 * melirik foto bayi (lerpPose ease-out 12 frame — anticipation ->
 * tegak). Kamera tracking-right mengikuti arah pandang. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beatT = interpolate(frame, [134, 146], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const poseLestari: Pose = lerpPose(
    { ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.16 },
    { ...STAND, armF: [0.4, 0.5], armB: [0.2, 0.4], lean: 0.02, headTilt: 0.02 },
    beatT
  );
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={24}>
          <ElectronicsBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        {/* meja kerja + foto bayi */}
        <rect x={140} y={1180} width={560} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={160} y={1206} width={520} height={194} fill="#4a3428" />
        <g transform="translate(620,1130) scale(0.8)">
          <BabyPhoto />
        </g>
        <Idle x={330}>
          <Stick x={330} floor={FLOOR} scale={0.95} look={LESTARI} pose={poseLestari} mood="determined" lookAt={0.9} />
        </Idle>
        <Idle x={800} phase={24}>
          <Stick x={800} floor={FLOOR} scale={0.9} look={NIA} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="worried" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["ANAK 5 BULAN", "MASIH MENYUSUI"]} at={70} stagger={3} top={420} fontSize={56} accent={["ANAK 5 BULAN", "MASIH MENYUSUI"]} />
    </Camera>
  );
};

/** Shot 3 (308–438): meja kerja. Lestari (worried) melirik jam
 * dinding; big text. Jam berdetak halus (jarum ikut frame). */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const handAngle = frame * 0.6;
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={12}>
          <ElectronicsBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        {/* jam dinding besar di atas */}
        <g transform={`translate(540,330) rotate(${handAngle.toFixed(2)})`}>
          <WallClock />
        </g>
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={LESTARI} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.9} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["TIAP 3 JAM", "HARUS MEMERAH"]} at={60} stagger={3} top={420} fontSize={56} accent={["TIAP 3 JAM", "HARUS MEMERAH"]} />
    </Camera>
  );
};

/** Shot 4 (438–647): koridor pabrik. Pak Hartono (stern) menunjuk ke
 * arah pintu toilet, Lestari menunduk; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <BgDrift phase={12}>
          <CorridorBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b3a893" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.8} look={LESTARI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={HARTONO} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["POMPA DI TOILET", "ATAU DIMARAHI"]} at={70} stagger={3} top={420} fontSize={56} accent={["POMPA DI TOILET", "ATAU DIMARAHI"]} />
    </Camera>
  );
};

/** Shot 5 (647–798): gudang. Lestari (sad) menatap botol formula di
 * rak; botol berkilau halus (opacity berdenyut); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const glow = 0.55 + Math.sin((frame / 36) * Math.PI * 2) * 0.25;
  return (
    <Camera dur={dur} move="tracking-left" amount={120} origin="50% 50%">
      <Canvas bg="#2f2a26">
        <BgDrift>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#241f1c" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120d0a" />
        {/* botol formula disorot */}
        <circle cx={790} cy={600} r={110} fill="#e2a748" opacity={glow * 0.35} />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={LESTARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.12, headTilt: 0.18 }} mood="sad" lookAt={1} />
        </Idle>
      </Canvas>
      <KineticText words={["ASI SERET", "BAYI MINUM FORMULA"]} at={60} stagger={3} top={420} fontSize={56} accent={["ASI SERET", "BAYI MINUM FORMULA"]} />
    </Camera>
  );
};

/** Shot 6 (798–932): lantai produksi. Nia (worried) menunjuk gudang;
 * Lestari memompa sembunyi-sembunyi di latar dekat mesin; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={24}>
          <ElectronicsBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={NIA} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <Idle x={780} phase={12}>
          <Stick x={780} floor={FLOOR} scale={0.85} look={LESTARI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.15 }} mood="worried" lookAt={0.8} holdF={<g transform="translate(30,10) scale(0.5)"><BreastPump /></g>} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard name="NIA" role="OPERATOR ELEKTRONIK" />
        </g>
      </Canvas>
      <KineticText words={["NIA MELIHAT", "SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["NIA MELIHAT", "SENDIRI"]} />
    </Camera>
  );
};

/** Item kartu hukum: centang muncul progresif mengikuti narasi
 * (spring ease-out-back; stagger 26 frame ~1,08 dtk antar item). */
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

/** Shot 7 (932–1506): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi final EP34–EP38 (left 400, top 60, width 620,
 * font 28); reveal 0/26/52/78/104. Shot panjang (574 frame): Lestari
 * menunjuk kartu mengikuti narasi (pointY 0 -> 1 di frame 200, -> 2
 * di frame 374, saat "Dan Pasal 114" dibacakan). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 374 ? 1 : 2;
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
            look={LESTARI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 122 + 114</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>LAKTASI SELAMA WAKTU KERJA</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Kesempatan + fasilitas layak
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 122 • laktasi selama waktu kerja)</div>
        </LawItem>
        <LawItem at={26}>
          Ruang laktasi wajib ada
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 1 huruf b • sediakan ruang + fasilitas laktasi)</div>
        </LawItem>
        <LawItem at={52}>
          Dilarang kurangi hak
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 114 ayat 2 huruf b • karena menyusui)</div>
        </LawItem>
        <LawItem at={78}>
          PHK karena menyusui = batal
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 230 ayat 1 huruf e • hamil/melahirkan/menyusui)</div>
        </LawItem>
        <LawItem at={104}>
          Laktasi = menyusui + memerah + simpan ASI
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Penjelasan Pasal 114 • bukan cuma menyusui langsung)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Lestari jalan di depan gerbang pabrik elektronik,
 * siang terang. Nia berdiri di gerbang (napas Idle). */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang pabrik elektronik di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">PABRIK ELEKTRONIK CIKARANG</text>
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
            look={NIA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={LESTARI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–134): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Menyusui bukan pelanggaran.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Di tempat kerjamu ada ruang laktasi nggak? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1506–1680): jalan di depan gerbang -> end card. */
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

export const EP39: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 111, words: timedCaptions([["Pompa", 0, 740], ["ASI", 740, 1160], ["di", 1160, 1320], ["jam", 1320, 1520], ["kerja", 1520, 1940], ["dilarang?", 1940, 2580], ["itu", 2720, 3340], ["melanggar", 3340, 3800], ["hukum.", 3800, 4280]], 0), yellow: ["POMPA", "ASI"] },
    { start: 111, end: 308, words: timedCaptions([["Lestari,", 4620, 5160], ["operator", 5520, 5920], ["pabrik", 5920, 6320], ["elektronik", 6320, 6980], ["di", 6980, 7120], ["Cikarang,", 7120, 7640], ["baru", 7940, 8140], ["kembali", 8140, 8520], ["kerja", 8520, 8920], ["setelah", 8920, 9260], ["melahirkan.", 9260, 9820], ["Anaknya", 10220, 10760], ["lima", 10760, 10960], ["bulan,", 10960, 11380], ["masih", 11620, 11880], ["menyusui.", 11880, 12420]], 4620), yellow: ["LESTARI", "MENYUSUI"] },
    { start: 308, end: 438, words: timedCaptions([["Setiap", 12840, 13280], ["tiga", 13280, 13460], ["jam,", 13460, 13820], ["ia", 14020, 14160], ["harus", 14160, 14420], ["memerah", 14420, 14780], ["ASI", 14780, 15260], ["supaya", 15260, 15820], ["bayinya", 15820, 16220], ["tetap", 16220, 16540], ["bisa", 16540, 16740], ["minum", 16740, 17020], ["ASI", 17020, 17340], ["di", 17340, 17460], ["rumah.", 17460, 17680]], 12840), yellow: ["TIGA", "ASI"] },
    { start: 438, end: 647, words: timedCaptions([["Tapi", 18240, 18640], ["atasannya", 18640, 19260], ["melarang,", 19260, 19920], ["tidak", 20260, 20480], ["ada", 20480, 20820], ["ruang", 20820, 21000], ["laktasi.", 21000, 21560], ["Lestari", 21980, 22440], ["disuruh", 22440, 22920], ["memompa", 22920, 23340], ["di", 23340, 23460], ["toilet,", 23460, 23820], ["lalu", 24240, 24480], ["ditegur", 24480, 25000], ["karena", 25000, 25360], ["dianggap", 25360, 25880], ["buang-buang", 25880, 26320], ["waktu", 26320, 26560], ["kerja.", 26560, 26960]], 18240), yellow: ["TOILET", "MELARANG"] },
    { start: 647, end: 798, words: timedCaptions([["Tiga", 26960, 27580], ["bulan", 27580, 27980], ["ia", 27980, 28160], ["kerja", 28160, 28480], ["seperti", 28480, 28660], ["itu,", 28660, 29140], ["sampai", 29500, 29880], ["ASI-nya", 29880, 30320], ["seret", 30320, 30800], ["dan", 30800, 31080], ["bayinya", 31080, 31540], ["harus", 31540, 31840], ["minum", 31840, 32140], ["susu", 32140, 32360], ["formula.", 32360, 32740]], 26960), yellow: ["ASI-NYA", "FORMULA"] },
    { start: 798, end: 932, words: timedCaptions([["Nia,", 33240, 33620], ["rekan", 34020, 34300], ["satu", 34300, 34560], ["mesin", 34560, 34840], ["Lestari,", 34840, 35280], ["melihat", 35700, 36000], ["sendiri", 36000, 36280], ["Lestari", 36280, 36880], ["memompa", 36880, 37400], ["sembunyi-sembunyi", 37400, 38160], ["di", 38160, 38280], ["gudang.", 38280, 38600]], 33240), yellow: ["NIA", "GUDANG"] },
    { start: 932, end: 1506, words: timedCaptions([["Padahal", 38840, 39520], ["aturannya", 39520, 40120], ["jelas,", 40120, 40580], ["menurut", 41220, 41700], ["Undang-Undang", 41700, 42360], ["nomor", 42360, 42700], ["27", 42700, 43160], ["tahun", 43160, 43760], ["2026,", 43760, 44820], ["pasal", 45380, 45760], ["122,", 45760, 46820], ["pekerja", 47380, 47820], ["perempuan", 47820, 48300], ["yang", 48300, 48540], ["masih", 48540, 48880], ["menyusui", 48880, 49480], ["harus", 49480, 49920], ["diberikan", 49920, 50440], ["kesempatan", 50440, 51140], ["dan", 51140, 51320], ["fasilitas", 51320, 51800], ["yang", 51800, 52040], ["layak", 52040, 52440], ["untuk", 52440, 52700], ["laktasi", 52700, 53280], ["selama", 53280, 53720], ["waktu", 53720, 53960], ["kerja.", 53960, 54420], ["Dan", 54420, 54980], ["pasal", 54980, 55440], ["114,", 55440, 56100], ["perusahaan", 56740, 57540], ["wajib", 57540, 57980], ["menyediakan", 57980, 58500], ["ruang", 58500, 58800], ["laktasi", 58800, 59360], ["dan", 59360, 59760], ["dilarang", 59760, 60260], ["mengurangi", 60260, 60700], ["hak", 60700, 60960], ["pekerja", 60960, 61480], ["karena", 61480, 61760], ["menyusui.", 61760, 62420]], 38840), yellow: ["PASAL", "LAKTASI"] },
    { start: 1506, end: 1680, words: timedCaptions([["Lestari", 62760, 63280], ["menyimpan", 63280, 63760], ["foto", 63760, 64110], ["gudang", 64110, 64460], ["dan", 64460, 64640], ["jadwal", 64640, 65020], ["pompanya.", 65020, 65560], ["Menyusui", 66020, 66560], ["bukan", 66560, 66800], ["pelanggaran,", 66800, 67520], ["hakmu", 67880, 68300], ["sudah", 68300, 68520], ["diatur", 68520, 68980], ["undang-undang.", 68980, 69700]], 62760), yellow: ["MENYUSUI", "HAKMU"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep39.mp3")} />
      <Sequence durationInFrames={111}>
        <Shot01 dur={111} />
      </Sequence>
      <Sequence from={111} durationInFrames={197}>
        <Shot02 dur={197} />
      </Sequence>
      <Sequence from={308} durationInFrames={130}>
        <Shot03 dur={130} />
      </Sequence>
      <Sequence from={438} durationInFrames={209}>
        <Shot04 dur={209} />
      </Sequence>
      <Sequence from={647} durationInFrames={151}>
        <Shot05 dur={151} />
      </Sequence>
      <Sequence from={798} durationInFrames={134}>
        <Shot06 dur={134} />
      </Sequence>
      <Sequence from={932} durationInFrames={574}>
        <Shot07 />
      </Sequence>
      <Sequence from={1506}>
        <Shot08 dur={174} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
