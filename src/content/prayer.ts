export interface GuideEvidence {
  text: string;
  reference: string;
}

export interface GuideSource {
  title: string;
  detail: string;
  url?: string;
}

export interface PrayerStep {
  title: string;
  body: string;
}

export type PrayerGuideCategory = "fard" | "sunnah" | "night" | "ramadan" | "istikhara" | "nafl" | "reverts";

export interface PrayerGuide {
  id: string;
  category: PrayerGuideCategory;
  title: string;
  arabicTitle?: string;
  summary: string;
  rakahs: string;
  time: string;
  steps: PrayerStep[];
  evidences: GuideEvidence[];
  notes: string[];
  sources: GuideSource[];
}

export const PRAYER_GUIDE_CATEGORIES: { id: PrayerGuideCategory; label: string; description: string }[] = [
  { id: "fard", label: "Fard", description: "The five obligatory daily prayers and their pillars." },
  { id: "sunnah", label: "Sunnah", description: "The regular prayers that follow the five daily prayers." },
  { id: "night", label: "Night prayer", description: "Witr and Tahajjud, their times and how to pray them." },
  { id: "ramadan", label: "Ramadan", description: "Taraweeh and Qiyam in Ramadan." },
  { id: "istikhara", label: "Istikhara", description: "Seeking Allah's guidance for a job or any decision." },
  { id: "nafl", label: "Nafl", description: "Voluntary prayers such as Duha and general nawafil." },
  { id: "reverts", label: "New Muslims and madhabs", description: "The four Sunni schools and how they pray, with sources." },
];

export const PRAYER_GUIDES: PrayerGuide[] = [
  {
    id: "fard-prayers",
    category: "fard",
    title: "The five daily prayers (Fard)",
    arabicTitle: "الصلوات الخمس",
    summary: "The five obligatory prayers are the second pillar of Islam. Their number of rak'ahs, times and main pillars are agreed upon by the four Sunni schools. The differences between the schools are in details, not in the obligation or the core actions.",
    rakahs: "Fajr 2, Dhuhr 4, Asr 4, Maghrib 3, Isha 4.",
    time: "Fajr: dawn until sunrise. Dhuhr: after the sun passes its highest point until Asr. Asr: until the sun begins to set. Maghrib: after sunset until twilight ends. Isha: until dawn.",
    steps: [
      { title: "1. Prepare", body: "Make wudu, face the qiblah, cover what must be covered, and make the intention in your heart for the prayer you are about to pray. The Prophet ﷺ said: 'The key to prayer is purification, its beginning is takbir and its end is taslim.'" },
      { title: "2. Opening takbir", body: "Raise your hands and say 'Allahu Akbar'. Then place your right hand over your left hand as the authentic narrations describe." },
      { title: "3. Standing (Qiyam)", body: "Recite the opening supplication, then 'A'udhu billahi min ash-shaytan ir-rajim' and 'Bismillah', then Surah Al-Fatihah, then a passage of the Quran in the first two rak'ahs. Al-Fatihah is recited in every rak'ah." },
      { title: "4. Ruku", body: "Bow, place your hands on your knees, and say 'Subhana Rabbiyal-'Adheem' three times. Then rise and say 'Sami' Allahu liman hamidah', and 'Rabbana lakal-hamd'." },
      { title: "5. Sujud", body: "Prostrate on seven bones: forehead and nose, both hands, both knees and the toes. Say 'Subhana Rabbiyal-A'la' three times, rise, sit briefly, then prostrate a second time." },
      { title: "6. Complete the rak'ahs", body: "Stand for the next rak'ah and pray it in the same way. In the second rak'ah, sit after the two prostrations for the first tashahhud: 'At-tahiyyatu lillahi wa as-salatu wa at-tayyibat...'." },
      { title: "7. Final sitting", body: "In the last rak'ah, recite the tashahhud, then the salawat on the Prophet ﷺ: 'Allahumma salli 'ala Muhammad...', then make dua before the salam." },
      { title: "8. Taslim", body: "Turn your head to the right and say 'As-salamu 'alaykum wa rahmatullah', then to the left and say the same. The prayer is complete." },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'Pray as you have seen me praying.'", reference: "Sahih al-Bukhari 631" },
      { text: "The hadith of Jibril, who led the Prophet ﷺ in prayer at the beginning and end of each prayer time to teach the times.", reference: "Sunan Abi Dawud 393; Jami' at-Tirmidhi 149" },
      { text: "The Prophet ﷺ said: 'Whoever offers a prayer in which he does not recite Umm al-Quran, it is deficient.'", reference: "Sahih Muslim 395" },
      { text: "The Prophet ﷺ said: 'Islam is built upon five: the testimony of faith, the prayer, zakat, Hajj and fasting Ramadan.'", reference: "Sahih al-Bukhari 8; Sahih Muslim 16" },
    ],
    notes: [
      "A missed obligatory prayer must be made up as soon as you remember. The prayer log in Deen can help you keep track, but it does not replace making up the prayer itself.",
      "If you are learning, focus first on the pillars: standing, takbir, Al-Fatihah, ruku, sujud, the final sitting and the salam.",
      "The prescribed prayer is only valid with its conditions, such as purification, covering the body and facing the qiblah when able.",
    ],
    sources: [
      { title: "Ibn Baz, 'Bayan Kayfiyat al-Wudu wa as-Salah' (Explanation of ablution and prayer)", detail: "Official site of Shaykh Ibn Baz, fatwa 4022, Majmu' Fatawa wa Maqalat Mutanawwi'ah.", url: "https://binbaz.org.sa/fatwas/4022" },
      { title: "Ibn Baz, 'Explanation of the Method of Ablution and Prayer'", detail: "English translation of the fatwa from al-fatawa.com, with the hadith references shown.", url: "https://al-fatawa.com/en/fatwa/72736" },
      { title: "Sahih al-Bukhari 631", detail: "The command to pray as the Prophet ﷺ prayed.", url: "https://sunnah.com/bukhari:631" },
      { title: "Sahih Muslim 396", detail: "The hadith of the man who prayed poorly, teaching the pillars of prayer.", url: "https://sunnah.com/muslim:396" },
      { title: "The Prophet's Manner of Prayer", detail: "Presidency of the Affairs of the Two Holy Mosques, verified guide with hadith references.", url: "https://risala.prh.gov.sa/storage/contents/118/en_prophetsprayer_v2.1.pdf" },
    ],
  },
  {
    id: "sunnah-rawatib",
    category: "sunnah",
    title: "Regular Sunnah prayers (Rawatib)",
    arabicTitle: "السنن الرواتب",
    summary: "The rawatib are the regular voluntary prayers connected to the five obligatory prayers. The Prophet ﷺ promised a house in Paradise for the one who keeps twelve rak'ahs each day and night. The two rak'ahs before Fajr are the most emphasized.",
    rakahs: "12 rak'ahs: 2 before Fajr, 4 before Dhuhr (two rak'ahs each with a salam), 2 after Dhuhr, 2 after Maghrib, 2 after Isha. Four rak'ahs before Asr are also encouraged and are not part of the twelve.",
    time: "Before or after the connected obligatory prayer. The Sunnah prayers are prayed separately from the Fard, with their own takbir and salam.",
    steps: [
      { title: "1. Pray in pairs", body: "The Sunnah of the Prophet ﷺ is to pray two rak'ahs at a time and end each pair with the salam. 'Salat al-layl wa an-nahar mathna mathna' (the prayer of the night and day is two by two). The four before Dhuhr are prayed as two pairs, not one four-rak'ah block." },
      { title: "2. Before Fajr: two light rak'ahs", body: "Pray two short rak'ahs after the dawn enters and before the Fajr obligatory prayer. Recite Al-Fatihah and a short surah in each rak'ah. The Prophet ﷺ said these two rak'ahs are better than this world and all that is in it." },
      { title: "3. Before Dhuhr: four rak'ahs", body: "Pray two rak'ahs with salam, then two more rak'ahs with salam, before the Dhuhr obligatory prayer. Aisha, may Allah be pleased with her, reported that the Prophet ﷺ never left four rak'ahs before Dhuhr and two before Fajr." },
      { title: "4. After Dhuhr: two rak'ahs", body: "After the Dhuhr obligatory prayer, pray two rak'ahs." },
      { title: "5. After Maghrib and Isha: two each", body: "After the Maghrib obligatory prayer, pray two rak'ahs at home. After the Isha obligatory prayer, pray two rak'ahs, then witr if you wish to end the night with witr." },
      { title: "6. Before Asr: four rak'ahs", body: "Ibn Baz explained that four rak'ahs before Asr are encouraged, with a salam after every two. The hadith says: 'May Allah have mercy on a person who prays four rak'ahs before Asr.' This is additional to the twelve rawatib." },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'Whoever prays twelve rak'ahs in a day and night, a house is built for him in Paradise.' In another narration: 'four before Dhuhr, two after it, two after Maghrib, two after Isha and two before Fajr.'", reference: "Sahih Muslim 728; Jami' at-Tirmidhi 415; Sunan an-Nasa'i 1794" },
      { text: "The Prophet ﷺ said: 'The two rak'ahs of Fajr are better than this world and what is in it.'", reference: "Sahih Muslim 725" },
      { text: "Aisha, may Allah be pleased with her, said: 'The Prophet ﷺ never omitted four rak'ahs before Dhuhr and two rak'ahs before Fajr.'", reference: "Sahih al-Bukhari 1182; Sunan an-Nasa'i 1758" },
      { text: "The Prophet ﷺ said: 'May Allah have mercy on a person who prays four rak'ahs before Asr.'", reference: "Sunan Abi Dawud 1270; Jami' at-Tirmidhi 395" },
      { text: "The Prophet ﷺ said: 'The prayer of the night and day is two by two.'", reference: "Sunan Abi Dawud 1295; Jami' at-Tirmidhi 597; Sunan an-Nasa'i 1666" },
    ],
    notes: [
      "The regular Sunnah prayers that are strongly emphasized are called Sunnah mu'akkadah. Other voluntary prayers are called nafl or Sunnah ghayr mu'akkadah.",
      "The sunnah of Fajr was prayed by the Prophet ﷺ while travelling and while staying at home.",
      "If the obligatory prayer has already started in congregation, join it and pray the sunnah afterwards if the time is right.",
    ],
    sources: [
      { title: "Ibn Baz, 'What are the rawatib and nafilah prayers in the day and night?'", detail: "Fatwa from Majmu' Fatawa wa Maqalat Mutanawwi'ah, translated on al-fatawa.com.", url: "https://al-fatawa.com/en/fatwa/85626" },
      { title: "Ibn Baz, 'What are the rawatib and the sunnah prayers before and after the obligatory prayers?'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/75038" },
      { title: "Ibn Baz, 'As-Salah qabl al-Asr' (Prayer before Asr)", detail: "Official site of Shaykh Ibn Baz, fatwa 4393, Majmu' Fatawa 11/386.", url: "https://binbaz.org.sa/fatwas/4393" },
      { title: "Sahih Muslim 728", detail: "The hadith of twelve rak'ahs and the house in Paradise.", url: "https://sunnah.com/muslim:728" },
      { title: "Sahih al-Bukhari 1169", detail: "The Prophet's care for the two rak'ahs before Fajr.", url: "https://sunnah.com/bukhari:1169" },
    ],
  },
  {
    id: "witr",
    category: "night",
    title: "Witr: the odd night prayer",
    arabicTitle: "صلاة الوتر",
    summary: "Witr is the prayer that makes the night prayer odd. The Prophet ﷺ prayed it every night and encouraged his ummah to do so. It is a confirmed Sunnah and not an obligation according to the majority, while the Hanafi school regards it as wajib in practice. The safest way is to pray it regularly and not leave it.",
    rakahs: "Minimum 1 rak'ah. It may be 3, 5, 7 or 9. The most common way is pairs of 2 rak'ahs with a salam after each pair, then 1 rak'ah for witr, making 11 or 13 in total with the night prayer.",
    time: "After the Isha prayer until the Fajr prayer. Whoever fears they may not wake at the end of the night should pray witr early in the night. Whoever hopes to wake should pray witr at the end of the night, as the Prophet ﷺ said the last third is witnessed and better.",
    steps: [
      { title: "1. Start after Isha", body: "After praying Isha and its regular Sunnah, prepare for witr. Make the intention in your heart to pray witr for Allah." },
      { title: "2. Pray two by two", body: "Pray two rak'ahs as normal, ending with the salam. Repeat as many pairs as you wish, for example four or five pairs, then finish with one rak'ah." },
      { title: "3. End with one rak'ah", body: "Pray one rak'ah with Al-Fatihah and a surah, bow, prostrate twice and finish with the tashahhud, salawat and salam. This final odd rak'ah makes all the prayer witr." },
      { title: "4. If you pray three, five or seven", body: "The Prophet ﷺ also prayed witr with 3, 5, 7 or 9 rak'ahs. The confirmed description reported by Ibn Baz is to say the salam after every two rak'ahs and then pray one rak'ah, so a 3-rak'ah witr is two rak'ahs, salam, then one rak'ah. Some scholars describe three linked rak'ahs with one salam; both are mentioned by scholars, so following your local trusted teacher is best." },
      { title: "5. Qunut in witr", body: "It is narrated that the Prophet ﷺ taught Hasan ibn Ali, may Allah be pleased with him, the dua of qunut in witr. You may raise your hands after ruku (or before it in some narrations) in the last rak'ah and say the narrated dua, then send blessings on the Prophet ﷺ." },
      { title: "6. The dua of qunut", body: "'Allahumma ihdini fiman hadayta, wa 'afini fiman 'afayta, wa tawallani fiman tawallayta, wa barik li fima a'tayta, wa qini sharra ma qadayta, fa innaka taqdi wa la yuqdha 'alayk, innahu la yadhillu man walayta, wa la ya'izzu man 'adayta, tabarakta Rabbana wa ta'alayta.' (O Allah, guide me among those You guide...)" },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'Prayer at night is two by two, and when one of you fears that dawn is near, let him pray one rak'ah, which will make his prayer odd.'", reference: "Sahih al-Bukhari 990; Sahih Muslim 749; Sunan Abi Dawud 1326" },
      { text: "The Prophet ﷺ said: 'Witr is a duty for every Muslim. Whoever wishes may pray witr with five, whoever wishes may pray with three, and whoever wishes may pray with one.'", reference: "Sunan Abi Dawud 1422; Sunan an-Nasa'i 1712" },
      { text: "The Prophet ﷺ said: 'Whoever fears that he may not get up in the last part of the night, let him pray witr in the first part; and whoever hopes to get up in the last part, let him pray witr at the end of the night, for the prayer of the end of the night is witnessed, and that is better.'", reference: "Sahih Muslim 755a" },
      { text: "The Prophet ﷺ taught Hasan ibn Ali the qunut dua for witr.", reference: "Sunan Abi Dawud 1425; Jami' at-Tirmidhi 464; Sunan an-Nasa'i 1745" },
      { text: "Ibn Baz said: 'The witr prayer is a recommended practice established by the Messenger of Allah in word and deed... He used to pray witr every night.'", reference: "Ibn Baz, 'How do we pray the witr prayer?' al-fatawa.com/en/fatwa/80629" },
    ],
    notes: [
      "Witr is one prayer in the night. If you already prayed witr and then pray more tahajjud later, you may finish with another witr or simply pray pairs without another witr, as Ibn Baz explained.",
      "There is no fixed surah requirement. Reciting Surah Al-A'la in the first rak'ah, Al-Kafirun in the second and Al-Ikhlas in the third is reported in some narrations, so it is good to do so when you can.",
      "The Prophet ﷺ prayed witr while travelling as well as at home.",
    ],
    sources: [
      { title: "Ibn Baz, 'How do we pray the witr prayer?'", detail: "Fatwa from Majmu' Fatawa wa Maqalat Mutanawwi'ah, translated on al-fatawa.com.", url: "https://al-fatawa.com/en/fatwa/80629" },
      { title: "Ibn Baz, 'The best time for the Witr prayer'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/78270" },
      { title: "Ibn Baz, 'What is the manner of the night prayer?'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/90518" },
      { title: "Sahih al-Bukhari 990", detail: "The night prayer is two by two, then witr with one.", url: "https://sunnah.com/bukhari:990" },
      { title: "Sunan Abi Dawud 1422", detail: "The narration of witr with one, three or five rak'ahs.", url: "https://sunnah.com/abudawud:1422" },
    ],
  },
  {
    id: "tahajjud",
    category: "night",
    title: "Tahajjud: the night prayer",
    arabicTitle: "صلاة التهجد",
    summary: "Tahajjud is the voluntary prayer prayed at night after sleeping. It is one of the most virtuous voluntary prayers. The Prophet ﷺ prayed it regularly, and the Quran praises those who wake to pray while others sleep. There is no fixed maximum number of rak'ahs; the Prophet ﷺ usually prayed eleven or thirteen including witr.",
    rakahs: "Two rak'ahs at a time, with a salam after every two. The Prophet ﷺ prayed eleven or thirteen including witr, and he also prayed seven or nine. The minimum night prayer is two rak'ahs, and witr is one rak'ah at the end.",
    time: "After the Isha prayer, preferably after sleeping and in the last third of the night before Fajr. If you fear you will not wake, pray witr before sleeping. The last third is the best time, as the authentic hadith says Allah descends to the lowest heaven every night when the final third remains.",
    steps: [
      { title: "1. Sleep with the intention to wake", body: "Sleep in a state of purity when you can, and make a sincere wish to wake for prayer. The Prophet ﷺ said that when a person sleeps through his regular portion of prayer, Allah records for him the reward of what he used to do." },
      { title: "2. Wake and make dua", body: "When you wake, say the narrated dua of waking: 'Alhamdu lillahi alladhi ahyana ba'da ma amatana wa ilayhin-nushur.' Then make wudu and face the qiblah." },
      { title: "3. Begin with two short rak'ahs", body: "It is good to begin the night prayer with two light rak'ahs. Then pray longer rak'ahs as you are able, reciting Al-Fatihah and a passage of the Quran in each rak'ah." },
      { title: "4. Pray two by two", body: "The Prophet ﷺ said: 'Prayer at night is two by two.' Give the salam after each two rak'ahs. Do not pray three or four linked without a salam in tahajjud; the confirmed Sunnah is pairs of two." },
      { title: "5. Make the standing long", body: "The Prophet ﷺ sometimes stood for long periods in tahajjud, reciting long surahs. Do what is easy for you, but do not rush the prayer. The Quran commands: 'Stand in prayer at night, all but a little.'" },
      { title: "6. End with witr", body: "Finish the night prayer with one rak'ah of witr, or with a witr of three, five, seven or nine as explained in the Witr guide. If you already prayed witr earlier, you may pray additional pairs and end with another witr or leave the first witr as your opening and finish the night with pairs." },
      { title: "7. Make dua in sujud", body: "Make supplication in your sujud and in the last part of the night. The Prophet ﷺ said that Allah descends in the last third and asks: 'Who is calling on Me so that I may answer him? Who is asking of Me so that I may give him? Who is seeking My forgiveness so that I may forgive him?'" },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'Prayer at night is two by two, and when one of you fears that dawn is near, let him pray one rak'ah as witr.'", reference: "Sahih al-Bukhari 990; Sahih Muslim 749" },
      { text: "The Prophet ﷺ said: 'Whoever fears that he will not get up in the last part of the night, let him pray witr in the first part; and whoever hopes to get up in the last part, let him pray witr at the end of the night, for the prayer at the end of the night is witnessed, and that is better.'", reference: "Sahih Muslim 755a" },
      { text: "The Prophet ﷺ said: 'Our Lord descends every night to the lowest heaven when the last third of the night remains and says: Who is calling on Me so that I may answer him? Who is asking of Me so that I may give him? Who is seeking My forgiveness so that I may forgive him?'", reference: "Sahih al-Bukhari 1145; Sahih Muslim 758" },
      { text: "Aisha, may Allah be pleased with her, described the Prophet's night prayer: he prayed eleven rak'ahs, and he would not add to them in Ramadan or at other times.", reference: "Sahih al-Bukhari 1147; Sahih Muslim 738" },
    ],
    notes: [
      "Tahajjud is not obligatory. Start with two rak'ahs and witr, and increase when you are able. Consistency is better than praying a lot once and stopping.",
      "Recitation in tahajjud may be aloud or quiet. The Prophet ﷺ varied the length of his recitation.",
      "If you have a regular habit of tahajjud and sleep through it, pray it when you wake if the time remains.",
    ],
    sources: [
      { title: "Ibn Baz, 'The Ruling on Night Prayer and Its Manner'", detail: "Fatwa collection of Shaykh Ibn Baz, Majmu' Fatawa wa Maqalat Mutanawwi'ah, translated on al-fatawa.com.", url: "https://al-fatawa.com/en/fatwa/72890" },
      { title: "Ibn Baz, 'What is the method of the late-night voluntary prayer (tahajjud), and its number of units?'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/76052" },
      { title: "Ibn Baz, 'Standing in night prayer: its description, time, and virtue'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/88524" },
      { title: "Sahih al-Bukhari 1145", detail: "The descent of Allah in the last third and the command to make dua.", url: "https://sunnah.com/bukhari:1145" },
      { title: "Sahih Muslim 755a", detail: "The best time for witr.", url: "https://sunnah.com/muslim:755a" },
    ],
  },
  {
    id: "taraweeh",
    category: "ramadan",
    title: "Taraweeh and Qiyam in Ramadan",
    arabicTitle: "صلاة التراويح",
    summary: "Taraweeh is the night prayer prayed in congregation in Ramadan. It is a confirmed Sunnah. The Prophet ﷺ said: 'Whoever stands in prayer during Ramadan out of faith and seeking reward, his past sins are forgiven.' Ibn Baz explained that the best number is eleven or thirteen rak'ahs, and that if the imam prays more, the follower should stay until the imam finishes.",
    rakahs: "Best is 11 or 13 rak'ahs including witr. The Prophet ﷺ prayed two by two with salam after each pair and ended with one rak'ah of witr. Twenty-three rak'ahs (including witr) was practised by Umar and the companions and is valid. There is no harm in praying more than thirteen according to Ibn Baz.",
    time: "After the Isha prayer in Ramadan until Fajr. The best time is after Isha, and the congregation in the mosque is better than praying alone at home. Qiyam in the last ten nights is especially virtuous, and the odd nights are sought for Laylat al-Qadr.",
    steps: [
      { title: "1. Join the congregation after Isha", body: "Taraweeh begins after the Isha obligatory prayer. You may join the row from the start or enter when you arrive. Do not make a separate fourth rak'ah; follow the imam." },
      { title: "2. Two rak'ahs and salam", body: "The imam prays two rak'ahs and says the salam, then repeats. The follower listens to the Quran recitation with calm attention. Do not race the imam in bowing, prostrating or rising." },
      { title: "3. Stay until the imam finishes", body: "The Prophet ﷺ said: 'Whoever stands in prayer with the imam until he leaves, it is recorded for him as if he prayed the whole night.' Ibn Baz said this applies whether the imam prays eleven, thirteen, twenty-three or another number. Do not leave early after eleven if the imam continues, because you would lose that reward." },
      { title: "4. If you pray alone at home", body: "Ibn Baz said there is no blame in praying taraweeh at home, but praying in the mosque with the congregation is better. If you pray alone, pray two by two and end with witr, eleven or thirteen is best." },
      { title: "5. Qiyam in the last ten nights", body: "In the last ten nights, the Prophet ﷺ increased his worship, woke his family and stayed awake in worship. You may do Qiyam after taraweeh, or a shorter night prayer at home. Seek Laylat al-Qadr in the odd nights, especially the 27th, and make the dua: 'Allahumma innaka 'afuwwun tuhibbul-'afwa fa'fu 'anni.'" },
      { title: "6. Finish with witr", body: "The witr in taraweeh is usually prayed with the imam in congregation. If the imam prays witr early in the night and you want to pray more at home, you can pray pairs without repeating witr, as Ibn Baz explained." },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'Whoever stands in prayer during Ramadan out of faith and seeking reward, his past sins are forgiven.'", reference: "Sahih al-Bukhari 37; Sahih Muslim 759" },
      { text: "The Prophet ﷺ said: 'Whoever stands in prayer with the imam until he leaves, it is recorded for him as if he prayed the whole night.'", reference: "Sunan an-Nasa'i 1605; Jami' at-Tirmidhi 806" },
      { text: "Ibn Baz said: 'The best in the night prayer of Ramadan is eleven or thirteen rak'ahs, saying the salam after every two... If he prays more, twenty-three or thirty or forty with witr, there is no blame.'", reference: "Ibn Baz, 'Explaining the best number of rak'ahs for Tarawih', al-fatawa.com/en/fatwa/70929" },
      { text: "Ibn Baz said: 'The Sunnah is to complete the prayer with the imam, even if he prays twenty-three rak'ahs.'", reference: "Ibn Baz, 'The Sunnah is to complete the Tarawih prayer with the imam', al-fatawa.com/en/fatwa/72827" },
      { text: "Aisha, may Allah be pleased with her, said: 'The Prophet ﷺ did not pray more than eleven rak'ahs in Ramadan or in other months.'", reference: "Sahih al-Bukhari 1147; Sahih Muslim 738" },
    ],
    notes: [
      "Taraweeh is a means of drawing close to Allah, not a competition. Recite calmly and with understanding.",
      "The women's prayer area is valid when the mosque provides a suitable place. A woman may also pray taraweeh at home.",
      "People who are ill, travelling or unable to stand may pray seated or lighter, following the permitted concessions.",
    ],
    sources: [
      { title: "Ibn Baz, 'Explaining the best number of rak'ahs for Tarawih'", detail: "Fatwa collection of Shaykh Ibn Baz, Majmu' Fatawa wa Maqalat Mutanawwi'ah.", url: "https://al-fatawa.com/en/fatwa/70929" },
      { title: "Ibn Baz, 'The Sunnah is to complete the Tarawih prayer with the imam'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/72827" },
      { title: "Ibn Baz, 'The ruling on the Tarawih prayer at home and the number of rak'ahs'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/78956" },
      { title: "Sunan an-Nasa'i 1605", detail: "The reward of standing in prayer with the imam until he leaves.", url: "https://sunnah.com/nasai:1605" },
      { title: "Sahih al-Bukhari 37", detail: "The virtue of standing in prayer during Ramadan.", url: "https://sunnah.com/bukhari:37" },
    ],
  },
  {
    id: "istikhara",
    category: "istikhara",
    title: "Istikhara for a job or any decision",
    arabicTitle: "صلاة الاستخارة",
    summary: "Istikhara is asking Allah to choose what is best for you. The Prophet ﷺ taught it to his companions for all matters, just as he taught them a surah of the Quran. It is not a special prayer for jobs only. Use it when you have a lawful choice or matter you are unsure about, such as a job offer, a move, a course or a marriage proposal. It is two rak'ahs and a dua, not a dream or a sign in the sky.",
    rakahs: "Two rak'ahs of voluntary prayer, separate from the obligatory prayer. End with the salam and make the dua of istikhara.",
    time: "Any time that is not forbidden for voluntary prayer. Pray it when you intend a matter and are unsure about it, after you have checked that the matter is lawful and gathered the facts you need.",
    steps: [
      { title: "1. Check the matter first", body: "Istikhara is for a lawful matter that you are unsure about. If something is clearly forbidden, such as a job whose main work is riba or fraud, do not use istikhara to seek permission for it. Leave what is forbidden. Ibn Baz said istikhara is for matters of doubt and confusion, not for known acts of worship or clearly lawful things." },
      { title: "2. Gather advice and facts", body: "Use the lawful means: read the job offer, ask people you trust with knowledge, check the halal and haram in the work, and then resolve to pray istikhara. Doing your research is part of trusting Allah." },
      { title: "3. Pray two rak'ahs", body: "Make wudu, face the qiblah, and pray two rak'ahs with Al-Fatihah and whatever surah is easy in each rak'ah. Give the salam. It does not need to be a specific time or a special night." },
      { title: "4. Raise your hands and make the dua", body: "After the salam, raise your hands and say the istikhara dua. Start with praise of Allah, send blessings on the Prophet ﷺ, then say the dua and name the matter clearly. For example: 'Allahumma in kunta ta'lamu anna hadha al-amra (this job with such and such) khayrun li fi dini wa ma'ashi wa 'aqibati amri...'" },
      { title: "5. The dua of istikhara", body: "'Allahumma inni astakhiruka bi'ilmika, wa astaqdiruka bi-qudratika, wa as'aluka min fadlika al-'azim. Fa innaka taqdiru wa la aqdiru, wa ta'lamu wa la a'lamu, wa anta 'allamu al-ghuyub. Allahumma in kunta ta'lamu anna hadha al-amra khayrun li fi dini wa ma'ashi wa 'aqibati amri, faqdurhu li wa yassirhu li thumma barik li fih. Wa in kunta ta'lamu anna hadha al-amra sharrun li fi dini wa ma'ashi wa 'aqibati amri, fasrifhu 'anni wasrifni 'anhu waqdur li al-khayra haythu kana thumma ardini bih.' (O Allah, I seek Your guidance by Your knowledge...)" },
      { title: "6. After the dua", body: "Continue with the lawful process and trust Allah. Istikhara does not always come with a dream or a feeling. Many scholars explain that Allah places ease or difficulty in the path and guides your heart. Repeat the istikhara if you are still unsure, and consult a trusted, knowledgeable person. Do not stop making effort or leave what is clearly obligatory." },
    ],
    evidences: [
      { text: "Jabir ibn Abdullah, may Allah be pleased with him, said: 'The Prophet ﷺ used to teach us the istikhara for all matters, as he taught us a surah of the Quran. He said: If anyone of you intends to do something, let him pray two rak'ahs other than the obligatory prayer, then say: Allahumma inni astakhiruka bi'ilmika... and mention his matter.'", reference: "Sahih al-Bukhari 1166; Sahih al-Bukhari 6382; Jami' at-Tirmidhi 480" },
      { text: "Ibn Baz said: 'The prayer of istikhara is two rak'ahs. If a person intends to do something about which he is uncertain and does not know what is best... he should pray two rak'ahs and then seek the choice of Allah.'", reference: "Ibn Baz, 'What is the prayer of istikharah?', al-fatawa.com/en/fatwa/84591" },
      { text: "Ibn Baz said the dua of istikhara is made after the closing salam, as stated in the hadith.", reference: "Ibn Baz, 'The Prayer of Seeking Guidance', al-fatawa.com/en/fatwa/72902" },
      { text: "Ibn Baz said istikhara is performed in cases of doubt and confusion about the matter or the best way to it; it is not needed for clear acts of worship or clear permissible matters.", reference: "Ibn Baz, 'What are the matters for which istikharah is prescribed?', al-fatawa.com/en/fatwa/79934" },
    ],
    notes: [
      "For a job: make sure the work itself and its main tasks are lawful. Istikhara is not a replacement for checking the contract, the salary source and the duties.",
      "Some scholars allow the dua before the salam and some after it. The hadith says after the prayer, so after the salam is the safer description, as Ibn Baz explained.",
      "You can repeat istikhara for the same matter on another day. There is no set number of times in the authentic hadith.",
    ],
    sources: [
      { title: "Sahih al-Bukhari 1166", detail: "The hadith of Jabir on the istikhara prayer and dua.", url: "https://sunnah.com/bukhari:1166" },
      { title: "Sahih al-Bukhari 6382", detail: "Another route of the istikhara hadith.", url: "https://sunnah.com/bukhari:6382" },
      { title: "Jami' at-Tirmidhi 480", detail: "The istikhara hadith as narrated by Jabir.", url: "https://sunnah.com/tirmidhi:480" },
      { title: "Ibn Baz, 'How to Perform the Prayer of Istikharah'", detail: "Fatwa collection of Shaykh Ibn Baz, Majmu' Fatawa wa Maqalat Mutanawwi'ah.", url: "https://al-fatawa.com/en/fatwa/86632" },
      { title: "Ibn Baz, 'The Time of the Legitimacy of the Prayer of Seeking Guidance'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/86355" },
    ],
  },
  {
    id: "nafl",
    category: "nafl",
    title: "Voluntary prayers (Nafl) and Duha",
    arabicTitle: "صلاة النافلة والضحى",
    summary: "Nafl means voluntary prayer. It is not obligatory, and it is a way to draw close to Allah and complete what is lacking in the obligatory prayers. The Prophet ﷺ prayed many voluntary prayers, including the Duha prayer in the morning. Pray what you can keep up regularly, even if it is two rak'ahs a day.",
    rakahs: "Two rak'ahs at a time, with a salam after every two. Duha is prayed in units of two; the Prophet ﷺ prayed four and sometimes more. There is no fixed maximum for general voluntary prayers.",
    time: "Any time that is not forbidden. Duha begins after the sun has risen to about the height of a spear and ends just before the sun reaches its highest point. Other voluntary prayers may be prayed during the day or at night, away from the times when prayer is forbidden.",
    steps: [
      { title: "1. Keep it simple and regular", body: "Begin with two rak'ahs that you can pray every day, for example after wudu or before sleeping. The Prophet ﷺ taught that the deeds most beloved to Allah are those done consistently, even if they are small." },
      { title: "2. Pray two by two", body: "The Prophet ﷺ said: 'The prayer of the night and day is two by two.' Give the salam after every two rak'ahs. Each pair is prayed like a short prayer with Al-Fatihah and a surah." },
      { title: "3. The Duha prayer", body: "Duha is a voluntary prayer in the morning after sunrise. Aisha, may Allah be pleased with her, reported that the Prophet ﷺ prayed four rak'ahs and added as many as Allah willed. The minimum Duha is two rak'ahs. Pray it whenever the time suits you before midday." },
      { title: "4. Two rak'ahs after wudu", body: "It is recommended to pray two rak'ahs after wudu. The Prophet ﷺ said: 'He who performs ablution like this ablution of mine and then stands up and offers two rak'ahs of prayer without allowing his thoughts to be distracted, all his previous sins are expiated.'" },
      { title: "5. Tahiyyat al-masjid", body: "When you enter the mosque and sit, it is recommended to pray two rak'ahs before sitting, unless it is a time when voluntary prayer is forbidden. This is called the greeting of the mosque." },
      { title: "6. Avoid the forbidden times", body: "Voluntary prayer is not offered at the exact times of sunrise, when the sun is at its highest point, and at sunset, except after Asr and Fajr when there is a reason such as making up a sunnah. Ibn Baz explained the details in his fatawa, so ask a local scholar if you are unsure about a specific time." },
    ],
    evidences: [
      { text: "The Prophet ﷺ said: 'The prayer of the night and day is two by two.'", reference: "Sunan Abi Dawud 1295; Jami' at-Tirmidhi 597; Sunan an-Nasa'i 1666" },
      { text: "Aisha, may Allah be pleased with her, said: 'The Prophet ﷺ used to pray four rak'ahs of Duha and add as many as Allah willed.'", reference: "Sahih Muslim 719" },
      { text: "The Prophet ﷺ said: 'He who performs ablution like this ablution of mine and then stands up and offers two rak'ahs of prayer without allowing his thoughts to be distracted, all his previous sins are expiated.'", reference: "Sahih Muslim 226a" },
      { text: "Ibn Baz said: 'Four rak'ahs before Asr are encouraged, with a salam after every two.'", reference: "Ibn Baz, 'As-Salah qabl al-Asr', binbaz.org.sa/fatwas/4393" },
      { text: "Ibn Baz explained the rawatib and nafl prayers in the day and night and cited the twelve regular rak'ahs and the recommended prayers around them.", reference: "Ibn Baz, 'What are the rawatib and nafilah prayers in the day and night?', al-fatawa.com/en/fatwa/85626" },
    ],
    notes: [
      "Consistency is more important than quantity. Two rak'ahs every day is better than a long prayer once a month and then stopping.",
      "Voluntary prayer is a gift, not a burden. If you miss it, do not feel that your religion has failed; ask Allah for help and continue.",
      "The Duha prayer is a good way to start the morning with gratitude and reliance on Allah.",
    ],
    sources: [
      { title: "Ibn Baz, 'What are the rawatib and nafilah prayers in the day and night?'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/85626" },
      { title: "Ibn Baz, 'As-Salah qabl al-Asr' (Prayer before Asr)", detail: "Official site of Shaykh Ibn Baz, fatwa 4393, Majmu' Fatawa 11/386.", url: "https://binbaz.org.sa/fatwas/4393" },
      { title: "Sahih Muslim 226a", detail: "The virtue of two rak'ahs after wudu with a calm heart.", url: "https://sunnah.com/muslim:226a" },
      { title: "Sunan Abi Dawud 1295", detail: "The prayer of the day and night is two by two.", url: "https://sunnah.com/abudawud:1295" },
      { title: "Sahih Muslim 719", detail: "The Duha prayer of the Prophet ﷺ.", url: "https://sunnah.com/muslim:719" },
    ],
  },
  {
    id: "reverts-madhabs",
    category: "reverts",
    title: "New Muslims: the four madhabs and how they pray",
    arabicTitle: "المذاهب الأربعة في الصلاة",
    summary: "If you are new to Islam, do not let the differences between the four Sunni schools of law (madhhabs) confuse you. All four schools agree on the obligation of the five daily prayers and on their pillars. They differ only in some branches, such as where the hands are placed, the qunut supplication and small details. Ibn Baz advised Muslims to follow the Quran and Sunnah, to respect the four imams, and not to turn these differences into division. For a new Muslim, learn the prayer step by step from a trustworthy local teacher or mosque, and follow one consistent way while you learn.",
    rakahs: "All four schools agree: Fajr 2, Dhuhr 4, Asr 4, Maghrib 3, Isha 4. Witr and the voluntary prayers are agreed to be recommended or sunnah, with differences in some rulings.",
    time: "All four schools agree on the five prayer times. The main practical difference is the time of Asr: Hanafi uses the later time when an object's shadow is twice its length, while Shafi'i, Maliki and Hanbali use the earlier time when it is equal to its length. Deen lets you choose either calculation.",
    steps: [
      { title: "What all four schools agree on", body: "Wudu and ghusl, facing the qiblah, the intention in the heart, the opening takbir, standing, reciting Al-Fatihah, bowing, prostrating, the final sitting and the salam. These are the foundations. Do not worry about advanced details until the foundations are steady." },
      { title: "Hanafi school (Imam Abu Hanifah)", body: "Commonly practised details: men place the hands below the navel, women on the chest; the hands are raised only for the opening takbir; the follower does not recite Al-Fatihah behind the imam; the Asr time is the later one; and the qunut is made in Witr. In the last sitting, the salam is given once as the main closing act, with a second salam in some narrations. These are reported positions of the Hanafi fiqh books, and a Hanafi teacher can explain the details." },
      { title: "Shafi'i school (Imam ash-Shafi'i)", body: "Commonly practised details: the hands are placed on the upper chest below the shoulders; the hands are raised at the opening takbir, before bowing and when rising from bowing; the follower recites Al-Fatihah in every rak'ah; the Asr time is the earlier one; and a qunut is made in the Fajr prayer after bowing from bowing, as well as in Witr according to the school. The Shafi'i books explain these points in detail." },
      { title: "Hanbali school (Imam Ahmad ibn Hanbal)", body: "Commonly practised details: the hands are placed on the chest; the hands are raised at the opening takbir, before bowing and when rising from bowing; the follower listens to the imam's recitation when the imam recites aloud; the Asr time is the earlier one; the qunut is not a regular part of Fajr but may be made in Witr. Imam Ahmad's school also has detailed narrations on every posture." },
      { title: "Maliki school (Imam Malik ibn Anas)", body: "Commonly practised details: the arms are left at the sides during the obligatory prayer (sadl) in the well-known Maliki practice, though folding the hands is also mentioned; the hands are raised at the opening takbir; the follower does not recite Al-Fatihah behind the imam in the loud prayers; the Asr time is the earlier one; and a qunut is made in Fajr before bowing, as reported in the Malikis." },
      { title: "What Ibn Baz said about following a madhab", body: "Ibn Baz said: 'It is obligatory for all Muslims to follow what is indicated by the Book of Allah and the Sunnah of His Messenger Muhammad ﷺ. It is not obligatory for them to adhere to the school of Malik, or Abu Hanifah, or ash-Shafi'i, or Ahmad.' He also said: 'The scholars agreed that placing the right hand over the left in prayer is the Sunnah, and the most authentic report is that it is on the chest. Whoever lets the arms hang down, his prayer is valid, but he has left what is best.' He advised respecting the scholars and not disputing over these matters." },
      { title: "A simple path for a new Muslim", body: "Learn wudu and the five daily prayers first. Learn Surah Al-Fatihah and the tashahhud. Pick a trusted local mosque or teacher and follow their guidance. If you adopt one of the four schools, stay consistent with it while you learn, and do not let small differences make you anxious. If a question about a ruling comes up, ask a qualified scholar instead of guessing." },
      { title: "Important note about these summaries", body: "This page is a study summary, not a fatwa. The four schools have detailed evidence and conditions for every point. Follow a qualified teacher in your community for your own practice, and ask about any specific situation. The sources below show where each point can be checked." },
    ],
    evidences: [
      { text: "Ibn Baz said: 'It is obligatory for all Muslims... to follow what the Book of Allah and the Sunnah of His Messenger indicate. It is not obligatory for them to adhere to the school of Malik, or Abu Hanifah, or ash-Shafi'i, or Ahmad.'", reference: "Ibn Baz, 'The Ruling on Adhering to One of the Schools of Jurisprudence', al-fatawa.com/en/fatwa/90811" },
      { text: "Ibn Baz said: 'The Sunnah in prayer is to join the hands while standing, placing the right hand over the left... on the chest.'", reference: "Ibn Baz, 'The Sunnah regarding the placement of the hands in prayer', al-fatawa.com/en/fatwa/79505" },
      { text: "Ibn Baz said: 'Whoever lets the arms hang down, his prayer is valid, but he has left what is best. It is not befitting for brothers to dispute over this.'", reference: "Ibn Baz, 'Which is more correct for the one praying: joining the hands or letting them hang down?', al-fatawa.com/en/fatwa/72620" },
      { text: "The Prophet ﷺ said: 'Pray as you have seen me praying.'", reference: "Sahih al-Bukhari 631" },
      { text: "The Prophet ﷺ said: 'The prayer of the day and night is two by two.'", reference: "Sunan Abi Dawud 1295; Jami' at-Tirmidhi 597" },
    ],
    notes: [
      "The four Sunni schools are not sects. They are schools of fiqh built on the Quran and Sunnah, and their scholars respect one another.",
      "The differences listed here are well-known general positions, not a complete list of every detail. A local teacher of the school you follow will explain the evidence and conditions.",
      "If you are a revert, go slowly. Allah accepts your first steps and does not burden a soul beyond what it can bear (Quran 2:286).",
    ],
    sources: [
      { title: "Ibn Baz, 'The Ruling on Adhering to One of the Schools of Jurisprudence'", detail: "Fatwa collection of Shaykh Ibn Baz, Majmu' Fatawa wa Maqalat Mutanawwi'ah.", url: "https://al-fatawa.com/en/fatwa/90811" },
      { title: "Ibn Baz, 'Bayan Kayfiyat al-Wudu wa as-Salah' (Explanation of ablution and prayer)", detail: "Official site of Shaykh Ibn Baz, fatwa 4022.", url: "https://binbaz.org.sa/fatwas/4022" },
      { title: "Ibn Baz, 'How to Combine the Hands in Prayer and Its Ruling'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/77836" },
      { title: "Ibn Baz, 'The Sunnah regarding the placement of the hands in prayer'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/79505" },
      { title: "Ibn Baz, 'Which is more correct for the one praying: joining the hands or letting them hang down?'", detail: "Fatwa collection of Shaykh Ibn Baz, Majmu' Fatawa.", url: "https://al-fatawa.com/en/fatwa/72620" },
      { title: "Ibn Baz, 'What is the ruling on joining the hands in prayer?'", detail: "Fatwa collection of Shaykh Ibn Baz.", url: "https://al-fatawa.com/en/fatwa/81810" },
      { title: "The Prophet's Manner of Prayer", detail: "Presidency of the Affairs of the Two Holy Mosques, verified guide with hadith references.", url: "https://risala.prh.gov.sa/storage/contents/118/en_prophetsprayer_v2.1.pdf" },
      { title: "Sahih al-Bukhari 631", detail: "The command to pray as the Prophet ﷺ prayed.", url: "https://sunnah.com/bukhari:631" },
    ],
  },
];
