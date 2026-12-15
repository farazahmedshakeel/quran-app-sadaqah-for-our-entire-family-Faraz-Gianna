import type { GuideStep, PilgrimGuide } from "@/lib/types";

const TALBIYAH = {
  title: "Talbiyah",
  arabic: "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ",
  transliteration: "Labbayk Allahumma labbayk, labbayka la sharika laka labbayk, innal-hamda wan-ni'mata laka wal-mulk, la sharika lak.",
  translation: "Here I am at Your service, O Allah, here I am. Here I am, You have no partner, here I am. Surely all praise, grace and dominion belong to You. You have no partner.",
  reference: "Sahih al-Bukhari 1549; Sahih Muslim 1184",
};

const RABBANA = {
  title: "Good in this world and the next",
  arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
  transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
  translation: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
  reference: "Quran 2:201; Sunan Abi Dawud 1892",
};

const TAKBIR = {
  title: "At the Black Stone",
  arabic: "اللَّهُ أَكْبَرُ",
  transliteration: "Allahu akbar.",
  translation: "Allah is the Greatest.",
  reference: "Sahih Muslim 1218 (the hadith of Jabir on the Hajj of the Prophet ﷺ)",
};

const SAFA_DUA = {
  title: "On Safa and Marwa",
  arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ",
  transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir. La ilaha illallahu wahdahu, anjaza wa'dah, wa nasara 'abdah, wa hazamal-ahzaba wahdah.",
  translation: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He is able to do all things. There is no god but Allah alone. He fulfilled His promise, helped His servant and defeated the confederates alone.",
  reference: "Sahih Muslim 1218; Quran 2:158",
};

const ARAFAH_DUA = {
  title: "Tahlil on the Day of Arafah",
  arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
  transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir.",
  translation: "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He is able to do all things.",
  reference: "Sahih al-Bukhari 6403; Sahih Muslim 2691",
};

const MULTAZAM = {
  title: "Between the Yemeni corner and the Black Stone",
  arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
  transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
  translation: "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
  reference: "Quran 2:201; Sunan Abi Dawud 1892",
};

function step(partial: GuideStep): GuideStep {
  return partial;
}

const HAJJ_STEPS: GuideStep[] = [
  step({
    id: "ihram",
    title: "Enter Ihram at the Miqat",
    arabicTitle: "الإحرام",
    day: "Before arrival",
    summary: "Make the intention for Hajj, enter the state of Ihram and begin the rites with a clean heart.",
    body: "The Miqat is the boundary a pilgrim may not pass without entering Ihram. Men wear two white unstitched garments. Women wear ordinary modest clothes that do not cover the face or hands in a way that is specific to Ihram. Make ghusl if you can, apply perfume to the body before entering Ihram if you wish, then make the intention for Hajj. From this point, the restrictions of Ihram apply.",
    checklist: [
      "Perform ghusl or wudu before entering Ihram.",
      "Put on the garments of Ihram before passing the Miqat.",
      "Make the intention for Hajj and begin the Talbiyah.",
      "Know the restrictions of Ihram and avoid them until you exit the state.",
    ],
    tips: [
      "Pack your Ihram garments in your hand luggage so you can change before the Miqat.",
      "Learn the restrictions before you travel: no cutting hair or nails, no marital intimacy, no hunting, and no arguments or sin.",
      "Write down your Miqat time and check the announcement from your group leader.",
    ],
    mistakes: [
      "Passing the Miqat without entering Ihram.",
      "Using perfumed soap or wipes after entering Ihram.",
      "Covering the head for men or wearing stitched clothing that fits the body like normal dress.",
    ],
    duas: [TALBIYAH],
    mapX: 10,
    mapY: 82,
  }),
  step({
    id: "talbiyah",
    title: "Talbiyah on the way to Makkah",
    arabicTitle: "التلبية",
    day: "Journey to Makkah",
    summary: "Repeat the Talbiyah aloud, remember Allah and prepare for the first sight of the Ka'bah.",
    body: "The Talbiyah is the call of the pilgrim. Men raise their voices with it, and women say it in a voice they can hear themselves. Keep it on your tongue through the journey, between conversations and during rest. When you reach Makkah, enter the Masjid al-Haram calmly and make dua for yourself and your family.",
    checklist: [
      "Repeat the Talbiyah regularly on the journey.",
      "Keep your tongue busy with dhikr, Quran and dua.",
      "Enter the Masjid al-Haram with your right foot and make the dua for entering the mosque.",
    ],
    tips: [
      "Learn the meaning of the Talbiyah so that you say it with understanding.",
      "Drink water and rest before the first Tawaf. It is a long day.",
      "Keep your group leader's contact details and hotel card with you.",
    ],
    mistakes: [
      "Stopping the Talbiyah before the rites of Hajj are complete.",
      "Rushing through the Talbiyah without understanding what you are saying.",
    ],
    duas: [TALBIYAH],
    mapX: 22,
    mapY: 70,
  }),
  step({
    id: "tawaf-qudum",
    title: "Tawaf al-Qudum and Sa'i",
    arabicTitle: "طواف القدوم والسعي",
    day: "Arrival in Makkah",
    summary: "Circle the Ka'bah seven times, pray at Maqam Ibrahim, then perform Sa'i between Safa and Marwa.",
    body: "Begin Tawaf with the Black Stone on your left. If you can reach it, touch it and say Allahu akbar. If the crowd is too heavy, face it from a distance and raise your hand toward it. Walk seven circuits around the Ka'bah. The first three are at a brisk pace for men who are able, and the last four at a normal pace. After Tawaf, pray two rak'ahs at Maqam Ibrahim if there is space, then drink Zamzam. For a pilgrim in Tamattu', perform Sa'i after this Tawaf.",
    checklist: [
      "Start at the Black Stone and complete seven circuits.",
      "Say Allahu akbar and remember Allah during Tawaf.",
      "Pray two rak'ahs facing Maqam Ibrahim if it is safe and possible.",
      "Drink Zamzam and make dua.",
      "Complete seven laps between Safa and Marwa, starting at Safa.",
    ],
    tips: [
      "In Tawaf, walking calmly with the crowd is better than pushing to touch the Black Stone.",
      "Count your circuits carefully. Use a small counter or a companion to help.",
      "There is no fixed dua for every circuit. Ask Allah for what you need in your own language.",
    ],
    mistakes: [
      "Pushing or harming others to reach the Black Stone.",
      "Starting Sa'i at Marwa instead of Safa, or completing fewer than seven laps.",
      "Believing that a specific dua must be said at every corner.",
    ],
    duas: [TAKBIR, MULTAZAM, SAFA_DUA],
    mapX: 32,
    mapY: 58,
  }),
  step({
    id: "tarwiyah",
    title: "Day of Tarwiyah in Mina",
    arabicTitle: "يوم التروية",
    day: "8 Dhul Hijjah",
    summary: "Travel to Mina before noon, pray there and spend the day in worship and rest.",
    body: "On the eighth of Dhul Hijjah, go to Mina and pray Dhuhr, Asr, Maghrib, Isha and the next Fajr there, shortening the four-rak'ah prayers to two. Spend the day in dhikr, Quran and rest. This day prepares you for the great day of Arafah. Keep your phone charged and stay with your group.",
    checklist: [
      "Travel to Mina with your group and locate your tent.",
      "Pray the prayers of the day in Mina, shortening the four-rak'ah prayers.",
      "Rest early and prepare for the day of Arafah.",
    ],
    tips: [
      "Carry a small bag with water, snacks, a prayer mat and medicine.",
      "Note the location of your tent and the nearest medical point.",
      "Use the quiet time to read the Quran and review the rites of Arafah.",
    ],
    mistakes: [
      "Treating Mina as a holiday and missing the chance for worship and rest.",
      "Leaving the group without telling anyone.",
    ],
    duas: [TALBIYAH],
    mapX: 48,
    mapY: 36,
  }),
  step({
    id: "arafah",
    title: "The Day of Arafah",
    arabicTitle: "يوم عرفة",
    day: "9 Dhul Hijjah",
    summary: "Stand at Arafah from noon until sunset. This is the greatest pillar of Hajj.",
    body: "On the ninth of Dhul Hijjah, remain within the boundaries of Arafah from after Dhuhr until sunset. The Prophet ﷺ said that Hajj is Arafah. Pray Dhuhr and Asr together, then spend the afternoon in dua, dhikr and repentance. Raise your hands, ask Allah for this world and the next, and ask for your family and the ummah. Do not leave before the sun has set.",
    checklist: [
      "Stay inside the boundaries of Arafah until sunset.",
      "Pray Dhuhr and Asr, then devote the afternoon to dua.",
      "Repeat the tahlil, ask Allah for this world and the next, and make dua for your family and the ummah.",
      "Do not leave Arafah before sunset.",
    ],
    tips: [
      "Write a list of duas before the day so you do not forget them.",
      "Drink water regularly and use shade, especially if you are older or unwell.",
      "Keep your voice calm. This is a day of humble asking, not noise.",
    ],
    mistakes: [
      "Leaving Arafah before sunset.",
      "Spending the afternoon taking photos or scrolling instead of making dua.",
      "Standing outside the boundary of Arafah without knowing it.",
    ],
    duas: [ARAFAH_DUA, TALBIYAH],
    mapX: 78,
    mapY: 16,
  }),
  step({
    id: "muzdalifah",
    title: "Night at Muzdalifah",
    arabicTitle: "المبيت بمزدلفة",
    day: "Night of 9 to 10 Dhul Hijjah",
    summary: "Move to Muzdalifah after sunset, pray Maghrib and Isha together, rest and collect pebbles.",
    body: "After sunset, go calmly to Muzdalifah. Pray Maghrib and Isha together, then rest. The Prophet ﷺ allowed the weak and those caring for them to leave for Mina in the latter part of the night. Collect a small number of pebbles, or collect them in Mina later. The night at Muzdalifah is a time of rest and dhikr, not a fixed ritual.",
    checklist: [
      "Pray Maghrib and Isha together in Muzdalifah.",
      "Rest and pray Fajr there if you are staying until morning.",
      "Collect about seven small pebbles, or collect them in Mina later.",
      "Follow your group's instructions about the time of departure.",
    ],
    tips: [
      "Small stones the size of a chickpea or smaller are enough. Do not take large rocks.",
      "Keep your pebbles in a small pouch that zips or closes tightly.",
      "If you are exhausted, rest first and pray the combined prayer with your group.",
    ],
    mistakes: [
      "Leaving Muzdalifah before sunset or before praying Maghrib and Isha.",
      "Collecting very large stones or a huge number of pebbles.",
    ],
    duas: [TALBIYAH],
    mapX: 64,
    mapY: 26,
  }),
  step({
    id: "yawm-nahr",
    title: "The Day of Nahr",
    arabicTitle: "يوم النحر",
    day: "10 Dhul Hijjah",
    summary: "Stone Jamarat al-Aqabah, offer the sacrifice, shave or trim, then perform Tawaf al-Ifadah.",
    body: "On the tenth of Dhul Hijjah, stone Jamarat al-Aqabah with seven pebbles, saying Allahu akbar with each one. Stop the Talbiyah when you begin the stoning. Then offer your sacrifice if you are performing Hajj Tamattu' or Qiran, shave your head or trim your hair, and perform Tawaf al-Ifadah with Sa'i if it is still due. Many restrictions of Ihram end after these rites, with marital intimacy remaining until Tawaf al-Ifadah.",
    checklist: [
      "Stone Jamarat al-Aqabah with seven pebbles, saying Allahu akbar each time.",
      "Offer the sacrifice through an approved provider if it is due on you.",
      "Shave or trim your hair to exit Ihram.",
      "Perform Tawaf al-Ifadah and Sa'i if it is still due.",
    ],
    tips: [
      "Choose a time when the crowd is calmer, and follow the flow of pedestrians.",
      "Do not rush the order if you are weak or caring for someone. The rites may be performed with care.",
      "Eat and drink after the rites. You have completed the greatest pillar.",
    ],
    mistakes: [
      "Throwing large stones or throwing a bag of stones at the pillar.",
      "Shaving before the stoning is complete without a valid reason.",
      "Delaying Tawaf al-Ifadah beyond the days of sacrifice without a valid excuse.",
    ],
    duas: [TAKBIR, RABBANA],
    mapX: 46,
    mapY: 36,
  }),
  step({
    id: "tashriq",
    title: "Days of Tashriq in Mina",
    arabicTitle: "أيام التشريق",
    day: "11 to 13 Dhul Hijjah",
    summary: "Stay in Mina and stone all three Jamarat after Dhuhr on each day.",
    body: "On the eleventh and twelfth of Dhul Hijjah, and the thirteenth for those who stay, stone the three Jamarat in order: the small pillar, the middle pillar and Jamarat al-Aqabah. Each pillar receives seven pebbles with Allahu akbar. Spend the nights in Mina and fill the days with dhikr, takbir and rest. The days of Tashriq are days of eating, drinking and remembering Allah.",
    checklist: [
      "Stay in Mina on the nights of Tashriq.",
      "Stone the three Jamarat in order after Dhuhr on each day.",
      "Say Allahu akbar with every pebble.",
      "Increase takbir and dhikr during these days.",
    ],
    tips: [
      "Go after Dhuhr when the crowd is usually lighter, and stay hydrated.",
      "If you are leaving on the twelfth, make sure you stone before you leave Mina.",
      "Keep a small first aid kit with you. Blisters are common.",
    ],
    mistakes: [
      "Stoning the pillars at night without following a valid scholarly position or need.",
      "Stoning in the wrong order.",
      "Leaving Mina on the twelfth before completing the stoning.",
    ],
    duas: [TAKBIR, RABBANA],
    mapX: 48,
    mapY: 37,
  }),
  step({
    id: "wada",
    title: "Tawaf al-Wada",
    arabicTitle: "طواف الوداع",
    day: "Before leaving Makkah",
    summary: "Make the farewell Tawaf as your final act in Makkah, then leave with gratitude.",
    body: "Before leaving Makkah, perform Tawaf al-Wada, seven circuits around the Ka'bah. It is the final farewell to the House of Allah. Do not delay your departure after Tawaf without a need. Ask Allah to accept your Hajj, forgive your sins and bring you back again. Women who are menstruating are excused from this Tawaf according to the hadith of Ibn Abbas.",
    checklist: [
      "Perform seven circuits for Tawaf al-Wada.",
      "Make dua for acceptance and for a safe journey home.",
      "Leave Makkah after the Tawaf without unnecessary delay.",
    ],
    tips: [
      "Plan your Tawaf before your flight or bus time so you are not rushed.",
      "Make a short list of the people you promised to pray for.",
      "Thank the people who helped you during the journey.",
    ],
    mistakes: [
      "Leaving Makkah without the farewell Tawaf for those who are required to do it.",
      "Believing that the farewell Tawaf removes all future responsibility to pray for others.",
    ],
    duas: [RABBANA],
    mapX: 32,
    mapY: 58,
  }),
];

const UMRAH_STEPS: GuideStep[] = [
  step({
    id: "miqat",
    title: "Enter Ihram at the Miqat",
    arabicTitle: "الإحرام",
    day: "Before arrival",
    summary: "Enter Ihram for Umrah before passing the Miqat and begin the Talbiyah.",
    body: "Umrah is a visit to the House of Allah with four main acts: Ihram, Tawaf, Sa'i and shaving or trimming. Enter Ihram at or before the Miqat for your route. Make ghusl, wear the garments of Ihram, make the intention for Umrah and begin the Talbiyah. The restrictions of Ihram apply until you complete all the rites.",
    checklist: [
      "Wash and put on the garments of Ihram before the Miqat.",
      "Make the intention for Umrah.",
      "Begin the Talbiyah and keep saying it until you start Tawaf.",
    ],
    tips: [
      "Check which Miqat applies to your route, especially if you are flying.",
      "Learn the restrictions so you do not break Ihram by accident.",
    ],
    mistakes: [
      "Passing the Miqat without Ihram.",
      "Thinking that Umrah requires a sacrifice. It does not.",
    ],
    duas: [TALBIYAH],
    mapX: 12,
    mapY: 82,
  }),
  step({
    id: "talbiyah",
    title: "Travel to Makkah with Talbiyah",
    arabicTitle: "التلبية",
    day: "Journey to Makkah",
    summary: "Keep the Talbiyah on your tongue until you begin Tawaf.",
    body: "Repeat the Talbiyah on the way to Makkah. Enter the Masjid al-Haram calmly, keep your eyes on the Ka'bah and make dua. During Tawaf the Talbiyah stops, and you turn to dhikr, Quran and personal dua.",
    checklist: [
      "Repeat the Talbiyah on the journey.",
      "Enter the mosque with your right foot and make the dua for entering.",
      "Stop the Talbiyah when you begin Tawaf.",
    ],
    tips: ["Review the seven circuits before you start so you can focus on worship."],
    mistakes: ["Continuing the Talbiyah aloud during Tawaf."],
    duas: [TALBIYAH],
    mapX: 28,
    mapY: 68,
  }),
  step({
    id: "tawaf",
    title: "Tawaf around the Ka'bah",
    arabicTitle: "الطواف",
    day: "In the Masjid al-Haram",
    summary: "Walk seven circuits around the Ka'bah, starting and ending at the Black Stone.",
    body: "For a male pilgrim, the first three circuits are at a brisk pace if the crowd allows, and the last four at a normal pace. There is no fixed dua for each circuit. Say Allahu akbar when you pass the Black Stone, and ask Allah for whatever you need. Try to remember that Tawaf is a prayer in motion, so keep your heart present and your steps calm.",
    checklist: [
      "Start with the Black Stone on your left.",
      "Complete seven circuits around the Ka'bah.",
      "Say Allahu akbar, dhikr and dua during the circuits.",
    ],
    tips: [
      "Do not push people to touch the Black Stone. Raising your hand toward it is enough when it is crowded.",
      "In the crowded hours, keep your group close and agree on a meeting point.",
    ],
    mistakes: [
      "Starting in the wrong direction.",
      "Believing that a particular dua is required in each circuit.",
    ],
    duas: [TAKBIR, MULTAZAM],
    mapX: 44,
    mapY: 56,
  }),
  step({
    id: "maqam",
    title: "Pray at Maqam Ibrahim and drink Zamzam",
    arabicTitle: "مقام إبراهيم وزَمزَم",
    day: "After Tawaf",
    summary: "Pray two short rak'ahs facing Maqam Ibrahim, then drink Zamzam.",
    body: "After Tawaf, pray two rak'ahs with Maqam Ibrahim between you and the Ka'bah if you can do so safely. If the area is crowded, pray anywhere in the mosque. Then drink Zamzam, make dua and move toward Safa for Sa'i.",
    checklist: [
      "Pray two rak'ahs after Tawaf.",
      "Drink Zamzam and make dua.",
      "Head toward Safa to begin Sa'i.",
    ],
    tips: ["Keep the two rak'ahs short and do not block the walking path."],
    mistakes: ["Believing that the two rak'ahs must be prayed in one exact spot when it is crowded."],
    duas: [RABBANA],
    mapX: 52,
    mapY: 48,
  }),
  step({
    id: "sai",
    title: "Sa'i between Safa and Marwa",
    arabicTitle: "السعي بين الصفا والمروة",
    day: "After Tawaf",
    summary: "Walk seven laps between Safa and Marwa, starting at Safa and ending at Marwa.",
    body: "Recite the verse that mentions Safa and Marwa when you approach Safa, then face the Ka'bah and say the dua narrated from the Prophet ﷺ. Make dua and dhikr during the walk. Between the two green lights, men walk at a brisk pace if they are able. Complete seven laps: the first is from Safa to Marwa, and the seventh ends at Marwa.",
    checklist: [
      "Start at Safa and face the Ka'bah.",
      "Complete seven laps ending at Marwa.",
      "Make dua and dhikr during the walk.",
    ],
    tips: [
      "Use the same counter you used for Tawaf, or reset it clearly before you begin.",
      "The distance feels shorter when you go early or late in the day.",
    ],
    mistakes: [
      "Starting at Marwa instead of Safa.",
      "Counting a lap incorrectly because of confusion at the green lights.",
    ],
    duas: [SAFA_DUA],
    mapX: 66,
    mapY: 38,
  }),
  step({
    id: "halq",
    title: "Halq or Taqsir",
    arabicTitle: "الحلق أو التقصير",
    day: "End of Umrah",
    summary: "Shave the head or trim the hair, and your Umrah is complete.",
    body: "Men may shave the head, which is better, or trim the hair. Women gather their hair and cut a small length from the ends. With this, the restrictions of Ihram end and your Umrah is complete. Make dua of gratitude and enjoy the blessings of Makkah.",
    checklist: [
      "Shave or trim the hair after completing Sa'i.",
      "Change out of the garments of Ihram.",
      "Make dua of thanks and ask Allah to accept your Umrah.",
    ],
    tips: ["Use a trusted barber and confirm the price before you sit."],
    mistakes: [
      "Shaving or trimming before completing Sa'i.",
      "For women, shaving the head. Women trim a small length of hair.",
    ],
    duas: [RABBANA],
    mapX: 80,
    mapY: 62,
  }),
];

export const PILGRIM_GUIDES: PilgrimGuide[] = [
  {
    id: "hajj",
    title: "Hajj Guide",
    arabicTitle: "دليل الحج",
    subtitle: "A calm step by step companion for the pilgrimage of a lifetime.",
    overview:
      "Hajj is the fifth pillar of Islam, obligatory once in a lifetime for every Muslim who is able in body, wealth and safety. It takes place in Dhul Hijjah and includes Ihram, standing at Arafah, Tawaf and Sa'i. The rites follow the example of the Prophet Ibrahim and the final Hajj of the Prophet Muhammad ﷺ.",
    preparation: [
      {
        title: "Travel and documents",
        items: [
          "Check that your passport, visa and Hajj permit are valid.",
          "Save your hotel address and group leader contact in your phone and on paper.",
          "Share your travel dates and flight numbers with family.",
        ],
      },
      {
        title: "Health and body",
        items: [
          "Visit your doctor early and take the vaccinations or medicines you need.",
          "Pack enough prescription medicine with a copy of the prescription.",
          "Prepare for heat and walking: comfortable shoes, sunscreen, ORS and a water bottle.",
        ],
      },
      {
        title: "Worship preparation",
        items: [
          "Learn the rites and their duas before you travel.",
          "Write down a list of people and needs to make dua for.",
          "Ask Allah for a sincere Hajj and forgive people before you leave.",
        ],
      },
      {
        title: "Money and essentials",
        items: [
          "Budget for the sacrifice and any expenses and keep some cash for emergencies.",
          "Pack two sets of Ihram, a small zip pouch, a prayer mat, unscented toiletries and a charger.",
          "Label your bags and keep your documents in a secure cross body bag.",
        ],
      },
    ],
    steps: HAJJ_STEPS,
    references: ["Quran 2:196-203", "Quran 22:27-28", "Sahih Muslim 1218 (the Hajj of the Prophet ﷺ)", "Sahih al-Bukhari 1549", "Sahih al-Bukhari 1726", "Sahih Muslim 1297"],
    reviewStatus: "pending",
  },
  {
    id: "umrah",
    title: "Umrah Guide",
    arabicTitle: "دليل العمرة",
    subtitle: "A clear guide to the lesser pilgrimage, from Ihram to Halq.",
    overview:
      "Umrah is a visit to the House of Allah that can be performed at any time of the year. It includes Ihram, Tawaf, Sa'i and shaving or trimming. It is shorter than Hajj and does not include standing at Arafah or the stoning of the Jamarat.",
    preparation: [
      {
        title: "Travel and documents",
        items: [
          "Check your passport, visa and Umrah permit before booking.",
          "Save your hotel address and a contact for your group or family.",
          "Plan your days so you can rest between the rites.",
        ],
      },
      {
        title: "Health and body",
        items: [
          "Take your regular medicine and a small first aid kit.",
          "Bring comfortable shoes for Tawaf and Sa'i.",
          "Carry water and avoid the hottest part of the day when you can.",
        ],
      },
      {
        title: "Worship preparation",
        items: [
          "Learn the four acts of Umrah and the Talbiyah.",
          "Prepare a list of duas for yourself, your family and the ummah.",
          "Keep your intention sincere and your heart gentle with the crowd.",
        ],
      },
    ],
    steps: UMRAH_STEPS,
    references: ["Quran 2:158", "Quran 2:196", "Sahih Muslim 1218", "Sahih al-Bukhari 1549", "Sahih Muslim 1341"],
    reviewStatus: "pending",
  },
];

export function getPilgrimGuide(id: string): PilgrimGuide | undefined {
  return PILGRIM_GUIDES.find((guide) => guide.id === id);
}
