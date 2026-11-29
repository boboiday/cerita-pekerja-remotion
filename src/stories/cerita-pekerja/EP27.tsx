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
 * EP27 — "Dilarang Menikah" (24 fps, 1080x1920, 72,96 detik).
 * Format >60 detik (naskah 150 kata, pita 140–150; pace 0,48 dtk/kata).
 * Wulan Ayu, 25 th, kasir minimarket di Yogyakarta, 3 tahun kerja,
 * gaji Rp3.200.000/bulan. Tunangannya Bagas, staf gudang di toko yang
 * sama. HRD menyodorkan peraturan perusahaan: menikah sesama karyawan,
 * salah satu harus resign — padahal Wulan tidak pernah telat, tidak
 * pernah ditegur, nilainya selalu bagus.
 * Saksi: Sari, kasir senior — 5 tahun lalu disuruh resign juga
 * gara-gara menikah dengan kasir shift malam.
 * Hukum: UU 13/2003 Pasal 153 ayat (1) huruf d (PHK karena menikah
 * dilarang) + huruf f (ikatan perkawinan sesama karyawan) + ayat (2)
 * (PHK batal demi hukum, wajib mempekerjakan kembali) + Putusan MK
 * 13/PUU-XV/2017 (pengecualian huruf f dihapus — peraturan perusahaan
 * tidak bisa melegalkan larangan).
 * CAVEAT (lihat research.txt): yang batal demi hukum adalah PHK-nya;
 * perusahaan BOLEH mengatur penempatan (beda shift/divisi) untuk
 * konflik kepentingan, tapi TIDAK BOLEH melarang menikah atau memaksa
 * resign. Klausul larangan di kontrak tidak mengikat meski sudah
 * ditandatangani.
 * VO: Sulafat 72,96 dtk (public/voice_over_ep27.mp3). 6 baris.
 * Word timings dari alignment.json faster-whisper small (148 token;
 * koreksi: "Ulan"->Wulan x4, "risaing"/"risen"->resign,
 * "mini"+"market"->"minimarket", "staff"->staf, digit -> kata terucap).
 * 8 shot, beat saksi Sari (S05), kartu hukum S07 langsung pakai dimensi
 * final EP22 (top 60, font 28, margin 18, padding 20/24).
 * Render: GitHub Actions. Set: minimarket Yogyakarta (digambar inline —
 * meja kasir + rak + papan "MINIMARKET") + jalan pagi Yogyakarta
 * (parallax) + ruang HRD (OfficeBg).
 */

export const EP27_TOTAL = 1751; // 72,96 s @ 24 fps

/** Wulan: hijab krem (hood kit) + apron merah + name tag "WULAN". */
const WULAN: Look = { body: "#c0241c", pants: "#1d1d1f", hood: "#e8dcc0", nameTag: "WULAN" };
/** Sari: model Putri, apron teal + name tag "SARI" (beda dari Wulan). */
const SARI: Look = { body: "#2e7d7b", pants: "#1d1d1f", bun: true, hair: "#2a1a12", nameTag: "SARI" };
/** HRD: jas gelap + dasi + name tag "HRD". */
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

/** Minimarket Yogyakarta (digambar inline): papan MINIMARKET + pintu
 * kaca + rak dagangan. Dinding sampai y=1400 (lantai digambar shot). */
const MinimarketBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#f2e8d5" />
    {/* lampu plafon */}
    <rect x={120} y={60} width={300} height={40} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    <rect x={660} y={60} width={300} height={40} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
    {/* papan nama MINIMARKET */}
    <rect x={260} y={140} width={560} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={206} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">MINIMARKET</text>
    {/* pintu kaca geser kiri */}
    <rect x={60} y={300} width={330} height={820} fill="#bfe3f2" stroke={C.ink} strokeWidth={7} />
    <line x1={225} y1={300} x2={225} y2={1120} stroke={C.ink} strokeWidth={5} />
    <line x1={60} y1={710} x2={390} y2={710} stroke={C.ink} strokeWidth={5} />
    <circle cx={330} cy={400} r={40} fill="#ffe9a8" stroke={C.ink} strokeWidth={4} />
    <rect x={90} y={760} width={110} height={150} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} transform="rotate(-3 145 835)" />
    <text x={145} y={800} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle" transform="rotate(-3 145 835)">BUKA</text>
    <text x={145} y={830} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#6b675f" textAnchor="middle" transform="rotate(-3 145 835)">07.00–22.00</text>
    {/* rak kanan: 3 tingkat + produk warna-warni */}
    <g>
      <rect x={700} y={520} width={320} height={20} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
      <rect x={700} y={760} width={320} height={20} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
      <rect x={700} y={1000} width={320} height={20} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
      {[726, 786, 846, 906, 966].map((x, i) => (
        <g key={x}>
          <rect x={x} y={440 + (i % 2) * 8} width={34} height={80} rx={8} fill={["#3f7a4a", "#28518b", "#c0241c", "#e2a748", "#8a5bb5"][i]} stroke={C.ink} strokeWidth={4} />
          <rect x={x + 8} y={424 + (i % 2) * 8} width={18} height={18} fill="#1d1d1f" stroke={C.ink} strokeWidth={3} />
        </g>
      ))}
      {[726, 806, 886, 966].map((x, i) => (
        <rect key={x} x={x} y={676} width={64} height={84} fill={["#e2a748", "#c0241c", "#28518b", "#3f7a4a"][i]} stroke={C.ink} strokeWidth={4} transform={i === 2 ? "rotate(8 918 718)" : undefined} />
      ))}
      {[726, 806, 886, 966].map((x, i) => (
        <rect key={x} x={x} y={916} width={64} height={84} fill={["#28518b", "#3f7a4a", "#e2a748", "#c0241c"][i]} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
  </g>
);

/** Meja kasir (digambar di depan karakter = kasir berdiri di belakangnya).
 * Titik (0,0) = tengah atas meja. */
const CashierCounter: React.FC<{ register?: boolean }> = ({ register = true }) => (
  <g>
    <rect x={-360} y={0} width={720} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-340} y={26} width={680} height={224} fill="#4a3428" />
    {/* mesin kasir */}
    {register ? (
    <g transform="translate(230,-96)">
      <rect x={-70} y={-40} width={140} height={96} rx={8} fill="#3a3a3f" stroke={C.ink} strokeWidth={5} />
      <rect x={-52} y={-28} width={104} height={34} rx={4} fill="#7ee0a3" stroke={C.ink} strokeWidth={3} />
      <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill="#1d1d1f" textAnchor="middle">Rp3.200.000</text>
      <rect x={-52} y={16} width={104} height={26} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    </g>
    ) : null}
  </g>
);

/** Surat HRD / peraturan perusahaan (di meja kasir S01, di tangan S08a).
 * Titik (0,0) = tengah surat. */
const HrdLetter: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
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
      <text x={0} y={-198} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#fdf8ea" textAnchor="middle">SURAT HRD</text>
      <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">PERATURAN PERUSAHAAN</text>
      <line x1={-150} y1={-100} x2={150} y2={-100} stroke={C.ink} strokeWidth={3} opacity={0.5} />
      <text x={0} y={-40} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">MENIKAH SESAMA</text>
      <text x={0} y={0} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">KARYAWAN</text>
      <rect x={-140} y={50} width={280} height={70} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 85)" />
      <text x={0} y={96} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle" transform="rotate(-4 0 85)">SALAH SATU RESIGN</text>
      <text x={0} y={170} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">BERLAKU SEJAK DITANDATANGANI</text>
    </g>
  );
};

/** Amplop gaji Wulan: Rp3.200.000 (di meja S04). Titik (0,0) = tengah amplop. */
const SalaryEnvelope: React.FC<{ mini?: boolean }> = ({ mini = false }) => {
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
      <text x={0} y={-44} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill={C.ink} textAnchor="middle">GAJI</text>
      <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#c0241c" textAnchor="middle">Rp3.200.000</text>
      <text x={0} y={56} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">SEBULAN — 3 TAHUN KERJA</text>
    </g>
  );
};

/** Foto lama Sari di kasir shift malam (S05). Titik (0,0) = tengah foto. */
const OldPhoto: React.FC = () => (
  <g>
    <rect x={-110} y={-140} width={220} height={280} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} transform="rotate(-4 0 0)" />
    <rect x={-90} y={-120} width={180} height={180} fill="#2a3550" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 0)" />
    <circle cx={0} cy={-40} r={34} fill="#f5c9a0" stroke={C.ink} strokeWidth={4} transform="rotate(-4 0 -40)" />
    <circle cx={0} cy={-62} r={26} fill="#2a1a12" transform="rotate(-4 0 -62)" />
    <text x={0} y={100} fontFamily={FONT.mono} fontWeight={800} fontSize={20} fill={C.ink} textAnchor="middle" transform="rotate(-4 0 100)">5 THN LALU</text>
    <text x={0} y={126} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle" transform="rotate(-4 0 126)">SHIFT MALAM</text>
  </g>
);

/** Tas jinjing Wulan (S02/S08a). Titik (0,0) = tengah atas tas. */
const ToteBag: React.FC = () => (
  <g>
    <path d="M-22,0 Q-22,-34 0,-34 Q22,-34 22,0" fill="none" stroke={C.ink} strokeWidth={6} />
    <rect x={-34} y={0} width={68} height={78} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <rect x={-34} y={0} width={68} height={18} rx={8} fill="#6b4423" />
  </g>
);

/** Map cokelat berlabel PASAL 153 (di meja S06, di tangan S08a). */
const PasalFolder: React.FC<{ big?: boolean }> = ({ big = false }) => (
  <g>
    <rect x={-60} y={-80} width={120} height={160} rx={8} fill="#8a5a34" stroke={C.ink} strokeWidth={6} />
    <rect x={-60} y={-80} width={120} height={34} rx={8} fill="#6b4423" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">PASAL</text>
    <text x={0} y={10} fontFamily={FONT.mono} fontWeight={800} fontSize={big ? 26 : 22} fill="#fdf8ea" textAnchor="middle">153</text>
    <line x1={-44} y1={40} x2={44} y2={40} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
    <line x1={-44} y1={58} x2={44} y2={58} stroke="#fdf8ea" strokeWidth={4} opacity={0.7} />
  </g>
);

/** Kartu nama di meja: "WULAN — KASIR MINIMARKET" (default). */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "WULAN", role = "KASIR MINIMARKET" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (0–209): minimarket Yogyakarta. Wulan di belakang meja kasir
 * menatap surat HRD; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–60f): Wulan menatap surat. Beat 2 (60f+): bubble muncul. Beat 3 (100f+): big text.
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#f7f1e3">
        <MinimarketBg />
        <Stick x={400} floor={FLOOR} scale={0.95} look={WULAN} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood={frame < 120 ? "worried" : "shocked"} lookAt={0.8} />
        {/* meja kasir di depan Wulan + surat HRD di atasnya */}
        <g transform="translate(540,1150)">
          <CashierCounter register={false} />
        </g>
        <g transform="translate(700,1060) scale(0.55)">
          <HrdLetter />
        </g>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
      </Canvas>
      {/* bubble (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Menikah dengan sesama karyawan — salah satu harus resign
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>surat HRD di meja kasir • Yogyakarta</div>
      </div>
      <KineticText words={["MENIKAH =", "HARUS RESIGN?"]} at={100} stagger={3} top={520} fontSize={72} accent={["MENIKAH =", "HARUS RESIGN?"]} />
    </Camera>
  );
};

/** Shot 2 (209–552): tracking shot jalan pagi Yogyakarta. Wulan jalan
 * penuh kiri -> kanan membawa tas, parallax 2 lapis, papan MINIMARKET. */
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
        {/* papan minimarket Yogyakarta */}
        <g>
          <rect x={760} y={1080} width={260} height={320} fill="#23282e" stroke={C.ink} strokeWidth={5} />
          <text x={890} y={1170} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea" textAnchor="middle">MINIMARKET</text>
          <text x={890} y={1215} fontFamily={FONT.mono} fontWeight={800} fontSize={28} fill="#fdf8ea" textAnchor="middle">YOGYAKARTA</text>
        </g>
        <Stick x={x} floor={FLOOR} scale={0.95} look={WULAN} pose={pose} mood="hopeful" lookAt={lookRight ? 1 : 0.5} holdF={<g transform="translate(30,10)"><ToteBag /></g>} />
      </Canvas>
      <KineticText words={["KASIR,", "3 TAHUN KERJA"]} at={60} stagger={3} top={680} fontSize={64} accent={["KASIR,", "3 TAHUN KERJA"]} />
    </Camera>
  );
};

/** Shot 3 (552–730): ruang HRD minimarket siang. Wulan berhadapan dengan
 * HRD, surat peraturan di atas meja. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const m = frame < 60 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <OfficeBg />
        {/* meja + surat HRD di atasnya */}
        <rect x={300} y={1180} width={420} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
        <rect x={320} y={1206} width={380} height={194} fill="#4a3428" />
        <g transform="translate(600,1120) scale(0.5)">
          <HrdLetter />
        </g>
        <g transform="translate(430,1330)">
          <NameCard name="WULAN" role="KASIR MINIMARKET" />
        </g>
        <g transform="translate(640,1330)">
          <NameCard name="HRD" role="PERSONALIA" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Stick
          x={340}
          floor={FLOOR}
          scale={0.95}
          look={WULAN}
          pose={{ ...STAND, armF: [0.9, 0.4], armB: [0.3, 0.5], lean: 0.08, headTilt: frame >= 60 ? 0.12 : 0 }}
          mood={m}
          lookAt={0.8}
        />
        <Stick x={820} floor={FLOOR} scale={0.95} look={HRD} pose={{ ...STAND, armF: [1.2, 0.15], armB: [0.2, 0.1], lean: -0.03, headTilt: -0.08 }} mood="angry" lookAt={-0.8} />
      </Canvas>
      <KineticText words={["PILIH MENIKAH", "ATAU KERJA"]} at={60} stagger={3} top={420} fontSize={54} accent={["PILIH MENIKAH", "ATAU KERJA"]} />
    </Camera>
  );
};

/** Shot 4 (730–862): close-up meja kasir. Wulan menghitung gaji di amplop
 * — Rp3,2 jt taruhannya. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Beat 1 (0–25f): amplop besar. Beat 2 (25f+): bubble hitungan muncul.
  const bubble = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  const m = frame < 40 ? "worried" : "sad";
  return (
    <Camera dur={dur} move="push-in" amount={0.08} origin="50% 45%">
      <Canvas bg="#f7f1e3">
        <MinimarketBg />
        {/* amplop gaji di meja */}
        <g transform="translate(540,1120)">
          <SalaryEnvelope />
        </g>
        <g transform="translate(290,1280)">
          <NameCard />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={WULAN} pose={{ ...STAND, armF: [0.5, 0.6], armB: [0.35, 0.55], lean: -0.02, headTilt: 0.1 }} mood={m} lookAt={1} holdF={<SalaryEnvelope mini />} />
      </Canvas>
      {/* bubble hitungan (HTML, terbaca) */}
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Rp3,2 jt — TARUHANNYA
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>gaji sebulan, 3 tahun kerja</div>
      </div>
      <KineticText words={["3 TAHUN KERJA,", "TARUHANNYA"]} at={30} stagger={3} top={520} fontSize={72} accent={["3 TAHUN KERJA,", "TARUHANNYA"]} />
    </Camera>
  );
};

/** Shot 5 (862–1073): Sari di kasir sebelah, menggeleng sambil menunjuk
 * foto lamanya di kasir shift malam. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const mood = frame < 85 ? "sad" : "worried";
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <MinimarketBg />
        {/* foto lama Sari di atas meja kasir */}
        <g transform="translate(540,1100) scale(0.8)">
          <OldPhoto />
        </g>
        <g transform="translate(480,1280)">
          <NameCard name="SARI" role="KASIR SENIOR" />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
        <Stick x={300} floor={FLOOR} scale={1.15} look={WULAN} pose={{ ...STAND, armF: [0.5, 0.5], armB: [0.2, 0.1], lean: 0.02, headTilt: 0.12 }} mood="worried" lookAt={1} />
        <Stick x={780} floor={FLOOR} scale={1.15} look={SARI} pose={{ ...STAND, armF: [0.9, 0.3], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.06 }} mood={mood} lookAt={-0.6} />
      </Canvas>
      <KineticText words={["SARI JUGA", "DISURUH RESIGN"]} at={30} stagger={3} top={420} fontSize={64} accent={["DISURUH RESIGN"]} />
    </Camera>
  );
};

/** Shot 6 (1073–1243): meja malam. Wulan mengangkat map PASAL 153; big text kinetik. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  // Beat 1 (0–50f): jalan masuk ke meja. Beat 2 (50–170f): angkat map pasal + big text.
  const walking = frame < 50;
  const x = walking ? interpolate(frame, [0, 50], [80, 420], { extrapolateRight: "clamp" }) : 420;
  const pose: Pose = walking
    ? walk((x - 80) / walkCycle(0.9, 0.95), 0.9)
    : { ...STAND, armF: [1.0, 0.25], armB: [0.2, 0.1], lean: -0.04, headTilt: -0.08 };
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 45%">
      <Canvas bg="#2f2122">
        <HomeInteriorBg night />
        {/* meja + lampu meja + map pasal */}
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
          look={WULAN}
          pose={pose}
          mood="determined"
          lookAt={0.5}
          holdF={frame >= 50 ? <PasalFolder /> : undefined}
        />
      </Canvas>
      <KineticText words={["PHK KARENA", "MENIKAH = BATAL"]} at={50} stagger={3} top={420} fontSize={60} accent={["PHK KARENA", "MENIKAH = BATAL"]} />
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

/** Shot 7 (1243–1389): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP22 (top 60, font 28). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  // Wulan menunjuk item 1-2 (0–50f), lalu 3-4 (50–100f), item 5 tercentang (100f+).
  const pointY = frame < 50 ? 0 : frame < 100 ? 1 : 2;
  return (
    <AbsoluteFill style={{ background: "#1e2436" }}>
      {/* Wulan kiri menunjuk kartu */}
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <StickDefs />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <Stick
          x={250}
          floor={FLOOR}
          scale={0.95}
          look={WULAN}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PASAL 153</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>UU 13/2003 · PHK KARENA MENIKAH DILARANG</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Pengusaha dilarang PHK karena pekerja menikah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(UU 13/2003 Pasal 153 ayat 1 huruf d)</div>
        </LawItem>
        <LawItem at={25}>
          PHK karena menikah sesama karyawan juga dilarang
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 153 ayat 1 huruf f)</div>
        </LawItem>
        <LawItem at={50}>
          PHK seperti itu batal demi hukum, pekerja wajib dipekerjakan kembali
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 153 ayat 2)</div>
        </LawItem>
        <LawItem at={75}>
          MK 2017 hapus pengecualian — peraturan perusahaan tidak bisa melegalkan larangan
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Putusan MK 13/PUU-XV/2017)</div>
        </LawItem>
        <LawItem at={100}>
          Perusahaan boleh atur penempatan, bukan melarang menikah
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(batas yang sah)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–110): Wulan jalan kembali membawa surat HRD. */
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
          look={WULAN}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(40,10)"><HrdLetter mini /></g>}
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–252): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Menikah itu hak, bukan alasan dipecat.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Pernah dilarang menikah di tempat kerja? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1389–1751): kembali -> end card. */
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

export const EP27: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 209, words: timedCaptions([["Wulan", 0, 660], ["menatap", 660, 1300], ["surat", 1300, 1700], ["dari", 1700, 2020], ["HRD", 2020, 2620], ["di", 2620, 2880], ["meja", 2880, 3180], ["kasir", 3180, 3640], ["menikah", 4060, 4700], ["dengan", 4700, 4960], ["sesama", 4960, 5440], ["karyawan,", 5440, 6020], ["salah", 6500, 6740], ["satu", 6740, 7260], ["harus", 7260, 7660], ["resign.", 7660, 8360]], 0), yellow: ["KASIR", "RESIGN"] },
    { start: 209, end: 552, words: timedCaptions([["Wulan,", 8720, 9120], ["dua", 9580, 9773], ["puluh", 9773, 9967], ["lima", 9967, 10160], ["tahun,", 10160, 10760], ["kasir", 11460, 11800], ["minimarket", 11800, 12300], ["di", 12300, 12520], ["Yogyakarta,", 12520, 13080], ["sudah", 13620, 14000], ["tiga", 14000, 14240], ["tahun", 14240, 14540], ["kerja", 14540, 14900], ["di", 14900, 15040], ["sana.", 15040, 15260], ["Gajinya", 16120, 16660], ["tiga", 16660, 17180], ["juta", 17180, 17620], ["dua", 17620, 17800], ["ratus", 17800, 17980], ["ribu", 17980, 18480], ["sebulan.", 18480, 19000], ["Tunangannya", 19940, 20440], ["Bagas,", 20440, 20940], ["staf", 21440, 21700], ["gudang", 21700, 22120], ["di", 22120, 22320], ["toko", 22320, 22600], ["yang", 22600, 22740], ["sama.", 22740, 23000]], 8720), yellow: ["YOGYAKARTA", "BAGAS"] },
    { start: 552, end: 730, words: timedCaptions([["HRD", 23000, 24000], ["memanggilnya", 24000, 24620], ["kemarin,", 24620, 25180], ["pilih", 25560, 25940], ["menikah", 25940, 26520], ["atau", 26520, 26820], ["tetap", 26820, 27120], ["kerja,", 27120, 27600], ["katanya", 27900, 28440], ["itu", 28440, 28780], ["peraturan", 28780, 29260], ["perusahaan.", 29260, 29980]], 23000), yellow: ["MENIKAH", "KERJA"] },
    { start: 730, end: 862, words: timedCaptions([["Padahal", 30400, 30980], ["Wulan", 30980, 31300], ["tidak", 31300, 31500], ["pernah", 31500, 31760], ["telat,", 31760, 32220], ["tidak", 32640, 32840], ["pernah", 32840, 33100], ["ditegur,", 33100, 33680], ["nilainya", 34160, 34600], ["selalu", 34600, 35000], ["bagus.", 35000, 35440]], 30400), yellow: ["TELAT", "BAGUS"] },
    { start: 862, end: 1073, words: timedCaptions([["Di", 35920, 36120], ["kasir", 36120, 36500], ["sebelah,", 36500, 37080], ["Sari", 37600, 37880], ["cuma", 37880, 38100], ["menggeleng.", 38100, 38660], ["Lima", 39040, 39280], ["tahun", 39280, 39560], ["lalu,", 39560, 40080], ["Sari", 40300, 40600], ["disuruh", 40600, 40980], ["resign", 40980, 41260], ["juga", 41260, 41600], ["gara-gara", 42160, 42720], ["menikah", 42720, 43260], ["dengan", 43260, 43400], ["kasir", 43400, 43820], ["shift", 43820, 44020], ["malam.", 44020, 44440]], 35920), yellow: ["SARI", "RESIGN"] },
    { start: 1073, end: 1243, words: timedCaptions([["Undang-Undang", 44720, 45440], ["Nomor", 45440, 45820], ["tiga", 45820, 46090], ["belas", 46090, 46360], ["Tahun", 46360, 46740], ["dua", 46740, 47000], ["ribu", 47000, 47260], ["tiga,", 47260, 47520], ["Pasal", 48020, 48380], ["seratus", 48380, 48675], ["lima", 48675, 48970], ["puluh", 48970, 49265], ["tiga", 49265, 49560], ["ayat", 49560, 50000], ["satu", 50000, 50340], ["huruf", 50340, 50840], ["d", 50840, 51080], ["dan", 51080, 51460], ["f.", 51460, 51800]], 44720), yellow: ["PASAL", "153"] },
    { start: 1243, end: 1389, words: timedCaptions([["PHK", 51800, 52580], ["karena", 52580, 52860], ["menikah", 52860, 53400], ["batal", 53400, 53880], ["demi", 53880, 54100], ["hukum,", 54100, 54540], ["pengusaha", 54880, 55320], ["wajib", 55320, 55840], ["mempekerjakan", 55840, 56460], ["kembali", 56460, 56920], ["pekerja.", 56920, 57620]], 51800), yellow: ["BATAL", "PEKERJA"] },
    { start: 1389, end: 1751, words: timedCaptions([["Wulan", 57880, 58300], ["datang", 58300, 58840], ["keesokan", 58840, 59280], ["harinya", 59280, 59720], ["membawa", 59720, 60360], ["surat", 60360, 60680], ["itu", 60680, 60940], ["menikah", 61280, 61700], ["itu", 61700, 61960], ["hak,", 61960, 62440], ["bukan", 62760, 63040], ["alasan", 63040, 63420], ["dipecat,", 63420, 63920], ["dan", 64400, 64460], ["peraturan", 64460, 64860], ["perusahaan", 64860, 65540], ["tidak", 65540, 65940], ["bisa", 65940, 66280], ["mengalahkan", 66280, 66860], ["undang-undang.", 66860, 67460], ["Pernah", 67660, 68020], ["dilarang", 68020, 68360], ["menikah", 68360, 68740], ["di", 68740, 68820], ["tempat", 68820, 69040], ["kerja?", 69040, 69400], ["Ceritain", 69680, 70040], ["di", 70040, 70180], ["komen.", 70180, 70360], ["Karena", 70760, 71040], ["setiap", 71040, 71480], ["pekerja", 71480, 71920], ["punya", 71920, 72280], ["cerita.", 72280, 72660]], 57880), yellow: ["HAK", "CERITA"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep27.mp3")} />
      <Sequence durationInFrames={209}>
        <Shot01 dur={209} />
      </Sequence>
      <Sequence from={209} durationInFrames={343}>
        <Shot02 dur={343} />
      </Sequence>
      <Sequence from={552} durationInFrames={178}>
        <Shot03 dur={178} />
      </Sequence>
      <Sequence from={730} durationInFrames={132}>
        <Shot04 dur={132} />
      </Sequence>
      <Sequence from={862} durationInFrames={211}>
        <Shot05 dur={211} />
      </Sequence>
      <Sequence from={1073} durationInFrames={170}>
        <Shot06 dur={170} />
      </Sequence>
      <Sequence from={1243} durationInFrames={146}>
        <Shot07 />
      </Sequence>
      <Sequence from={1389}>
        <Shot08 dur={362} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
