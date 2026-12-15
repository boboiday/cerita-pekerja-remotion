import { Composition } from "remotion";
import { Sample10s, SAMPLE_TOTAL } from "./stories/cerita-pekerja/Sample10s";
import { Cuti10s, CUTI_TOTAL } from "./stories/cerita-pekerja/Cuti10s";
import { EP12, EP12_TOTAL } from "./stories/cerita-pekerja/EP12";
import { EP13, EP13_TOTAL } from "./stories/cerita-pekerja/EP13";
import { EP14, EP14_TOTAL } from "./stories/cerita-pekerja/EP14";
import { EP15, EP15_TOTAL } from "./stories/cerita-pekerja/EP15";
import { EP16, EP16_TOTAL } from "./stories/cerita-pekerja/EP16";
import { EP17, EP17_TOTAL } from "./stories/cerita-pekerja/EP17";
import { EP18, EP18_TOTAL } from "./stories/cerita-pekerja/EP18";
import { EP19, EP19_TOTAL } from "./stories/cerita-pekerja/EP19";
import { EP19Test, EP19TEST_TOTAL } from "./stories/cerita-pekerja/EP19Test";
import { EP20, EP20_TOTAL } from "./stories/cerita-pekerja/EP20";
import { EP21, EP21_TOTAL } from "./stories/cerita-pekerja/EP21";
import { EP22, EP22_TOTAL } from "./stories/cerita-pekerja/EP22";
import { EP23, EP23_TOTAL } from "./stories/cerita-pekerja/EP23";
import { EP24, EP24_TOTAL } from "./stories/cerita-pekerja/EP24";
import { EP25, EP25_TOTAL } from "./stories/cerita-pekerja/EP25";
import { EP26, EP26_TOTAL } from "./stories/cerita-pekerja/EP26";
import { EP27, EP27_TOTAL } from "./stories/cerita-pekerja/EP27";
import { EP28, EP28_TOTAL } from "./stories/cerita-pekerja/EP28";
import { EP29, EP29_TOTAL } from "./stories/cerita-pekerja/EP29";
import { EP30, EP30_TOTAL } from "./stories/cerita-pekerja/EP30";
import { EP31, EP31_TOTAL } from "./stories/cerita-pekerja/EP31";
import { EP32, EP32_TOTAL } from "./stories/cerita-pekerja/EP32";
import { EP33, EP33_TOTAL } from "./stories/cerita-pekerja/EP33";
import { EP34, EP34_TOTAL } from "./stories/cerita-pekerja/EP34";
import { EP35, EP35_TOTAL } from "./stories/cerita-pekerja/EP35";
import { EP36, EP36_TOTAL } from "./stories/cerita-pekerja/EP36";
import { EP37, EP37_TOTAL } from "./stories/cerita-pekerja/EP37";
import { EP38, EP38_TOTAL } from "./stories/cerita-pekerja/EP38";
import { EP39, EP39_TOTAL } from "./stories/cerita-pekerja/EP39";
import { EP40, EP40_TOTAL } from "./stories/cerita-pekerja/EP40";
import { EP41, EP41_TOTAL } from "./stories/cerita-pekerja/EP41";
import { EP42, EP42_TOTAL } from "./stories/cerita-pekerja/EP42";
import { EP43, EP43_TOTAL } from "./stories/cerita-pekerja/EP43";
import { EP44, EP44_TOTAL } from "./stories/cerita-pekerja/EP44";
import { EP45, EP45_TOTAL } from "./stories/cerita-pekerja/EP45";
import { EP46, EP46_TOTAL } from "./stories/cerita-pekerja/EP46";
import { EP47, EP47_TOTAL } from "./stories/cerita-pekerja/EP47";
import { KitDemo, KIT_TOTAL } from "./stories/cerita-pekerja/KitDemo";
import { KomikPanelTest, KOMIK_PANEL_TOTAL } from "./stories/cerita-pekerja/KomikPanelTest";

/** Every episode is a 1080x1920 (9:16) composition. Samples are 30 fps; full episodes are 24 fps (EP15 is 12 fps). */
const SHORT = { fps: 30, width: 1080, height: 1920 } as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Sample10s" component={Sample10s} durationInFrames={SAMPLE_TOTAL} {...SHORT} />
    <Composition id="Cuti10s" component={Cuti10s} durationInFrames={CUTI_TOTAL} {...SHORT} />
    <Composition id="EP12" component={EP12} durationInFrames={EP12_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP13" component={EP13} durationInFrames={EP13_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP14" component={EP14} durationInFrames={EP14_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP15" component={EP15} durationInFrames={EP15_TOTAL} fps={12} width={1080} height={1920} />
    <Composition id="EP16" component={EP16} durationInFrames={EP16_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP17" component={EP17} durationInFrames={EP17_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP18" component={EP18} durationInFrames={EP18_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP19" component={EP19} durationInFrames={EP19_TOTAL} fps={24} width={1080} height={1920} />
    {/* EP19Test = salinan uji EP19 (bukti upgrade kit). Bukan episode tayang. */}
    <Composition id="EP19Test" component={EP19Test} durationInFrames={EP19TEST_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP20" component={EP20} durationInFrames={EP20_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP21" component={EP21} durationInFrames={EP21_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP22" component={EP22} durationInFrames={EP22_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP23" component={EP23} durationInFrames={EP23_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP24" component={EP24} durationInFrames={EP24_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP25" component={EP25} durationInFrames={EP25_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP26" component={EP26} durationInFrames={EP26_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP27" component={EP27} durationInFrames={EP27_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP28" component={EP28} durationInFrames={EP28_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP29" component={EP29} durationInFrames={EP29_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP30" component={EP30} durationInFrames={EP30_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP31" component={EP31} durationInFrames={EP31_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP32" component={EP32} durationInFrames={EP32_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP33" component={EP33} durationInFrames={EP33_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP34" component={EP34} durationInFrames={EP34_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP35" component={EP35} durationInFrames={EP35_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP36" component={EP36} durationInFrames={EP36_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP37" component={EP37} durationInFrames={EP37_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP38" component={EP38} durationInFrames={EP38_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP39" component={EP39} durationInFrames={EP39_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP40" component={EP40} durationInFrames={EP40_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP41" component={EP41} durationInFrames={EP41_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP42" component={EP42} durationInFrames={EP42_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP43" component={EP43} durationInFrames={EP43_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP44" component={EP44} durationInFrames={EP44_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP45" component={EP45} durationInFrames={EP45_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP46" component={EP46} durationInFrames={EP46_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="EP47" component={EP47} durationInFrames={EP47_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="KomikPanelTest" component={KomikPanelTest} durationInFrames={KOMIK_PANEL_TOTAL} fps={24} width={1080} height={1920} />
    <Composition id="KitDemo" component={KitDemo} durationInFrames={KIT_TOTAL} {...SHORT} />
  </>
);

