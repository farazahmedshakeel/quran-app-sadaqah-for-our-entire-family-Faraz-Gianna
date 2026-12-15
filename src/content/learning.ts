import type { LearningCategory, Lesson } from "@/lib/types";

export const LEARNING_CATEGORIES: LearningCategory[] = [
  { id: "aqeedah", name: "Aqeedah", arabicName: "العقيدة", description: "The beliefs a Muslim holds in the heart.", tint: "#DCEBE3" },
  { id: "tawheed", name: "Tawheed", arabicName: "التوحيد", description: "Knowing Allah as the One who alone deserves worship.", tint: "#F1E5C9" },
  { id: "fiqh", name: "Fiqh", arabicName: "الفقه", description: "How worship and daily life are practised with understanding.", tint: "#E8E2F0" },
  { id: "tafsir", name: "Tafsir", arabicName: "التفسير", description: "How scholars explain the meanings of the Quran.", tint: "#DCE9EF" },
  { id: "seerah", name: "Seerah", arabicName: "السيرة", description: "The life and mission of the Prophet Muhammad ﷺ.", tint: "#F0DDD6" },
  { id: "prophets", name: "Stories of the Prophets", arabicName: "قصص الأنبياء", description: "The shared message of the messengers of Allah.", tint: "#E4EAD5" },
  { id: "sahabah", name: "Stories of the Sahabah", arabicName: "قصص الصحابة", description: "Lessons from the companions of the Prophet ﷺ.", tint: "#EFE3D3" },
  { id: "history", name: "Islamic History", arabicName: "التاريخ الإسلامي", description: "A broad view of Muslim communities through time.", tint: "#E0E6DF" },
  { id: "names", name: "Names and Attributes of Allah", arabicName: "الأسماء والصفات", description: "Learning about Allah through His beautiful names.", tint: "#E7E0EE" },
  { id: "manners", name: "Islamic Manners", arabicName: "الآداب الإسلامية", description: "Good character at home, online and in public.", tint: "#F1E7D2" },
  { id: "halal", name: "Halal and Haram", arabicName: "الحلال والحرام", description: "The clear boundaries Allah has set, with their evidence.", tint: "#E3E9DC" },
  { id: "family", name: "Islamic Family Education", arabicName: "التربية الأسرية", description: "Mercy, patience and responsibility in the home.", tint: "#F0DEDB" },
  { id: "finance", name: "Islamic Financial Principles", arabicName: "المعاملات المالية", description: "Wealth as a trust and the ethics of earning and spending.", tint: "#E1E8E5" },
];

export const LESSONS: Lesson[] = [
  {
    id: "aqeedah-foundations",
    categoryId: "aqeedah",
    title: "What Muslims believe: the foundations",
    summary: "A clear introduction to the six articles of faith and the sources from which they are learned.",
    level: "Foundation",
    minutes: 7,
    reviewStatus: "pending",
    quranRefs: ["2:285", "4:136", "2:177"],
    references: ["Sahih Muslim 8 (the hadith of Jibril)", "Al-Aqeedah al-Wasitiyyah by Ibn Taymiyyah", "Sharh al-Aqeedah al-Tahawiyyah"],
    sections: [
      {
        heading: "Belief begins in the heart",
        body: "Aqeedah is the set of beliefs a Muslim holds about Allah, His messengers, the unseen world and the purpose of life. It is learned from the Quran and the authentic Sunnah, and it is confirmed by the heart, the tongue and everyday conduct.",
        bullets: [
          "Belief is not a blind leap. The Quran invites people to reflect on creation, revelation and history.",
          "Sound belief gives a person stability, gratitude and a sense of accountability.",
          "Muslims avoid speaking about Allah without knowledge and refer detailed questions to qualified scholars.",
        ],
      },
      {
        heading: "The six articles of faith",
        body: "The hadith of Jibril, narrated in Sahih Muslim, summarises the foundations of faith. Belief in these six matters is the common position of Ahl al-Sunnah wa al-Jama'ah.",
        bullets: [
          "Belief in Allah: He is the Creator, Sustainer and Owner of everything.",
          "Belief in His angels: created beings who carry out His commands without disobedience.",
          "Belief in His books: the revelation He sent to guide humanity, with the Quran as the final book.",
          "Belief in His messengers: the chosen men sent to call people to worship Allah alone.",
          "Belief in the Last Day: every person will be brought to account.",
          "Belief in divine decree: everything happens by Allah's knowledge, will and wisdom, while people still make real choices.",
        ],
      },
      {
        heading: "What Islam also asks of us",
        body: "The Hadith of Jibril mentions Islam, Iman and Ihsan together. Islam is outward submission through the five pillars. Iman is inward faith. Ihsan is to worship Allah with full awareness that He sees you. The Quran connects right belief with prayer, honesty and care for others.",
      },
      {
        heading: "How to keep learning",
        body: "Begin with clear foundations and read under trustworthy teachers. When you meet a difficult question about belief, write it down and ask a qualified scholar instead of guessing. The app marks these study notes as pending review so that a qualified reviewer can approve them before publication.",
      },
    ],
  },
  {
    id: "tawheed-knowing-allah",
    categoryId: "tawheed",
    title: "Tawheed: knowing Allah as One",
    summary: "The meaning of Tawheed, the three categories taught by scholars, and how it shapes daily life.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["112:1-4", "51:56", "7:180", "42:11"],
    references: ["Kitab at-Tawheed by Muhammad ibn Abd al-Wahhab", "Al-Qawa'id al-Arba' by Muhammad ibn Abd al-Wahhab", "Sahih al-Bukhari 7372"],
    sections: [
      {
        heading: "The meaning of Tawheed",
        body: "Tawheed means to single out Allah in what belongs to Him alone: Lordship, worship, and the names and attributes that He has revealed. Every prophet called his people to this same truth. The Quran states that Allah created jinn and mankind to worship Him alone.",
      },
      {
        heading: "Three categories taught by scholars",
        body: "Scholars organise Tawheed into three categories as a way to study and teach it. These are study categories, and they overlap in the life of a believer.",
        bullets: [
          "Tawheed ar-Rububiyyah: Allah alone is the Creator, Sustainer, Giver of life and deaths, and Manager of all affairs.",
          "Tawheed al-Uluhiyyah: Allah alone deserves all acts of worship, such as prayer, supplication, hope, fear and reliance.",
          "Tawheed al-Asma wa as-Sifat: Allah is known by the names and attributes He revealed, without changing their meaning, denying them, or comparing Him to creation.",
        ],
      },
      {
        heading: "The straight path of the prophets",
        body: "Surah al-Ikhlas answers the question of who Allah is in four short verses. It affirms that He is One, that He is the Eternal Refuge, that He has no parents or children, and that nothing is comparable to Him. A believer learns these meanings and lets them shape gratitude, courage and sincerity.",
      },
      {
        heading: "Tawheed in daily life",
        body: "Tawheed appears in small choices. You turn to Allah first when you need help. You do good because He sees you, even when no person is watching. You reject superstition and the fear of created things that has no basis in revelation. When you sin, you return to Him in repentance without despair.",
      },
    ],
  },
  {
    id: "fiqh-how-worship-is-practised",
    categoryId: "fiqh",
    title: "Fiqh: how worship is practised",
    summary: "What fiqh studies, why scholars differ, and how a learner can approach practical questions with care.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["16:43", "5:48", "2:185"],
    references: ["Al-Muwafaqat by ash-Shatibi", "Sahih al-Bukhari 52", "Sahih Muslim 1599"],
    sections: [
      {
        heading: "What fiqh means",
        body: "Fiqh is the human effort to understand and apply the rulings of the Quran and Sunnah to worship, family life, trade and daily conduct. The revealed sources are the Quran and the Sunnah. Scholars also use agreed tools such as consensus, analogy and the study of the objectives of the law.",
      },
      {
        heading: "The main fields of fiqh",
        body: "Classical works usually group fiqh into worship and dealings. The worship chapters cover purification, prayer, zakat, fasting and Hajj. The dealings chapters cover family law, sales, partnerships, inheritance and other matters. Each field has its own detailed books and qualified specialists.",
        bullets: [
          "Worship: wudu, ghusl, tayammum, prayer, zakat, fasting, Hajj and Umrah.",
          "Family: marriage, rights of spouses, children, maintenance and inheritance.",
          "Transactions: trade, loans, partnerships, waqf and fair dealing.",
          "Public matters: judgeship, treaties and the duties of rulers and citizens.",
        ],
      },
      {
        heading: "Why scholars differ",
        body: "The companions and the early scholars sometimes understood a text in different ways. Their differences are recorded in books of comparative fiqh. A Muslim should respect the people of knowledge, follow clear evidence where it is clear, and not turn minor differences into reasons for division.",
      },
      {
        heading: "How to ask a practical question",
        body: "Describe your situation clearly and ask a qualified scholar or a trusted local fatwa body. Mention the details that could change the answer, such as your location, the time available and any hardship you face. This app provides educational notes and references, and it does not issue religious rulings.",
      },
    ],
  },
  {
    id: "tafsir-reading-with-understanding",
    categoryId: "tafsir",
    title: "Reading the Quran with tafsir",
    summary: "How to use authenticated explanations of the Quran and avoid rushing into personal opinion.",
    level: "Foundation",
    minutes: 7,
    reviewStatus: "pending",
    quranRefs: ["4:82", "38:29", "2:2"],
    references: ["Tafsir Ibn Kathir", "Tafsir al-Mukhtasar (English)", "Al-Itqan fi Ulum al-Quran by as-Suyuti"],
    sections: [
      {
        heading: "What tafsir is",
        body: "Tafsir is the scholarly explanation of the Quran: its language, context, meanings, rulings and lessons. The Quran describes itself as a blessed book that people may reflect on its verses. Reflection is encouraged, and it should be guided by knowledge.",
      },
      {
        heading: "Two broad approaches",
        body: "Scholars describe two broad approaches that work together.",
        bullets: [
          "Tafsir bi al-ma'thur: explaining the Quran with the Quran itself, then with the Sunnah, then with reports from the companions and early generations.",
          "Tafsir bi al-ra'y al-mahmud: reasoning and reflection that is built on sound Arabic, knowledge of the revelation and respect for the earlier explanations. It is not personal opinion detached from evidence.",
        ],
      },
      {
        heading: "What a tafsir passage usually covers",
        body: "A tafsir may explain the meanings of words, the reason a verse was revealed, the connection to nearby verses, and the lessons or rulings found in the text. It may also mention differences among scholars. A good reader separates the meaning of the verse from the author's extra comments.",
      },
      {
        heading: "Use the tafsir panel in the Quran reader",
        body: "Open any surah in the Quran section, press the Tafsir button under a verse, and read the explanation beside the translation. The bundled English tafsir is Al-Mukhtasar. Compare it with longer works such as Tafsir Ibn Kathir when you want more detail.",
      },
    ],
  },
  {
    id: "seerah-life-of-the-prophet",
    categoryId: "seerah",
    title: "The life of the Prophet ﷺ: an overview",
    summary: "The main stages of the Prophetic mission, from the first revelation in Makkah to the farewell pilgrimage.",
    level: "Foundation",
    minutes: 9,
    reviewStatus: "pending",
    quranRefs: ["93:1-8", "33:40", "3:144"],
    references: ["Ar-Raheeq Al-Makhtum by Safi-ur-Rahman al-Mubarakpuri", "As-Seerah an-Nabawiyyah by Ibn Kathir", "The Sealed Nectar", "Sahih al-Bukhari 8"],
    sections: [
      {
        heading: "Before the revelation",
        body: "Muhammad ﷺ was born in Makkah around the year 570 CE. He came from the tribe of Quraysh and was known before prophethood for honesty and trustworthiness. He was orphaned at a young age and worked as a shepherd and later as a merchant. At the age of forty he began to spend time alone in the cave of Hira on Mount An-Nur.",
      },
      {
        heading: "The first revelation",
        body: "Around the year 610 CE, the angel Jibril came to him in the cave of Hira with the first verses of Surah al-Alaq. He returned home shaken and was comforted by his wife Khadijah, may Allah be pleased with her, who took him to her cousin Waraqah ibn Nawfal. After a pause, the revelation continued with Surah al-Muddaththir, and the call to worship Allah alone became public.",
      },
      {
        heading: "Makkah and the Hijrah",
        body: "For thirteen years in Makkah, the Prophet ﷺ called people to Tawheed, prayer, good character and patience. He and the early Muslims faced boycott, pressure and violence. In 622 CE he migrated to Madinah, an event that marks the start of the Hijri calendar. In Madinah he built a community based on faith, brotherhood and fair agreements with the tribes and Jewish communities of the city.",
      },
      {
        heading: "Madinah and the farewell pilgrimage",
        body: "In Madinah the Prophet ﷺ taught the details of worship, settled disputes, led the community and sent teachers to other regions. The Quran was revealed over twenty-three years in response to real events and needs. In 632 CE he performed Hajj with a large gathering of Muslims and delivered the farewell sermon at Arafah. He passed away soon after in Madinah, where he is buried.",
        bullets: [
          "Key lesson: revelation and community life are connected. Faith produces responsibility.",
          "Key lesson: the Prophet ﷺ dealt with people with mercy, justice and patience.",
          "Key lesson: the Quran and Sunnah give Muslims a clear model for worship and character.",
        ],
      },
    ],
  },
  {
    id: "prophets-one-message",
    categoryId: "prophets",
    title: "One message, many messengers",
    summary: "Why Allah sent prophets, who some of them were, and what their stories teach us.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["21:25", "4:163", "6:84-86", "2:136"],
    references: ["Stories of the Prophets by Ibn Kathir", "Tafsir Ibn Kathir on Surah al-Anbiya"],
    sections: [
      {
        heading: "Why prophets were sent",
        body: "Allah sent prophets and messengers to teach people to worship Him alone and to live with justice. The Quran says that every messenger was inspired with the same core message: there is no god except Allah, so worship Him. They came to different peoples and times, and Allah mentions twenty-five of them by name in the Quran.",
      },
      {
        heading: "A line of guidance",
        body: "The Quran presents the prophets as a single family of guidance. Muslims believe in all of them without making distinctions of rejection among them. Some of the most frequently mentioned are Nuh, Ibrahim, Musa, Isa and Muhammad ﷺ.",
        bullets: [
          "Nuh called his people for a very long time with patience and clarity.",
          "Ibrahim questioned the worship of created things and submitted to Allah alone.",
          "Musa was sent to Pharaoh with clear signs and was given the Torah.",
          "Isa was given the Injil and performed miracles by Allah's permission.",
          "Muhammad ﷺ is the final prophet, sent as a mercy to all people.",
        ],
      },
      {
        heading: "Lessons from their stories",
        body: "The stories of the prophets repeat because people repeat. The Quran highlights trust in Allah during hardship, courage to speak the truth, humility after success and patience with those who reject the message. These stories are history, and they are also a school of character.",
      },
      {
        heading: "Reading them with care",
        body: "Use the Quran index and search to read the verses about each prophet in context. The tafsir panel explains the passage. Some accounts that circulate among people are weak or invented, so rely on the Quran, authentic hadith and recognised works such as the one cited below.",
      },
    ],
  },
  {
    id: "sahabah-first-generation",
    categoryId: "sahabah",
    title: "The first generation",
    summary: "Who the Sahabah were, why their example matters and how to learn from their lives without exaggeration.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["9:100", "48:29", "59:8-9"],
    references: ["Hayat as-Sahabah by Muhammad Yusuf al-Kandhlawi", "Usd al-Ghabah by Ibn al-Athir", "Sahih al-Bukhari 3655"],
    sections: [
      {
        heading: "Who the Sahabah were",
        body: "A Sahabi is a companion of the Prophet ﷺ who met him, believed in him and died as a Muslim. They were the first generation to receive the Quran and Sunnah directly from him. Their sacrifices, questions and actions help us understand how revelation was applied in real life.",
      },
      {
        heading: "The Rightly Guided Caliphs",
        body: "After the Prophet ﷺ passed away, Abu Bakr as-Siddiq, Umar ibn al-Khattab, Uthman ibn Affan and Ali ibn Abi Talib, may Allah be pleased with them, led the Muslim community in succession. They are known as the Khulafa ar-Rashidun, the rightly guided caliphs.",
        bullets: [
          "Abu Bakr was known for his truthfulness, gentleness and firmness in holding the community together.",
          "Umar was known for justice, courage and care for the poor.",
          "Uthman was known for generosity and for arranging the collection of the Quran into one standard copy.",
          "Ali was known for his deep knowledge, bravery and eloquence.",
        ],
      },
      {
        heading: "Many paths of service",
        body: "The companions served in different ways. Some were scholars and teachers. Some were traders who supported the community with their wealth. Some were soldiers, craftsmen, nurses or hosts. Bilal ibn Rabah was among the first to call the adhan. Khadijah and Aisha, may Allah be pleased with them, preserved much of the Prophet's household life and teaching. Salman al-Farisi travelled far in search of the truth.",
      },
      {
        heading: "How to learn from them",
        body: "Take the companions as examples of faith, sacrifice and service, without claiming perfection for anyone other than the prophets. When you read a report about a companion, check its chain and context. Differences between them were real, and the Quran teaches Muslims to speak about the early generations with respect and fairness.",
      },
    ],
  },
  {
    id: "history-broad-view",
    categoryId: "history",
    title: "From Madinah to a global civilisation",
    summary: "A calm overview of major periods in Islamic history and the lessons they offer for today.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["49:13", "5:8", "21:107"],
    references: ["The History of al-Tabari", "Al-Bidayah wa an-Nihayah by Ibn Kathir", "The Cambridge History of Islam"],
    sections: [
      {
        heading: "The early community",
        body: "The first Muslim community was established in Madinah under the Prophet ﷺ. After him came the era of the four rightly guided caliphs, when the Quran was collected and the community expanded beyond Arabia. These years also saw political disputes that later historians recorded in detail.",
      },
      {
        heading: "Major periods",
        body: "Islamic history is much larger than a list of dynasties. It includes scholars, merchants, craftsmen, travellers, poets, physicians and ordinary families. The following periods are a useful map for further study.",
        bullets: [
          "Umayyad period (41 to 132 AH): expansion from the Atlantic to Central Asia and the building of major institutions.",
          "Abbasid period (132 to 656 AH): a flowering of scholarship, translation and the sciences, alongside political fragmentation.",
          "Regional sultanates and caliphates, including Umayyad Spain, the Fatimids, the Seljuks, the Mamluks and the Ottomans.",
          "The modern period: Muslim societies responded to colonialism, independence and globalisation in many different ways.",
        ],
      },
      {
        heading: "Gold and clay together",
        body: "Muslim history includes remarkable achievements in law, hadith criticism, medicine, mathematics, astronomy, architecture and literature. It also includes injustice, conflict and failure. Honest study holds both truths together and does not turn history into a source of ethnic or sectarian pride.",
      },
      {
        heading: "Why history matters",
        body: "History teaches humility and perspective. It shows that communities rise through knowledge, justice and cohesion, and suffer when those foundations weaken. It also helps Muslims read the present with less panic and more responsibility.",
      },
    ],
  },
  {
    id: "names-and-attributes",
    categoryId: "names",
    title: "Knowing Allah by His names",
    summary: "How Muslims understand the names and attributes of Allah with reverence and without comparing Him to creation.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["7:180", "17:110", "42:11", "59:22-24"],
    references: ["Al-Qawa'id al-Muthla by Ibn Uthaymeen", "Al-Asma wa as-Sifat by al-Bayhaqi", "Sahih Muslim 2677"],
    sections: [
      {
        heading: "The most beautiful names",
        body: "Allah has revealed His names in the Quran and through the Prophet ﷺ so that people may know Him, call on Him and worship Him with understanding. The Prophet ﷺ said that Allah has ninety-nine names, and whoever preserves them enters Paradise. Scholars explain that preserving them includes learning them, understanding them and acting by them.",
      },
      {
        heading: "A rule that protects belief",
        body: "The Quran states that nothing is like Allah. Muslims affirm the names and attributes Allah described Himself with, without changing their meaning, denying them, asking how they are, or comparing them to created things. This rule keeps the believer from imagining Allah in human terms.",
      },
      {
        heading: "Names to know first",
        body: "Start with names that appear often in the Quran and in daily dua.",
        bullets: [
          "Ar-Rahman and Ar-Rahim: the Entirely Merciful, the Especially Merciful.",
          "Al-Malik: the Sovereign and Owner of all things.",
          "Al-Quddus: the Most Holy, free from every defect.",
          "As-Sami and Al-Basir: the All-Hearing and the All-Seeing.",
          "Al-Ghafur and Ar-Rahim: the Most Forgiving, the Most Merciful.",
          "Al-Hayy and Al-Qayyum: the Ever-Living, the Sustainer of all.",
          "Al-Alim: the All-Knowing. Al-Hakim: the All-Wise.",
        ],
      },
      {
        heading: "From knowledge to worship",
        body: "Knowing that Allah is As-Sami makes a person careful with speech and confident that supplication is heard. Knowing that He is Al-Ghafur gives hope after sin. Knowing that He is Al-Adl produces patience when life seems unfair. Names are not slogans. They are doors to a deeper relationship with Allah.",
      },
    ],
  },
  {
    id: "manners-good-character",
    categoryId: "manners",
    title: "Adab: good character in daily life",
    summary: "How the Quran and Sunnah shape speech, family life, neighbours, guests and online conduct.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["68:4", "49:11", "49:12", "17:23-24", "31:18-19"],
    references: ["Sahih al-Bukhari 3559", "Sahih al-Bukhari 6018", "Musnad Ahmad 8952", "Al-Adab al-Mufrad by al-Bukhari"],
    sections: [
      {
        heading: "Character is part of worship",
        body: "The Prophet ﷺ was described in the Quran as having a great character. He taught that he was sent to complete good character. Worship that does not improve how a person treats others needs attention. Good manners are a sign of faith and a way to earn Allah's love.",
      },
      {
        heading: "The tongue comes first",
        body: "The Quran commands believers to speak with fairness and kindness, to avoid mockery and backbiting, and to verify news before spreading it. On social media this means pausing before sharing. The Prophet ﷺ taught that a person may speak one word that pleases Allah and raises them, or one word that angers Allah and harms them.",
        bullets: [
          "Ask before assuming the worst about what someone wrote online.",
          "Do not expose another person's private faults to a crowd.",
          "Correct mistakes with evidence and respect, not insults.",
        ],
      },
      {
        heading: "At home and with neighbours",
        body: "The Quran links worship of Allah with kindness to parents, relatives, orphans, the poor, neighbours and travellers. The Prophet ﷺ said that Jibril kept advising him about the neighbour until he thought the neighbour would be given a share of inheritance. A good neighbour checks on people, shares food, keeps noise low and protects their privacy.",
      },
      {
        heading: "Small habits that build character",
        body: "Smile when you meet people. Say thanks when someone helps you. Keep promises. Return what you borrow. Be gentle with children and respectful to elders. Admit mistakes quickly. These small habits are the raw material of a strong community.",
      },
    ],
  },
  {
    id: "halal-and-haram",
    categoryId: "halal",
    title: "The clear boundaries",
    summary: "The Quranic principle that the lawful is clear and the unlawful is clear, and how to respond when a question is detailed.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["2:168", "2:173", "2:275-279", "5:3", "5:90", "16:115"],
    references: ["Sahih al-Bukhari 52", "Sahih Muslim 1599", "Al-Halal wa al-Haram fi al-Islam by Yusuf al-Qaradawi"],
    sections: [
      {
        heading: "The clear and the doubtful",
        body: "The Prophet ﷺ said that the lawful is clear and the unlawful is clear, and between them are doubtful matters. Whoever avoids the doubtful protects their religion and honour. This hadith, reported in Bukhari and Muslim, gives a principle of caution without making religion burdensome.",
      },
      {
        heading: "Food and drink",
        body: "The Quran permits good and wholesome food and forbids what is harmful or dedicated to other than Allah, such as carrion, blood, swine flesh and animals slaughtered in a name other than Allah's. Intoxicants are forbidden and are described as an abomination from the work of Shaytan. Necessity has detailed rules in fiqh when someone faces real harm.",
      },
      {
        heading: "Wealth and dealings",
        body: "The Quran forbids consuming wealth unjustly, riba (interest), gambling and trade that involves deception. It commands that contracts be written and witnessed. In modern finance, questions such as mortgages, insurance and investment funds need detailed answers from qualified scholars who understand both the texts and the contracts.",
      },
      {
        heading: "When you are unsure",
        body: "Check the ingredient, the contract or the practice. Read the evidence. Ask a qualified mufti or a trusted fatwa body that knows your situation. Do not declare something forbidden or permitted on your own. Legal rulings (fatwas) depend on evidence, context and consequences.",
      },
    ],
  },
  {
    id: "family-mercy-and-responsibility",
    categoryId: "family",
    title: "Mercy and responsibility at home",
    summary: "Quranic foundations for marriage, parenting, kinship and a peaceful household.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["30:21", "17:23-24", "66:6", "42:38", "31:13-19"],
    references: ["Jami' at-Tirmidhi 3895", "Sahih al-Bukhari 5971", "Riyad as-Salihin, Book of Good Manners"],
    sections: [
      {
        heading: "The home as a place of mercy",
        body: "The Quran describes marriage as a sign from Allah, built on tranquillity, love and mercy. A healthy home is not a place without disagreement. It is a place where people disagree with respect, repair harm and keep their responsibilities. The Prophet ﷺ said that the best of people are the best to their families.",
      },
      {
        heading: "Rights and kindness together",
        body: "Islamic family law gives detailed rights and duties to husbands, wives, parents and children. These rules exist to protect the weak and preserve fairness. They should be learned from qualified scholars. At the same time, the Quran repeatedly joins legal responsibility with kindness, consultation and patience.",
        bullets: [
          "Consult one another in family decisions and listen to each person's concerns.",
          "Share household work and do not treat service as beneath anyone's dignity.",
          "Protect children's emotional and physical safety, and teach them with gentleness.",
          "Keep ties with relatives, even when it takes effort.",
        ],
      },
      {
        heading: "Children and faith",
        body: "Luqman's advice to his son in the Quran joins belief in Allah with gratitude to parents, prayer, patience, humility and good speech. Parents are teachers by example before they are teachers by words. Children learn how to handle anger, money and screens mostly by watching adults.",
      },
      {
        heading: "When relationships are difficult",
        body: "If there is abuse, violence or serious harm, safety comes first. Contact a trusted local professional or support service and a qualified scholar who can explain the legal and religious steps. Do not use religious language to justify harm, and do not make permanent decisions in the heat of an argument.",
      },
    ],
  },
  {
    id: "finance-wealth-as-trust",
    categoryId: "finance",
    title: "Wealth as a trust",
    summary: "The main Quranic principles for earning, spending, saving and giving, with a note on consulting specialists.",
    level: "Foundation",
    minutes: 8,
    reviewStatus: "pending",
    quranRefs: ["2:275-281", "2:282", "2:261", "9:60", "4:29", "5:90"],
    references: ["Sahih al-Bukhari 2079", "Sahih al-Bukhari 2072", "Al-Muwafaqat by ash-Shatibi"],
    sections: [
      {
        heading: "Wealth belongs to Allah",
        body: "The Quran presents wealth as something Allah has given to people to use and test. It is a trust, not an ultimate goal. The believer earns through honest work, spends on real needs, avoids waste and gives a share to those in need. The Prophet ﷺ said that no one eats better food than the food they earn with their own hands.",
      },
      {
        heading: "Earning and contracts",
        body: "Trade is permitted and riba is forbidden. The Quran commands fairness in weights and measures, clear records for debts, and consent in transactions. Fraud, bribery, theft, gambling and deception are forbidden. A Muslim should refuse income from clear harm even when it is common in the market.",
      },
      {
        heading: "Giving and receiving",
        body: "Zakat is a pillar of Islam and a right of the poor in wealth. Sadaqah is voluntary giving and is not limited to money: a kind word, a meal, time or a useful skill can all be charity. The Quran compares a sincere gift to a seed that grows seven ears, each with a hundred grains.",
      },
      {
        heading: "Modern questions need specialists",
        body: "Banks, pensions, crypto assets, insurance and mortgages are complex. General principles are clear, but applying them needs a scholar who understands the contract and local law. Avoid online arguments that reduce detailed rulings to slogans. Ask a trusted fatwa body and keep good records of your own decisions.",
      },
    ],
  },
];

export function getLessonById(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}

export function getLessonsByCategory(categoryId: string): Lesson[] {
  return LESSONS.filter((lesson) => lesson.categoryId === categoryId);
}

export function getLearningCategory(id: string): LearningCategory | undefined {
  return LEARNING_CATEGORIES.find((category) => category.id === id);
}
