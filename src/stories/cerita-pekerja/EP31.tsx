import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CitySkylineBg } from "../../kit/Backgrounds";

/**
 * EP31 — "Dipecat Lewat WhatsApp" (24 fps, 1080x1920, 81,35 detik).
 * Format >60 detik (naskah 166 kata; pace 0,49 dtk/kata).
 * Rizky Pratama, 29 th, operator gudang di Medan, 3 tahun kerja,
 * gaji Rp4.500.000/bulan. Senin pagi 07:12, WA dari HRD:
 * "Mulai hari ini kamu tidak perlu masuk lagi. Gudang efisiensi."
 * Tanpa surat, tanpa perundingan, tanpa pesangon — dan tidak pernah
 * ada teguran tertulis selama 3 tahun. Rizky tidak menandatangani
 * apa pun.
 * Hukum: UU 27/2026 Pasal 228 ayat (7) — PHK tanpa kesepakatan atau
 * tanpa putusan lembaga penyelesaian Perselisihan Hubungan Industrial
 * yang berkekuatan hukum tetap = batal demi hukum, pemberi kerja
 * wajib mempekerjakan kembali. Ayat (3)-(4): maksud PHK wajib
 * dirundingkan bipartit, max 30 hari kerja. Ayat (6): tanpa
 * kesepakatan, PHK hanya sah setelah putusan inkracht. Pasal 235:
 * upah tetap dibayar selama proses. UU 27/2026 berlaku 28 Okt 2026
 * (kutip UU 27/2026 saja).
 * VO: Sulafat 81,35 dtk (public/voice_over_ep31.mp3).
 * Word timings dari alignment.json faster-whisper small (163 token;
 * koreksi: "riski"->Rizky, "peratama"->Pratama, "medan"->Medan,
 * "ya"->ia, "sepakatan"->kesepakatan, "industri"->industrial,
 * "apapun"->apa pun, "iya"->Ia, "undang"+"-undang"->Undang-undang,
 * "PHK"+"kamu"->PHK-mu, digit -> kata terucap: 7, 12, 29, 3, 27,
 * 2026, 228, 30 — rentang waktu token digit dibagi rata ke kata
 * hasil ekspansi).
 * 8 shot, batas frame dari word timing aktual (bukan estimasi
 * storyboard): 0/115/228/394/567/928/1449/1683/1952.
 * Kartu hukum S07 langsung pakai dimensi final EP22 (top 60,
 * font 28, margin 18, padding 20/24). Render: GitHub Actions.
 * Set: kos pagi Rizky (digambar inline — tempat tidur + jendela pagi
 * + jam dinding 07:12) + layar WhatsApp penuh + gudang Medan (rak
 * tinggi + forklift) + meja HRD kosong + meja + timbangan keadilan.
 */

export const EP31_TOTAL = 1952; // 81,35 s @ 24 fps

/** Rizky: KARAKTER BARU — rompi safety oranye + helm kuning + kaos gelap + name tag "RIZKY". */
const RIZKY: Look = { body: "#e86a1c", pants: "#1d1d1f", helmet: "#f2c200", nameTag: "RIZKY" };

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

/** Kos Rizky, pagi (digambar inline): dinding krem + jendela pagi + tempat tidur + jam dinding 07:12. Dinding sampai y=1400. */
const KosBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    <circle cx={330} cy={300} r={5} fill="#fdf8ea" />
    <circle cx={180} cy={330} r={5} fill="#fdf8ea" />
    {/* jam dinding 07:12 */}
    <circle cx={760} cy={300} r={70} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={760} y1={300} x2={724} y2={338} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={760} y1={300} x2={812} y2={272} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <circle cx={760} cy={300} r={8} fill={C.ink} />
    {/* tempat tidur */}
    <rect x={80} y={1150} width={560} height={90} rx={10} fill="#8a5bb5" stroke={C.ink} strokeWidth={6} />
    <rect x={80} y={1150} width={560} height={40} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={100} y={1080} width={180} height={70} rx={20} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={80} y={1240} width={560} height={160} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    {/* poster kecil di dinding */}
    <rect x={880} y={560} width={120} height={160} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    <text x={940} y={640} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">KERJA</text>
    <text x={940} y={680} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">JUJUR</text>
  </g>
);

/** Ponsel bergetar di tangan Rizky (holdF). Titik (0,0) = tengah ponsel. */
const Phone: React.FC = () => (
  <g>
    <path d="M-52,-46 Q-64,-20 -52,6 M52,-46 Q64,-20 52,6" fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <rect x={-34} y={-58} width={68} height={116} rx={10} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={-26} y={-46} width={52} height={84} rx={6} fill="#25d366" />
    <circle cx={0} cy={-4} r={14} fill="#fdf8ea" />
    <text x={0} y={2} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#075e54" textAnchor="middle">WA</text>
    <text x={0} y={28} fontFamily={FONT.mono} fontWeight={700} fontSize={12} fill="#fdf8ea" textAnchor="middle">07:12</text>
  </g>
);

/** Gudang Medan (digambar inline): rak tinggi berisi kardus + forklift di latar jauh. Dinding sampai y=1400. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#b9b0a0" />
    <rect x={0} y={0} width={1080} height={200} fill="#8a877f" />
    {/* lampu langit-langit */}
    {[180, 540, 900].map((x) => (
      <rect key={x} x={x - 90} y={60} width={180} height={36} rx={18} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    ))}
    {/* rak tinggi kiri */}
    <g>
      <rect x={60} y={300} width={300} height={1100} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[360, 620, 880, 1140].map((y) => (
        <rect key={y} x={60} y={y} width={300} height={18} fill="#4a3428" stroke={C.ink} strokeWidth={4} />
      ))}
      {[400, 520, 660, 780, 920, 1040, 1180, 1300].map((y, i) => (
        <rect key={y} x={80 + (i % 2) * 140} y={y - 60} width={120} height={60} fill={i % 2 ? "#c9a86a" : "#a8823f"} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* rak tinggi kanan */}
    <g>
      <rect x={720} y={300} width={300} height={1100} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[360, 620, 880, 1140].map((y) => (
        <rect key={y} x={720} y={y} width={300} height={18} fill="#4a3428" stroke={C.ink} strokeWidth={4} />
      ))}
      {[400, 520, 660, 780, 920, 1040, 1180, 1300].map((y, i) => (
        <rect key={y} x={740 + (i % 2) * 140} y={y - 60} width={120} height={60} fill={i % 2 ? "#a8823f" : "#c9a86a"} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
    {/* forklift di latar jauh (tengah) */}
    <g transform="translate(540,1180)">
      <rect x={-70} y={-40} width={140} height={90} rx={8} fill="#e2a748" stroke={C.ink} strokeWidth={5} />
      <rect x={-60} y={-110} width={90} height={70} rx={6} fill="#f2c200" stroke={C.ink} strokeWidth={5} />
      <rect x={30} y={-160} width={10} height={210} fill={C.ink} />
      <rect x={40} y={-160} width={90} height={12} fill={C.ink} />
      <circle cx={-40} cy={60} r={26} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
      <circle cx={50} cy={60} r={26} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* papan "GUDANG MEDAN" */}
    <rect x={390} y={240} width={300} height={64} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <text x={540} y={284} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">GUDANG MEDAN</text>
  </g>
);

/** Meja HRD kosong + amplop kosong + whiteboard kosong (S04). */
const EmptyDeskBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* whiteboard kosong */}
    <rect x={180} y={180} width={720} height={380} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={180} y={180} width={720} height={40} rx={8} fill="#8f969b" stroke={C.ink} strokeWidth={4} />
    <text x={540} y={380} fontFamily={FONT.mono} fontWeight={700} fontSize={28} fill="#b9b6ae" textAnchor="middle">— kosong —</text>
    {/* jam dinding kantor */}
    <circle cx={940} cy={300} r={56} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={940} y1={300} x2={940} y2={258} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={940} y1={300} x2={968} y2={312} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    {/* meja kosong */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
  </g>
);

/** Amplop kosong di atas meja (S04). Titik (0,0) = tengah amplop. */
const EmptyEnvelope: React.FC = () => (
  <g>
    <rect x={-110} y={-70} width={220} height={140} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <path d="M-110,-70 L0,10 L110,-70" fill="none" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#b9b6ae" textAnchor="middle">KOSONG</text>
  </g>
);

/** Kertas perjanjian + pena tak disentuh (S05). Titik (0,0) = tengah kertas. */
const UnsignedPaper: React.FC = () => (
  <g>
    <rect x={-190} y={-250} width={380} height={500} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-250} width={380} height={64} rx={10} fill="#1d1d1f" />
    <rect x={-190} y={-206} width={380} height={20} fill="#1d1d1f" />
    <text x={0} y={-206} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">PERJANJIAN</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">PHK ATAS KESEPAKATAN</text>
    <line x1={-140} y1={-80} x2={140} y2={-80} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={-40} x2={140} y2={-40} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={0} x2={140} y2={0} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <line x1={-140} y1={40} x2={140} y2={40} stroke={C.ink} strokeWidth={3} opacity={0.35} />
    <text x={0} y={110} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TANDA TANGAN:</text>
    <rect x={-120} y={140} width={240} height={60} rx={6} fill="none" stroke="#c0241c" strokeWidth={4} strokeDasharray="12 8" />
    <text x={0} y={180} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill="#c0241c" textAnchor="middle">BELUM DITANDATANGANI</text>
  </g>
);

/** Pena tergeletak di samping kertas (S05). Titik (0,0) = tengah pena. */
const Pen: React.FC = () => (
  <g transform="rotate(18)">
    <rect x={-90} y={-10} width={180} height={20} rx={10} fill="#28518b" stroke={C.ink} strokeWidth={4} />
    <path d="M90,-10 L118,0 L90,10 Z" fill="#e2a748" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Timbangan keadilan + cap stempel merah + surat di atas meja (S06). */
const JusticeBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#2f2122" />
    {/* timbangan keadilan di latar */}
    <g transform="translate(540,420)">
      <rect x={-8} y={-160} width={16} height={320} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={-190} y={-160} width={380} height={16} rx={8} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <circle cx={0} cy={-160} r={18} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <line x1={-180} y1={-144} x2={-240} y2={-60} stroke={C.ink} strokeWidth={4} />
      <line x1={-180} y1={-144} x2={-120} y2={-60} stroke={C.ink} strokeWidth={4} />
      <path d="M-240,-60 A60,60 0 0 0 -120,-60 Z" fill="#c9a86a" stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-144} x2={120} y2={-60} stroke={C.ink} strokeWidth={4} />
      <line x1={180} y1={-144} x2={240} y2={-60} stroke={C.ink} strokeWidth={4} />
      <path d="M120,-60 A60,60 0 0 0 240,-60 Z" fill="#c9a86a" stroke={C.ink} strokeWidth={4} />
      <rect x={-90} y={160} width={180} height={20} rx={6} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* meja */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* surat di atas meja */}
    <g transform="translate(760,1060) rotate(6)">
      <rect x={-70} y={-90} width={140} height={180} rx={6} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <line x1={-50} y1={-50} x2={50} y2={-50} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={-20} x2={50} y2={-20} stroke={C.ink} strokeWidth={3} opacity={0.4} />
      <line x1={-50} y1={10} x2={50} y2={10} stroke={C.ink} strokeWidth={3} opacity={0.4} />
    </g>
    {/* cap stempel merah "BATAL" */}
    <g transform="translate(300,1060) rotate(-10)">
      <rect x={-90} y={-40} width={180} height={80} rx={8} fill="none" stroke="#c0241c" strokeWidth={6} />
      <text x={0} y={16} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill="#c0241c" textAnchor="middle">BATAL</text>
    </g>
  </g>
);

/** Map merah berlabel UU 27/2026 PASAL 228 (di tangan S06). */
const Pasal228Folder: React.FC<{ big?: boolean; mini?: boolean }> = ({ big = false, mini = false }) => {
  if (mini) {
    return (
      <g>
        <rect x={-28} y={-40} width={56} height={80} rx={4} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
        <rect x={-28} y={-40} width={56} height={16} rx={4} fill="#8a1a12" />
        <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={14} fill="#fdf8ea" textAnchor="middle">228</text>
      </g>
    );
  }
  return (
    <g>
      <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={6} />
      <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#8a1a12" stroke={C.ink} strokeWidth={4} />
      <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={11} fill="#fdf8ea" textAnchor="middle">UU 27/2026</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">228</text>
      <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
      <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    </g>
  );
};

/** Kartu nama di meja: "RIZKY — OPERATOR GUDANG". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "RIZKY", role = "OPERATOR GUDANG" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–115): kos pagi. Rizky duduk di tepi tempat tidur memegang ponsel bergetar; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <KosBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Stick x={540} floor={FLOOR} scale={1.0} look={RIZKY} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood={frame < 60 ? "worried" : "shocked"} lookAt={0.8} holdF={<g transform="translate(30,10)"><Phone /></g>} />
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Ponsel bergetar — jam 07:12
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>kos Rizky • Medan, Senin pagi</div>
      </div>
      <KineticText words={["PONSEL BERGETAR", "JAM 07:12"]} at={100} stagger={3} top={520} fontSize={64} accent={["PONSEL BERGETAR", "JAM 07:12"]} />
    </Camera>
  );
};

/** Shot 2 (115–228): layar WhatsApp penuh — header HRD, bubble pesan + balasan. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b1 = frame < 10 ? 0 : spring({ frame: frame - 10, fps, config: { stiffness: 260, damping: 13 } });
  const b2 = frame < 55 ? 0 : spring({ frame: frame - 55, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="static">
      <AbsoluteFill style={{ background: "#efeae2" }}>
        {/* header WhatsApp */}
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 180, background: "#075e54", display: "flex", alignItems: "center", padding: "0 48px", gap: 28 }}>
          <div style={{ width: 96, height: 96, borderRadius: "50%", background: "#128c7e", color: "white", fontFamily: FONT.mono, fontWeight: 800, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>HR</div>
          <div>
            <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: "white" }}>HRD</div>
            <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, color: "#b9e8c9" }}>online</div>
          </div>
        </div>
        {/* bubble HRD */}
        <div style={{ position: "absolute", top: 240, left: 48, width: 820, background: "white", borderRadius: 24, padding: "28px 34px", boxShadow: "0 6px 0 rgba(0,0,0,0.25)", transform: `scale(${b1})`, opacity: b1 }}>
          <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 34, color: C.ink, lineHeight: 1.35 }}>
            Mulai hari ini kamu tidak perlu masuk lagi. Gudang efisiensi.
          </div>
          <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 26, color: "#6b675f", marginTop: 12, textAlign: "right" }}>07:12 ✓✓</div>
        </div>
        {/* bubble balasan Rizky */}
        <div style={{ position: "absolute", top: 640, right: 48, width: 560, background: "#dcf8c6", borderRadius: 24, padding: "28px 34px", boxShadow: "0 6px 0 rgba(0,0,0,0.25)", transform: `scale(${b2})`, opacity: b2 }}>
          <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 34, color: C.ink, lineHeight: 1.35 }}>
            Maaf, maksudnya?
          </div>
          <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 26, color: "#6b675f", marginTop: 12, textAlign: "right" }}>07:13 ✓✓</div>
        </div>
      </AbsoluteFill>
      <KineticText words={["TIDAK PERLU", "MASUK LAGI"]} at={70} stagger={3} top={1020} fontSize={56} accent={["TIDAK PERLU", "MASUK LAGI"]} />
    </Camera>
  );
};

/** Shot 3 (228–394): tracking shot gudang Medan. Rizky jalan kiri -> kanan
 * di antara rak tinggi, forklift di latar jauh. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, dur], [80, 1000], { extrapolateRight: "clamp" });
  const pose = { ...walk((x - 80) / walkCycle(0.9, 0.95), 0.9), headTilt: 0 };
  const lookRight = frame > 80;
  return (
    <Camera dur={dur} move="static" blur>
      <Canvas bg="#b9b0a0">
        <WarehouseBg />
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <rect x={0} y={1460} width={1080} height={10} fill="#e2a748" strokeDasharray="40 30" />
        <Stick x={x} floor={FLOOR} scale={0.95} look={RIZKY} pose={pose} mood={frame < 90 ? "worried" : "hopeful"} lookAt={lookRight ? 1 : 0.5} />
      </Canvas>
      <KineticText words={["OPERATOR GUDANG,", "3 TAHUN KERJA"]} at={60} stagger={3} top={680} fontSize={56} accent={["OPERATOR GUDANG,", "3 TAHUN KERJA"]} />
    </Camera>
  );
};

/** Shot 4 (394–567): meja HRD kosong. Rizky bingung di samping meja menatap amplop kosong. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const env = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#d8cfc0">
        <EmptyDeskBg />
        <g transform={`translate(540,1090) scale(${env})`}>
          <EmptyEnvelope />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#8a877f" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick x={330} floor={FLOOR} scale={0.95} look={RIZKY} pose={{ ...STAND, armF: [1.2, 0.15], armB: [0.2, 0.1], lean: -0.03, headTilt: 0.12 }} mood={frame < 90 ? "worried" : "sad"} lookAt={0.8} />
      </Canvas>
      <KineticText words={["TANPA SURAT,", "TANPA PESANGON"]} at={60} stagger={3} top={420} fontSize={56} accent={["TANPA SURAT,", "TANPA PESANGON"]} />
    </Camera>
  );
};

/** Shot 5 (567–928): meja Rizky. Kertas perjanjian + pena tak disentuh di
 * foreground; Rizky duduk, tangan di pangkuan. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const mood = frame < 180 ? "determined" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#2f2122">
        <rect x={0} y={0} width={1080} height={1400} fill="#39424e" />
        {/* meja */}
        <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
        <g transform="translate(540,880)">
          <UnsignedPaper />
        </g>
        <g transform="translate(830,1180)">
          <Pen />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Stick x={300} floor={FLOOR} scale={1.05} look={RIZKY} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.08 }} mood={mood} lookAt={1} />
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Tiga tahun kerja — tanpa satu teguran tertulis
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>tanda tangan hari itu bisa dianggap persetujuan</div>
      </div>
      <KineticText words={["TIDAK", "MENANDATANGANI"]} at={30} stagger={3} top={520} fontSize={64} accent={["TIDAK", "MENANDATANGANI"]} />
    </Camera>
  );
};

/** Shot 6 (928–1449): klimaks. Rizky jalan masuk lalu mengangkat map UU 27/2026
 * PASAL 228; timbangan keadilan + cap BATAL di latar. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <JusticeBg />
        <g transform="translate(560,1090)">
          {frame < 50 ? <Pasal228Folder big /> : null}
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#1c130d" />
        <rect x={0} y={1400} width={1080} height={18} fill="#120b06" />
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RIZKY}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <Pasal228Folder /> : undefined}
        />
      </Canvas>
      <KineticText words={["PHK BATAL", "DEMI HUKUM"]} at={50} stagger={3} top={420} fontSize={64} accent={["PHK BATAL", "DEMI HUKUM"]} />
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

/** Shot 7 (1449–1683): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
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
          look={RIZKY}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 228</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PHK TANPA KESEPAKATAN · BATAL DEMI HUKUM</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          PHK wajib dirundingkan dulu
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 228 ayat 3–4 • max 30 hari kerja)</div>
        </LawItem>
        <LawItem at={20}>
          Tanpa kesepakatan → putusan
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 228 ayat 6 • inkracht dulu)</div>
        </LawItem>
        <LawItem at={40}>
          Tanpa keduanya: PHK batal
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 228 ayat 7 • demi hukum)</div>
        </LawItem>
        <LawItem at={60}>
          Wajib mempekerjakan kembali
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 228 ayat 7)</div>
        </LawItem>
        <LawItem at={80}>
          Upah tetap dibayar
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 235 • selama proses)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Rizky jalan di depan gerbang gudang, siang terang. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 110], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={110} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          <rect x={120} y={1080} width={40} height={320} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
          <rect x={920} y={1080} width={40} height={320} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
          <rect x={120} y={1040} width={840} height={60} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={1082} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">GUDANG MEDAN</text>
        </g>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={RIZKY}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
      <KineticText words={["MANA KESEPAKATAN,", "MANA PUTUSANNYA?"]} at={30} stagger={3} top={520} fontSize={52} accent={["MANA KESEPAKATAN,", "MANA PUTUSANNYA?"]} />
    </Camera>
  );
};

/** Shot 8b (0–159): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Tanpa kesepakatan, PHK-mu batal demi hukum.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah dipecat lewat chat? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1683–1952): kembali -> end card. */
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

export const EP31: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 115, words: timedCaptions([["Senin", 0, 440], ["pagi,", 440, 960], ["jam", 960, 1500], ["tujuh", 1500, 1820], ["lewat", 1820, 2340], ["dua", 2340, 2550], ["belas.", 2550, 2760], ["ponsel", 2760, 3740], ["Rizky", 3740, 4220], ["bergetar.", 4220, 4780]], 0), yellow: ["PONSEL", "BERGETAR"] },
    { start: 115, end: 228, words: timedCaptions([["pesan", 4780, 5420], ["WhatsApp", 5420, 5880], ["dari", 5880, 6180], ["HRD", 6180, 6740], ["mulai", 6740, 7400], ["hari", 7400, 7620], ["ini", 7620, 7980], ["kamu", 7980, 8480], ["tidak", 8480, 8700], ["perlu", 8700, 8920], ["masuk", 8920, 9160], ["lagi.", 9160, 9520]], 4780), yellow: ["WHATSAPP", "HRD"] },
    { start: 228, end: 394, words: timedCaptions([["Rizky", 9520, 10420], ["Pratama,", 10420, 11000], ["dua", 11000, 11287], ["puluh", 11287, 11573], ["sembilan", 11573, 11860], ["tahun,", 11860, 12540], ["operator", 12540, 13260], ["gudang", 13260, 13900], ["di", 13900, 14040], ["Medan.", 14040, 14360], ["sudah", 14360, 14940], ["tiga", 14940, 15180], ["tahun", 15180, 15580], ["ia", 15580, 15740], ["bekerja", 15740, 16080], ["di", 16080, 16180], ["sana.", 16180, 16400]], 9520), yellow: ["OPERATOR", "GUDANG"] },
    { start: 394, end: 567, words: timedCaptions([["Tidak", 16400, 17000], ["ada", 17000, 17280], ["surat.", 17280, 17800], ["tidak", 17800, 18260], ["ada", 18260, 18520], ["perundingan.", 18520, 19220], ["tidak", 19220, 19820], ["ada", 19820, 20140], ["pesangon.", 20140, 20800], ["Alasannya", 20800, 21460], ["cuma", 21460, 21620], ["satu", 21620, 21880], ["kata", 21880, 22180], ["efisiensi.", 22180, 23620]], 16400), yellow: ["SURAT", "PESANGON"] },
    { start: 567, end: 928, words: timedCaptions([["Tiga", 23620, 24200], ["tahun", 24200, 24520], ["kerja,", 24520, 25080], ["tidak", 25080, 25660], ["pernah", 25660, 26100], ["ada", 26100, 26340], ["teguran", 26340, 26580], ["tertulis.", 26580, 27180], ["tapi", 27180, 27680], ["satu", 27680, 27960], ["pesan", 27960, 28280], ["WhatsApp", 28280, 28700], ["dianggap", 28700, 29400], ["cukup", 29400, 29860], ["untuk", 29860, 30040], ["mengakhiri", 30040, 30620], ["semuanya.", 30620, 31080], ["Rizky", 31080, 32060], ["tidak", 32060, 32380], ["menandatangani", 32380, 33220], ["apa", 33220, 33560], ["pun.", 33560, 33900], ["Ia", 33900, 34480], ["tahu,", 34480, 34820], ["tanda", 34820, 35420], ["tangan", 35420, 35820], ["di", 35820, 35980], ["hari", 35980, 36140], ["itu", 36140, 36560], ["bisa", 36560, 37000], ["dianggap", 37000, 37540], ["sebagai", 37540, 37820], ["persetujuan.", 37820, 38660]], 23620), yellow: ["MENANDATANGANI", "TANDA"] },
    { start: 928, end: 1449, words: timedCaptions([["Karena", 38660, 39380], ["menurut", 39380, 39980], ["Undang-undang", 39980, 40660], ["Nomor", 40660, 40980], ["dua", 40980, 41100], ["puluh", 41100, 41220], ["tujuh", 41220, 41340], ["tahun", 41340, 42100], ["dua", 42100, 42316], ["ribu", 42316, 42532], ["dua", 42532, 42748], ["puluh", 42748, 42964], ["enam,", 42964, 43180], ["Pasal", 43180, 44040], ["dua", 44040, 44292], ["ratus", 44292, 44544], ["dua", 44544, 44796], ["puluh", 44796, 45048], ["delapan", 45048, 45300], ["ayat", 45300, 45700], ["tujuh:", 45700, 46000], ["PHK", 46000, 47060], ["tanpa", 47060, 47440], ["kesepakatan", 47440, 48200], ["atau", 48200, 48760], ["tanpa", 48760, 49140], ["putusan", 49140, 49480], ["pengadilan", 49480, 49960], ["hubungan", 49960, 50400], ["industrial", 50400, 50660], ["yang", 50660, 51160], ["berkekuatan", 51160, 51680], ["hukum", 51680, 51980], ["tetap,", 51980, 52620], ["batal", 52620, 53280], ["demi", 53280, 53460], ["hukum.", 53460, 53920], ["Artinya", 53920, 54700], ["PHK", 54700, 55440], ["itu", 55440, 55660], ["dianggap", 55660, 56060], ["tidak", 56060, 56280], ["pernah", 56280, 56620], ["terjadi.", 56620, 57120], ["Perusahaan", 57120, 58280], ["wajib", 58280, 58760], ["mempekerjakan", 58760, 59340], ["kembali", 59340, 59760], ["pekerjanya.", 59760, 60360]], 38660), yellow: ["PASAL", "BATAL"] },
    { start: 1449, end: 1683, words: timedCaptions([["Sebelum", 60360, 61180], ["PHK,", 61180, 61720], ["perusahaan", 61720, 62860], ["wajib", 62860, 63320], ["merundingkan", 63320, 63840], ["dulu", 63840, 64080], ["secara", 64080, 64480], ["bipartit", 64480, 65100], ["paling", 65100, 65520], ["lama", 65520, 65880], ["tiga", 65880, 66180], ["puluh", 66180, 66480], ["hari", 66480, 66820], ["kerja.", 66820, 67300], ["dan", 67300, 67680], ["selama", 67680, 68000], ["proses", 68000, 68500], ["upah", 68500, 69240], ["tetap", 69240, 69540], ["dibayar.", 69540, 70120]], 60360), yellow: ["BIPARTIT", "UPAH"] },
    { start: 1683, end: 1952, words: timedCaptions([["Jadi", 70120, 70920], ["kalau", 70920, 71320], ["kamu", 71320, 71660], ["dipecat", 71660, 72080], ["lewat", 72080, 72300], ["WhatsApp", 72300, 72720], ["jangan", 72720, 73280], ["langsung", 73280, 73580], ["pergi.", 73580, 73940], ["tanyakan", 73940, 74940], ["mana", 74940, 75700], ["kesepakatannya", 75700, 76600], ["mana", 76600, 77320], ["putusannya?", 77320, 78020], ["karena", 78020, 78660], ["tanpa", 78660, 79020], ["itu", 79020, 79320], ["PHK-mu", 79320, 80260], ["batal", 80260, 80760], ["demi", 80760, 80920], ["hukum.", 80920, 81260]], 70120), yellow: ["WHATSAPP", "BATAL"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep31.mp3")} />
      <Sequence durationInFrames={115}>
        <Shot01 dur={115} />
      </Sequence>
      <Sequence from={115} durationInFrames={113}>
        <Shot02 dur={113} />
      </Sequence>
      <Sequence from={228} durationInFrames={166}>
        <Shot03 dur={166} />
      </Sequence>
      <Sequence from={394} durationInFrames={173}>
        <Shot04 dur={173} />
      </Sequence>
      <Sequence from={567} durationInFrames={361}>
        <Shot05 dur={361} />
      </Sequence>
      <Sequence from={928} durationInFrames={521}>
        <Shot06 dur={521} />
      </Sequence>
      <Sequence from={1449} durationInFrames={234}>
        <Shot07 />
      </Sequence>
      <Sequence from={1683}>
        <Shot08 dur={269} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
