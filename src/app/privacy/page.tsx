import Link from "next/link";
import { BrandLogo, Ornament } from "@/components/Brand";
import { APP_NAME } from "@/lib/constants";

export const metadata = { title: "Privacy and credits" };

const SOURCES = [
  { name: "Quran text, transliteration and translation", detail: "Arabic text: KFGQPC Uthmanic Hafs v3 from text.quran.ws (King Fahd Glorious Quran Printing Complex). Translation: Saheeh International, and transliteration: English transliteration dataset, both through Quran JSON by Risan (quran-json.risanb.com), CC BY-SA 4.0." },
  { name: "Word by word meanings", detail: "Quran.com word by word translation from the Quran.com API (api.quran.com), stored with each surah so every word can be tapped offline." },
  { name: "Tafsir", detail: "Tafsir Al-Mukhtasar in English through the Tafsir API project (github.com/spa5k/tafsir_api), MIT repository licence." },
  { name: "Hadith", detail: "HadithsJSONFormat (github.com/CheeseWithSauce/HadithsJSONFormat), MIT licence. Text and gradings follow the sunnah.com editions used by that dataset, including al-Albani and Darussalam gradings." },
  { name: "Adhkar and duas", detail: "Daily Dhikr, Adhkar and Duas JSON Dataset (github.com/anno143/Daily-Dhikr-Adhkar-JSON-Dataset), used with attribution. Four narrations with known weakness were removed and one authentic entering home entry from Sahih Muslim 2018a was added." },
  { name: "Quran audio", detail: "Audio streams from the Islamic Network CDN (cdn.islamic.network) and EveryAyah (everyayah.com). Recitations by Mishary Rashid Alafasy, Abdul Basit Abdus-Samad, Maher Al Muaiqly, Yasser Al-Dosari, Abdurrahman As-Sudais, Mohamed Siddiq Al-Minshawi, Abu Bakr Ash-Shatri and Mahmoud Khalil Al-Husary." },
  { name: "Adhkar audio", detail: "OpenDua Hisn al-Muslim audio (CC BY 4.0, recitation by Muhammad Jumah), Masnun Dua open audio library served through jsDelivr, and Quran ayah audio by Mishary Alafasy from the Islamic Network CDN. Each entry is matched to a recording of the same Arabic text." },
  { name: "Typefaces", detail: "Manrope, Fraunces, Noto Sans Arabic and Scheherazade New are served from self-hosted open source font packages. Quran text uses the unmodified KFGQPC Uthmanic Hafs v3.0 font, copyright King Fahd Glorious Quran Printing Complex, used under its free use and redistribution terms. No AI generated fonts are used." },
  { name: "Prayer times", detail: "When you allow location or choose a city, Deen resolves your coordinates to the closest published authority timetable zone and fetches that month's timetable from a public mirror of official authority data (simplesolat-data.netlify.app). The authorities include JAKIM in Malaysia, MUIS in Singapore, Kemenag in Indonesia, KHEU in Brunei, ACJU in Sri Lanka, AWQAF in the UAE, Diyanet in Turkey, KACST Umm al-Qura in Saudi Arabia, the Ministry of Awqaf in Qatar, the Ministry of Endowments and Religious Affairs in Oman, and the official bodies for Bosnia, Serbia, Montenegro and Albania. Where no official timetable exists, or when you are offline, times are calculated on your device using the method you choose." },
];

const PRIVACY = [
  { title: "What stays on your device", text: "Your settings, prayer log, Quran reading position, saved items, folders, adhkar counts, memorization plans, notes, quiz attempts and calendar records are stored in your browser or app storage on this device. They are not sent anywhere." },
  { title: "What leaves your device", text: "Quran text, word meanings, hadith, adhkar and tafsir files load from this website and are cached for offline use. Quran audio and adhkar audio stream from the Islamic Network CDN, EveryAyah, OpenDua audio servers and jsDelivr for Masnun Dua audio, which receive your IP address and request as any audio stream does. When prayer times are fetched, Deen requests the matched timetable zone and month from simplesolat-data.netlify.app; your raw coordinates are not sent, only the zone returned by matching them on your device." },
  { title: "No advertising or tracking", text: "Deen has no advertising, no analytics scripts and no third party trackers. No account is needed to use any part of the app." },
  { title: "Your data", text: "Deen has no sign in and no cloud account. You can export a backup file or reset your local data from Settings at any time." },
  { title: "Reminders", text: "Prayer, adhkar and calendar reminders are scheduled on your device using the local notification system in the Android app. No reminder data is sent to a server. Prayer reminders use fetched official times when available and calculated times as the fallback." },
  { title: "Children", text: "Deen does not ask for personal information from anyone and has no accounts." },
];

export default function PrivacyPage() {
  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }} className="page-enter">
      <header style={{ textAlign: "center", marginBottom: 26 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><BrandLogo size={58} /></div>
        <div className="eyebrow" style={{ justifyContent: "center" }}>Privacy, sources and credits</div>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 2.8rem)" }}>Built on trust and clear sources</h1>
        <p className="page-desc" style={{ marginLeft: "auto", marginRight: "auto" }}>How {APP_NAME} handles your data, where every religious text comes from, and what is still waiting for scholarly review.</p>
      </header>

      <section className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginBottom: 10 }}>Privacy, in plain words</h2>
        <div className="stack">
          {PRIVACY.map((item) => (
            <div key={item.title}>
              <h3 style={{ fontSize: "1.05rem" }}>{item.title}</h3>
              <p className="small muted" style={{ lineHeight: 1.75, marginTop: 4 }}>{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginBottom: 10 }}>Sources and attribution</h2>
        <div className="stack">
          {SOURCES.map((source) => (
            <div key={source.name}>
              <h3 style={{ fontSize: "1.05rem" }}>{source.name}</h3>
              <p className="small muted" style={{ lineHeight: 1.75, marginTop: 4 }}>{source.detail}</p>
            </div>
          ))}
        </div>
        <div className="ornament-divider" style={{ margin: "16px 0 8px" }}><Ornament size={24} /></div>
        <p className="tiny muted" style={{ lineHeight: 1.7 }}>All icons, brand marks, ornaments, loading animations and interface components are original drawings made for {APP_NAME}. The app is not affiliated with any of the source projects listed above.</p>
        <p className="tiny muted" style={{ lineHeight: 1.7, marginTop: 8 }}>Deen is built by Faraz and Gianna.</p>
      </section>

      <section className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginBottom: 10 }}>Religious content and review status</h2>
        <div className="stack-sm">
          <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Scripture and narrations.</strong> The Quran text, translation, transliteration, tafsir, hadith and adhkar are stored from the credited sources with their references. Weak, da&apos;if and fabricated narrations were filtered out of the hadith library. From the four Sunan collections, only narrations the source grades Sahih or Hasan are included. Four adhkar narrations with known weakness were removed.</p>
          <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Authored lessons.</strong> The Islamic Learning lessons, Tajweed lessons, Hajj and Umrah guides and quizzes are study notes written for {APP_NAME}. They are marked as pending review by a qualified Sunni scholar. They are not fatwas and do not replace a scholar or teacher. For rulings on your personal situation, ask a qualified scholar.</p>
          <p className="small muted" style={{ lineHeight: 1.75 }}><strong>Fiqh differences.</strong> Prayer times, Asr calculation, qibla and some rites have differences between schools of fiqh. Where an official authority timetable is available for your location, Deen shows that timetable and names its source. Elsewhere it follows the calculation method you choose and states its assumptions. Follow your local mosque and scholars where they differ.</p>
        </div>
      </section>

      <div className="row-wrap" style={{ justifyContent: "center" }}>
        <Link href="/" className="btn btn-primary">Back to dashboard</Link>
        <Link href="/settings/" className="btn btn-secondary">Settings</Link>
        <Link href="/download/" className="btn btn-secondary">Download</Link>
      </div>
    </div>
  );
}
