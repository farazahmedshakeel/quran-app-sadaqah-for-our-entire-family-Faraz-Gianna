import type { TajweedLesson } from "@/lib/types";

export const TAJWEED_LESSONS: TajweedLesson[] = [
  {
    id: "makharij",
    order: 1,
    title: "Makharij al-Huruf",
    arabicTitle: "مخارج الحروف",
    summary: "Where each Arabic letter is produced in the mouth and throat, and why the starting point matters for clear recitation.",
    minutes: 9,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "What makharij means",
        body: "Makharij al-huruf are the points in the mouth and throat where Arabic letters are produced. Tajweed scholars traditionally describe five general areas. Knowing them helps you hear the difference between letters that sound close to each other, such as ح and ه, or ق and ك.",
      },
      {
        heading: "The five general areas",
        body: "Classical tajweed texts such as Tuhfat al-Atfal summarise the places of the letters in a short poem. The details differ slightly between schools of tajweed, so follow the explanation of your teacher.",
        bullets: [
          "Al-Jawf, the empty space in the mouth and throat: the long vowels alif, waw and ya.",
          "Al-Halq, the throat: six letters, hamza and ha from the deepest part, ayn and ha from the middle, ghayn and kha from the nearest part.",
          "Al-Lisan, the tongue: eighteen letters, produced from different parts of the tongue against the palate, teeth and gums.",
          "Ash-Shafatan, the two lips: fa from the lower lip against the upper teeth, and ba, meem and waw from the lips.",
          "Al-Khayshum, the nasal cavity: the ghunnah, the nasal sound that accompanies noon and meem in certain rules.",
        ],
      },
      {
        heading: "How to practise",
        body: "Say each letter alone, then with a fatha, kasra and damma. Listen to a qualified reciter and compare. Do not rush. Clear pronunciation of the letters comes before speed. If two letters feel the same in your mouth, slow down and ask a teacher to listen to you.",
      },
      {
        heading: "A note about this app",
        body: "The audio buttons in this lesson play the Quran examples with a reciter. They do not pronounce isolated letters. For letter drills, study with a teacher or a recognised tajweed course.",
      },
    ],
    examples: [{ ref: "1:1", note: "Listen to the clear articulation of the letters in the basmala." }, { ref: "112:1", note: "Notice the qaf in qul and the ha in huwa." }],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari", "Al-Tajweed al-Musawwar by Ayman Suwayd"],
  },
  {
    id: "sifat",
    order: 2,
    title: "Sifat al-Huruf",
    arabicTitle: "صفات الحروف",
    summary: "The lasting qualities of Arabic letters, such as breath, firmness, elevation and repetition.",
    minutes: 9,
    level: "Intermediate",
    reviewStatus: "pending",
    sections: [
      {
        heading: "What sifat means",
        body: "Sifat al-huruf are the qualities that stay with a letter whenever it is pronounced. Makharij tells you where a letter is made. Sifat tells you how it is made. Together they protect recitation from confusing one letter with another.",
      },
      {
        heading: "Qualities with opposites",
        body: "Many qualities are taught in pairs. The reciter should know which side of each pair applies to the letter being spoken.",
        bullets: [
          "Hams and Jahr: hams is a flow of breath with the letter, found in ten letters such as ف, ح, ث, ه, ش, خ, ص, س, ك, ت. Jahr is the holding of breath, found in the remaining letters.",
          "Shiddah, Tawassut and Rakhawa: strength, middle and softness describe how much the sound is held or released.",
          "Isti'la and Istifal: elevation or lowering of the tongue, found in letters such as خ, ص, ض, غ, ط, ق.",
          "Itbaq and Infitah: closing or opening between the tongue and the palate.",
          "Idhlaq and Ismat: fluency or firmness, a quality used to describe groups of letters.",
        ],
      },
      {
        heading: "Qualities without opposites",
        body: "Some qualities are not paired. These include safir, the whistling sound in ص, س and ز; qalqalah, the echo in ق, ط, ب, ج, د; lin, the softness in waw and ya when they follow a fatha and are sakin; and inhiraf, the deviation of lam and ra. Ghunnah is the nasal quality of noon and meem.",
      },
      {
        heading: "Why it matters in recitation",
        body: "If you read a letter with the wrong quality, the word can change. For example, mixing up س and ص changes the sound and the meaning. Listen carefully to the examples and ask a teacher to check your letters. This is a practical skill that needs practice with a teacher, not a list to memorise alone.",
      },
    ],
    examples: [{ ref: "1:7", note: "Listen to the strong and soft letters, and the qalqalah when you stop on the final word." }],
    references: ["Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari", "Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Tajweed al-Musawwar by Ayman Suwayd"],
  },
  {
    id: "noon-sakinah",
    order: 3,
    title: "Noon Sakinah and Tanween",
    arabicTitle: "أحكام النون الساكنة والتنوين",
    summary: "The four rules for noon with no vowel and for the double vowel endings called tanween.",
    minutes: 8,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "The four rules",
        body: "When noon has no vowel (noon sakinah) or a word ends with tanween, the next letter decides how the sound is made. There are four rules: izhar, idgham, iqlab and ikhfa. The rules apply in connected recitation.",
        bullets: [
          "Izhar: clear pronunciation of the noon when the next letter is one of the six throat letters: ء, ه, ع, ح, غ, خ.",
          "Idgham: merging the noon into the next letter when it is one of يرملون. With ي, ن, م and و it is recited with ghunnah. With ل and ر it is recited without ghunnah.",
          "Iqlab: turning the noon into a meem with ghunnah when the next letter is ب.",
          "Ikhfa: hiding the noon with a light ghunnah when the next letter is any of the remaining fifteen letters.",
        ],
      },
      {
        heading: "Reading the signs in the mushaf",
        body: "In many printed mushafs, a small sukun marks noon sakinah, and a small meem marks iqlab. Idgham and ikhfa are often shown by the absence of a sukun or by a small sign above the letter. The symbols differ between mushaf styles, so learn to recognise them in the copy you read.",
      },
      {
        heading: "Common mistake",
        body: "The most common mistake is to make the ghunnah too long or too short. Ghunnah is held for about the time of two letters, not more. Another mistake is to apply idgham with ghunnah to lam and ra. Listen to a reciter and repeat slowly.",
      },
    ],
    examples: [
      { ref: "1:7", note: "Izhar: the noon sakinah in an'amta is followed by ayn." },
      { ref: "2:8", note: "Idgham with ghunnah: man yaqulu, the noon merges into ya." },
      { ref: "2:5", note: "Idgham without ghunnah: min rabbihim, the noon merges into ra." },
      { ref: "2:27", note: "Iqlab: min ba'di, the noon turns into a meem with ghunnah." },
      { ref: "2:4", note: "Ikhfa: unzila, the noon is hidden before zay." },
    ],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari"],
  },
  {
    id: "meem-sakinah",
    order: 4,
    title: "Meem Sakinah",
    arabicTitle: "أحكام الميم الساكنة",
    summary: "The three rules for a meem with no vowel: ikhfa shafawi, idgham shafawi and izhar shafawi.",
    minutes: 6,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "Three simple rules",
        body: "A meem sakinah is a meem with no vowel. Its rule depends on the letter that follows it.",
        bullets: [
          "Ikhfa shafawi: when ب follows, the meem is hidden with a light ghunnah, and the lips stay lightly closed.",
          "Idgham shafawi: when م follows, the first meem merges into the second with ghunnah.",
          "Izhar shafawi: when any other letter follows, the meem is pronounced clearly from the lips.",
        ],
      },
      {
        heading: "How it sounds",
        body: "Ikhfa shafawi is shorter than a full idgham. Do not press the lips hard or add a long nasal sound. In idgham shafawi, the two meems become one emphasised meem with ghunnah. In izhar, the closing of the lips should be clear without extra echo.",
      },
    ],
    examples: [
      { ref: "2:8", note: "Ikhfa shafawi: hum bi mu'minin, the meem is hidden before ba." },
      { ref: "2:25", note: "Idgham shafawi: lahum ma, the first meem merges into the second." },
      { ref: "1:7", note: "Izhar shafawi: alayhim ghayri, the meem is clear before ghayn." },
    ],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari"],
  },
  {
    id: "madd",
    order: 5,
    title: "Madd",
    arabicTitle: "أحكام المدود",
    summary: "How long vowels are held, and the main types of madd with their counts.",
    minutes: 9,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "What madd means",
        body: "Madd means to lengthen a vowel sound. The three madd letters are alif, waw sakinah after a damma, and ya sakinah after a kasra. The length is counted in harakat, the time it takes to say one short vowel.",
      },
      {
        heading: "The main types",
        body: "Different tajweed schools use slightly different counts. The counts below are the common Hafs explanation taught through Tuhfat al-Atfal.",
        bullets: [
          "Madd tabi'i: the natural madd, held for two counts. Example: the alif in Al-'alamin.",
          "Madd wajib muttasil: a madd letter followed by hamza in the same word, held for four or five counts.",
          "Madd jaiz munfasil: a madd letter at the end of one word followed by hamza at the start of the next, held for four or five counts.",
          "Madd 'arid lis-sukun: a natural madd before the last letter of a word, when you stop on that word. It may be held for two, four or six counts, but keep one length consistent in a sitting.",
          "Madd lin: waw or ya sakinah after fatha, when you stop on the word, held for two, four or six counts.",
        ],
      },
      {
        heading: "Keeping a steady measure",
        body: "Length is easier to hear than to count in your head. Listen to a reciter and copy the rhythm. Do not jump between lengths in the same recitation without a reason. Very long holds can distort the words, and very short holds can remove the madd altogether.",
      },
    ],
    examples: [
      { ref: "1:2", note: "Madd tabi'i in al-'alamin." },
      { ref: "110:1", note: "Madd wajib muttasil in ja'a." },
      { ref: "2:21", note: "Madd jaiz munfasil in ya ayyuha." },
      { ref: "1:7", note: "Madd 'arid lis-sukun when stopping on ad-dallin." },
      { ref: "106:1", note: "Madd lin when stopping on Quraysh." },
    ],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari"],
  },
  {
    id: "qalqalah",
    order: 6,
    title: "Qalqalah",
    arabicTitle: "القلقلة",
    summary: "The echo sound made when one of five letters is recited with no vowel.",
    minutes: 6,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "The five letters",
        body: "Qalqalah is a light echo or bounce in the sound when one of five letters is sakin, meaning it has no vowel. The letters are collected in the phrase قطب جد: qaf, ta, ba, jim and dal.",
      },
      {
        heading: "Two levels",
        body: "Qalqalah sughra is the lighter echo when the letter is sakin in the middle of a word, such as the qaf in yakhrujun. Qalqalah kubra is the stronger echo when you stop on a letter at the end of a word, especially when that letter has a shadda. The echo should be clean, without adding a vowel after it.",
      },
      {
        heading: "A common mistake",
        body: "Some reciters add a full fatha after the echoed letter, so aqrab sounds like aqraba. That changes the word. The echo is a release of the sound, not an extra syllable. Listen and imitate gently.",
      },
    ],
    examples: [
      { ref: "112:1", note: "Qalqalah sughra in qul." },
      { ref: "111:1", note: "Qalqalah kubra when stopping on watabb." },
    ],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari"],
  },
  {
    id: "waqf-ibtida",
    order: 7,
    title: "Waqf and Ibtida",
    arabicTitle: "الوقف والابتداء",
    summary: "Where to stop and where to start again so that the meaning of the verse stays whole.",
    minutes: 8,
    level: "Intermediate",
    reviewStatus: "pending",
    sections: [
      {
        heading: "What waqf and ibtida mean",
        body: "Waqf is stopping the recitation, usually to breathe or to end a verse. Ibtida is starting again. The best stop is one that leaves a complete meaning, and the best start is one that does not begin in the middle of a phrase that depends on what came before.",
      },
      {
        heading: "The main types of stop",
        body: "Scholars describe several types of waqf. The names help you judge how complete the meaning is at a sign.",
        bullets: [
          "Waqf tam: a complete stop, where the next phrase is a new subject. It is good to stop here.",
          "Waqf kafi: a sufficient stop, where the meaning is complete but still connected to what follows.",
          "Waqf hasan: a good stop, where the words make sense but continue grammatically with the next part.",
          "Waqf qabih: a bad stop that leaves the meaning hanging or changes it.",
        ],
      },
      {
        heading: "Signs in the mushaf",
        body: "The small signs above the text are a guide, not a command. The sign م is a necessary stop. لا means do not stop. ج shows that stopping is allowed. صلى means continuing is preferred. قلى means stopping is preferred. The sign ۙ or similar shows that stopping and continuing are both acceptable. Always check the meaning before deciding.",
      },
      {
        heading: "A practical habit",
        body: "When you stop, pause, take a breath and begin again from a sensible place. If you are unsure, read the whole sentence again in your mind before starting. The Quran app uses verse numbers as natural stopping points, which is a safe place to begin.",
      },
    ],
    examples: [
      { ref: "1:7", note: "The end of the surah is a complete stop." },
      { ref: "112:1", note: "Stop at the end of the verse, then begin the next verse as a new statement." },
    ],
    references: ["Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari", "Al-Itqan fi Ulum al-Quran by as-Suyuti", "Al-Tajweed al-Musawwar by Ayman Suwayd"],
  },
  {
    id: "practical-examples",
    order: 8,
    title: "Practical Quran examples",
    arabicTitle: "أمثلة تطبيقية",
    summary: "A guided listening practice using Surah al-Fatihah and Surah al-Ikhlas.",
    minutes: 10,
    level: "Foundation",
    reviewStatus: "pending",
    sections: [
      {
        heading: "How to use this lesson",
        body: "Press the audio button on each example. Listen once without reading. Then listen again and follow the Arabic or transliteration. Finally, repeat one verse at a time and record yourself if you can. Compare your recording with the reciter and ask a teacher to point out one thing to improve.",
      },
      {
        heading: "Surah al-Fatihah",
        body: "Al-Fatihah is recited in every unit of prayer, so it deserves careful practice. Listen for the clear letters, the ghunnah in the noon sakinah, and the madd when you stop on the final word. Work on one rule at a time instead of trying to fix everything in one sitting.",
      },
      {
        heading: "Surah al-Ikhlas",
        body: "Al-Ikhlas is short and rich in rules. Listen for the qalqalah in qul, the madd in the middle, and the clear stopping on the final letter. Once you can read it slowly and clearly, increase your speed a little while keeping every rule in place.",
      },
      {
        heading: "The place of tajweed",
        body: "Tajweed is a skill learned by listening and repeating with a qualified teacher. This app gives you examples and explanations to support that learning. It does not replace a teacher, and the lesson notes remain pending qualified review.",
      },
    ],
    examples: [
      { ref: "1:1", note: "Basmala: start slowly, with clear letters." },
      { ref: "1:2", note: "Al-hamdu lillahi rabbil-'alamin: natural madd in al-'alamin." },
      { ref: "1:7", note: "Ghunnah in an'amta? No, this is izhar. Listen for the madd at the end when you stop." },
      { ref: "112:1", note: "Qul huwa Allahu ahad: qalqalah in qul." },
      { ref: "112:2", note: "Allahu as-samad: clear consonants and a steady rhythm." },
      { ref: "112:3", note: "Lam yalid wa lam yulad: watch the clear lam and dal." },
      { ref: "112:4", note: "Wa lam yakun lahu kufuwan ahad: stop cleanly on ahad." },
    ],
    references: ["Tuhfat al-Atfal by Sulayman al-Jamzuri", "Al-Muqaddimah al-Jazariyyah by Ibn al-Jazari", "Al-Tajweed al-Musawwar by Ayman Suwayd"],
  },
];

export function getTajweedLesson(id: string): TajweedLesson | undefined {
  return TAJWEED_LESSONS.find((lesson) => lesson.id === id);
}
