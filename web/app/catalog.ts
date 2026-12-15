import { beginnerNotes, course, type Level } from "./course";
export const words = [
  ["die Sonne", "the sun", "Die Sonne scheint.", "The sun is shining.", "☀️"],
  [
    "der Schlüssel",
    "the key",
    "Wo ist mein Schlüssel?",
    "Where is my key?",
    "🔑",
  ],
  ["das Glück", "happiness, luck", "Viel Glück!", "Good luck!", "🍀"],
  [
    "die Blume",
    "the flower",
    "Die Blume duftet.",
    "The flower smells lovely.",
    "🌷",
  ],
  ["der Mond", "the moon", "Der Mond ist hell.", "The moon is bright.", "🌙"],
  [
    "das Fahrrad",
    "the bicycle",
    "Ich fahre Fahrrad.",
    "I ride a bicycle.",
    "🚲",
  ],
  ["die Wolke", "the cloud", "Da ist eine Wolke.", "There’s a cloud.", "☁️"],
  ["der Apfel", "the apple", "Der Apfel ist rot.", "The apple is red.", "🍎"],
  ["die Reise", "the trip", "Gute Reise!", "Have a good trip!", "🧳"],
  ["das Buch", "the book", "Ich lese ein Buch.", "I’m reading a book.", "📖"],
];

type Entry = {
  de: string;
  en: string;
  tip: string;
  level: Level;
  topic: string;
};
export const entries: Record<string, Entry> = {};
for (const level of Object.keys(course) as Level[]) {
  course[level].forEach(([topic, , , note, ...phrases], lesson) => {
    phrases.forEach(([de, en], j) => {
      entries[level + "-" + lesson + "-" + j] = {
        de,
        en,
        level,
        topic,
        tip: level === "A1" ? beginnerNotes[lesson][j] : note,
      };
    });
  });
}
words.forEach(([de, en, ex, translation], i) => {
  entries["w" + i] = {
    de,
    en,
    level: "A1",
    topic: "Daily word",
    tip: ex + " — " + translation,
  };
});
export const lessonCount = Object.values(course).flat().length;
