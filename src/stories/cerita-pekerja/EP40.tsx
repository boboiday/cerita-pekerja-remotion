import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg } from "../../kit/Backgrounds";


/**
 * EP40 — "Istirahat 30 Menit Saja Dilarang" (24 fps, 1080x1920, 71,051 detik).
 * Format >60 detik (naskah 145 kata; pace 0,490 dtk/kata). Ardi, 26 th,
 * picker gudang logistik di Batam, 2 tahun kerja, gaji Rp4.300.000/bulan.
 * Target 400 paket/shift, istirahat dilarang kepala gudang Pak Tono;
 * Ardi tumbang di antara rak; saksi Doni, rekan satu gudang.
 * Hukum: UU 27/2026 Pasal 118 ayat (1) — pemberi kerja wajib memberi
 * waktu istirahat dan cuti; ayat (2) huruf a — istirahat antara jam
 * kerja paling sedikit setengah jam setelah bekerja 4 jam terus-menerus,
 * dan waktu istirahat itu tidak termasuk jam kerja; huruf b — istirahat
 * mingguan 1 hari untuk 6 hari kerja; ayat (5) — cuti tahunan paling
 * sedikit 12 hari kerja setelah 12 bulan terus-menerus; Pasal 282 ayat
 * (1) — pemberi kerja yang melanggar Pasal 118 ayat (1), (2), atau (5)
 * dipidana penjara paling lama 1 tahun dan/atau denda paling banyak
 * kategori II. SEMUA VERBATIM, cek ulang JDIH 4 Des 2026 ~08:25 WIB
 * terhadap teks lengkap UU 27/2026 (SALINAN LN 2026 (179), TLN 7222,
 * JDIH BPK peraturan.bpk.go.id/Details/359755) — NO MISMATCH, termasuk
 * Pasal 282 ayat (1) yang sebelumnya hanya dari sumber sekunder iNews.
 * UU 27/2026 berlaku 28 Okt 2026 (mencabut UU 13/2003). JUJUR SOAL
 * HUKUM: "tumbang di antara rak — kelelahan, dehidrasi" dan "target 400
 * paket per shift" adalah dramatisasi naratif, bukan bunyi pasal dan
 * bukan fakta kasus nyata; episode TIDAK mengklaim Ardi menuntut atau
 * menang di pengadilan.
 * VO: 71,051 dtk (public/voice_over_ep40.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, trim pause max 0,4 dtk +
 * atempo 1.0865. Kuota hari ini 3/10.
 * Word timings dari words40.json (faster-whisper small, 139 kata
 * terdengar) — teks caption DIKOREKSI (bukan verbatim): "piker" ->
 * "picker", "dibatam." -> "di"+"Batam.", "4"+".300"+".000" -> "empat"+
 * "juta"+"tiga"+"ratus"+"ribu", "shif" -> "shift" (2x), "400" -> "empat"+
 * "ratus", "6" -> "Enam", "diantara" -> "di"+"antara", "kelelahan" ->
 * "kelelahan,", "undang"+"-undang" -> "Undang-Undang"/"undang-undang.",
 * "memberi" setelah "118," -> "pemberi", "terus"+"menerus," ->
 * "terus-menerus,", "yang" -> "Yang" sebelum "melanggar"; digit
 * dipertahankan (pola EP38/EP39): "27", "2026,", "118,". Total 141
 * kata terkoreksi. 8 shot, batas frame dari word timing aktual:
 * 0/121/309/461/749/951/1070/1524/1705.
 * GERAKAN (perintah Avenir 4 Des 08:21 WIB — "pake skill yg terbaru"):
 * motion-design (3 lapis gerak per shot, easing directional, stagger,
 * 1/3 rule) + stickman-motion (12 prinsip Disney: idle napas,
 * anticipation, follow-through, staging, arcs) + stickman-video-director
 * (3 beat per shot, match cut, gate 3 detik pertama) + better-motion
 * (ease-out enters, exit lebih pendek, stagger 100ms, spring bounce 0)
 * + explainer-video (pacing per beat: brisk problem/stakes S01–S03/S05–
 * S06, deliberate law S07, confident payoff S08; VO-first, caption
 * sinkron dari timing yang sama) + gsap (kurva easing: power2.out,
 * back.out, sine.inOut — diterapkan via spring/interpolate Remotion) +
 * animated-svg (reveal progresif kartu hukum) + remotion-elements/
 * markup/multimedia/interactivity (building blocks kit) +
 * diagram-animation (BARU, 3 Des: S03 count-up 0->400 easeOutCubic;
 * S04 rule timeline nodes->edges->labels progressive disclosure; S07
 * law card focus+context — item aktif penuh, lain diredupkan) +
 * opus-prompts (BARU, 4 Des: referensi kinetic-type — kata muncul
 * word-by-word dengan spring ease-out-back mengikuti beat VO; elemen
 * build-in di atas beat, bukan sekadar muncul). rea-video (BARU, 4 Des)
 * TIDAK DIPAKAI — untuk membedah video referensi, EP40 tidak punya
 * video referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52/78/104; beat pose berubah di tengah S02
 * (lerpPose + ease-out) dan S04 (Ardi makin menunduk saat "melarang");
 * S07 Ardi menunjuk kartu mengikuti narasi (pointY 0/1/2).
 * Karakter BARU (jangan pakai wajah Dedi/Rizky/Sari/Hadi/Rudi/Andi/
 * Fauzi/Intan/Lestari): Ardi (helm kuning + rompi oranye + name tag
 * ARDI), Doni (name tag DONI), Pak Tono (topi dinas + kacamata). Gaya
 * produksi EP31–EP39 (kit Stick, chibi dikunci). Render: GitHub Actions.
 * Set: gudang logistik Batam (rak + konveyor + meja sortir + ruang
 * kepala gudang + gerbang + truk).
 */

export const EP40_TOTAL = 1705; // 71,051 s @ 24 fps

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


/** Ardi: picker gudang logistik — rompi oranye + helm kuning + name tag ARDI. */
const ARDI: Look = { body: "#d95f1e", helmet: "#e2a748", pants: "#2f3e5c", nameTag: "ARDI" };

/** Doni: rekan satu gudang Ardi — kemeja kerja hijau + rambut pendek + name tag DONI. */
const DONI: Look = { body: "#3f6b4f", shortHair: "#2e2a26", pants: "#2f3e5c", nameTag: "DONI" };

/** Pak Tono: kepala gudang, sosok otoritas — kemeja cokelat + topi dinas + kacamata. */
const TONO: Look = { body: "#5a4632", cap: "#3a2f24", glasses: true, pants: "#2f3e5c", nameTag: "TONO" };

/** Kotak kardus paket (prop). Titik (0,0) = tengah kotak. */
const PackageBox: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <g transform={`scale(${scale})`}>
    <rect x={-55} y={-45} width={110} height={90} fill="#b98a4a" stroke={C.ink} strokeWidth={5} />
    <rect x={-55} y={-45} width={110} height={90} fill="none" stroke="#8a6b35" strokeWidth={2} />
    <line x1={0} y1={-45} x2={0} y2={45} stroke="#8a6b35" strokeWidth={6} />
    <line x1={-55} y1={0} x2={55} y2={0} stroke="#8a6b35" strokeWidth={6} />
    <text x={0} y={30} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#5a3a1a" textAnchor="middle">PAKET</text>
  </g>
);

/** Papan target di dinding (S04). Titik (0,0) = kiri atas papan. */
const TargetBoard: React.FC = () => (
  <g>
    <rect x={0} y={0} width={220} height={160} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={0} y={0} width={220} height={44} fill="#c0241c" />
    <text x={110} y={32} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">TARGET</text>
    <text x={110} y={96} fontFamily={FONT.title} fontSize={52} fill={C.ink} textAnchor="middle">400</text>
    <text x={110} y={136} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill={C.ink} textAnchor="middle">PAKET / SHIFT</text>
  </g>
);

/** Botol minum kosong, tergeletak miring (S05). Titik (0,0) = tengah botol. */
const WaterBottle: React.FC = () => (
  <g transform="rotate(80)">
    <rect x={-14} y={-70} width={28} height={120} rx={10} fill="#9fc4e8" stroke={C.ink} strokeWidth={5} />
    <rect x={-14} y={-70} width={28} height={120} rx={10} fill="none" stroke="#5d93c9" strokeWidth={3} />
    <rect x={-8} y={-88} width={16} height={20} fill="#2f6db3" stroke={C.ink} strokeWidth={4} />
    <rect x={-14} y={-20} width={28} height={34} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={4} fontFamily={FONT.mono} fontWeight={700} fontSize={13} fill={C.ink} textAnchor="middle">AIR</text>
  </g>
);

/** Tandu klinik (S06). Titik (0,0) = tengah kasur. */
const Stretcher: React.FC = () => (
  <g>
    <rect x={-170} y={-18} width={340} height={36} rx={10} fill="#7a8a9a" stroke={C.ink} strokeWidth={5} />
    <rect x={-170} y={-18} width={340} height={36} rx={10} fill="none" stroke="#5a6a7a" strokeWidth={2} />
    <rect x={-150} y={-34} width={110} height={18} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <line x1={-140} y1={18} x2={-140} y2={110} stroke={C.ink} strokeWidth={6} />
    <line x1={140} y1={18} x2={140} y2={110} stroke={C.ink} strokeWidth={6} />
    <circle cx={-140} cy={122} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
    <circle cx={140} cy={122} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
  </g>
);

/** Jadwal shift + foto jam kerja (S08a, dipegang Ardi). Titik (0,0) = tengah kertas. */
const ShiftPaper: React.FC = () => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <line x1={-44} y1={-52} x2={44} y2={-52} stroke={C.ink} strokeWidth={4} />
    <line x1={-44} y1={-28} x2={44} y2={-28} stroke={C.ink} strokeWidth={3} />
    <line x1={-44} y1={-4} x2={44} y2={-4} stroke={C.ink} strokeWidth={3} />
    <circle cx={0} cy={38} r={26} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <line x1={0} y1={38} x2={0} y2={20} stroke={C.ink} strokeWidth={3} />
    <line x1={0} y1={38} x2={14} y2={38} stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Gudang logistik Batam (digambar inline): rak-rak tinggi + kotak paket + lampu gantung.
 * `dark` = suasana gelap (S05). */
const WarehouseBg: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill={dark ? "#3a3128" : "#d8c9a8"} />
    {/* rak kiri + kanan */}
    {[60, 780].map((rx) => (
      <g key={rx}>
        <rect x={rx} y={180} width={240} height={1220} fill={dark ? "#2a231c" : "#8a6b45"} stroke={C.ink} strokeWidth={5} />
        {[380, 620, 860, 1100].map((sy) => (
          <rect key={sy} x={rx} y={sy} width={240} height={16} fill={dark ? "#1c1610" : "#6b4f30"} />
        ))}
        {[260, 500, 740, 980, 1220].map((by) => (
          <g key={by}>
            <rect x={rx + 24} y={by} width={86} height={64} fill="#b98a4a" stroke={C.ink} strokeWidth={4} />
            <rect x={rx + 130} y={by} width={86} height={64} fill="#a87a3e" stroke={C.ink} strokeWidth={4} />
          </g>
        ))}
      </g>
    ))}
    {/* lampu gantung */}
    <line x1={540} y1={0} x2={540} y2={120} stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={150} r={34} fill={dark ? "#e2a748" : "#ffd98a"} stroke={C.ink} strokeWidth={5} />
    <circle cx={540} cy={150} r={90} fill="#ffd98a" opacity={dark ? 0.25 : 0.12} />
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill={dark ? "#241f1c" : "#b9a888"} />
    <rect x={0} y={1400} width={1080} height={14} fill={dark ? "#120d0a" : "#8a7a5a"} />
  </g>
);

/** Meja sortir gudang (S02): meja panjang + paket menumpuk + scanner. */
const SortTableBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e0d3b0" />
    <rect x={0} y={0} width={1080} height={1400} fill="none" stroke={C.ink} strokeWidth={0} />
    {/* jendela gudang */}
    <rect x={80} y={120} width={300} height={220} fill="#bcd3e8" stroke={C.ink} strokeWidth={5} />
    <line x1={230} y1={120} x2={230} y2={340} stroke={C.ink} strokeWidth={4} />
    <line x1={80} y1={230} x2={380} y2={230} stroke={C.ink} strokeWidth={4} />
    {/* rak kecil kanan */}
    <rect x={820} y={140} width={180} height={420} fill="#8a6b45" stroke={C.ink} strokeWidth={5} />
    {[240, 340, 440].map((sy) => (
      <rect key={sy} x={820} y={sy} width={180} height={14} fill="#6b4f30" />
    ))}
    {[180, 280, 380, 480].map((by) => (
      <rect key={by} x={845} y={by} width={60} height={50} fill="#b98a4a" stroke={C.ink} strokeWidth={4} />
    ))}
    {/* meja sortir */}
    <rect x={90} y={1230} width={900} height={170} fill="#8a6b45" stroke={C.ink} strokeWidth={6} />
    <rect x={90} y={1230} width={900} height={24} fill="#6b4f30" />
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
  </g>
);

/** Ruang kepala gudang (S04): dinding + pintu kantor + jam kecil. */
const OfficeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#cfc4a8" />
    {/* pintu kantor kiri */}
    <rect x={60} y={700} width={220} height={700} fill="#7a5a3a" stroke={C.ink} strokeWidth={6} />
    <rect x={80} y={730} width={180} height={300} fill="#8a6b45" stroke={C.ink} strokeWidth={4} />
    <circle cx={250} cy={1080} r={12} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    {/* papan pengumuman */}
    <rect x={820} y={180} width={200} height={280} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <line x1={845} y1={230} x2={995} y2={230} stroke={C.ink} strokeWidth={4} />
    <line x1={845} y1={280} x2={995} y2={280} stroke={C.ink} strokeWidth={3} />
    <line x1={845} y1={330} x2={960} y2={330} stroke={C.ink} strokeWidth={3} />
    <text x={910} y={420} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">JADWAL</text>
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b3a893" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
  </g>
);

/** Kartu nama di meja: "ARDI — PICKER GUDANG" (diperlebar dari EP39:
 * role EP39 "OPERATOR ELEKTRONIK" meluber dari kartu 110px). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "ARDI", role = "PICKER GUDANG" }) => (
  <g>
    <rect x={0} y={0} width={190} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={95} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={95} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={19} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–121): lorong gudang. Ardi (worried) menatap jam dinding;
 * jarum jam berdetak (rotasi ikut frame); big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const handAngle = frame * 0.6;
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8c9a8">
        <BgDrift phase={12}>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <g transform={`translate(540,330) rotate(${handAngle.toFixed(2)})`}>
          <WallClock />
        </g>
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={ARDI} pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.9} />
        </Idle>
      </Canvas>
      <KineticText words={["8 JAM KERJA", "TANPA ISTIRAHAT?"]} at={60} stagger={3} top={420} fontSize={56} accent={["8 JAM KERJA", "TANPA ISTIRAHAT?"]} />
    </Camera>
  );
};

/** Shot 2 (121–309): meja sortir. Ardi (determined) menyortir paket;
 * beat pose meraih paket di frame relatif 80–110 (lerpPose + ease-out);
 * kartu nama; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const beat =
    frame < 80 ? 0 : frame < 95 ? interpolate(frame, [80, 95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : frame < 100 ? 1 : frame < 110 ? interpolate(frame, [100, 110], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const pose = lerpPose(STAND, { ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: 0.12, headTilt: 0.08 }, beat);
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e0d3b0">
        <BgDrift phase={12}>
          <SortTableBg />
        </BgDrift>
        {/* paket di atas meja */}
        <g transform="translate(240,1170)"><PackageBox scale={0.9} /></g>
        <g transform="translate(830,1170)"><PackageBox scale={0.9} /></g>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={ARDI} pose={pose} mood="determined" lookAt={0.9} holdF={<g transform="translate(30,10) scale(0.55)"><PackageBox /></g>} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["2 TAHUN KERJA", "GAJI RP4,3 JT"]} at={60} stagger={3} top={420} fontSize={56} accent={["2 TAHUN KERJA", "GAJI RP4,3 JT"]} />
    </Camera>
  );
};

/** Angka count-up 0 -> 400 (diagram-animation: count-up easeOutCubic,
 * durasi 36 frame ~1,5 dtk — mulai saat "empat ratus" diucapkan). */
const CountUp: React.FC<{ at: number; dur: number; to: number; top: number }> = ({ at, dur, to, top }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const t = Math.min(1, (frame - at) / dur);
  const eased = 1 - Math.pow(1 - t, 3);
  const value = Math.round(to * eased);
  return (
    <div style={{ position: "absolute", top, width: "100%", textAlign: "center", fontFamily: FONT.title, fontSize: 150, lineHeight: 1, color: "#c0241c", textShadow: "0 6px 0 rgba(0,0,0,0.25)" }}>
      {value}
    </div>
  );
};

/** Shot 3 (309–461): lorong rak + konveyor. Ardi berlari kecil membawa
 * paket (walk pose, x 120 -> 700); kotak-kotak meluncur di konveyor;
 * count-up 400 + big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 152], [120, 700], { extrapolateRight: "clamp" });
  const beltX = (off: number) => ((frame * 6 + off) % 1200) - 60;
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#d8c9a8">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        {/* konveyor + kotak meluncur */}
        <rect x={0} y={1500} width={1080} height={120} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
        {[120, 360, 600, 840].map((rx) => (
          <circle key={rx} cx={rx} cy={1560} r={22} fill="#8f969b" stroke={C.ink} strokeWidth={4} />
        ))}
        <g transform={`translate(${beltX(0)},1440)`}><PackageBox scale={0.7} /></g>
        <g transform={`translate(${beltX(420)},1440)`}><PackageBox scale={0.7} /></g>
        <g transform={`translate(${beltX(840)},1440)`}><PackageBox scale={0.7} /></g>
        <rect x={0} y={1620} width={1080} height={300} fill="#b9a888" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ARDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="worried"
          holdF={<g transform="translate(30,10) scale(0.55)"><PackageBox /></g>}
        />
      </Canvas>
      <CountUp at={48} dur={36} to={400} top={250} />
      <KineticText words={["PAKET", "TANPA JEDA"]} at={60} stagger={3} top={420} fontSize={56} accent={["PAKET", "TANPA JEDA"]} />
    </Camera>
  );
};

/** Timeline aturan (diagram-animation: nodes -> edges -> labels,
 * progressive disclosure). Node 1 muncul saat "setelah empat jam kerja"
 * (rel 44), edge tergambar 60–90, node 2 saat "berhak istirahat"
 * (rel 95). */
const RuleTimeline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n1 = frame < 44 ? 0 : spring({ frame: frame - 44, fps, config: { stiffness: 300, damping: 14 } });
  const n2 = frame < 95 ? 0 : spring({ frame: frame - 95, fps, config: { stiffness: 300, damping: 14 } });
  const edge = frame < 60 ? 0 : frame > 90 ? 1 : interpolate(frame, [60, 90], [0, 1]);
  const dotX = interpolate(edge, [0, 1], [440, 640]);
  return (
    <g>
      {/* node 1 */}
      <g opacity={n1} transform={`translate(250,450) scale(${Math.max(n1, 0.01)}) translate(-250,-450)`}>
        <rect x={60} y={400} width={380} height={100} rx={14} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
        <text x={250} y={462} fontFamily={FONT.mono} fontWeight={800} fontSize={38} fill={C.ink} textAnchor="middle">4 JAM KERJA</text>
        <text x={250} y={536} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#fdf8ea" textAnchor="middle">terus-menerus</text>
      </g>
      {/* edge + dot berjalan */}
      <line x1={440} y1={450} x2={640} y2={450} stroke="#c0241c" strokeWidth={8} strokeDasharray="200" strokeDashoffset={200 * (1 - edge)} strokeLinecap="round" />
      {edge > 0 && edge < 1 ? <circle cx={dotX} cy={450} r={14} fill="#c0241c" stroke={C.ink} strokeWidth={4} /> : null}
      {/* node 2 */}
      <g opacity={n2} transform={`translate(830,450) scale(${Math.max(n2, 0.01)}) translate(-830,-450)`}>
        <rect x={640} y={400} width={380} height={100} rx={14} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
        <text x={830} y={462} fontFamily={FONT.mono} fontWeight={800} fontSize={38} fill="#fdf8ea" textAnchor="middle">½ JAM ISTIRAHAT</text>
        <text x={830} y={536} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#fdf8ea" textAnchor="middle">di luar jam kerja</text>
      </g>
    </g>
  );
};

/** Shot 4 (461–749): depan meja kepala gudang. Pak Tono (stern) menunjuk
 * timeline aturan; Ardi menunduk; papan target kecil di dinding kiri;
 * bubble kutipan Tono muncul saat "Istirahat itu buang waktu" (rel 193). */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 193 ? 0 : spring({ frame: frame - 193, fps, config: { stiffness: 300, damping: 12 } });
  const bow =
    frame < 185 ? 0 : frame < 200 ? interpolate(frame, [185, 200], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const ardiPose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 },
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.28, headTilt: 0.32 },
    bow,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <g transform="translate(80,620)">
          <TargetBoard />
        </g>
        <RuleTimeline />
        <rect x={0} y={1400} width={1080} height={520} fill="#b3a893" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.9} look={ARDI} pose={ardiPose} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick x={720} floor={FLOOR} scale={1.05} look={TONO} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
        {/* bubble kutipan Pak Tono */}
        {bubble > 0 ? (
          <g opacity={bubble} transform={`translate(790,630) scale(${Math.max(bubble, 0.01)}) translate(-790,-630)`}>
            <rect x={560} y={580} width={460} height={120} rx={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <path d="M700,700 L730,790 L760,700 Z" fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
            <text x={790} y={632} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill={C.ink} textAnchor="middle">'Istirahat itu</text>
            <text x={790} y={676} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">buang waktu!'</text>
          </g>
        ) : null}
      </Canvas>
    </Camera>
  );
};

/** Shot 5 (749–951): antara rak gudang. Ardi (sad) terduduk memegangi
 * kepala; botol minum kosong disorot (berkilau halus); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const glow = 0.55 + Math.sin((frame / 36) * Math.PI * 2) * 0.25;
  return (
    <Camera dur={dur} move="tracking-left" amount={120} origin="50% 50%">
      <Canvas bg="#3a3128">
        <BgDrift>
          <WarehouseBg dark />
        </BgDrift>
        {/* paket berserakan */}
        <g transform="translate(180,1360) rotate(18)"><PackageBox scale={0.7} /></g>
        <g transform="translate(880,1380) rotate(-14)"><PackageBox scale={0.7} /></g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241f1c" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120d0a" />
        {/* botol kosong disorot */}
        <circle cx={720} cy={1330} r={110} fill="#e2a748" opacity={glow * 0.35} />
        <g transform="translate(720,1330)">
          <WaterBottle />
        </g>
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={ARDI} pose={{ ...SIT, lean: 0.18, headTilt: 0.22 }} mood="sad" lookAt={1} />
        </Idle>
      </Canvas>
      <KineticText words={["TUMBANG", "DI ANTARA RAK"]} at={60} stagger={3} top={420} fontSize={56} accent={["TUMBANG", "DI ANTARA RAK"]} />
    </Camera>
  );
};

/** Shot 6 (951–1070): gudang. Doni (worried) menunjuk Ardi yang
 * ditandu; Ardi (tired) duduk lemas di tandu; kartu nama Doni; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8c9a8">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <g transform="translate(780,1300)">
          <Stretcher />
        </g>
        <Idle x={780} phase={12}>
          <Stick x={780} floor={1280} scale={0.9} look={ARDI} pose={{ ...SIT, lean: 0.2, headTilt: 0.25 }} mood="tired" lookAt={0.6} />
        </Idle>
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={DONI} pose={{ ...STAND, armF: [1.2, 0.1], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard name="DONI" role="REKAN GUDANG" />
        </g>
      </Canvas>
      <KineticText words={["DONI MELIHAT", "SENDIRI"]} at={60} stagger={3} top={420} fontSize={56} accent={["DONI MELIHAT", "SENDIRI"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh; saat kalimat sanksi (rel 381+) item 5 difokuskan). */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52, 78, 104].filter((a) => frame >= a).length - 1;
  const dim = frame < 200 ? idx !== revealed : frame >= 381 ? idx !== 4 : false;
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

/** Shot 7 (1070–1524): kartu hukum. Kamera STATIS — kartu harus stabil
 * dan terbaca. Dimensi EP34–EP39 (left 400, top 60, width 620, font 28);
 * reveal 0/26/52/78/104. Ardi menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 381 saat "Yang melanggar"
 * dibacakan). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 381 ? 1 : 2;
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
            look={ARDI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 118 + 282</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>ISTIRAHAT ANTARA JAM KERJA</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          ½ jam istirahat setelah 4 jam kerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 2 huruf a • setelah 4 jam terus-menerus)</div>
        </LawItem>
        <LawItem at={26} idx={1}>
          Istirahat di luar jam kerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 2 huruf a • tidak termasuk jam kerja)</div>
        </LawItem>
        <LawItem at={52} idx={2}>
          Libur mingguan 1 hari / 6 hari kerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 2 huruf b • 1 hari untuk 6 hari kerja)</div>
        </LawItem>
        <LawItem at={78} idx={3}>
          Cuti tahunan min. 12 hari kerja
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 118 ayat 5 • setelah 12 bulan terus-menerus)</div>
        </LawItem>
        <LawItem at={104} idx={4}>
          Langgar = pidana max 1 tahun
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 282 ayat 1 • + denda kategori II)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Ardi jalan di depan gerbang gudang logistik Batam,
 * siang terang. Doni berdiri di gerbang (napas Idle). Truk kecil di latar. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* truk kecil di latar */}
          <g transform="translate(150,790) scale(0.5)">
            <rect x={0} y={0} width={140} height={60} fill="#5a7a9e" stroke={C.ink} strokeWidth={6} />
            <rect x={140} y={14} width={60} height={46} fill="#7a9ec2" stroke={C.ink} strokeWidth={6} />
            <circle cx={40} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={120} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={175} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
          </g>
          <g transform="translate(760,810) scale(0.45)">
            <rect x={0} y={0} width={140} height={60} fill="#8a6b45" stroke={C.ink} strokeWidth={6} />
            <rect x={140} y={14} width={60} height={46} fill="#a8875e" stroke={C.ink} strokeWidth={6} />
            <circle cx={40} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={120} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
            <circle cx={175} cy={66} r={16} fill="#2f3e5c" stroke={C.ink} strokeWidth={5} />
          </g>
          {/* gerbang gudang logistik */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">GUDANG LOGISTIK BATAM</text>
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={DONI}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ARDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><ShiftPaper /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–141): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Istirahat bukan hadiah.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Di tempat kerjamu, istirahatmu cukup nggak? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1524–1705): jalan di depan gerbang -> end card. */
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

export const EP40: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 121, words: timedCaptions([["Ardi", 0, 580], ["kerja", 580, 1340], ["delapan", 1340, 1680], ["jam", 1680, 2020], ["tanpa", 2020, 2460], ["istirahat.", 2460, 3100], ["itu", 3300, 3720], ["melanggar", 3720, 4240], ["hukum.", 4240, 4700]], 0), yellow: ["DELAPAN", "ISTIRAHAT"] },
    { start: 121, end: 309, words: timedCaptions([["Ardi,", 5060, 5620], ["picker", 5620, 6300], ["gudang", 6300, 6600], ["logistik", 6600, 7140], ["di", 7140, 7390], ["Batam.", 7390, 7640], ["Dua", 8120, 8320], ["tahun", 8320, 8680], ["ia", 8680, 8940], ["kerja", 8940, 9260], ["di", 9260, 9380], ["sana,", 9380, 9640], ["gaji", 10180, 10520], ["empat", 10520, 10820], ["juta", 10820, 11120], ["tiga", 11120, 11420], ["ratus", 11420, 11720], ["ribu", 11720, 12020], ["sebulan.", 12020, 12480]], 5060), yellow: ["ARDI", "BATAM"] },
    { start: 309, end: 461, words: timedCaptions([["Setiap", 12860, 13300], ["shift,", 13300, 13700], ["ia", 14000, 14160], ["harus", 14160, 14460], ["sortir", 14460, 14880], ["empat", 14880, 15090], ["ratus", 15090, 15300], ["paket,", 15300, 15960], ["tanpa", 16160, 16540], ["jeda,", 16540, 16920], ["tanpa", 17240, 17620], ["minum,", 17620, 18000], ["tanpa", 18380, 18600], ["duduk.", 18600, 18900]], 12860), yellow: ["EMPAT", "RATUS"] },
    { start: 461, end: 749, words: timedCaptions([["Aturannya", 19200, 19860], ["jelas:", 19860, 20420], ["Setelah", 21040, 21560], ["empat", 21560, 21900], ["jam", 21900, 22060], ["kerja,", 22060, 22620], ["ia", 22960, 23180], ["berhak", 23180, 23620], ["istirahat", 23620, 24280], ["setengah", 24280, 24720], ["jam,", 24720, 25020], ["tapi", 25260, 25860], ["kepala", 25860, 26300], ["gudang", 26300, 26680], ["melarang.", 26680, 27240], ["Istirahat", 27240, 28180], ["itu", 28180, 28400], ["buang", 28400, 28640], ["waktu,", 28640, 29000], ["target", 29440, 29800], ["belum", 29800, 30140], ["tercapai.", 30140, 30840]], 19200), yellow: ["ISTIRAHAT", "MELARANG"] },
    { start: 749, end: 951, words: timedCaptions([["Enam", 31220, 31480], ["bulan", 31480, 31900], ["Ardi", 31900, 32360], ["kerja", 32360, 32780], ["seperti", 32780, 33040], ["itu.", 33040, 33500], ["sampai", 33820, 34280], ["suatu", 34280, 34660], ["siang,", 34660, 35180], ["ia", 35420, 35720], ["tumbang", 35720, 36160], ["di", 36160, 36400], ["antara", 36400, 36640], ["rak,", 36640, 36920], ["kelelahan,", 37260, 37920], ["dehidrasi.", 37920, 38940]], 31220), yellow: ["TUMBANG", "DEHIDRASI"] },
    { start: 951, end: 1070, words: timedCaptions([["Doni,", 39640, 40180], ["rekan", 40400, 40660], ["satu", 40660, 40940], ["gudang", 40940, 41240], ["Ardi,", 41240, 41640], ["melihat", 42040, 42340], ["sendiri", 42340, 42580], ["Ardi", 42580, 43200], ["dilarikan", 43200, 43780], ["ke", 43780, 43980], ["klinik.", 43980, 44400]], 39640), yellow: ["DONI", "KLINIK"] },
    { start: 1070, end: 1524, words: timedCaptions([["Padahal", 44600, 45420], ["Undang-Undang", 45420, 46260], ["nomor", 46260, 46600], ["27", 46600, 47080], ["tahun", 47080, 47800], ["2026,", 47800, 48920], ["pasal", 49400, 49860], ["118,", 49860, 50680], ["pemberi", 50680, 51880], ["kerja", 51880, 52260], ["wajib", 52260, 52800], ["memberi", 52800, 53160], ["istirahat", 53160, 53700], ["setengah", 53700, 54180], ["jam", 54180, 54420], ["setelah", 54420, 55180], ["empat", 55180, 55540], ["jam", 55540, 55720], ["kerja", 55720, 56220], ["terus-menerus,", 56220, 56940], ["dan", 57400, 57600], ["istirahat", 57600, 58140], ["itu", 58140, 58380], ["tidak", 58380, 58820], ["termasuk", 58820, 59440], ["jam", 59440, 59660], ["kerja,", 59660, 60380], ["Yang", 60440, 60660], ["melanggar", 60660, 61220], ["bisa", 61220, 61480], ["dipidana", 61480, 62040], ["sampai", 62040, 62460], ["satu", 62460, 62780], ["tahun.", 62780, 63040]], 44600), yellow: ["PASAL", "118"] },
    { start: 1524, end: 1705, words: timedCaptions([["Ardi", 63520, 63980], ["menyimpan", 63980, 64600], ["jadwal", 64600, 65000], ["shift", 65000, 65360], ["dan", 65360, 65620], ["foto", 65620, 65880], ["jam", 65880, 66160], ["kerjanya.", 66160, 66680], ["Istirahat", 67060, 67720], ["bukan", 67720, 67940], ["hadiah,", 67940, 68500], ["itu", 68760, 69180], ["hakmu", 69180, 69720], ["yang", 69720, 69900], ["diatur", 69900, 70300], ["undang-undang.", 70300, 71020]], 63520), yellow: ["ISTIRAHAT", "HAKMU"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep40.mp3")} />
      <Sequence durationInFrames={121}>
        <Shot01 dur={121} />
      </Sequence>
      <Sequence from={121} durationInFrames={188}>
        <Shot02 dur={188} />
      </Sequence>
      <Sequence from={309} durationInFrames={152}>
        <Shot03 dur={152} />
      </Sequence>
      <Sequence from={461} durationInFrames={288}>
        <Shot04 dur={288} />
      </Sequence>
      <Sequence from={749} durationInFrames={202}>
        <Shot05 dur={202} />
      </Sequence>
      <Sequence from={951} durationInFrames={119}>
        <Shot06 dur={119} />
      </Sequence>
      <Sequence from={1070} durationInFrames={454}>
        <Shot07 />
      </Sequence>
      <Sequence from={1524}>
        <Shot08 dur={181} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
