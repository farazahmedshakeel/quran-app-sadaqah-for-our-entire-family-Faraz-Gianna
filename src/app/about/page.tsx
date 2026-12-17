import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark, Ornament } from "@/components/Brand";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Card, PageHeader } from "@/components/ui";
import { APP_VERSION } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About Deen",
  description: "Who made Deen, why it exists, what it does and who it serves.",
};

const MODULES: { title: string; text: string; href: string; icon: IconName }[] = [
  { title: "Quran", text: "The full mushaf in Uthmani script with tappable word meanings, transliteration, translation, tafsir and recitation.", href: "/quran/", icon: "book" },
  { title: "Salah and Qibla", text: "Prayer times for your city, the qibla direction and a private prayer log.", href: "/salah/", icon: "prayer" },
  { title: "Adhkar and Duas", text: "Authentic morning, evening and daily remembrances with real recitation audio.", href: "/adhkar/", icon: "beads" },
  { title: "Hadith Library", text: "Eight collections with Arabic, English, references and the recorded grading.", href: "/hadith/", icon: "scroll" },
  { title: "Islamic Learning", text: "Clear lessons on belief, worship, character and daily life with source verses.", href: "/learn/", icon: "lamp" },
  { title: "Tajweed", text: "Recitation rules with Quran examples and audio.", href: "/tajweed/", icon: "wave" },
  { title: "Memorization", text: "Hifz plans, self testing and spaced review.", href: "/memorize/", icon: "memorize" },
  { title: "Islamic Calendar", text: "Hijri dates, blessed days, fasting days and reminders.", href: "/calendar/", icon: "calendar" },
  { title: "Hajj and Umrah", text: "Step by step guides with checklists and duas.", href: "/hajj/", icon: "kaaba" },
  { title: "Personal Library", text: "Save ayahs, hadith, duas and lessons in folders on your device.", href: "/library/", icon: "bookmark" },
  { title: "Quizzes", text: "Short self checks with explanations.", href: "/quizzes/", icon: "quiz" },
  { title: "Search", text: "One search across the Quran, hadith, adhkar and lessons.", href: "/search/", icon: "search" },
];

const FAQ: { q: string; a: string }[] = [
  { q: "Is Deen free?", a: "Yes. Deen is free and has no ads, no paid tiers and no tracking." },
  { q: "Do I need an account?", a: "No. Deen has no sign in. Your reading, prayer log, saved items and settings stay on your device. You can export a backup from Settings at any time." },
  { q: "Who made Deen?", a: "Faraz and Gianna made Deen. It is an independent project built as a helpful companion for daily worship." },
  { q: "Who is Deen for?", a: "Deen is for Muslims who want a calm place to read the Quran, keep their prayers, remember Allah and learn. It is made for beginners and for people who return every day." },
  { q: "How do you choose the religious content?", a: "The Quran, hadith, tafsir and adhkar come from credited sources with references. Weak and fabricated hadiths were filtered out, and weak adhkar entries were removed. Authored lessons, tajweed notes, Hajj guides and quizzes are study notes and stay marked as pending review by a qualified Sunni scholar." },
  { q: "Does Deen give fatwas?", a: "No. Deen does not issue religious rulings. For a ruling on your personal situation, ask a qualified scholar. Follow your local mosque and scholars where schools of fiqh differ." },
  { q: "Does the Android app work offline?", a: "Yes. The Android app includes the Quran, tafsir, adhkar and hadith library inside the app. Only audio streaming needs a connection." },
];

export default function AboutPage() {
  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHeader
        eyebrow="About Deen"
        icon="info"
        title="A quiet companion, built with care"
        description="Deen is a free daily worship app made by Faraz and Gianna. It brings the Quran, prayer, remembrance and learning into one calm place."
        actions={
          <>
            <Link href="/download/" className="btn btn-primary btn-sm"><Icon name="download" size={15} /> Get the Android app</Link>
            <Link href="/privacy/" className="btn btn-secondary btn-sm"><Icon name="shield" size={15} /> Privacy and credits</Link>
          </>
        }
      />

      <section className="card-dark">
        <Ornament size={30} style={{ color: "var(--gold)", marginBottom: 10 }} />
        <h2 style={{ fontSize: "clamp(1.6rem, 3vw, 2.2rem)", maxWidth: 720 }}>Made by Faraz and Gianna, for anyone who wants to stay close to Allah.</h2>
        <p className="small" style={{ color: "#b9cdc6", marginTop: 12, maxWidth: 720, lineHeight: 1.8 }}>
          Deen began with a simple aim: a worship companion that feels calm, looks cared for and tells the truth about its sources. No noise, no ads, no accounts and no pressure. Open it, read one ayah, log one prayer, say one dhikr, and leave with something good.
        </p>
        <div className="row-wrap" style={{ marginTop: 16 }}>
          <Badge tone="gold" icon="heart" className="pill-on-dark">Free for everyone</Badge>
          <Badge icon="lock" className="pill-on-dark">No account needed</Badge>
          <Badge icon="shield" className="pill-on-dark">No ads or tracking</Badge>
          <Badge icon="book" className="pill-on-dark">Sources cited</Badge>
        </div>
      </section>

      <div className="grid grid-2">
        <Card>
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="routine-icon"><Icon name="heart" /></span>
            <h2 style={{ fontSize: "1.4rem" }}>Who made it</h2>
          </div>
          <p className="small muted" style={{ lineHeight: 1.85 }}>
            Faraz and Gianna are the developers of Deen. They design, build and maintain the app as an independent project. The app is offered as a helpful companion and a continuing charity for the whole family and the wider community.
          </p>
          <p className="small muted" style={{ lineHeight: 1.85, marginTop: 8 }}>
            Every mark, ornament, icon and screen is original to Deen. The fonts are open source, the religious texts come from credited sources, and the code runs on Cloudflare.
          </p>
        </Card>
        <Card>
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="routine-icon"><Icon name="globe" /></span>
            <h2 style={{ fontSize: "1.4rem" }}>Why it exists</h2>
          </div>
          <p className="small muted" style={{ lineHeight: 1.85 }}>
            Daily worship is easier when it stays close and simple. Many apps bury the Quran and prayers under feeds, ads and accounts. Deen exists to be the opposite: a quiet place that helps you read, pray, remember and learn, one small step at a time.
          </p>
          <p className="small muted" style={{ lineHeight: 1.85, marginTop: 8 }}>
            It is made for everyday Muslims, whether you are starting your journey or you return every day. It works on the web, installs as a web app and ships as an Android app for offline use.
          </p>
        </Card>
      </div>

      <Card>
        <div className="row" style={{ marginBottom: 6 }}>
          <span className="routine-icon"><Icon name="sparkle" /></span>
          <h2 style={{ fontSize: "1.4rem" }}>What it serves</h2>
        </div>
        <p className="small muted" style={{ lineHeight: 1.8, marginBottom: 12 }}>
          Deen serves anyone who wants to worship with clarity: beginners learning the Quran, working people keeping their prayers, travellers, families, students, and anyone looking for authentic adhkar and hadith without distraction. It asks for nothing from you. No account, no subscription and no personal data.
        </p>
        <div className="row-wrap">
          <Link href="/quran/" className="btn btn-secondary btn-sm"><Icon name="book" size={15} /> Start with the Quran</Link>
          <Link href="/adhkar/" className="btn btn-secondary btn-sm"><Icon name="beads" size={15} /> Open adhkar</Link>
          <Link href="/download/" className="btn btn-secondary btn-sm"><Icon name="smartphone" size={15} /> Get the Android app</Link>
        </div>
      </Card>

      <div>
        <h2 style={{ fontSize: "1.5rem", marginBottom: 4 }}>What Deen does</h2>
        <p className="small muted" style={{ marginBottom: 12 }}>Tap any card to open that part of the app.</p>
        <div className="learn-grid">
          {MODULES.map((item) => (
            <Link key={item.title} href={item.href} className="learn-card card-link">
              <span className="learn-icon"><Icon name={item.icon} /></span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        <Card>
          <h2 style={{ fontSize: "1.35rem", marginBottom: 10 }}>How the content is chosen</h2>
          <div className="stack-sm">
            <p className="small muted" style={{ lineHeight: 1.75 }}><strong>The Quran.</strong> The Arabic text is Hafs Uthmani script with Saheeh International translation, English transliteration and Al-Mukhtasar tafsir. The text is stored as received from the sources.</p>
            <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Hadith.</strong> Sahih al-Bukhari and Sahih Muslim are kept in full. The four Sunan collections keep only narrations graded Sahih or Hasan by the source. Weak and fabricated narrations were filtered out.</p>
            <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Adhkar.</strong> Entries come with their references. Four narrations with known weakness were removed. Audio uses real recitations from OpenDua and Quran ayah audio.</p>
            <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Study notes.</strong> Learning lessons, tajweed lessons, Hajj guides and quizzes are marked as pending review until a qualified Sunni scholar approves them. Deen does not issue fatwas.</p>
          </div>
          <div className="row-wrap" style={{ marginTop: 14 }}>
            <Link href="/privacy/" className="link small">Read the full sources and credits <Icon name="arrowRight" size={13} /></Link>
          </div>
        </Card>
        <Card>
          <h2 style={{ fontSize: "1.35rem", marginBottom: 10 }}>Your privacy</h2>
          <div className="stack-sm">
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">No accounts and no sign in. Deen works fully on your device.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">Your reading, prayer log, saved items and settings stay in this browser or app.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">No ads, no analytics and no tracking scripts.</span></div>
            <div className="row" style={{ alignItems: "flex-start" }}><Icon name="checkCircle" size={16} style={{ color: "var(--brand-2)", flex: "none", marginTop: 3 }} /><span className="small muted">Export a backup or reset your data from Settings whenever you want.</span></div>
          </div>
          <div className="row-wrap" style={{ marginTop: 14 }}>
            <Link href="/settings/#settings-data" className="btn btn-secondary btn-sm"><Icon name="shield" size={15} /> Open your data settings</Link>
          </div>
        </Card>
      </div>

      <Card>
        <h2 style={{ fontSize: "1.35rem", marginBottom: 4 }}>Questions</h2>
        <p className="small muted" style={{ marginBottom: 10 }}>Tap a question to see the answer.</p>
        <div className="faq-list">
          {FAQ.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </Card>

      <div className="ornament-divider"><Ornament size={24} /></div>
      <p className="tiny muted center">Deen version {APP_VERSION}. Built by Faraz and Gianna.</p>
    </div>
  );
}
