import type { Level } from "./course";
import type { Story } from "./stories";

export const berlin: Record<Level, Story> = {
  A1: {
    title: "Hello, Berlin!",
    lines: [
      [
        "Hallo! Ich heiße Fina. Wie heißt du?",
        "Hello! My name is Fina. What’s your name?",
      ],
      [
        "Ich bin Bruno. Kommst du aus Berlin?",
        "I’m Bruno. Are you from Berlin?",
      ],
      [
        "Nein, ich komme aus Hamburg. Und du?",
        "No, I’m from Hamburg. And you?",
      ],
      ["Ich komme aus Berlin.", "I’m from Berlin."],
      [
        "Prima! Wo ist das Brandenburger Tor?",
        "Great! Where’s the Brandenburg Gate?",
      ],
      ["Direkt hinter dir!", "Right behind you!", "gate"],
    ],
    question: "Where is the Brandenburg Gate?",
    options: ["Behind Fina", "In front of Fina", "In Hamburg"],
    correct: 0,
    explanation:
      "Bruno says the gate is right behind her. She’s already there!",
  },
  A2: {
    title: "Time for ice cream?",
    lines: [
      ["Sind wir zu spät für die Führung?", "Are we too late for the tour?"],
      ["Nein, wir sind sogar zu früh.", "No, we’re actually early."],
      [
        "Wir treffen uns doch um halb drei, oder?",
        "We’re meeting at half past two, right?",
      ],
      ["Genau. Jetzt ist es erst zwei.", "Exactly. It’s only two now."],
      [
        "Dann haben wir noch Zeit für ein Eis!",
        "Then we’ve still got time for an ice cream!",
      ],
      [
        "In einer halben Stunde schaffe ich auch drei Kugeln!",
        "In half an hour I can manage three scoops!",
      ],
    ],
    question: "What time does the tour group meet?",
    options: ["At two", "At half past three", "At half past two"],
    correct: 2,
    explanation:
      "It’s two now and they have half an hour to spare. In German, half past two is expressed as halfway to three.",
  },
  B1: {
    title: "A familiar suitcase",
    lines: [
      [
        "Ich glaube, wir sind uns schon vor Jahren begegnet.",
        "I think we crossed paths years ago.",
      ],
      ["Wie kommst du denn darauf?", "What makes you think that?"],
      [
        "Gestern habe ich ein altes Foto von mir vor dem Tor gefunden.",
        "Yesterday I found an old photo of me in front of the gate.",
      ],
      ["Und ich bin auch drauf?", "And I’m in it too?"],
      [
        "Hinter mir steht ein Bär mit einem grünen Koffer.",
        "There’s a bear behind me with a green suitcase.",
      ],
      [
        "Mit gelben Punkten? Das war mein Lieblingskoffer!",
        "With yellow spots? That was my favourite suitcase!",
      ],
    ],
    question: "What makes Fina think they crossed paths before?",
    options: [
      "Bruno remembers taking her photo.",
      "She spotted a bear in an old photo.",
      "They bought matching suitcases.",
    ],
    correct: 1,
    explanation:
      "Fina spotted the bear in the background. Bruno recognises the description of the suitcase.",
  },
  B2: {
    title: "A place in the shade",
    lines: [
      [
        "Was hältst du von meinem Entwurf für den Platz?",
        "What do you think of my design for the square?",
      ],
      [
        "Der Radweg gefällt mir. Wo sind die Bänke geblieben?",
        "I like the cycle path. What happened to the benches?",
      ],
      [
        "Für beides reicht der Platz leider nicht.",
        "Unfortunately there isn’t enough room for both.",
      ],
      [
        "Und wenn wir den Radweg um die Bäume herumführen?",
        "What if we routed the cycle path around the trees?",
      ],
      [
        "Dann könnten die Bänke in die Mitte, direkt unter die Bäume.",
        "Then the benches could go in the middle, right under the trees.",
      ],
      [
        "Und man säße sogar im Schatten!",
        "And you’d even be sitting in the shade!",
      ],
    ],
    question: "What does Bruno’s proposal make possible?",
    options: [
      "Keeping both the path and the benches",
      "Replacing the trees with benches",
      "Widening the square",
    ],
    correct: 0,
    explanation:
      "By taking the path around the trees, they free up space for seating underneath.",
  },
  C1: {
    title: "The kite string",
    lines: [
      [
        "Bei uns heißt es, mein Opa habe hier als Kind Drachen steigen lassen.",
        "As the family story goes, my grandad flew kites here as a child.",
      ],
      ["Hat er dir das selbst erzählt?", "Did he tell you that himself?"],
      [
        "Das dachte ich zumindest, bis ich sein Tagebuch las.",
        "That’s what I thought, at least, until I read his diary.",
      ],
      ["Steht da etwa etwas anderes?", "Does it say something different?"],
      [
        "Er schreibt, er habe den anderen immer nur zugesehen.",
        "He writes that he only ever watched the others.",
      ],
      [
        "Dann hat ihm wohl im Laufe der Jahre jemand die Schnur in die Hand gedrückt.",
        "Then somewhere along the way, someone must have put the string in his hand.",
      ],
    ],
    question: "What does Bruno suggest happened over the years?",
    options: [
      "Her grandad took up kite flying as an adult.",
      "Someone rewrote the diary.",
      "A spectator became a participant in the retelling.",
    ],
    correct: 2,
    explanation:
      "Bruno imagines how a family story might have changed each time someone told it.",
  },
  C2: {
    title: "Off the beaten track",
    lines: [
      [
        "Die Tour hieß doch „Berlin abseits ausgetretener Pfade“.",
        "Wasn’t the tour called “Berlin off the beaten track”?",
      ],
      [
        "Und wo landen wir? Ausgerechnet am Brandenburger Tor.",
        "And where do we end up? At the Brandenburg Gate, of all places.",
      ],
      [
        "Immerhin sind wir durch drei menschenleere Hinterhöfe gestolpert.",
        "Well, we did stumble through three deserted courtyards.",
      ],
      [
        "Die hätte ich mir gern in Ruhe angesehen.",
        "I’d have liked to take my time looking around those.",
      ],
      [
        "Dann wäre uns allerdings der Höhepunkt der Tour entgangen.",
        "We’d have missed the highlight of the tour, though.",
      ],
      [
        "Wie gut, dass die paar tausend anderen den Geheimtipp für sich behalten haben.",
        "Good thing those few thousand other people kept this hidden gem to themselves.",
      ],
    ],
    question: "What is the target of Bruno’s final remark?",
    options: [
      "The guide’s refusal to share a secret",
      "The way a tourist hotspot is sold as a discovery",
      "The group’s slow pace through the courtyards",
    ],
    correct: 1,
    explanation:
      "Calling a crowded landmark a hidden gem quietly mocks the tour’s promise of an unusual route.",
  },
};

export const train: Record<Level, Story> = {
  A1: {
    title: "Two orange mountains",
    lines: [
      ["Bruno, siehst du den See?", "Bruno, can you see the lake?"],
      ["Nein, ich sehe nur zwei Berge.", "No, I can only see two mountains."],
      ["Zwei Berge? Wo denn?", "Two mountains? Where?"],
      [
        "Direkt vor mir. Sie sind orange.",
        "Right in front of me. They’re orange.",
      ],
      ["Das sind meine Ohren!", "Those are my ears!", "ears"],
      [
        "Ach so! Jetzt sehe ich auch den See.",
        "Oh, I see! Now I can see the lake too.",
        "duck",
      ],
    ],
    question: "What are Bruno’s two orange mountains?",
    options: ["Two seats", "Two bags", "Fina’s ears"],
    correct: 2,
    explanation: "Fina’s orange ears blocked Bruno’s view of the lake.",
  },
  A2: {
    title: "The last bus to the lake",
    lines: [
      ["Wo müssen wir aussteigen?", "Where do we need to get off?"],
      ["Am nächsten Bahnhof.", "At the next station."],
      [
        "Und wie kommen wir von da zum See?",
        "And how do we get to the lake from there?",
      ],
      ["Wir fahren zehn Minuten mit dem Bus.", "It’s a ten-minute bus ride."],
      [
        "Und wenn wir den letzten Bus verpassen?",
        "And if we miss the last bus?",
      ],
      [
        "Dann gehen wir zu Fuß. Das dauert nur zwanzig Minuten.",
        "Then we’ll walk. It only takes twenty minutes.",
      ],
    ],
    question: "How long is the walk from the station to the lake?",
    options: ["Ten minutes", "Twenty minutes", "Thirty minutes"],
    correct: 1,
    explanation: "The bus takes ten minutes. Walking takes twice as long.",
  },
  B1: {
    title: "A lucky delay",
    lines: [
      [
        "Meinst du, wir schaffen unseren Anschluss in München noch?",
        "Do you think we’ll still catch our connection in Munich?",
      ],
      [
        "Kaum. Wir haben schon zehn Minuten Verspätung.",
        "I doubt it. We’re already ten minutes late.",
      ],
      [
        "Wie viel Zeit hatten wir zum Umsteigen?",
        "How much time did we have to change trains?",
      ],
      [
        "Laut Fahrplan nur acht Minuten.",
        "Only eight minutes according to the timetable.",
      ],
      [
        "Schau mal, der andere Zug fährt heute eine Viertelstunde später ab!",
        "Look, the other train is leaving fifteen minutes late today!",
      ],
      [
        "Dass ich mich mal über eine Verspätung freuen würde!",
        "I never thought I’d be happy about a delay!",
      ],
    ],
    question: "Why is Bruno suddenly pleased?",
    options: [
      "Their next train is delayed too.",
      "Their train has made up the lost time.",
      "They can stay on the same train.",
    ],
    correct: 0,
    explanation:
      "The second train is leaving fifteen minutes late, giving them time to change after all.",
  },
  B2: {
    title: "The train splits here",
    lines: [
      [
        "Der Mann neben mir meint, wir müssten gleich aussteigen.",
        "The man next to me thinks we’ll have to get off in a moment.",
      ],
      [
        "Was hat er denn von der Durchsage verstanden?",
        "What did he make of the announcement?",
      ],
      [
        "Nur der vordere Zugteil fahre weiter zum See.",
        "Apparently only the front section of the train goes on to the lake.",
      ],
      [
        "Dann gehen wir doch einfach durch den Zug nach vorne.",
        "Then let’s just walk through the train to the front.",
      ],
      [
        "Zwischen den beiden Zugteilen gibt es aber keinen Durchgang.",
        "But there’s no passage between the two sections.",
      ],
      [
        "Also doch über den Bahnsteig!",
        "So we’ll have to go via the platform after all!",
      ],
    ],
    question: "Why do the friends need to step onto the platform?",
    options: [
      "To check the departure board",
      "To catch a bus to the lake",
      "To get to the front section of their train",
    ],
    correct: 2,
    explanation:
      "Only the front section continues to the lake. They can’t reach it from inside their section.",
  },
  C1: {
    title: "Counting passengers",
    lines: [
      [
        "Angeblich lohnt sich der Sonntagszug zum See nicht mehr.",
        "Apparently the Sunday train to the lake no longer pays for itself.",
      ],
      [
        "Wie kommt die Bahn denn darauf?",
        "How did the railway company reach that conclusion?",
      ],
      [
        "Sie hat auf dieser Strecke die Fahrgäste zählen lassen.",
        "It commissioned a passenger count on this route.",
      ],
      [
        "Lass mich raten. Mitten im Winter?",
        "Let me guess. In the middle of winter?",
      ],
      [
        "Schlimmer. An drei Dienstagen im November.",
        "Worse. On three Tuesdays in November.",
      ],
      [
        "Für den Berufsverkehr mag das aufschlussreich sein. Aber für den Sonntagsausflug?",
        "That may tell us something about commuter traffic. But about Sunday outings?",
      ],
    ],
    question: "Which aspect of the passenger count does Bruno question?",
    options: [
      "Whether the staff counted everyone",
      "Whether the sample represents Sunday travel",
      "Whether the route actually serves the lake",
    ],
    correct: 1,
    explanation:
      "Bruno concedes that weekday figures may be useful for commuters. Drawing conclusions about Sunday trips is a stretch.",
  },
  C2: {
    title: "A lake speaks for itself",
    lines: [
      ["Was schreibst du denn so eifrig?", "What are you scribbling away at?"],
      [
        "Ich feile an der Bildunterschrift für mein Foto vom Tegernsee.",
        "I’m polishing the caption for my photo of Lake Tegernsee.",
      ],
      [
        "Wozu der Aufwand? Der See spricht doch für sich.",
        "Why go to all that trouble? The lake speaks for itself.",
      ],
      [
        "Eben. Und das versuche ich auf zweihundert Wörter zu kürzen.",
        "Exactly. And I’m trying to cut that down to two hundred words.",
      ],
      ["Auf zweihundert?", "Down to two hundred?"],
      [
        "Ich will ja nichts Wesentliches von dem unterschlagen, was er zu sagen hat.",
        "I wouldn’t want to leave out anything important it has to say.",
      ],
    ],
    question: "How does Bruno turn Fina’s advice into a joke?",
    options: [
      "He treats the lake as a very talkative speaker.",
      "He offers to replace the photo with a speech.",
      "He suggests Fina should write the caption.",
    ],
    correct: 0,
    explanation:
      "Fina thinks the picture needs little explanation. Bruno takes her idiom literally and casts himself as the lake’s editor.",
  },
};
