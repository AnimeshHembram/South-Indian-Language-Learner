import type { LangCode, ScriptData } from '../engine/types'

/** Each script is taught in its own order with its own explanations. */
export const SCRIPTS: Record<LangCode, ScriptData> = {
  ta: {
    base: 'ம',
    vowels: 'அஆஇஈஉஊஎஏஐஒஓஔ',
    signs: 'ாிீுூெேைொோௌ',
    extra: '்ஃ',
    groups: [
      { title: 'Consonants 1', letters: 'கசடதபற', about: 'These six are the "hard" letters. Tamil has no separate letters for g, d and b: the same letter sounds soft in the middle of a word and hard at the start or when doubled.' },
      { title: 'Consonants 2', letters: 'ஙஞணநமன', about: 'These six are the nasals. ந, ண and ன are three different n letters: tongue on the teeth, tongue curled back, and tongue on the ridge. In everyday speech ந and ன sound the same.' },
      { title: 'Consonants 3', letters: 'யரலவழள', about: 'ல, ள and ழ are the famous trio. ல is a plain l, ள curls the tongue back, and ழ curls it back without touching anything, close to an American r.' },
      { title: 'Borrowed sounds', letters: 'ஜஷஸஹ', about: 'These letters, called Grantha, write sounds from Sanskrit and English.' },
    ],
    intro: [
      { title: 'How Tamil is written', body: 'Tamil has 12 vowels and 18 main consonants, the smallest set of the four languages in this app. Every consonant carries a built-in "a": ம is ma, not m.' },
      { title: 'The dot', body: 'A dot above a consonant, called the pulli, takes the "a" away: ம is ma, ம் is m. Tamil writes letters one after another and almost never stacks them.' },
    ],
    hints: {
      'க': 'k at the start or doubled, g between vowels', 'ச': 's at the start, ch when doubled', 'ட': 'ḍ between vowels, ṭ when doubled; tongue curled back',
      'த': 't at the start or doubled, d between vowels; tongue on the teeth', 'ப': 'p at the start or doubled, b between vowels', 'ற': 'a strong r; doubled ற்ற sounds like "tr"',
      'ந': 'n with the tongue on the teeth', 'ன': 'n with the tongue behind the teeth',
    },
  },
  te: {
    base: 'క',
    vowels: 'అఆఇఈఉఊఋఎఏఐఒఓఔ',
    signs: 'ాిీుూృెేైొోౌ',
    extra: '్ంః',
    groups: [
      { title: 'Consonants 1', letters: 'కగచజటడ', about: 'The tick on top of most letters is called the talakattu. It shows the built-in "a" and disappears when another vowel sign takes its place.' },
      { title: 'Consonants 2', letters: 'తదపబనమ', about: 'త and ద are said with the tongue on the teeth. ట and డ, from the last lesson, are said with the tongue curled back.' },
      { title: 'Consonants 3', letters: 'యరలవసహ', about: 'These six appear in almost every sentence.' },
      { title: 'Consonants 4', letters: 'ణళశషఱ', about: 'ణ and ళ curl the tongue back. ఱ is an old letter that you will rarely meet in modern text.' },
      { title: 'Breathy consonants', letters: 'ఖఘఛఝఠఢథధఫభ', about: 'These add a puff of air to a sound you know. They appear mostly in words from Sanskrit.' },
    ],
    intro: [
      { title: 'How Telugu is written', body: 'Every consonant carries a built-in "a": క is ka, not k. Other vowels are signs attached to the letter. The round shapes come from writing on palm leaves, which straight strokes could split.' },
      { title: 'Letters that stack', body: 'When two consonants meet with no vowel between them, the second is written below the first in a smaller form called a vattu. అమ్మ is a + m + ma, with the second m tucked below.' },
      { title: 'The circle', body: 'The full circle ం, the sunna, stands for a nasal sound. It is m at the end of a word and matches the next letter in the middle of one.' },
    ],
  },
  ml: {
    base: 'ക',
    vowels: 'അആഇഈഉഊഋഎഏഐഒഓഔ',
    signs: 'ാിീുൂൃെേൈൊോൗ',
    extra: '്ംഃൻർൽൾൺ',
    groups: [
      { title: 'Consonants 1', letters: 'കഗചജടഡ', about: 'ട and ഡ are said with the tongue curled back.' },
      { title: 'Consonants 2', letters: 'തദപബനമ', about: 'ന stands for two sounds: tongue on the teeth at the start of a word, and usually tongue on the ridge elsewhere.' },
      { title: 'Consonants 3', letters: 'യരലവസഹ', about: 'Watch ര, the light r. You will meet the strong റ next.' },
      { title: 'Consonants 4', letters: 'ണളഴറങഞ', about: 'ഴ is the sound in the word Kerala speakers use for rain, മഴ. Curl the tongue back without touching. Doubled റ്റ sounds like "tt" in English "better", held longer.' },
      { title: 'More sibilants', letters: 'ശഷ', about: 'ശ is made near the front, ഷ with the tongue curled back.' },
      { title: 'Bare consonants', letters: 'ൻർൽൾൺ', about: 'These five letters are called chillu. They have no vowel at all and mostly end a syllable: ഞാൻ, പാൽ.' },
      { title: 'Breathy consonants', letters: 'ഖഘഛഝഠഢഥധഫഭ', about: 'These add a puff of air to a sound you know. They appear mostly in words from Sanskrit.' },
    ],
    intro: [
      { title: 'How Malayalam is written', body: 'Every consonant carries a built-in "a": ക is ka, not k. Other vowels are signs attached to the letter. Some signs, such as െ, are written before the consonant but said after it.' },
      { title: 'The small curve ്', body: 'The mark ് takes the vowel away. At the end of a word it becomes a very short, relaxed "u", written ŭ in this course.' },
      { title: 'Letters that combine', body: 'Two consonants with no vowel between them often fuse into one shape: ക + ക is ക്ക, ന + ന is ന്ന. Malayalam has more of these than its neighbours, so learn them as you meet them in words.' },
    ],
  },
  kn: {
    base: 'ಕ',
    vowels: 'ಅಆಇಈಉಊಋಎಏಐಒಓಔ',
    signs: 'ಾಿೀುೂೃೆೇೈೊೋೌ',
    extra: '್ಂಃ',
    groups: [
      { title: 'Consonants 1', letters: 'ಕಗಚಜಟಡ', about: 'The line on top of most letters is the talekattu. It shows the built-in "a" and changes when another vowel sign takes its place.' },
      { title: 'Consonants 2', letters: 'ತದಪಬನಮ', about: 'ತ and ದ are said with the tongue on the teeth. ಟ and ಡ, from the last lesson, are said with the tongue curled back.' },
      { title: 'Consonants 3', letters: 'ಯರಲವಸಹ', about: 'Many Kannada words begin with ಹ where Tamil has a p: ಹಾಲು is milk, பால் in Tamil.' },
      { title: 'Consonants 4', letters: 'ಣಳಶಷ', about: 'ಣ and ಳ curl the tongue back. Keeping ಲ and ಳ apart matters: they make different words.' },
      { title: 'Breathy consonants', letters: 'ಖಘಛಝಠಢಥಧಫಭ', about: 'These add a puff of air to a sound you know. They appear mostly in words from Sanskrit.' },
    ],
    intro: [
      { title: 'How Kannada is written', body: 'Every consonant carries a built-in "a": ಕ is ka, not k. Other vowels are signs attached to the letter. If you can read Telugu, many letters will look familiar.' },
      { title: 'Letters that stack', body: 'When two consonants meet with no vowel between them, the second is written below the first in a smaller form called an ottu. ಅಮ್ಮ is a + m + ma, with the second m tucked below.' },
      { title: 'The circle', body: 'The circle ಂ stands for a nasal sound that matches the next letter: ಅಂಗಡಿ is aṅgaḍi.' },
    ],
  },
}

/** Sound hints by transliteration. Close English comparisons, not exact matches. */
export const HINTS: Record<string, string> = {
  a: 'u in "but"', 'ā': 'a in "father"', i: 'i in "sit"', 'ī': 'ee in "see"', u: 'u in "put"', 'ū': 'oo in "food"', 'ṛ': 'between "ri" and "ru"',
  e: 'e in "get"', 'ē': 'a in "gate", held steady', ai: 'i in "ice"', o: 'o in "go", but short', 'ō': 'o in "go", held steady', au: 'ow in "cow"',
  ka: 'k in "skin", no puff of air', ga: 'g in "go"', 'ṅa': 'ng in "sing"', cha: 'ch in "church"', ja: 'j in "jam"', 'ña': 'ny in "canyon"',
  'ṭa': 't with the tongue curled back', 'ḍa': 'd with the tongue curled back', 'ṇa': 'n with the tongue curled back',
  ta: 't with the tongue on the teeth', da: 'd with the tongue on the teeth', na: 'n', pa: 'p in "spin", no puff of air', ba: 'b in "bat"', ma: 'm in "map"',
  ya: 'y in "yes"', ra: 'a light, tapped r', 'ṟa': 'a strong, rolled r', la: 'l in "leaf"', 'ḷa': 'l with the tongue curled back', zha: 'tongue curled back, touching nothing',
  va: 'between v and w', sha: 'sh in "ship"', 'ṣa': 'sh with the tongue curled back', sa: 's in "sun"', ha: 'h in "hat"',
  kha: 'k with a puff of air', gha: 'g with a puff of air', chha: 'ch with a puff of air', jha: 'j with a puff of air', 'ṭha': 'curled-back t with a puff of air',
  'ḍha': 'curled-back d with a puff of air', tha: 't on the teeth with a puff of air', dha: 'd on the teeth with a puff of air', pha: 'p with a puff of air; often f', bha: 'b with a puff of air',
  n: 'n with no vowel', r: 'r with no vowel', l: 'l with no vowel', 'ḷ': 'curled-back l with no vowel', 'ṇ': 'curled-back n with no vowel',
}
