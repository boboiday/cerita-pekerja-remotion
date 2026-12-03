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
 * EP37 — "Bos Ancam Sebar Namamu" (REMIX EP35) (24 fps, 1080x1920, 73,277 detik).
 * Format >60 detik (naskah 149 kata narasi / 159 kata TTS; pace 0,461 dtk/kata).
 * Andi Saputra, 27 th, kurir paket di Bogor, 4 tahun kerja,
 * gaji Rp3.900.000/bulan. Kepala cabang mengancam: resign, namamu saya
 * sebar ke semua ekspedisi — nama Andi benar-benar dibagikan ke grup
 * chat antar-cabang, lengkap dengan foto dan tulisan 'jangan terima
 * kurir ini'. Paklaringnya ditahan. Danu, rekan satu tim Andi, melihat
 * pesan itu tersebar di grup. Andi tidak menunggu dipecat: ia yang
 * mengajukan PHK — karena alasannya ancaman, pesangonnya dua kali lipat.
 * Bukti: rekaman ancaman + tangkapan layar grup chat.
 * Hukum: UU 27/2026 Pasal 231 huruf g angka 1 — pemberi kerja yang
 * mengancam pekerja memberi pekerja hak mengajukan PHK ("menganiaya,
 * menghina secara kasar, atau mengancam Pekerja/Buruh" — VERBATIM,
 * cek ulang JDIH 3 Des 2026 ~07:30 WIB terhadap teks resmi UU 27/2026,
 * SALINAN LN 2026 (179), TLN 7222, + spplaw.id + peraturan.info);
 * Pasal 241 ayat (1): PHK karena ancaman = pesangon 2x + UPMK 1x + UPH
 * (VERBATIM, cek yang sama). KUHPerdata Pasal 1602z — paklaring
 * (BUKAN UU 27/2026, label terpisah). UU 27/2026 berlaku 28 Okt 2026
 * (kutip UU 27/2026 saja, mencabut UU 13/2003).
 * JUJUR SOAL HUKUM: kata "blacklist" TIDAK ADA di UU 27/2026 —
 * episode ini tidak mengklaim ada pasal anti-blacklist; ancamannya
 * sendiri adalah pelanggaran (Pasal 231 huruf g angka 1).
 * VO: 73,277 dtk (public/voice_over_ep37.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, 0x 429, atempo 1.06.
 * Word timings dari caps_ep37.json (159 kata — jangan ketik ulang
 * timing manual, pakai verbatim dari file itu).
 * 8 shot, batas frame dari word timing aktual: 0/150/383/697/891/
 * 1072/1389/1555/1759. Narasi baris 7 (S07, kartu hukum) + baris 8
 * (S08, outro) mengikuti shot boundaries di atas.
 * Kartu hukum S07 langsung pakai dimensi final EP34/EP35/EP36 (card
 * left 400, top 60, width 620, font 28) tapi item reveal dirapatkan ke
 * 0/32/64/96/128 karena shot S07 hanya 166 frame.
 * GERAKAN (BARU EP37 — perintah Avenir 3 Des 05:12 WIB soal EP36:
 * "characternya tidak ada gerakan"): setiap <Stick> dibungkus <Idle>
 * — napas naik-turun ±4px siklus 2 dtk (48 frame, sine easeInOut
 * looping), miring badan halus ±1,2° di sekitar kaki; latar ikut
 * <BgDrift> berlawanan arah ±1px (parallax); kamera push-in pelan
 * tetap jalan; teks KineticText masuk bertahap (sudah ada).
 * Pakai art/model Andi EP35 SAJA — tanpa art karakter baru, tanpa
 * sprite kedip (tidak ada art kedip untuk Andi).
 * Render: GitHub Actions.
 * Set: gudang cabang ekspedisi Bogor (rak paket + motor kurir) +
 * ruangan kepala cabang + gerbang cabang.
 */

export const EP37_TOTAL = 1759; // 73,277 s @ 24 fps

/** Andi: model EP35 — jaket kurir hijau tua + celana hitam + rambut
 * hitam + name tag "ANDI". Helm kuning dipegang di tangan (prop). */
const ANDI: Look = { body: "#2f5d3a", limbs: "#8a8f98", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "ANDI" };

/** Pak Prasetyo: kepala cabang, sosok otoritas — kemeja batik cokelat,
 * tanpa name tag. */
const PRASETYO: Look = { body: "#6b4a38", limbs: "#6b4a38", pants: "#1d1d1f", hair: "#1d1d1f" };

/** Danu: kurir rekan satu tim Andi — jaket kurir hijau tua + name tag
 * "DANU". */
const DANU: Look = { body: "#2f5d3a", limbs: "#8a8f98", pants: "#1d1d1f", hair: "#1d1d1f", nameTag: "DANU" };

const FLOOR = 1400;

/** Gerakan idle (BARU EP37): napas ±4px siklus 48 frame (~2 dtk, sine
 * = easeInOut looping) + miring badan ±1,2° di sekitar titik kaki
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
 * frame (Canvas bg = warna dinding yang sama). */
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

/** Motor kurir (siluet, digambar di latar). Titik (0,0) = tengah motor. */
const Motorbike: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <g transform={flip ? "scale(-1,1)" : undefined}>
    <circle cx={-95} cy={55} r={42} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <circle cx={-95} cy={55} r={18} fill="#8a8f98" stroke={C.ink} strokeWidth={4} />
    <circle cx={95} cy={55} r={42} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <circle cx={95} cy={55} r={18} fill="#8a8f98" stroke={C.ink} strokeWidth={4} />
    <path d="M-95,55 L-30,-10 L40,-10 L95,55" fill="none" stroke="#2f5d3a" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-30,-10 L-55,-55 L10,-55" fill="none" stroke="#2f5d3a" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
    <rect x={-10} y={-70} width={90} height={42} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={5} />
    <rect x={55} y={-30} width={70} height={44} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <line x1={-55} y1={-55} x2={-75} y2={-85} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
  </g>
);

/** Kotak paket di tangan kurir (holdF). Titik (0,0) = tengah kotak. */
const PackageBox: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-70} y={-60} width={140} height={120} rx={6} fill="#c89b5a" stroke={C.ink} strokeWidth={6} />
    <rect x={-12} y={-60} width={24} height={120} fill="#8a6d3b" stroke={C.ink} strokeWidth={3} />
    <rect x={-44} y={-30} width={88} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-2} fontFamily={FONT.mono} fontWeight={800} fontSize={18} fill={C.ink} textAnchor="middle">PAKET</text>
    <text x={0} y={40} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">BOGOR</text>
  </g>
);

/** Helm kuning di tangan Andi (holdB, S01). Titik (0,0) = tengah helm. */
const HelmetProp: React.FC = () => (
  <g transform="rotate(10)">
    <path d="M-62,10 A62,62 0 0 1 62,10 Z" fill="#e2a748" stroke={C.ink} strokeWidth={6} />
    <rect x={-62} y={10} width={124} height={16} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    <rect x={-40} y={-34} width={80} height={26} rx={13} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} opacity={0.9} />
  </g>
);

/** Gudang cabang ekspedisi Bogor, pagi (digambar inline): dinding krem +
 * papan nama merah + rak paket + motor kurir di latar. Dinding sampai
 * y=1400. */
const WarehouseBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8dcc0" />
    {/* jendela pagi */}
    <rect x={120} y={180} width={280} height={340} fill="#f7e8b0" stroke={C.ink} strokeWidth={6} />
    <line x1={260} y1={180} x2={260} y2={520} stroke={C.ink} strokeWidth={4} />
    <line x1={120} y1={350} x2={400} y2={350} stroke={C.ink} strokeWidth={4} />
    <circle cx={200} cy={260} r={34} fill="#e2a748" />
    {/* papan nama ekspedisi */}
    <rect x={460} y={200} width={500} height={92} rx={10} fill="#c0241c" stroke={C.ink} strokeWidth={7} />
    <text x={710} y={262} fontFamily={FONT.mono} fontWeight={800} fontSize={38} fill="white" textAnchor="middle">EKSPEDISI BOGOR</text>
    <text x={710} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={26} fill="#6b675f" textAnchor="middle">— CABANG BOGOR —</text>
    {/* rak paket kiri */}
    <g>
      <rect x={90} y={640} width={260} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[700, 840, 980, 1120].map((y) => (
        <rect key={y} x={110} y={y} width={220} height={10} fill="#4a3428" />
      ))}
      <rect x={120} y={600} width={90} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={220} y={610} width={70} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={130} y={750} width={80} height={80} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={230} y={740} width={70} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={120} y={890} width={90} height={90} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={220} y={900} width={70} height={80} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} transform="rotate(6 255 940)" />
      <rect x={130} y={1030} width={80} height={80} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* rak paket kanan */}
    <g>
      <rect x={760} y={640} width={230} height={560} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
      {[700, 840, 980, 1120].map((y) => (
        <rect key={y} x={780} y={y} width={190} height={10} fill="#4a3428" />
      ))}
      <rect x={790} y={600} width={80} height={90} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={880} y={610} width={70} height={80} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={800} y={750} width={70} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
      <rect x={880} y={740} width={80} height={90} rx={4} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
      <rect x={790} y={890} width={80} height={90} rx={4} fill="#c89b5a" stroke={C.ink} strokeWidth={4} />
      <rect x={890} y={900} width={60} height={80} rx={4} fill="#8a6d3b" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* motor kurir di latar */}
    <g transform="translate(220,1230) scale(0.85)">
      <Motorbike />
    </g>
    <g transform="translate(880,1230) scale(0.85)">
      <Motorbike flip />
    </g>
  </g>
);

/** Kartu nama di meja: "ANDI — KURIR PAKET". */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "ANDI", role = "KURIR PAKET" }) => (
  <g>
    <rect x={-55} y={-22} width={110} height={44} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-4} fontFamily={FONT.mono} fontWeight={800} fontSize={15} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={11} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** HP di tangan (holdF). Titik (0,0) = tengah HP. Layar biru bertuliskan
 * "NAMA DISEBAR" — dipakai S01 (Andi) + S05 (Danu). */
const PhoneProp: React.FC = () => (
  <g transform="rotate(-10)">
    <rect x={-45} y={-85} width={90} height={170} rx={12} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <rect x={-33} y={-65} width={66} height={110} rx={4} fill="#7fb3d5" stroke={C.ink} strokeWidth={3} />
    <text x={0} y={-10} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#1d1d1f" textAnchor="middle">NAMA</text>
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#1d1d1f" textAnchor="middle">DISEBAR</text>
    <circle cx={0} cy={66} r={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Ruangan kepala cabang (digambar inline): dinding krem + pintu + meja +
 * papan nama + HP di meja. Dinding sampai y=1400. */
const BranchHeadBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#d8cfc0" />
    {/* pintu di kanan */}
    <rect x={820} y={300} width={200} height={820} fill="#6b4a38" stroke={C.ink} strokeWidth={6} />
    <rect x={840} y={330} width={160} height={760} fill="#3a2a1e" stroke={C.ink} strokeWidth={4} />
    <rect x={820} y={300} width={90} height={820} fill="#8a5a34" stroke={C.ink} strokeWidth={5} />
    <circle cx={890} cy={760} r={14} fill="#e2a748" stroke={C.ink} strokeWidth={4} />
    <text x={920} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#6b675f" textAnchor="middle">PINTU KELUAR</text>
    {/* papan nama di dinding */}
    <rect x={120} y={240} width={460} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={6} />
    <text x={350} y={292} fontFamily={FONT.mono} fontWeight={800} fontSize={32} fill="#fdf8ea" textAnchor="middle">KEPALA CABANG</text>
    <text x={350} y={330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4" textAnchor="middle">EKSPEDISI BOGOR</text>
    {/* meja kepala cabang */}
    <rect x={140} y={1120} width={800} height={26} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={160} y={1146} width={760} height={254} fill="#4a3428" />
    {/* HP di meja */}
    <g transform="translate(300,1080) rotate(-8)">
      <rect x={-28} y={-50} width={56} height={100} rx={8} fill="#1d1d1f" stroke={C.ink} strokeWidth={4} />
      <rect x={-20} y={-38} width={40} height={64} rx={3} fill="#7fb3d5" stroke={C.ink} strokeWidth={2} />
    </g>
    {/* jam dinding */}
    <circle cx={660} cy={420} r={48} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <line x1={660} y1={420} x2={660} y2={384} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    <line x1={660} y1={420} x2={686} y2={432} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** Map surat pengalaman kerja (S04). Titik (0,0) = tengah map. */
const ExperienceFolder: React.FC = () => (
  <g transform="rotate(-6)">
    <rect x={-140} y={-170} width={280} height={340} rx={8} fill="#8a6d3b" stroke={C.ink} strokeWidth={6} />
    <rect x={-140} y={-170} width={280} height={56} rx={8} fill="#6b4a38" stroke={C.ink} strokeWidth={5} />
    <rect x={-112} y={-80} width={224} height={150} rx={4} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-30} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">SURAT</text>
    <text x={0} y={2} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">PENGALAMAN</text>
    <text x={0} y={34} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill={C.ink} textAnchor="middle">KERJA</text>
    <text x={0} y={132} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#fdf8ea" textAnchor="middle">ANDI SAPUTRA</text>
  </g>
);

/** Layar HP grup chat antar-cabang (S03, close-up). Titik (0,0) = tengah
 * layar. Header grup + foto Andi (lingkaran + name tag) + bubble pesan
 * "jangan terima kurir ini" + stempel "DISEBAR". Digambar besar
 * (skala ~2,4x di shot) supaya terbaca di ukuran juri. */
const GroupChatPhone: React.FC = () => (
  <g>
    {/* badan HP */}
    <rect x={-260} y={-430} width={520} height={860} rx={36} fill="#1d1d1f" stroke={C.ink} strokeWidth={8} />
    <rect x={-236} y={-404} width={472} height={808} rx={24} fill="#dce8d8" stroke={C.ink} strokeWidth={4} />
    {/* header grup */}
    <rect x={-236} y={-404} width={472} height={96} rx={24} fill="#2f5d3a" />
    <rect x={-236} y={-332} width={472} height={24} fill="#2f5d3a" />
    <circle cx={-168} cy={-356} r={30} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <circle cx={-178} cy={-364} r={10} fill="#2f5d3a" stroke={C.ink} strokeWidth={3} />
    <circle cx={-156} cy={-364} r={10} fill="#c0241c" stroke={C.ink} strokeWidth={3} />
    <path d="M-188,-340 A22,16 0 0 1 -148,-340 Z" fill="#2f5d3a" stroke={C.ink} strokeWidth={3} />
    <text x={-122} y={-366} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#fdf8ea">GRUP ANTAR-CABANG</text>
    <text x={-122} y={-330} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#c9c4b4">12 anggota • online</text>
    {/* pesan 1: foto + nama Andi disebar */}
    <g>
      <rect x={-212} y={-280} width={424} height={220} rx={16} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      {/* foto Andi: lingkaran + helm kuning + name tag */}
      <circle cx={-132} cy={-196} r={52} fill="#f2c89b" stroke={C.ink} strokeWidth={5} />
      <path d="M-184,-196 A52,52 0 0 1 -80,-196 Z" fill="#e2a748" stroke={C.ink} strokeWidth={5} />
      <circle cx={-152} cy={-192} r={6} fill={C.ink} />
      <circle cx={-112} cy={-192} r={6} fill={C.ink} />
      <rect x={-168} y={-128} width={72} height={26} rx={4} fill="#2f5d3a" stroke={C.ink} strokeWidth={3} />
      <text x={-132} y={-109} fontFamily={FONT.mono} fontWeight={800} fontSize={16} fill="#fdf8ea" textAnchor="middle">ANDI</text>
      <text x={-52} y={-216} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink}>ANDI SAPUTRA</text>
      <text x={-52} y={-176} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">Kurir paket — Bogor</text>
      <text x={-52} y={-136} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">4 tahun kerja</text>
      <text x={-52} y={-96} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill="#c0241c">10:42 • Kepala Cabang</text>
    </g>
    {/* pesan 2: bubble peringatan */}
    <g>
      <rect x={-212} y={-32} width={424} height={120} rx={16} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
      <text x={0} y={18} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle">jangan terima</text>
      <text x={0} y={62} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#fdf8ea" textAnchor="middle">kurir ini</text>
      <text x={180} y={106} fontFamily={FONT.mono} fontWeight={700} fontSize={18} fill="#f2c89b" textAnchor="end">10:43 ✓✓</text>
    </g>
    {/* stempel DISEBAR */}
    <g transform="rotate(-8)">
      <rect x={-140} y={128} width={280} height={72} rx={10} fill="none" stroke="#c0241c" strokeWidth={6} />
      <text x={0} y={178} fontFamily={FONT.mono} fontWeight={800} fontSize={40} fill="#c0241c" textAnchor="middle">DISEBAR ✕</text>
    </g>
    {/* bilah ketik */}
    <rect x={-212} y={240} width={424} height={64} rx={32} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={-180} y={280} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">Ketik pesan...</text>
    <circle cx={180} cy={272} r={22} fill="#2f5d3a" stroke={C.ink} strokeWidth={4} />
    <path d="M172,258 L194,272 L172,286 Z" fill="#fdf8ea" stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
    {/* tombol home */}
    <circle cx={0} cy={372} r={18} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
  </g>
);

/** Shot 1 (0–150): depan depot ekspedisi Bogor pagi. Andi (shocked)
 * memegang HP (layar "NAMA DISEBAR"), helm di tangan satunya; big text. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = frame < 60 ? 0 : spring({ frame: frame - 60, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.06} origin="50% 55%">
      <Canvas bg="#e8dcc0">
        <BgDrift>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={540}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.3, 0.5], lean: 0.06, headTilt: 0.1 }} mood="shocked" lookAt={0.8} holdF={<g transform="translate(30,10)"><PhoneProp /></g>} holdB={<g transform="translate(-10,10)"><HelmetProp /></g>} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard />
        </g>
      </Canvas>
      <div style={{ position: "absolute", top: 290, left: "50%", transform: `translateX(-50%) scale(${bubble})`, opacity: bubble, width: 860, background: "white", borderRadius: 24, padding: "22px 30px", boxShadow: "0 8px 0 rgba(0,0,0,0.4)", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 32, color: "#c0241c", lineHeight: 1.25 }}>
          Bos ancam sebar namamu?
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, color: "#6b675f", marginTop: 8 }}>Grup ekspedisi, pagi</div>
      </div>
      <KineticText words={["BOS ANCAM", "SEBAR NAMAMU?"]} at={100} stagger={3} top={520} fontSize={64} accent={["BOS ANCAM", "SEBAR NAMAMU?"]} />
    </Camera>
  );
};

/** Shot 2 (150–383): ruangan kepala cabang. Pak Prasetyo (stern)
 * menunjuk ke arah pintu, Andi menunduk di latar; big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <BgDrift phase={24}>
          <BranchHeadBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.8} look={ANDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.15, headTilt: 0.2 }} mood="sad" lookAt={0.8} />
        </Idle>
        <Idle x={700} phase={24}>
          <Stick x={700} floor={FLOOR} scale={1.05} look={PRASETYO} pose={{ ...STAND, armF: [1.35, 0.12], armB: [0.2, 0.1], lean: 0.02, headTilt: -0.04 }} mood="angry" lookAt={0.5} />
        </Idle>
      </Canvas>
      <KineticText words={["RESIGN?", "NAMAMU DISEBAR"]} at={70} stagger={3} top={420} fontSize={56} accent={["RESIGN?", "NAMAMU DISEBAR"]} />
    </Camera>
  );
};

/** Shot 3 (383–697): close-up layar HP — grup chat antar-cabang, foto
 * Andi + pesan "jangan terima kurir ini". HP melayang halus (±3px,
 * siklus 3 dtk); Andi cemas di kanan menatap layar; big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const floatY = Math.sin((frame / 72) * Math.PI * 2) * 3;
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#2f2122">
        <rect x={0} y={0} width={1080} height={1400} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={520} fill="#171a26" />
        <rect x={0} y={1400} width={1080} height={14} fill="#0d0f16" />
        <g transform={`translate(480,1050) scale(1.05) translate(0 ${floatY.toFixed(2)})`}>
          <GroupChatPhone />
        </g>
        <Idle x={880} phase={12}>
          <Stick x={880} floor={FLOOR} scale={0.75} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: 0.1, headTilt: 0.15 }} mood="worried" lookAt={0.9} />
        </Idle>
      </Canvas>
      <KineticText words={["NAMA DISEBAR", "KE GRUP CHAT"]} at={60} stagger={3} top={300} fontSize={56} accent={["NAMA DISEBAR", "KE GRUP CHAT"]} />
    </Camera>
  );
};

/** Shot 4 (697–891): ruangan kepala cabang. Pak Prasetyo (smug) menahan
 * map surat pengalaman kerja; Andi mengulurkan tangan; map besar
 * close-up di atas meja; big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const folder = frame < 25 ? 0 : spring({ frame: frame - 25, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#2f2122">
        <BgDrift phase={12}>
          <BranchHeadBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#241a12" />
        <rect x={0} y={1400} width={1080} height={14} fill="#120b06" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.8} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="worried" lookAt={0.8} />
        </Idle>
        <Idle x={780} phase={24}>
          <Stick x={780} floor={FLOOR} scale={1.05} look={PRASETYO} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.1], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.5} holdF={<g transform="translate(30,10)"><ExperienceFolder /></g>} />
        </Idle>
        {/* map besar di atas meja, di depan karakter (close-up) */}
        <g transform={`translate(540,1180) scale(${0.9 + 0.1 * folder})`} opacity={folder}>
          <ExperienceFolder />
        </g>
      </Canvas>
      <KineticText words={["PAKLARING", "DITAHAN"]} at={70} stagger={3} top={420} fontSize={56} accent={["PAKLARING", "DITAHAN"]} />
    </Camera>
  );
};

/** Shot 5 (891–1072): gudang cabang. Danu (worried) menunjukkan HP-nya
 * ke Andi; Andi menatap serius di sebelah rak; big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={0.95} look={DANU} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.12 }} mood="worried" lookAt={1} holdF={<g transform="translate(30,10)"><PhoneProp /></g>} />
        </Idle>
        <Idle x={780} phase={24}>
          <Stick x={780} floor={FLOOR} scale={0.9} look={ANDI} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }} mood="determined" lookAt={0.8} />
        </Idle>
        <g transform="translate(300,1330)">
          <NameCard name="DANU" role="KURIR PAKET" />
        </g>
      </Canvas>
      <KineticText words={["DANU MELIHAT", "PESAN ITU"]} at={60} stagger={3} top={420} fontSize={56} accent={["DANU MELIHAT", "PESAN ITU"]} />
    </Camera>
  );
};

/** Shot 6 (1072–1389): gudang cabang. Andi tegak menatap kamera;
 * Pak Prasetyo di latar; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Camera dur={dur} move="push-in" amount={0.04} origin="50% 50%">
      <Canvas bg="#e8dcc0">
        <BgDrift phase={24}>
          <WarehouseBg />
        </BgDrift>
        <rect x={0} y={1400} width={1080} height={520} fill="#b9a888" />
        <rect x={0} y={1400} width={1080} height={14} fill="#8a7a5a" />
        <Idle x={380}>
          <Stick x={380} floor={FLOOR} scale={1.0} look={ANDI} pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0 }} mood="determined" lookAt={1} />
        </Idle>
        <Idle x={800} phase={24}>
          <Stick x={800} floor={FLOOR} scale={0.9} look={PRASETYO} pose={{ ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.04, headTilt: -0.04 }} mood="angry" lookAt={0.8} />
        </Idle>
      </Canvas>
      <KineticText words={["ANCAMAN =", "HAK PHK?"]} at={60} stagger={3} top={420} fontSize={56} accent={["ANCAMAN =", "HAK PHK?"]} />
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

/** Shot 7 (1389–1555): kartu hukum. Kamera STATIS — kartu harus stabil dan terbaca. Dimensi final EP34/EP35/EP36 (left 400, top 60, width 620, font 28); reveal dirapatkan 0/32/64/96/128 karena shot 166 frame. Andi tetap bernapas (Idle) di kiri kartu. */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 55 ? 0 : frame < 110 ? 1 : 2;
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
            look={ANDI}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>UU 27/2026 PASAL 231</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>DIANCAM = HAK AJUKAN PHK</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0}>
          Mengancam = pelanggaran
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 231 huruf g angka 1 • pemberi kerja mengancam pekerja)</div>
        </LawItem>
        <LawItem at={32}>
          Tidak perlu tunggu dipecat
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 231 huruf g • pekerja berhak mengajukan PHK)</div>
        </LawItem>
        <LawItem at={64}>
          Pesangon dua kali
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Pasal 241 ayat 1 • PHK karena ancaman: pesangon 2x + UPMK 1x + UPH)</div>
        </LawItem>
        <LawItem at={96}>
          Simpan buktinya
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(Praktik • rekaman ancaman + tangkapan layar grup chat)</div>
        </LawItem>
        <LawItem at={128}>
          Paklaring itu hakmu
          <div style={{ fontSize: 22, color: "#6b675f", marginTop: 4 }}>(KUHPerdata 1602z • surat pengalaman kerja — BUKAN UU 27/2026)</div>
        </LawItem>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Andi jalan di depan gerbang cabang ekspedisi, siang terang. Danu berdiri di gerbang (napas Idle). */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <CitySkylineBg variant="day" />
        <g>
          {/* gerbang cabang ekspedisi di depan skyline */}
          <rect x={90} y={980} width={900} height={420} fill="#d8cfc0" stroke={C.ink} strokeWidth={6} />
          <line x1={540} y1={980} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
          <line x1={90} y1={1190} x2={990} y2={1190} stroke={C.ink} strokeWidth={5} />
          <rect x={90} y={920} width={900} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
          <text x={540} y={962} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">EKSPEDISI BOGOR</text>
          {/* pagar besi */}
          {[140, 260, 380, 680, 800, 920].map((gx) => (
            <line key={gx} x1={gx} y1={1000} x2={gx} y2={1400} stroke={C.ink} strokeWidth={5} />
          ))}
        </g>
        <g transform="translate(180,1230) scale(0.85)">
          <Motorbike />
        </g>
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={DANU}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={ANDI}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
        />
      </Canvas>
    </Camera>
  );
};

/** Shot 8b (0–164): end card — brand, kalimat penutup, pertanyaan diskusi, handle. */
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
        <div style={{ fontFamily: FONT.title, fontSize: 64, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Ancamannya sendiri sudah melanggar hukum.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 62, lineHeight: 1.2, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Bosmu pernah ancam sebar namamu? Ceritain di komen.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (1555–1759): jalan di depan gerbang -> end card. */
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

export const EP37: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 150, words: timedCaptions([["Bos", 0, 300], ["ancam", 300, 900], ["sebar", 900, 1280], ["namamu", 1280, 1720], ["ke", 1720, 1840], ["grup", 1840, 2020], ["ekspedisi", 2020, 2740], ["kalau", 2920, 3100], ["kamu", 3100, 3380], ["resign?", 3380, 3680], ["Itu", 4400, 4640], ["pelanggaran", 4640, 5140], ["hukum.", 5140, 5560]], 0), yellow: ["BOS", "ANCAM"] },
    { start: 150, end: 383, words: timedCaptions([["Andi,", 6240, 6920], ["kurir", 7440, 7740], ["paket", 7740, 8080], ["di", 8080, 8200], ["Bogor,", 8200, 8580], ["sudah", 8960, 9240], ["dengar", 9240, 9560], ["ancaman", 9560, 9940], ["itu", 9940, 10160], ["langsung", 10160, 10660], ["dari", 10660, 10840], ["kepala", 10840, 11140], ["cabangnya:", 11140, 11660], ["resign,", 12340, 12840], ["namamu", 13280, 13880], ["saya", 13880, 14100], ["sebar", 14100, 14460], ["ke", 14460, 14600], ["semua", 14600, 14780], ["ekspedisi.", 14780, 15460]], 6240), yellow: ["RESIGN", "SEBAR"] },
    { start: 383, end: 697, words: timedCaptions([["Bukan", 15960, 16580], ["cuma", 16580, 16960], ["omongan.", 16960, 17660], ["Nama", 18420, 18740], ["Andi", 18740, 19200], ["benar-benar", 19500, 19900], ["dibagikan", 20280, 20920], ["ke", 20920, 21160], ["grup", 21160, 21400], ["chat", 21400, 21660], ["antar-cabang,", 21660, 22080], ["lengkap", 23180, 23720], ["dengan", 23720, 23980], ["foto", 23980, 24420], ["dan", 24420, 25080], ["tulisan", 25080, 25620], ["'jangan", 26260, 26660], ["terima", 26660, 27200], ["kurir", 27200, 27600], ["ini'.", 27600, 27860]], 15960), yellow: ["NAMA", "GRUP"] },
    { start: 697, end: 891, words: timedCaptions([["Surat", 29060, 29820], ["pengalaman", 29820, 30320], ["kerjanya", 30320, 30860], ["juga", 30860, 31140], ["ditahan.", 31140, 31640], ["Tanpa", 32560, 32980], ["paklaring,", 32980, 33120], ["Andi", 34060, 34400], ["sulit", 34400, 34820], ["melamar", 34820, 35200], ["ke", 35200, 35420], ["tempat", 35420, 35680], ["lain.", 35680, 35980]], 29060), yellow: ["PAKLARING", "DITAHAN"] },
    { start: 891, end: 1072, words: timedCaptions([["Danu,", 37120, 37880], ["rekan", 38240, 38620], ["satu", 38620, 38900], ["tim", 38900, 39060], ["Andi,", 39060, 39460], ["melihat", 40000, 40340], ["pesan", 40340, 40640], ["itu", 40640, 40940], ["tersebar", 40940, 41420], ["di", 41420, 41580], ["grup.", 41580, 41820], ["Ia", 42660, 43060], ["yang", 43060, 43280], ["memberi", 43280, 43520], ["tahu", 43520, 43760], ["Andi.", 43760, 44060]], 37120), yellow: ["DANU", "MELIHAT"] },
    { start: 1072, end: 1389, words: timedCaptions([["Tapi", 44680, 45180], ["ancaman", 45380, 45780], ["itu", 45780, 46000], ["justru", 46000, 46360], ["senjata", 46360, 46680], ["Andi.", 46680, 47120], ["Menurut", 47600, 48040], ["Undang-Undang", 48040, 48240], ["Nomor", 48500, 48800], ["dua", 48800, 48887], ["puluh", 48887, 48973], ["tujuh", 48973, 49060], ["Tahun", 49060, 49740], ["dua", 49740, 49932], ["ribu", 49932, 50124], ["dua", 50124, 50316], ["puluh", 50316, 50508], ["enam,", 50508, 50700], ["Pasal", 51080, 51340], ["dua", 51340, 51524], ["ratus", 51524, 51708], ["tiga", 51708, 51892], ["puluh", 51892, 52076], ["satu", 52076, 52260], ["huruf", 52260, 52590], ["g:", 52590, 52920], ["pemberi", 53400, 53720], ["kerja", 53720, 54000], ["yang", 54000, 54160], ["mengancam", 54160, 54520], ["pekerja", 54520, 54940], ["memberi", 54940, 55280], ["pekerja", 55280, 55660], ["hak", 55660, 55880], ["mengajukan", 55880, 56280], ["pemutusan", 56280, 56800], ["hubungan", 56800, 57160], ["kerja.", 57160, 57560]], 44680), yellow: ["MENGANCAM", "PEKERJA"] },
    { start: 1389, end: 1555, words: timedCaptions([["Andi", 57860, 58260], ["tidak", 58260, 58480], ["perlu", 58480, 58720], ["menunggu", 58720, 59060], ["dipecat.", 59060, 59520], ["Ia", 59800, 60160], ["yang", 60160, 60280], ["mengajukan", 60280, 60640], ["PHK,", 60640, 61100], ["dan", 61380, 61640], ["karena", 61640, 61860], ["alasannya", 61860, 62340], ["ancaman,", 62340, 62840], ["pesangonnya", 63040, 63520], ["dua", 63520, 63680], ["kali", 63680, 63880], ["lipat.", 63880, 64240]], 57860), yellow: ["DUA", "KALI"] },
    { start: 1555, end: 1759, words: timedCaptions([["Andi", 64780, 65120], ["menyimpan", 65120, 65620], ["semua", 65620, 65800], ["bukti:", 65800, 66300], ["rekaman", 66660, 66980], ["ancaman", 66980, 67520], ["dan", 67520, 67680], ["tangkapan", 67680, 68060], ["layar", 68060, 68320], ["grup", 68320, 68480], ["chat", 68480, 68660], ["itu.", 68660, 68940], ["Diancam", 69420, 69840], ["saat", 69840, 70020], ["resign,", 70020, 70440], ["jangan", 70620, 70760], ["diam.", 70760, 71040], ["Ancamannya", 71500, 71960], ["sendiri", 71960, 72260], ["sudah", 72260, 72500], ["melanggar", 72500, 72880], ["hukum.", 72880, 73240]], 64780), yellow: ["JANGAN", "DIAM"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep37.mp3")} />
      <Sequence durationInFrames={150}>
        <Shot01 dur={150} />
      </Sequence>
      <Sequence from={150} durationInFrames={233}>
        <Shot02 dur={233} />
      </Sequence>
      <Sequence from={383} durationInFrames={314}>
        <Shot03 dur={314} />
      </Sequence>
      <Sequence from={697} durationInFrames={194}>
        <Shot04 dur={194} />
      </Sequence>
      <Sequence from={891} durationInFrames={181}>
        <Shot05 dur={181} />
      </Sequence>
      <Sequence from={1072} durationInFrames={317}>
        <Shot06 dur={317} />
      </Sequence>
      <Sequence from={1389} durationInFrames={166}>
        <Shot07 />
      </Sequence>
      <Sequence from={1555}>
        <Shot08 dur={204} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
