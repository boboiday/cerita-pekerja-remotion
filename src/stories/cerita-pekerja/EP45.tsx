import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, type CapLine, Vignette } from "../../kit/Overlays";
import { CARRY, lerpPose, SIT, STAND, Stick, StickDefs, walk, walkCycle, type Look, type Pose } from "../../kit/Stick";
import { C, FONT } from "../../kit/style";
import { Camera } from "../../kit/Camera";
import { KineticText } from "../../kit/KineticText";
import { CardboardBox } from "../../kit/Props";
import { CitySkylineBg, OfficeBg } from "../../kit/Backgrounds";

/**
 * EP45 — "Tak Pernah Dikasih Slip Gaji" (24 fps, 1080x1920, 70.292 detik).
 * Format >60 detik (naskah 149 kata). Bayu, 29 th, operator pabrik
 * tekstil di Samarinda, 4 tahun kerja, gaji Rp3.700.000/bulan. Setiap
 * gajian uang masuk ke rekening tanpa rincian apa pun; bulan ini
 * gajinya berkurang Rp400.000 — lembur 12 jam tak tercatat, potongan
 * tak dijelaskan. Bayu minta rincian ke HRD; Pak Darma: "Sistem lagi
 * error, nanti saja." Saksi Lina, rekan satu shift, juga tak pernah
 * terima slip gaji — empat tahun juga.
 * Hukum: PP 36/2021 PASAL 53 ayat (2) — pengusaha wajib memberikan
 * bukti pembayaran upah yang memuat rincian upah yang diterima oleh
 * pekerja/buruh pada saat upah dibayarkan; PASAL 52 — pekerja berhak
 * minta keterangan soal upahnya, kalau ditolak bisa minta bantuan
 * Pengawas Ketenagakerjaan. SEMUA VERBATIM, cek 8 Des 2026 ~08:35 WIB
 * terhadap teks lengkap salinan PP 36/2021 (LN 2021 No.46) + metadata
 * JDIH BPK peraturan.bpk.go.id/Details/161909 + 4+ sumber independen
 * — NO MISMATCH. PP 36/2021 status Berlaku; Pasal 52, 53, 79 TIDAK
 * diubah PP 51/2023 maupun PP 49/2025. Kartu hukum S07 TIDAK memuat
 * klaim sanksi lain — hanya sanksi administratif bertahap
 * (Pasal 79 ayat 1). JUJUR SOAL HUKUM: "gaji Rp3.700.000",
 * "kurang Rp400.000" dan "lembur 12 jam" adalah dramatisasi naratif,
 * bukan bunyi pasal dan bukan fakta kasus nyata; episode TIDAK
 * mengklaim Bayu menuntut atau menang di pengadilan.
 * VO: 70.292 dtk (public/voice_over_ep45.mp3), Sulafat, 3 chunk
 * gemini-2.5-flash-preview-tts, trim pause max 0,4 dtk + atempo
 * (lihat vo-chunk files).
 * Word timings dari words45.json (faster-whisper small) — teks caption
 * DIKOREKSI (bukan verbatim), aturan generik di make_caps45.py;
 * digit dipertahankan (pola EP38-EP44). Total 141 kata
 * terkoreksi dari 149 token narasi.
 * 8 shot, batas frame dari word timing aktual:
 * 0/137/364/472/648/806/928/1461/1687.
 * GERAKAN (pola episode sebelumnya, perintah Avenir 3 Des 18:38 WIB —
 * "pake semua skill motion yg lo punya"): motion-design (3 lapis gerak
 * per shot, easing directional, stagger, 1/3 rule) + stickman-motion
 * (12 prinsip Disney: idle napas, anticipation, follow-through,
 * staging, arcs) + stickman-video-director (3 beat per shot, match
 * cut, gate 3 detik pertama) + better-motion (ease-out enters, exit
 * lebih pendek, stagger 100ms, spring bounce 0) + explainer-video
 * (pacing per beat: brisk problem/stakes S01–S06, deliberate law S07,
 * confident payoff S08; VO-first, caption sinkron dari timing yang
 * sama) + gsap (kurva easing: power2.out, back.out, sine.inOut —
 * diterapkan via spring/interpolate Remotion) + animated-svg (reveal
 * progresif kartu hukum) + remotion-elements/markup/multimedia/
 * interactivity (building blocks kit) + diagram-animation (S07 law
 * card focus+context — item aktif penuh, lain diredupkan; S04 Bayu
 * menunjuk selisih, S05 Darma angkat bahu + Bayu menegakkan badan,
 * S03/S06 geleng kepala) + opus-prompts (referensi kinetic-type —
 * kata muncul word-by-word dengan spring ease-out-back mengikuti beat
 * VO). rea-video TIDAK DIPAKAI — untuk membedah video referensi, EP45
 * tidak punya video referensi. YANG TIDAK DIPAKAI (alasan jelas):
 * claude-animated-shorts + inkbeat_shorts (3D, butuh GPU, gaya salah),
 * tgv-horor-twist-motion (tone horor salah), remotion-maps (tidak ada
 * shot peta). Setiap <Stick> dibungkus <Idle> — napas ±4px siklus 2
 * dtk (48 frame, sine easeInOut looping), miring ±1,2° di sekitar kaki;
 * latar ikut <BgDrift> berlawanan arah ±1px (parallax); kamera push-in
 * / tracking pelan tiap shot; KineticText pop spring (ease-out-back);
 * kartu hukum stagger 0/26/52; beat pose berubah di tengah S04
 * (menunjuk selisih), S05 (Bayu menunduk lalu tegas) dan S08a (Bayu
 * berjalan memegang slip kosong); S03/S06 geleng kepala (headTilt
 * sine); S07 Bayu menunjuk kartu mengikuti narasi (pointY 0/1/2).
 * PERBAIKAN VISUAL (catatan kosmetik episode sebelumnya): kartu nama
 * dipindah ke area atas frame (y 250) — bersih dari lengan karakter,
 * jalur jalan, dan properti; slip kosong S08 dipegang Bayu sebagai
 * simbol, bukan slip berisi angka.
 * Karakter BARU (jangan pakai wajah episode lain): Bayu (kemeja kerja
 * hijau #2f7d5a + name tag BAYU), Pak Darma (setelan charcoal #2b2f36
 * + dasi merah + kacamata + name tag DARMA), Lina (seragam ungu
 * #7a5aa0 + name tag LINA). Gaya produksi EP31–EP44 (kit Stick, chibi
 * dikunci). Render: GitHub Actions.
 * Set: lantai pabrik tekstil Samarinda (mesin tenun, digambar inline)
 * + ruang HRD (OfficeBg + jam dinding) + ruang istirahat (digambar
 * inline) + depan pabrik pagi.
 */

export const EP45_TOTAL = 1687; // 70.292 s @ 24 fps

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






/** Bayu: operator pabrik tekstil — kemeja kerja hijau + name tag BAYU. */
const BAYU: Look = { body: "#2f7d5a", shortHair: "#1d1d1f", pants: "#2f3e5c", nameTag: "BAYU" };

/** Pak Darma: HRD — setelan charcoal + dasi merah + kacamata + name tag DARMA. */
const DARMA: Look = { body: "#2b2f36", tie: "#c0241c", shortHair: "#6b675f", glasses: true, pants: "#1d1d1f", nameTag: "DARMA" };

/** Lina: rekan satu shift — seragam ungu + name tag LINA. */
const LINA: Look = { body: "#7a5aa0", shortHair: "#2a1a1a", pants: "#1d1d1f", nameTag: "LINA" };

/** HP Bayu: notifikasi transfer masuk tanpa rincian. Titik (0,0) = tengah HP. */
const PhoneHp: React.FC = () => (
  <g>
    <rect x={-100} y={-180} width={200} height={360} rx={18} fill={C.ink} stroke={C.ink} strokeWidth={6} />
    <rect x={-86} y={-166} width={172} height={332} rx={10} fill="#fdf8ea" />
    <rect x={-86} y={-166} width={172} height={52} fill="#2f7d5a" />
    <text x={0} y={-132} fontFamily={FONT.mono} fontWeight={800} fontSize={22} fill="#fdf8ea" textAnchor="middle">TRANSFER MASUK</text>
    <text x={0} y={-60} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill={C.ink} textAnchor="middle">Rp3.300.000</text>
    <line x1={-66} y1={-30} x2={66} y2={-30} stroke={C.ink} strokeWidth={3} />
    <text x={0} y={14} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">RINCIAN:</text>
    <text x={0} y={52} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#c0241c" textAnchor="middle">— KOSONG —</text>
    <text x={0} y={96} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TANPA SLIP GAJI</text>
    <circle cx={0} cy={140} r={10} fill="#c0241c" />
  </g>
);

/** Buku kecil catatan lembur Bayu (S04). Titik (0,0) = tengah buku. */
const NotebookLembur: React.FC = () => (
  <g>
    <rect x={-170} y={-130} width={340} height={260} rx={10} fill="#d8b45a" stroke={C.ink} strokeWidth={6} />
    <rect x={-150} y={-110} width={300} height={220} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={0} y={-66} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">CATATAN LEMBUR</text>
    <text x={-130} y={-14} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>LEMBUR 12 JAM</text>
    <text x={-130} y={30} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>GAJI 3.700.000</text>
    <text x={-130} y={74} fontFamily={FONT.mono} fontWeight={700} fontSize={22} fill={C.ink}>DITERIMA 3.300.000</text>
    <ellipse cx={0} cy={-14} rx={150} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Selisih merah di buku catatan (S04, digambar terpisah supaya bisa
 * dilingkari merah seperti slip episode sebelumnya). */
const SelisihLabel: React.FC = () => (
  <g>
    <text x={0} y={0} fontFamily={FONT.mono} fontWeight={800} fontSize={34} fill="#c0241c" textAnchor="middle">-Rp400.000</text>
    <ellipse cx={0} cy={-10} rx={130} ry={34} fill="none" stroke="#c0241c" strokeWidth={5} />
  </g>
);

/** Slip gaji KOSONG (S08 dipegang Bayu sebagai simbol). Titik (0,0) =
 * tengah kertas. Baris-barisnya hanya garis putus-putus: tanpa rincian. */
const SlipKosong: React.FC = () => (
  <g>
    <rect x={-190} y={-260} width={380} height={520} fill="#fdf8ea" stroke={C.ink} strokeWidth={6} />
    <rect x={-190} y={-260} width={380} height={56} fill="#2f7d5a" />
    <text x={0} y={-220} fontFamily={FONT.mono} fontWeight={800} fontSize={30} fill="#fdf8ea" textAnchor="middle">SLIP GAJI</text>
    <text x={0} y={-162} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">BAYU</text>
    <text x={0} y={-130} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">OPERATOR TEKSTIL</text>
    <line x1={-160} y1={-104} x2={160} y2={-104} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={-58} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">GAJI POKOK</text>
    <text x={160} y={-58} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#6b675f" textAnchor="end">— — —</text>
    <text x={-160} y={-6} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">LEMBUR</text>
    <text x={160} y={-6} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#6b675f" textAnchor="end">— — —</text>
    <line x1={-160} y1={36} x2={160} y2={36} stroke={C.ink} strokeWidth={3} />
    <text x={-160} y={86} fontFamily={FONT.mono} fontWeight={700} fontSize={24} fill="#6b675f">DITERIMA</text>
    <text x={160} y={86} fontFamily={FONT.mono} fontWeight={800} fontSize={24} fill="#6b675f" textAnchor="end">— — —</text>
    <text x={0} y={150} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill="#c0241c" textAnchor="middle">— KOSONG —</text>
    <text x={0} y={182} fontFamily={FONT.mono} fontWeight={700} fontSize={20} fill="#6b675f" textAnchor="middle">TANPA RINCIAN</text>
  </g>
);

/** Lantai pabrik tekstil (S02/S03/S04): dinding krem, papan nama,
 * mesin tenun kiri + kanan (roller, benang, gulungan kain), lantai beton. */
const TextileFactoryBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    {/* papan nama pabrik */}
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#2f7d5a" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={46} fill="white" textAnchor="middle">PABRIK TEKSTIL</text>
    {/* mesin tenun kiri */}
    <g>
      <rect x={60} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={240} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={240} cy={640} r={16} fill={C.ink} />
      {[100, 160, 220, 280, 340, 380].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={90} y={980} width={300} height={60} rx={8} fill="#c0241c" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* mesin tenun kanan */}
    <g>
      <rect x={660} y={560} width={360} height={520} rx={12} fill="#7a7568" stroke={C.ink} strokeWidth={6} />
      <circle cx={840} cy={640} r={46} fill="#d8b45a" stroke={C.ink} strokeWidth={5} />
      <circle cx={840} cy={640} r={16} fill={C.ink} />
      {[700, 760, 820, 880, 940, 980].map((x) => (
        <line key={x} x1={x} y1={700} x2={x} y2={980} stroke="#fdf8ea" strokeWidth={5} />
      ))}
      <rect x={690} y={980} width={300} height={60} rx={8} fill="#2f7d5a" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* gulungan kain di lantai tengah */}
    <g transform="translate(540,1400)">
      <rect x={-110} y={-90} width={220} height={90} rx={45} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <circle cx={-110} cy={-45} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
      <circle cx={110} cy={-45} r={22} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* lantai beton */}
    <rect x={0} y={1400} width={1080} height={520} fill="#b8b0a0" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Ruang istirahat (S06): dinding krem, papan nama, meja + kursi,
 * dispenser air, lantai. */
const RestRoomBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#efe6d2" />
    <rect x={190} y={110} width={700} height={92} rx={10} fill="#7a5aa0" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={172} fontFamily={FONT.mono} fontWeight={800} fontSize={44} fill="white" textAnchor="middle">RUANG ISTIRAHAT</text>
    {/* dispenser kiri */}
    <g>
      <rect x={90} y={900} width={150} height={500} rx={10} fill="#fdf8ea" stroke={C.ink} strokeWidth={5} />
      <rect x={110} y={820} width={110} height={90} rx={8} fill="#9ecfe8" stroke={C.ink} strokeWidth={5} />
      <rect x={130} y={1080} width={70} height={40} rx={6} fill="#c0241c" stroke={C.ink} strokeWidth={4} />
    </g>
    {/* meja + kursi kanan */}
    <g>
      <rect x={700} y={1080} width={300} height={26} fill="#4a3a32" stroke={C.ink} strokeWidth={5} />
      <rect x={730} y={1106} width={22} height={294} fill="#4a3a32" stroke={C.ink} strokeWidth={4} />
      <rect x={948} y={1106} width={22} height={294} fill="#4a3a32" stroke={C.ink} strokeWidth={4} />
      <rect x={720} y={1180} width={120} height={220} rx={10} fill="#2f7d5a" stroke={C.ink} strokeWidth={5} />
    </g>
    {/* lantai */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Depan pabrik pagi (S08a): fasad + gerbang + papan nama. */
const TextileGateBg: React.FC = () => (
  <g>
    <rect x={0} y={0} width={1080} height={1400} fill="#e8ddc8" />
    <rect x={140} y={140} width={800} height={110} rx={10} fill="#2f7d5a" stroke={C.ink} strokeWidth={7} />
    <text x={540} y={214} fontFamily={FONT.mono} fontWeight={800} fontSize={52} fill="white" textAnchor="middle">PABRIK TEKSTIL</text>
    {/* gerbang */}
    <rect x={240} y={560} width={600} height={840} fill="#7a7568" stroke={C.ink} strokeWidth={7} />
    {[640, 760, 880, 1000, 1120, 1240].map((y) => (
      <line key={y} x1={240} y1={y} x2={840} y2={y} stroke={C.ink} strokeWidth={5} />
    ))}
    <line x1={540} y1={560} x2={540} y2={1400} stroke={C.ink} strokeWidth={5} />
    {/* pagar kiri-kanan */}
    <rect x={40} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    <rect x={840} y={900} width={200} height={500} fill="#b8b0a0" stroke={C.ink} strokeWidth={5} />
    {/* trotoar + jalan */}
    <rect x={0} y={1400} width={1080} height={520} fill="#cfc8b8" />
    <rect x={0} y={1400} width={1080} height={14} fill="#8a877f" />
  </g>
);

/** Kartu nama: "BAYU — OPERATOR TEKSTIL • SAMARINDA". Pola episode sebelumnya:
 * kartu di area atas frame (y 250), bersih dari lengan karakter,
 * jalur jalan, dan properti. */
const NameCard: React.FC<{ name?: string; role?: string }> = ({ name = "BAYU", role = "OPERATOR TEKSTIL • SAMARINDA" }) => (
  <g>
    <rect x={0} y={0} width={330} height={64} rx={8} fill="#fdf8ea" stroke={C.ink} strokeWidth={4} />
    <text x={165} y={28} fontFamily={FONT.mono} fontWeight={800} fontSize={26} fill={C.ink} textAnchor="middle">{name}</text>
    <text x={165} y={52} fontFamily={FONT.mono} fontWeight={700} fontSize={16} fill="#6b675f" textAnchor="middle">{role}</text>
  </g>
);

/** Shot 1 (est 0–141): close-up Bayu menatap HP — notif transfer masuk
 * tanpa rincian; ekspresi bingung, alis naik; big text hook. */
const Shot01: React.FC<{ dur: number }> = ({ dur }) => {
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <TextileFactoryBg />
        </BgDrift>
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.15}
            look={BAYU}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.12, headTilt: 0.18 }}
            mood="worried"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.7)"><PhoneHp /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["GAJI MASUK", "SLIP MANA?"]} at={30} stagger={3} top={420} fontSize={56} accent={["GAJI MASUK", "SLIP MANA?"]} />
    </Camera>
  );
};

/** Shot 2 (est 141–412): lantai pabrik tekstil. Bayu (determined)
 * WALKING CYCLE menyeberang pabrik di antara mesin tenun; kartu nama
 * di atas (bersih dari lengan/jalur jalan — perbaikan episode sebelumnya); big text. */
const Shot02: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 271], [150, 880], { extrapolateRight: "clamp" });
  return (
    <Camera dur={dur} move="tracking-right" amount={120} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <TextileFactoryBg />
        </BgDrift>
        <Stick
          x={x}
          floor={FLOOR}
          scale={1.0}
          look={BAYU}
          pose={walk((x - 150) / walkCycle(0.9, 0.95), 0.9)}
          mood="determined"
          lookAt={0.9}
        />
        <g transform="translate(180,250)">
          <NameCard />
        </g>
      </Canvas>
      <KineticText words={["4 TAHUN KERJA", "GAJI 3,7 JT"]} at={60} stagger={3} top={420} fontSize={56} accent={["4 TAHUN KERJA", "GAJI 3,7 JT"]} />
    </Camera>
  );
};

/** Shot 3 (est 412–541): lantai pabrik. Bayu cek rekening di HP tiap
 * gajian — layar kosong tanpa rincian; ia menggeleng pelan (headTilt
 * sine, pola anggukan S05 episode sebelumnya); big text. */
const Shot03: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const shake = Math.sin((frame / 48) * Math.PI * 2) * 0.12;
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <TextileFactoryBg />
        </BgDrift>
        <Idle x={540}>
          <Stick
            x={540}
            floor={FLOOR}
            scale={1.0}
            look={BAYU}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.1, headTilt: shake }}
            mood="worried"
            lookAt={0.9}
            holdF={<g transform="translate(30,10) scale(0.7)"><PhoneHp /></g>}
          />
        </Idle>
      </Canvas>
      <KineticText words={["UANG MASUK", "RINCIAN 0"]} at={30} stagger={3} top={420} fontSize={56} accent={["UANG MASUK", "RINCIAN 0"]} />
    </Camera>
  );
};

/** Shot 4 (est 541–729): meja pabrik. HP + buku catatan lembur besar
 * di tengah, Bayu (worried) menunjuk selisih -Rp400.000 yang dilingkari
 * merah (beat pose frame 60–80, pola episode sebelumnya); big text. */
const Shot04: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const point =
    frame < 60 ? 0 : frame < 80 ? interpolate(frame, [60, 80], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.1, headTilt: 0.15 },
    { ...STAND, armF: [1.35, 0.12], armB: [-0.15, 0.1], lean: 0.04, headTilt: -0.04 },
    point,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#e8ddc8">
        <BgDrift phase={12}>
          <TextileFactoryBg />
        </BgDrift>
        <g transform="translate(300,760) scale(0.9)">
          <PhoneHp />
        </g>
        <g transform="translate(700,880) scale(1.0)">
          <NotebookLembur />
        </g>
        <g transform="translate(700,700)">
          <SelisihLabel />
        </g>
        <Idle x={540} phase={24}>
          <Stick x={540} floor={FLOOR} scale={1.0} look={BAYU} pose={pose} mood="worried" lookAt={0.3} />
        </Idle>
      </Canvas>
      <KineticText words={["LEMBUR 12 JAM", "HILANG Rp400 RB"]} at={60} stagger={3} top={420} fontSize={56} accent={["LEMBUR 12 JAM", "HILANG Rp400 RB"]} />
    </Camera>
  );
};

/** Shot 5 (est 729–882): ruang HRD. Pak Darma (angry/acuh) mengangkat
 * bahu; Bayu menunduk kecewa lalu menatap tegas (beat pose frame 60–90,
 * mood worried -> determined); big text. */
const Shot05: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const straighten = frame < 60 ? 0 : frame < 90 ? interpolate(frame, [60, 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const pose = lerpPose(
    { ...STAND, armF: [0.3, 0.5], armB: [0.2, 0.4], lean: 0.14, headTilt: 0.2 },
    { ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.02, headTilt: -0.02 },
    straighten,
  );
  return (
    <Camera dur={dur} move="push-in" amount={0.05} origin="50% 50%">
      <Canvas bg="#cfc4a8">
        <BgDrift phase={12}>
          <OfficeBg />
        </BgDrift>
        <g transform="translate(140,300)">
          <WallClock />
        </g>
        <rect x={0} y={1400} width={1080} height={520} fill="#7a7568" />
        <rect x={0} y={1400} width={1080} height={14} fill="#5c564a" />
        <Idle x={300}>
          <Stick x={300} floor={FLOOR} scale={0.95} look={BAYU} pose={pose} mood={straighten > 0.5 ? "determined" : "worried"} lookAt={0.8} />
        </Idle>
        <Idle x={720} phase={24}>
          <Stick
            x={720}
            floor={FLOOR}
            scale={1.05}
            look={DARMA}
            pose={{ ...STAND, armF: [1.25, 0.15], armB: [1.25, 0.15], lean: 0.02, headTilt: -0.04 }}
            mood="angry"
            lookAt={0.5}
          />
        </Idle>
      </Canvas>
      <KineticText words={["SISTEM LAGI ERROR", "NANTI SAJA"]} at={60} stagger={3} top={420} fontSize={56} accent={["SISTEM LAGI ERROR", "NANTI SAJA"]} />
    </Camera>
  );
};

/** Shot 6 (est 882–1047): ruang istirahat. Lina di samping Bayu,
 * keduanya menggeleng pelan (headTilt sine, fase berlawanan); Lina
 * menunjukkan HP-nya yang juga tanpa slip; big text. */
const Shot06: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const shakeB = Math.sin((frame / 48) * Math.PI * 2) * 0.1;
  const shakeL = Math.sin(((frame + 24) / 48) * Math.PI * 2) * 0.1;
  return (
    <Camera dur={dur} move="tracking-right" amount={60} origin="50% 50%">
      <Canvas bg="#efe6d2">
        <BgDrift phase={24}>
          <RestRoomBg />
        </BgDrift>
        <Idle x={360} phase={12}>
          <Stick
            x={360}
            floor={FLOOR}
            scale={0.95}
            look={BAYU}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.4], lean: 0.08, headTilt: shakeB }}
            mood="worried"
            lookAt={0.9}
          />
        </Idle>
        <Idle x={700} phase={36}>
          <Stick
            x={700}
            floor={FLOOR}
            scale={0.95}
            look={LINA}
            pose={{ ...STAND, armF: [0.55, 0.85], armB: [0.2, 0.3], lean: -0.02, headTilt: shakeL }}
            mood="worried"
            lookAt={0.5}
            holdF={<g transform="translate(30,10) scale(0.6)"><PhoneHp /></g>}
          />
        </Idle>
        <g transform="translate(620,250)">
          <NameCard name="LINA" role="REKAN SATU SHIFT" />
        </g>
      </Canvas>
      <KineticText words={["LINA JUGA", "4 TAHUN TANPA SLIP"]} at={60} stagger={3} top={420} fontSize={56} accent={["LINA JUGA", "4 TAHUN TANPA SLIP"]} />
    </Camera>
  );
};

/** Item kartu hukum (diagram-animation: progressive reveal + focus +
 * context — item aktif penuh, yang lain diredupkan 0,45; dari frame 200
 * semua penuh. 3 item, stagger 0/26/52. Hanya sanksi administratif
 * bertahap (Pasal 79 ayat 1) — tanpa klaim sanksi lain. */
const LawItem: React.FC<{ at: number; idx: number; children: React.ReactNode; big?: React.ReactNode }> = ({ at, idx, children, big }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { stiffness: 300, damping: 14 } });
  const revealed = [0, 26, 52].filter((a) => frame >= a).length - 1;
  const dim = frame < 200 ? idx !== revealed : false;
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

/** Shot 7 (est 1047–1506): kartu hukum. Kamera STATIS — kartu harus
 * stabil dan terbaca. Dimensi episode-episode sebelumnya (left 400, top 60, width 620,
 * font 28); reveal 0/26/52. Bayu menunjuk kartu mengikuti narasi
 * (pointY 0 -> 1 di frame 200, -> 2 di frame 320). */
const Shot07: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = frame < 4 ? 0 : spring({ frame: frame - 4, fps, config: { stiffness: 240, damping: 14 } });
  const pointY = frame < 200 ? 0 : frame < 320 ? 1 : 2;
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
            look={BAYU}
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
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: C.alertRed }}>PP 36/2021 PASAL 53</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, letterSpacing: 2, color: "#6b675f", marginTop: 6 }}>PENGUPAHAN — BUKTI PEMBAYARAN UPAH</div>
        <div style={{ height: 4, background: C.ink, marginTop: 12, opacity: 0.85 }} />
        <LawItem at={0} idx={0}>
          Pasal 53 ayat (2): pengusaha WAJIB memberi bukti pembayaran upah yang memuat rincian, pada saat upah dibayarkan
        </LawItem>
        <LawItem at={26} idx={1}>
          Pasal 52: pekerja berhak minta keterangan soal upahnya; kalau ditolak, bisa minta bantuan Pengawas Ketenagakerjaan
        </LawItem>
        <LawItem at={52} idx={2}>
          <span style={{ color: "#c0241c", fontWeight: 800 }}>ARTINYA: </span>
          Slip gaji bukan bonus kebaikan perusahaan — itu hakmu di setiap gajian.
        </LawItem>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 20, color: "#6b675f", marginTop: 18 }}>
          Pelanggaran Pasal 53 ayat (2): sanksi administratif bertahap (Pasal 79 ayat 1)
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8a (0–40): Bayu + Lina jalan di depan pabrik, pagi terang.
 * Bayu memegang slip gaji kosong. */
const Shot08a: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 40], [120, 700], { extrapolateRight: "clamp" });
  return (
    <Camera dur={40} move="push-in" amount={0.03} origin="50% 50%">
      <Canvas bg="#f7f1e3">
        <TextileGateBg />
        <Idle x={880} phase={12}>
          <Stick
            x={880}
            floor={FLOOR}
            scale={0.95}
            look={LINA}
            pose={{ ...STAND, armF: [0.5, 0.4], armB: [0.2, 0.3], lean: -0.02, headTilt: 0.05 }}
            mood="hopeful"
            lookAt={0.5}
          />
        </Idle>
        <Stick
          x={x}
          floor={FLOOR}
          scale={0.95}
          look={BAYU}
          pose={walk((x - 120) / walkCycle(0.9, 0.95), 0.9)}
          mood="hopeful"
          holdF={<g transform="translate(30,10) scale(0.5)"><SlipKosong /></g>}
        />
      </Canvas>
      <KineticText words={["SLIP GAJI", "BUKAN BONUS"]} at={4} stagger={3} top={420} fontSize={56} accent={["SLIP GAJI", "BUKAN BONUS"]} />
    </Camera>
  );
};

/** Shot 8b (0–49+): end card — brand, kalimat penutup, pertanyaan
 * diskusi, handle. Pola fix EP42: font pertanyaan 46px + <br/>
 * eksplisit + boxSizing border-box supaya tidak terpotong di tepi frame. */
const Shot08b: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = frame < 1 ? 0 : spring({ frame: frame - 1, fps, config: { stiffness: 260, damping: 13 } });
  const line = frame < 8 ? 0 : spring({ frame: frame - 8, fps, config: { stiffness: 260, damping: 13 } });
  const q = frame < 16 ? 0 : spring({ frame: frame - 16, fps, config: { stiffness: 260, damping: 13 } });
  return (
    <AbsoluteFill style={{ background: "#1e2436", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 480, width: "100%", textAlign: "center", transform: `scale(${title})`, opacity: title }}>
        <div style={{ fontFamily: FONT.title, fontSize: 118, color: "white", textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>CERITA PEKERJA</div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: "#c9c4b4", marginTop: 16 }}>SETIAP PEKERJA PUNYA CERITA</div>
      </div>
      <div style={{ position: "absolute", top: 780, width: "100%", textAlign: "center", transform: `scale(${line})`, opacity: line, padding: "0 60px" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 56, lineHeight: 1.25, color: C.capYellow, textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>Slip gaji bukan bonus kebaikan perusahaan. Itu hakmu, di setiap gajian.</div>
      </div>
      <div style={{ position: "absolute", top: 1060, width: "100%", textAlign: "center", transform: `scale(${q})`, opacity: q, padding: "0 70px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT.title, fontSize: 46, lineHeight: 1.25, color: "white", textShadow: "0 4px 12px rgba(0,0,0,0.6)" }}>
          Kamu pernah tak dikasih slip gaji?<br />Cerita di kolom komentar.
        </div>
        <div style={{ fontFamily: FONT.mono, fontWeight: 800, fontSize: 44, color: C.capYellow, marginTop: 34 }}>@ceritapekerja_id</div>
      </div>
    </AbsoluteFill>
  );
};

/** Shot 8 (est 1506–1753): jalan di depan pabrik -> end card. */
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

export const EP45: React.FC = () => {
  const caps: CapLine[] = [
    { start: 0, end: 137, words: timedCaptions([["Bayu", 0, 820], ["gajian", 820, 1440], ["tiap", 1440, 1720], ["bulan,", 1720, 2160], ["tapi", 2460, 3020], ["slip", 3020, 3480], ["gajinya", 3480, 3920], ["tak", 3920, 4120], ["pernah", 4120, 4320], ["sampai", 4320, 4740], ["ke", 4740, 5030], ["tangannya.", 5030, 5320]], 0), yellow: ["GAJI", "SLIP"] },
    { start: 137, end: 364, words: timedCaptions([["Bayu", 5700, 6380], ["29", 6380, 6980], ["tahun,", 6980, 7560], ["operator", 8040, 8360], ["pabrik", 8360, 8780], ["tekstil", 8780, 9200], ["di", 9200, 9520], ["Samarinda.", 9520, 10000], ["Empat", 10480, 10780], ["tahun", 10780, 11120], ["ia", 11120, 11360], ["kerja", 11360, 11680], ["di", 11680, 11780], ["sana,", 11780, 12000], ["gaji", 12560, 12980], ["3.700", 12980, 13700], ["ribu", 13700, 14280], ["sebulan.", 14280, 14760]], 5700), yellow: ["SAMARINDA", "GAJI"] },
    { start: 364, end: 472, words: timedCaptions([["Setiap", 15180, 15560], ["tanggal", 15560, 15820], ["gajian,", 15820, 16340], ["uang", 16660, 16880], ["masuk", 16880, 17240], ["ke", 17240, 17400], ["rekening,", 17400, 17780], ["tanpa", 18100, 18460], ["rincian", 18460, 18780], ["apa", 18780, 19020], ["pun.", 19020, 19260]], 15180), yellow: ["REKENING", "RINCIAN"] },
    { start: 472, end: 648, words: timedCaptions([["Bulan", 19660, 19960], ["ini", 19960, 20240], ["gajinya", 20580, 20900], ["berkurang", 20900, 21380], ["400", 21380, 21700], ["ribu.", 21700, 22340], ["Lembur", 22660, 23060], ["12", 23060, 23560], ["jam", 23560, 23920], ["tak", 23920, 24240], ["tercatat,", 24240, 24900], ["potongan", 25180, 25700], ["tak", 25700, 25960], ["dijelaskan.", 25960, 26660]], 19660), yellow: ["LEMBUR", "400"] },
    { start: 648, end: 806, words: timedCaptions([["Bayu", 27020, 27440], ["minta", 27440, 27760], ["rincian", 27760, 28280], ["ke", 28280, 28460], ["HRD.", 28460, 28980], ["Pak", 28980, 29900], ["Darma", 29900, 30160], ["bilang,", 30160, 30500], ["sistem", 31000, 31360], ["lagi", 31360, 31700], ["error,", 31700, 32000], ["nanti", 32460, 32780], ["saja.", 32780, 33100]], 27020), yellow: ["HRD", "DARMA"] },
    { start: 806, end: 928, words: timedCaptions([["Lina,", 33580, 33860], ["rekan", 33860, 34240], ["satu", 34240, 34520], ["shift,", 34520, 34820], ["juga", 34820, 35100], ["tak", 35100, 35280], ["pernah", 35280, 35540], ["terima", 35540, 35900], ["slip", 35900, 36120], ["gaji.", 36120, 36600], ["Empat", 36960, 37280], ["tahun", 37280, 37520], ["juga.", 37520, 37860]], 33580), yellow: ["LINA", "SLIP"] },
    { start: 928, end: 1461, words: timedCaptions([["Padahal", 38680, 39320], ["Peraturan", 39460, 39840], ["Pemerintah", 39840, 40480], ["Nomor", 40480, 40880], ["36", 40880, 41360], ["Tahun", 41360, 41960], ["2021,", 41960, 42780], ["Pasal", 43620, 44000], ["53", 44000, 44440], ["ayat", 44440, 45020], ["2:", 45020, 45260], ["pengusaha", 45800, 46380], ["wajib", 46380, 46760], ["memberi", 46760, 47100], ["bukti", 47100, 47360], ["pembayaran", 47360, 47780], ["upah", 47780, 48200], ["yang", 48200, 48420], ["memuat", 48420, 48740], ["rincian", 48740, 49220], ["pada", 49220, 49740], ["saat", 49740, 50060], ["upah", 50060, 50580], ["dibayarkan.", 50580, 51080], ["Pasal", 51460, 52040], ["52:", 52040, 52680], ["pekerja", 53360, 53820], ["berhak", 53820, 54220], ["minta", 54220, 54520], ["keterangan", 54520, 54980], ["soal", 54980, 55440], ["upahnya.", 55440, 55940], ["Kalau", 55940, 56560], ["ditolak,", 56560, 57220], ["bisa", 57500, 57820], ["minta", 57820, 58100], ["bantuan", 58100, 58500], ["Pengawas", 58500, 59100], ["Ketenagakerjaan.", 59100, 60140]], 38680), yellow: ["PASAL", "53"] },
    { start: 1461, end: 1687, words: timedCaptions([["Slip", 60880, 61320], ["gaji", 61320, 61700], ["bukan", 61700, 61900], ["bonus", 61900, 62280], ["kebaikan", 62280, 62740], ["perusahaan.", 62740, 63600], ["Itu", 63920, 64180], ["hakmu,", 64180, 64720], ["di", 65020, 65180], ["setiap", 65180, 65500], ["gajian.", 65500, 66000], ["Kamu", 66880, 67260], ["pernah", 67260, 67500], ["tak", 67500, 67680], ["dikasih", 67680, 68020], ["slip", 68020, 68220], ["gaji?", 68220, 68660], ["Cerita", 68980, 69360], ["di", 69360, 69500], ["kolom", 69500, 69700], ["komentar.", 69700, 70060]], 60880), yellow: ["SLIP", "KOMENTAR"] },
  ];
  return (
    <AbsoluteFill style={{ background: "black" }}>
      <Audio src={staticFile("voice_over_ep45.mp3")} />
      <Sequence durationInFrames={137}>
        <Shot01 dur={137} />
      </Sequence>
      <Sequence from={137} durationInFrames={227}>
        <Shot02 dur={227} />
      </Sequence>
      <Sequence from={364} durationInFrames={108}>
        <Shot03 dur={108} />
      </Sequence>
      <Sequence from={472} durationInFrames={176}>
        <Shot04 dur={176} />
      </Sequence>
      <Sequence from={648} durationInFrames={158}>
        <Shot05 dur={158} />
      </Sequence>
      <Sequence from={806} durationInFrames={122}>
        <Shot06 dur={122} />
      </Sequence>
      <Sequence from={928} durationInFrames={533}>
        <Shot07 dur={533} />
      </Sequence>
      <Sequence from={1461}>
        <Shot08 dur={226} />
      </Sequence>
      <Vignette strength={0.5} />
      <Captions lines={caps} />
    </AbsoluteFill>
  );
};
