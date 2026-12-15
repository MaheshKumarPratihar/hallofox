import type { Level } from "./course";

// Optional visual cues travel with the spoken line, including on replay and seek.
type Cue = "gate" | "ears" | "duck" | "coffee" | "tea" | "cake";
export type Story = {
  title: string;
  // Fina (the fox) and Bruno (the bear) alternate, starting with Fina.
  lines: [german: string, english: string, cue?: Cue][];
  question: string;
  options: [string, string, string];
  correct: number;
  explanation: string;
};

export const stories: Record<Level, Story> = {
  A1: {
    title: "Two drinks, one cake",
    lines: [
      [
        "Was möchtest du trinken, Bruno?",
        "What would you like to drink, Bruno?",
      ],
      ["Einen Kaffee, bitte. Und du?", "A coffee, please. And you?", "coffee"],
      ["Ich nehme einen Tee.", "I’ll have tea.", "tea"],
      [
        "Möchtest du auch ein Stück Kuchen?",
        "Would you like a slice of cake too?",
        "cake",
      ],
      ["Ja, aber das Stück ist sehr groß!", "Yes, but the slice is very big!"],
      ["Dann teilen wir es.", "Then let’s share it."],
    ],
    question: "What do the friends decide to share?",
    options: ["A cup of tea", "A slice of cake", "A coffee"],
    correct: 1,
    explanation:
      "The slice is too big for Fina, so Bruno suggests splitting it.",
  },
  A2: {
    title: "The yellow umbrella",
    lines: [
      [
        "Es regnet schon wieder. Wo ist mein Schirm?",
        "It’s raining again. Where’s my umbrella?",
      ],
      ["Ist das der blaue neben der Tür?", "Is it the blue one by the door?"],
      ["Nein, meiner ist gelb.", "No, mine is yellow."],
      [
        "Gestern hast du ihn doch im Café vergessen.",
        "You left it at the café yesterday, remember?",
      ],
      ["Stimmt! Ich frage mal an der Kasse.", "Right! I’ll ask at the till."],
      [
        "Warte, da hängt er ja an deinem Stuhl!",
        "Wait, there it is, hanging on your chair!",
      ],
    ],
    question: "Where does Bruno spot Fina’s umbrella?",
    options: ["On her chair", "By the door", "At the till"],
    correct: 0,
    explanation:
      "The one by the door is blue. Bruno spots the yellow one on Fina’s chair.",
  },
  B1: {
    title: "A notebook without a name",
    lines: [
      [
        "Als ich mich hinsetzte, lag hier ein Notizbuch.",
        "When I sat down, there was a notebook here.",
      ],
      ["Steht ein Name drin?", "Is there a name inside?"],
      [
        "Nein, aber auf der ersten Seite steht ein Rezept.",
        "No, but there’s a recipe on the first page.",
      ],
      [
        "Die Bäckerin von nebenan hat vorhin hier gesessen.",
        "The baker from next door was sitting here earlier.",
      ],
      [
        "Ich bringe es ihr, falls sie es vermisst.",
        "I’ll take it to her in case she’s missing it.",
      ],
      [
        "Frag sie zuerst, was auf der ersten Seite steht.",
        "Ask her first what’s on the first page.",
      ],
    ],
    question: "Why does Bruno suggest asking about the first page?",
    options: [
      "He wants a new recipe.",
      "He wants to find a name.",
      "He wants to check who owns the notebook.",
    ],
    correct: 2,
    explanation:
      "The recipe is a detail the owner would recognise. The friends have a clue but no name.",
  },
  B2: {
    title: "A quieter corner",
    lines: [
      [
        "Die Lesung gestern war gut besucht, oder?",
        "Yesterday’s reading drew a good crowd, didn’t it?",
      ],
      [
        "Schon, aber hinten hat man kaum etwas verstanden.",
        "It did, but at the back you could barely make out a word.",
      ],
      [
        "Vielleicht sollten wir den Eintritt erhöhen und ein Mikrofon mieten.",
        "Perhaps we should raise admission and rent a microphone.",
      ],
      [
        "Dann könnten sich manche den Abend nicht mehr leisten.",
        "Then some people might no longer be able to afford the evening.",
      ],
      [
        "Wie wäre es, wenn wir die Lesung in den Nebenraum verlegen?",
        "How about moving the reading to the side room?",
      ],
      [
        "Einverstanden. Dort hört man die Kaffeemaschine nicht.",
        "Agreed. You can’t hear the coffee machine in there.",
      ],
    ],
    question: "Why does the side room appeal to both friends?",
    options: [
      "It holds more people.",
      "It’s quieter without a price rise.",
      "It has a built-in microphone.",
    ],
    correct: 1,
    explanation:
      "The side room keeps the noise out while avoiding the extra cost of hiring equipment.",
  },
  C1: {
    title: "An ambiguous review",
    lines: [
      [
        "Die Kritik bescheinigt uns einen ausgesprochen mutigen Auftakt.",
        "The review credits us with a remarkably bold opening.",
      ],
      ["Das klingt doch vielversprechend.", "That sounds promising."],
      [
        "Lies weiter. Die zweite Hälfte habe vor allem durch ihre Kürze überzeugt.",
        "Read on. It says the second half impressed mainly by being short.",
      ],
      [
        "Dann war das mit dem Mut wohl auch anders gemeint.",
        "Then the remark about boldness probably meant something else too.",
      ],
      ["Ganz so weit würde ich nicht gehen.", "I wouldn’t go quite that far."],
      [
        "Stimmt. Immerhin lobt sie die erste Szene ausdrücklich.",
        "True. After all, she explicitly praises the first scene.",
      ],
    ],
    question: "Which interpretation does Fina resist?",
    options: [
      "The opening praise must also be ironic.",
      "The second half draws criticism.",
      "The reviewer liked the first scene.",
    ],
    correct: 0,
    explanation:
      "Fina questions Bruno’s leap from one backhanded compliment to the assumption that all the praise is ironic.",
  },
  C2: {
    title: "The art of saying less",
    lines: [
      [
        "Der neue Slogan des Cafés lautet „Zeit, die man schmeckt“.",
        "The café’s new slogan is “Time you can taste”.",
      ],
      [
        "Nach vierzig Minuten Wartezeit hat der Satz etwas unfreiwillig Treffendes.",
        "After a forty-minute wait, the line feels unintentionally apt.",
      ],
      [
        "Du willst doch nicht etwa eine Beschwerde schreiben?",
        "You’re not thinking of writing a complaint, are you?",
      ],
      [
        "Keineswegs. Ich werde die bemerkenswerte Geduld der Gäste würdigen.",
        "Certainly not. I’ll pay tribute to the customers’ remarkable patience.",
      ],
      [
        "Die Bedienung wird den Wink schon verstehen.",
        "The staff will get the hint.",
      ],
      [
        "Gesetzt den Fall, sie findet irgendwann Zeit zum Lesen.",
        "Assuming they ever find the time to read it.",
      ],
    ],
    question: "What would Bruno’s apparent compliment actually convey?",
    options: [
      "The staff deserve praise.",
      "The guests should be more patient.",
      "The service is painfully slow.",
    ],
    correct: 2,
    explanation:
      "By praising the customers’ patience, Bruno draws attention to how long the staff keep them waiting.",
  },
};
