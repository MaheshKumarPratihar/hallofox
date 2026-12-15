// Lesson and phrase positions are persisted in progress and bookmarks. Append new entries.
export const levels = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper intermediate",
  C1: "Advanced",
  C2: "Mastery",
};
export type Level = keyof typeof levels;
export type Lesson = [
  string,
  string,
  string,
  string,
  [string, string],
  [string, string],
  [string, string],
];
export const course: Record<Level, Lesson[]> = {
  A1: [
    [
      "Hello, Berlin!",
      "Greetings and introductions",
      "👋",
      "Ich heiße is the usual way to say “My name is.” The letter ß sounds like the s in “see.”",
      ["Guten Morgen!", "Good morning!"],
      ["Ich heiße Anna.", "My name is Anna."],
      ["Wie heißt du?", "What’s your name?"],
    ],
    [
      "At the café",
      "Ordering food and drinks",
      "☕",
      "Use ich möchte for a polite request. Kaffee is masculine, so ein becomes einen when you order one.",
      ["Einen Kaffee, bitte.", "A coffee, please."],
      ["Ich möchte ein Wasser.", "I’d like a water."],
      ["Die Rechnung, bitte.", "The bill, please."],
    ],
    [
      "Getting around",
      "Asking for directions",
      "🚆",
      "Wo asks where something is. Wohin asks where someone or something is going.",
      ["Wo ist der Bahnhof?", "Where is the station?"],
      ["Gehen Sie geradeaus.", "Go straight ahead."],
      ["Der Bus hält hier.", "The bus stops here."],
    ],
    [
      "My family",
      "Talking about relatives",
      "🏡",
      "Use mein with masculine or neuter nouns and meine with feminine or plural nouns in the subject position.",
      ["Das ist meine Schwester.", "This is my sister."],
      ["Mein Bruder wohnt hier.", "My brother lives here."],
      ["Meine Eltern kommen morgen.", "My parents are coming tomorrow."],
    ],
    [
      "Market day",
      "Numbers and prices",
      "🍎",
      "For amounts of produce, Kilo stays the same after a number. Zwei Kilo means two kilograms.",
      ["Was kostet das?", "How much is that?"],
      ["Zwei Kilo Äpfel, bitte.", "Two kilos of apples, please."],
      ["Das macht fünf Euro.", "That comes to five euros."],
    ],
    [
      "Making plans",
      "Days and times",
      "📅",
      "Use am with a day and um with a specific time. Am Samstag um drei means on Saturday at three.",
      ["Hast du heute Zeit?", "Are you free today?"],
      ["Wir kommen um drei.", "We’re coming at three."],
      ["Bis nächsten Montag!", "See you next Monday!"],
    ],
    [
      "Ticket to Hamburg",
      "Buying a train ticket",
      "🎫",
      "Use nach for a destination like Hamburg. Ask about the departure with wann.",
      ["Eine Fahrkarte nach Hamburg, bitte.", "A ticket to Hamburg, please."],
      ["Wann fährt der Zug?", "When does the train leave?"],
      ["Der Zug fährt um neun.", "The train leaves at nine."],
    ],
    [
      "Where are you from?",
      "Countries and languages",
      "🌍",
      "Woher asks where someone comes from. Start the answer with Ich komme aus.",
      ["Woher kommst du?", "Where are you from?"],
      ["Ich komme aus Indien.", "I’m from India."],
      ["Ich spreche ein bisschen Deutsch.", "I speak a little German."],
    ],
    [
      "My morning",
      "Daily routines and time",
      "⏰",
      "Aufstehen splits in a simple statement. The stem stays near the start and auf goes to the end.",
      ["Ich stehe um sieben auf.", "I get up at seven."],
      ["Dann frühstücke ich.", "Then I have breakfast."],
      ["Um acht gehe ich zur Arbeit.", "At eight I go to work."],
    ],
    [
      "Lunch together",
      "Likes and dislikes",
      "🍲",
      "Add gern to an activity you enjoy. Nicht gern means you don’t like doing it.",
      ["Was isst du gern?", "What do you like to eat?"],
      ["Ich esse gern Suppe.", "I like eating soup."],
      ["Fisch esse ich nicht gern.", "I don’t like eating fish."],
    ],
    [
      "Rain or shine",
      "Talking about the weather",
      "🌦️",
      "German uses es to describe the weather, just as English uses it.",
      ["Wie ist das Wetter?", "What’s the weather like?"],
      ["Heute ist es kalt.", "It’s cold today."],
      ["Es regnet ein bisschen.", "It’s raining a little."],
    ],
    [
      "One more time",
      "Asking for help in German",
      "🗣️",
      "Bitte softens a request. Use Sie when asking someone you don’t know for help.",
      ["Das verstehe ich nicht.", "I don’t understand that."],
      ["Können Sie das bitte wiederholen?", "Could you repeat that, please?"],
      ["Bitte sprechen Sie langsamer.", "Please speak more slowly."],
    ],
  ],
  A2: [
    [
      "An evening out",
      "Invitations and arrangements",
      "🎬",
      "In a question with a modal verb like wollen, the other verb goes to the end.",
      ["Wollen wir ins Kino gehen?", "Shall we go to the cinema?"],
      ["Wann fängt der Film an?", "When does the film start?"],
      ["Ich kaufe die Karten.", "I’ll buy the tickets."],
    ],
    [
      "A place to stay",
      "Checking into a hotel",
      "🛎️",
      "Use auf den Namen followed by a surname to say whose name a booking is under.",
      ["Ich habe ein Zimmer gebucht.", "I booked a room."],
      [
        "Die Buchung ist auf den Namen Roth.",
        "The booking is under the name Roth.",
      ],
      ["Ist das Frühstück inklusive?", "Is breakfast included?"],
    ],
    [
      "At the bakery",
      "Making polite requests",
      "🥨",
      "Ich hätte gern is a polite way to ask for something at a counter.",
      ["Ich hätte gern zwei Brezeln.", "I’d like two pretzels."],
      ["Sonst noch etwas?", "Anything else?"],
      ["Das wäre alles, danke.", "That’s all, thank you."],
    ],
    [
      "My weekend",
      "Talking about the past",
      "🚲",
      "Use sein with gefahren for a journey. Use haben with besucht when visiting someone.",
      ["Ich bin nach Bonn gefahren.", "I went to Bonn."],
      ["Dort habe ich Freunde besucht.", "I visited friends there."],
      ["Wir haben zusammen gekocht.", "We cooked together."],
    ],
    [
      "A new apartment",
      "Rooms and furniture",
      "🛋️",
      "When you describe where something is, neben and an take the dative.",
      ["Das Sofa steht am Fenster.", "The sofa is by the window."],
      ["Die Lampe steht neben dem Bett.", "The lamp is beside the bed."],
      ["Die Küche ist sehr hell.", "The kitchen is very bright."],
    ],
    [
      "On the phone",
      "Changing an appointment",
      "📞",
      "Passen can describe a convenient time. Mir passt means it suits me.",
      [
        "Ich muss den Termin verschieben.",
        "I need to reschedule the appointment.",
      ],
      ["Passt Ihnen der Freitag?", "Does Friday work for you?"],
      ["Mir passt der Montag besser.", "Monday works better for me."],
    ],
    [
      "A missing bag",
      "Describing lost property",
      "🎒",
      "Use einen blauen Rucksack after ich suche. Ihn refers back to the masculine word Rucksack.",
      ["Ich suche einen blauen Rucksack.", "I’m looking for a blue backpack."],
      ["Eine kleine Kamera ist darin.", "There’s a small camera inside."],
      ["Haben Sie ihn gesehen?", "Have you seen it?"],
    ],
    [
      "Trying on clothes",
      "Comparing sizes and prices",
      "👕",
      "To compare two things, use the comparative form and als. Teuer loses an e in teurer.",
      ["Diese Hose ist mir zu lang.", "These trousers are too long for me."],
      ["Die schwarze Hose ist kürzer.", "The black trousers are shorter."],
      [
        "Sie ist aber teurer als die blaue.",
        "But they’re more expensive than the blue ones.",
      ],
    ],
    [
      "How long?",
      "Talking about ongoing activities",
      "🗓️",
      "Use seit with the present tense for something that started earlier and is still true. Seit takes the dative.",
      ["Seit wann wohnst du hier?", "How long have you lived here?"],
      [
        "Ich wohne seit einem Jahr in Berlin.",
        "I’ve lived in Berlin for a year.",
      ],
      [
        "Seit März lerne ich Deutsch.",
        "I’ve been learning German since March.",
      ],
    ],
    [
      "Around the kitchen",
      "Putting things in place",
      "🍽️",
      "Compare where something is with where you put it. With in, use the dative for the location and the accusative for the destination.",
      ["Die Teller stehen im Schrank.", "The plates are in the cupboard."],
      [
        "Stell die Tassen bitte in den Schrank.",
        "Please put the cups in the cupboard.",
      ],
      [
        "Ich lege die Löffel in die Schublade.",
        "I’ll put the spoons in the drawer.",
      ],
    ],
    [
      "A day at the lake",
      "Planning what to bring",
      "🏖️",
      "Mitbringen splits into two parts in a simple question. After a modal verb such as müssen, the infinitive stays together at the end.",
      ["Bringst du ein Handtuch mit?", "Are you bringing a towel?"],
      ["Was muss ich noch mitbringen?", "What else do I need to bring?"],
      [
        "Du brauchst auch eine Flasche Wasser.",
        "You also need a bottle of water.",
      ],
    ],
    [
      "A missed invitation",
      "Apologising and giving a reason",
      "💐",
      "After dass or weil, the conjugated verb comes at the end. Use dass for what you regret and weil for the reason.",
      [
        "Es tut mir leid, dass ich nicht kommen kann.",
        "I’m sorry I can’t come.",
      ],
      [
        "Ich bleibe zu Hause, weil ich krank bin.",
        "I’m staying home because I’m ill.",
      ],
      [
        "Feiern wir nächste Woche zusammen?",
        "Shall we celebrate together next week?",
      ],
    ],
  ],
  B1: [
    [
      "A change of plans",
      "Explaining travel delays",
      "🚆",
      "After weil, put the conjugated verb at the end of the clause.",
      ["Mein Zug hatte Verspätung.", "My train was delayed."],
      [
        "Ich komme später, weil der Bus ausfällt.",
        "I’ll be late because the bus is cancelled.",
      ],
      ["Kannst du auf mich warten?", "Can you wait for me?"],
    ],
    [
      "Finding a flat",
      "Asking about a rental",
      "🔑",
      "Use ob to introduce an indirect yes-or-no question. The conjugated verb goes last.",
      [
        "Ich interessiere mich für die Wohnung.",
        "I’m interested in the apartment.",
      ],
      [
        "Ich würde gern wissen, ob sie frei ist.",
        "I’d like to know whether it’s available.",
      ],
      ["Wann könnte ich sie besichtigen?", "When could I view it?"],
    ],
    [
      "Back to the shop",
      "Describing a problem",
      "🛍️",
      "In a relative clause, die can refer back to a feminine noun such as Jacke.",
      [
        "Die Jacke, die ich gekauft habe, ist kaputt.",
        "The jacket I bought is damaged.",
      ],
      [
        "Der Reißverschluss funktioniert nicht mehr.",
        "The zipper no longer works.",
      ],
      ["Könnte ich sie umtauschen?", "Could I exchange it?"],
    ],
    [
      "My first job",
      "Sharing past experiences",
      "💼",
      "Use als for a single period in the past and wenn for something that happened repeatedly.",
      ["Als ich anfing, war ich nervös.", "When I started, I was nervous."],
      ["Mein Team hat mir sehr geholfen.", "My team helped me a lot."],
      ["Mit der Zeit wurde es leichter.", "It got easier over time."],
    ],
    [
      "A healthier routine",
      "Giving friendly advice",
      "🍃",
      "Du könntest makes a suggestion sound gentle. An deiner Stelle means in your position.",
      [
        "Du könntest öfter spazieren gehen.",
        "You could go for walks more often.",
      ],
      [
        "An deiner Stelle würde ich früher schlafen gehen.",
        "If I were you, I’d go to bed earlier.",
      ],
      ["Das klingt nach einer guten Idee.", "That sounds like a good idea."],
    ],
    [
      "City or country?",
      "Expressing preferences",
      "🌳",
      "Obwohl introduces a contrast. Put the conjugated verb at the end of that clause.",
      ["Ich wohne lieber auf dem Land.", "I prefer living in the countryside."],
      [
        "Obwohl es ruhig ist, fehlt mir die Stadt.",
        "Although it’s quiet, I miss the city.",
      ],
      ["Hier kenne ich alle Nachbarn.", "I know all my neighbours here."],
    ],
    [
      "At the language school",
      "Explaining a purpose",
      "📝",
      "When the same person performs both actions, use um … zu to give the purpose. Use damit when the second action has a different subject.",
      [
        "Ich besuche einen Kurs, um besser zu schreiben.",
        "I’m taking a course to improve my writing.",
      ],
      [
        "Die Lehrerin spricht langsam, damit wir alles verstehen.",
        "The teacher speaks slowly so that we understand everything.",
      ],
      [
        "Ich übe täglich, um die Prüfung zu bestehen.",
        "I practise every day to pass the exam.",
      ],
    ],
    [
      "A parcel for me",
      "Asking neighbours for a favour",
      "📦",
      "In jemandem etwas geben, the person receiving something is in the dative and the thing given is in the accusative.",
      [
        "Könnten Sie ein Paket für mich annehmen?",
        "Could you take in a parcel for me?",
      ],
      [
        "Der Bote gibt Ihnen das Paket.",
        "The courier will give you the parcel.",
      ],
      [
        "Ich hole es nach der Arbeit bei Ihnen ab.",
        "I’ll collect it from your place after work.",
      ],
    ],
    [
      "Picnic plans",
      "Making a backup plan",
      "🧺",
      "Falls means “in case” or “if”. When you start a sentence with a falls clause, put the main verb immediately after the comma.",
      [
        "Falls es regnet, essen wir drinnen.",
        "If it rains, we’ll eat indoors.",
      ],
      [
        "Sonst treffen wir uns wie geplant im Park.",
        "Otherwise we’ll meet in the park as planned.",
      ],
      [
        "Sag mir Bescheid, falls du später kommst.",
        "Let me know if you’re coming later.",
      ],
    ],
    [
      "A journey by bike",
      "Telling events in order",
      "🗺️",
      "To describe the earlier of two past events, use hatte or war with a past participle. Nachdem can introduce that earlier event.",
      [
        "Nachdem wir gepackt hatten, fuhren wir los.",
        "After we’d packed, we set off.",
      ],
      [
        "Unterwegs merkten wir, dass wir die Karte vergessen hatten.",
        "On the way we realised we’d forgotten the map.",
      ],
      [
        "Zum Glück kannte meine Freundin den Weg.",
        "Luckily my friend knew the way.",
      ],
    ],
    [
      "House rules",
      "Explaining what is allowed",
      "🏠",
      "Nicht dürfen means something is forbidden. Nicht müssen means you have a choice.",
      [
        "Im Treppenhaus darf man keine Fahrräder abstellen.",
        "You’re not allowed to leave bicycles in the stairwell.",
      ],
      [
        "Du musst dein Rad nicht nach oben tragen.",
        "You don’t have to carry your bike upstairs.",
      ],
      [
        "Du kannst es im Hof abschließen.",
        "You can lock it up in the courtyard.",
      ],
    ],
    [
      "A book club",
      "Recommending a story",
      "📕",
      "Es geht um introduces the topic. Use einen Roman, den … when the masculine noun is the object of the relative clause.",
      [
        "Ich habe einen Roman gelesen, den ich dir empfehlen kann.",
        "I’ve read a novel I can recommend to you.",
      ],
      [
        "Es geht um zwei Brüder, die sich lange nicht gesehen haben.",
        "It’s about two brothers who haven’t seen each other for a long time.",
      ],
      [
        "Besonders gut hat mir das Ende gefallen.",
        "I especially liked the ending.",
      ],
    ],
  ],
  B2: [
    [
      "Working from home",
      "Weighing pros and cons",
      "💻",
      "Pair einerseits with andererseits to present two sides of an argument. Each takes the first position before the verb.",
      [
        "Einerseits spare ich viel Zeit.",
        "On the one hand, I save a lot of time.",
      ],
      [
        "Andererseits fehlt mir der direkte Austausch.",
        "On the other hand, I miss face-to-face interaction.",
      ],
      ["Ein Mittelweg wäre ideal.", "A compromise would be ideal."],
    ],
    [
      "At the meeting",
      "Disagreeing politely",
      "💬",
      "Zwar signals a concession before a qualification, often introduced with aber.",
      [
        "Ich verstehe zwar Ihren Einwand, sehe das aber anders.",
        "I understand your objection, but I see it differently.",
      ],
      ["Die Zahlen sprechen dagegen.", "The figures suggest otherwise."],
      ["Könnten wir das noch einmal prüfen?", "Could we check that again?"],
    ],
    [
      "A greener city",
      "Describing proposed changes",
      "🚲",
      "Use werden plus a past participle to focus on what happens, leaving the actor unspecified.",
      ["Neue Radwege werden gebaut.", "New cycle paths are being built."],
      ["Der Verkehr soll reduziert werden.", "Traffic is to be reduced."],
      [
        "Davon profitieren vor allem Familien.",
        "Families in particular benefit from this.",
      ],
    ],
    [
      "In the news",
      "Reporting what others say",
      "📰",
      "In reported speech, sei and habe can indicate that the information comes from another source.",
      [
        "Die Sprecherin erklärte, die Lage sei stabil.",
        "The spokesperson stated that the situation was stable.",
      ],
      ["Man habe bereits reagiert.", "They had already responded, she said."],
      ["Weitere Details blieben unklar.", "Further details remained unclear."],
    ],
    [
      "Missing the deadline",
      "Imagining a different outcome",
      "⏳",
      "For unreal past events, use hätte or wäre and a past participle.",
      [
        "Hätten wir früher angefangen, wären wir fertig.",
        "Had we started earlier, we’d be finished.",
      ],
      ["Das hätten wir vermeiden können.", "We could have avoided that."],
      ["Künftig planen wir mehr Zeit ein.", "We’ll allow more time in future."],
    ],
    [
      "A formal complaint",
      "Requesting a resolution",
      "✉️",
      "In formal letters, sich auf etwas beziehen introduces the matter you are writing about.",
      [
        "Ich beziehe mich auf Ihre letzte Nachricht.",
        "I’m referring to your last message.",
      ],
      [
        "Leider wurde der Fehler erneut übersehen.",
        "Unfortunately, the error was overlooked again.",
      ],
      [
        "Ich bitte um eine zeitnahe Rückmeldung.",
        "I would appreciate a prompt response.",
      ],
    ],
    [
      "A shared flat",
      "Finding a fair compromise",
      "🪴",
      "Je … desto links two changes. Put the conjugated verb last in the je clause and directly after the comparison in the desto clause.",
      [
        "Je länger wir warten, desto teurer wird es.",
        "The longer we wait, the more expensive it gets.",
      ],
      [
        "Wir könnten die Miete nach Zimmergröße aufteilen.",
        "We could divide the rent according to room size.",
      ],
      ["Damit könnte ich mich anfreunden.", "I could warm to that idea."],
    ],
    [
      "A career move",
      "Describing transferable skills",
      "🧑‍💼",
      "Verfügen über means to have something at your disposal. In an interview, follow a claim about a skill with a concrete example.",
      [
        "Ich verfüge über Erfahrung im Kundenservice.",
        "I have experience in customer service.",
      ],
      [
        "Zu meinen Aufgaben gehörte es, neue Kollegen einzuarbeiten.",
        "My duties included training new colleagues.",
      ],
      [
        "Dabei habe ich gelernt, Abläufe verständlich zu erklären.",
        "In the process I learnt to explain procedures clearly.",
      ],
    ],
    [
      "A film review",
      "Balancing praise and criticism",
      "🎞️",
      "Während can contrast two observations. Anders als introduces a difference without starting a full clause.",
      [
        "Während die Bilder überzeugen, wirken die Dialoge steif.",
        "While the visuals are impressive, the dialogue feels stiff.",
      ],
      [
        "Anders als im Buch bleibt das Ende offen.",
        "Unlike in the book, the ending is left open.",
      ],
      [
        "Trotz kleiner Schwächen lohnt sich der Film.",
        "Despite a few flaws, the film is worth seeing.",
      ],
    ],
    [
      "Looking at a chart",
      "Describing trends precisely",
      "📊",
      "Use auf for the resulting value and um for the size of the change. A rise from 30% to 35% is five percentage points.",
      [
        "Der Anteil stieg von dreißig auf fünfunddreißig Prozent.",
        "The share rose from thirty to thirty-five per cent.",
      ],
      [
        "Das entspricht einem Anstieg um fünf Prozentpunkte.",
        "That represents an increase of five percentage points.",
      ],
      [
        "Anschließend blieb der Wert nahezu unverändert.",
        "The figure then remained almost unchanged.",
      ],
    ],
    [
      "An event proposal",
      "Stating requirements",
      "🎤",
      "Use vorausgesetzt, dass to set a condition. Es sei denn introduces an exception and can be followed by main-clause word order.",
      [
        "Wir buchen den Saal, vorausgesetzt, dass genug Plätze frei sind.",
        "We’ll book the hall provided enough seats are available.",
      ],
      [
        "Der Eintritt ist frei, es sei denn, man reserviert einen Sitzplatz.",
        "Admission is free unless you reserve a seat.",
      ],
      [
        "Die Kosten hängen davon ab, wie viele Gäste kommen.",
        "The cost depends on how many guests attend.",
      ],
    ],
    [
      "Back to the point",
      "Summarising and clarifying",
      "🧭",
      "Use wenn ich Sie richtig verstehe to check a point before moving on. Sich einigen auf takes the accusative.",
      [
        "Wenn ich Sie richtig verstehe, geht es vor allem um die Kosten.",
        "If I understand you correctly, the main issue is cost.",
      ],
      [
        "Wir haben uns bereits auf einen Termin geeinigt.",
        "We’ve already agreed on a date.",
      ],
      [
        "Offen bleibt die Frage, wer die Verantwortung übernimmt.",
        "The question of who will take responsibility remains open.",
      ],
    ],
  ],
  C1: [
    [
      "Reading between the lines",
      "Recognising implied criticism",
      "📖",
      "Durchaus grants a point. Allerdings can then shift the emphasis to a reservation.",
      [
        "Der Ansatz ist durchaus vielversprechend.",
        "The approach is certainly promising.",
      ],
      [
        "Allerdings bleibt die Umsetzung vage.",
        "The implementation remains vague, however.",
      ],
      ["Das lässt Raum für Zweifel.", "That leaves room for doubt."],
    ],
    [
      "A research finding",
      "Qualifying claims",
      "🔬",
      "Auf etwas hindeuten suggests a possible link. Daraus refers back to a finding already mentioned.",
      [
        "Die Ergebnisse deuten auf einen Zusammenhang hin.",
        "The results suggest a link.",
      ],
      [
        "Daraus lässt sich keine Ursache ableiten.",
        "No cause can be inferred from that.",
      ],
      [
        "Weitere Untersuchungen stehen noch aus.",
        "Further studies are still pending.",
      ],
    ],
    [
      "Building consensus",
      "Negotiating conditions",
      "🤝",
      "Sofern introduces a condition, often in professional or formal contexts.",
      [
        "Sofern die Finanzierung steht, stimmen wir zu.",
        "Provided the funding is secured, we agree.",
      ],
      [
        "Das setzt gegenseitiges Vertrauen voraus.",
        "That presupposes mutual trust.",
      ],
      [
        "Wir kommen Ihnen in diesem Punkt entgegen.",
        "We’ll meet you halfway on this point.",
      ],
    ],
    [
      "Academic writing",
      "Condensing information",
      "📚",
      "Turning a verb into a noun lets you compress an entire clause. Prüfen becomes Prüfung.",
      [
        "Nach eingehender Prüfung ergibt sich folgendes Bild.",
        "A detailed review reveals the following picture.",
      ],
      [
        "Die Auswertung bestätigt unsere Vermutung.",
        "The analysis confirms our suspicion.",
      ],
      [
        "Eine Neubewertung erscheint angebracht.",
        "A reassessment seems appropriate.",
      ],
    ],
    [
      "Public policy",
      "Challenging assumptions",
      "🏛️",
      "Infrage stellen means to challenge something. Dahingestellt sein deliberately leaves a question open.",
      [
        "Diese Annahme möchte ich infrage stellen.",
        "I’d like to challenge this assumption.",
      ],
      [
        "Ob das ausreicht, sei dahingestellt.",
        "Whether that suffices is an open question.",
      ],
      [
        "Die Folgen sind kaum abzusehen.",
        "The consequences are almost impossible to predict.",
      ],
    ],
    [
      "Changing register",
      "Choosing a professional tone",
      "🖋️",
      "Bedürfen takes a genitive object and gives a sentence a formal tone.",
      ["Das müssen wir noch klären.", "We still need to sort that out."],
      [
        "Die Angelegenheit bedarf weiterer Klärung.",
        "The matter requires further clarification.",
      ],
      [
        "Wir werden Sie umgehend benachrichtigen.",
        "We’ll notify you without delay.",
      ],
    ],
    [
      "A funding decision",
      "Limiting the scope of a promise",
      "📑",
      "Vorbehaltlich takes the genitive and marks a condition still to be met. Bis auf Weiteres signals that a decision could change.",
      [
        "Die Mittel werden vorbehaltlich der Zustimmung des Vorstands freigegeben.",
        "The funds will be released subject to board approval.",
      ],
      [
        "Die bisherige Regelung gilt bis auf Weiteres.",
        "The existing arrangement remains in force until further notice.",
      ],
      [
        "Eine dauerhafte Zusage lässt sich daraus nicht ableiten.",
        "This cannot be taken as a permanent commitment.",
      ],
    ],
    [
      "Conflict at work",
      "Addressing an issue tactfully",
      "🕊️",
      "Mir ist aufgefallen frames the concern as your own observation. Mir wäre daran gelegen signals a preference in a formal, restrained tone.",
      [
        "Mir ist aufgefallen, dass Absprachen mehrfach geändert wurden.",
        "I’ve noticed that arrangements have been changed several times.",
      ],
      [
        "Mir wäre daran gelegen, die Gründe dafür zu verstehen.",
        "I’d be keen to understand the reasons for that.",
      ],
      [
        "Wie ließe sich das künftig vermeiden?",
        "How might we avoid this in future?",
      ],
    ],
    [
      "An eyewitness account",
      "Separating memory from hearsay",
      "👁️",
      "Soweit ich mich erinnere qualifies a personal memory. Sollen plus a perfect infinitive reports a claim about a past event.",
      [
        "Soweit ich mich erinnere, war der Platz menschenleer.",
        "As far as I recall, the square was deserted.",
      ],
      [
        "Kurz zuvor soll dort ein Fest stattgefunden haben.",
        "A festival is said to have taken place there shortly beforehand.",
      ],
      [
        "Aus eigener Anschauung kann ich das nicht bestätigen.",
        "I can’t confirm that from first-hand experience.",
      ],
    ],
    [
      "A public debate",
      "Making a distinction",
      "🎙️",
      "Distinguish two concepts with zwischen … und in the dative. Nicht zwangsläufig questions whether one necessarily leads to the other.",
      [
        "Wir müssen zwischen Zugang und tatsächlicher Nutzung unterscheiden.",
        "We must distinguish between access and actual use.",
      ],
      [
        "Ein breiteres Angebot führt nicht zwangsläufig zu mehr Beteiligung.",
        "A wider range of options doesn’t necessarily increase participation.",
      ],
      [
        "Entscheidend ist, wen das Angebot erreicht.",
        "What matters is who the offer reaches.",
      ],
    ],
    [
      "Editing a report",
      "Unpacking dense noun phrases",
      "📋",
      "An expanded participle can replace a relative clause. Die im Mai erhobenen Daten means die Daten, die im Mai erhoben wurden.",
      [
        "Die im Mai erhobenen Daten sind unvollständig.",
        "The data collected in May are incomplete.",
      ],
      [
        "Die noch zu klärenden Fragen betreffen die Auswahl der Befragten.",
        "The questions still to be resolved concern how the respondents were selected.",
      ],
      [
        "Der daraus entstandene Bericht wird derzeit überarbeitet.",
        "The resulting report is currently being revised.",
      ],
    ],
    [
      "Closing an argument",
      "Drawing a measured conclusion",
      "🎓",
      "Insofern … als specifies the respect in which a statement holds. Use daher to move from the evidence to a recommendation.",
      [
        "Der Versuch war insofern erfolgreich, als er neue Fragen aufwarf.",
        "The experiment was successful in that it raised new questions.",
      ],
      [
        "Seine Aussagekraft bleibt jedoch begrenzt.",
        "Its explanatory power remains limited, however.",
      ],
      [
        "Daher empfiehlt es sich, die Untersuchung auszuweiten.",
        "It would therefore be advisable to broaden the study.",
      ],
    ],
  ],
  C2: [
    [
      "Fine shades of meaning",
      "Understatement and emphasis",
      "🎭",
      "Nicht gerade can soften criticism on the surface while making the implied judgement sharper. Tone and context matter.",
      ["Das war nicht gerade hilfreich.", "That was hardly helpful."],
      ["Das ist gelinde gesagt gewagt.", "That’s bold, to put it mildly."],
      [
        "Von Begeisterung konnte keine Rede sein.",
        "There was no question of any enthusiasm.",
      ],
    ],
    [
      "The art of diplomacy",
      "Conveying reservations",
      "🤝",
      "Bei allem Respekt anticipates disagreement. It can sound quite pointed despite its polite wording.",
      [
        "Bei allem Respekt, das greift zu kurz.",
        "With all due respect, that misses part of the picture.",
      ],
      [
        "Ich vermag dem nur bedingt zuzustimmen.",
        "I can agree with that only to a limited extent.",
      ],
      [
        "Das letzte Wort ist noch nicht gesprochen.",
        "The matter is far from settled.",
      ],
    ],
    [
      "Drawing connections",
      "Synthesising competing accounts",
      "🧩",
      "Wenngleich acknowledges an apparent contradiction. Use it to concede a point before drawing a conclusion.",
      [
        "Die Berichte widersprechen sich nur scheinbar.",
        "The accounts only appear to contradict each other.",
      ],
      ["Im Kern stimmen beide überein.", "At heart, both agree."],
      [
        "Wenngleich Details abweichen, bleibt das Gesamtbild stimmig.",
        "Although details differ, the overall picture remains coherent.",
      ],
    ],
    [
      "Literary voices",
      "Interpreting narrative distance",
      "🪶",
      "Sich einer Sache enthalten takes the genitive. It suggests deliberate restraint.",
      [
        "Der Erzähler enthält sich jeglichen Urteils.",
        "The narrator refrains from any judgement.",
      ],
      [
        "Die Ironie erschließt sich erst rückblickend.",
        "The irony becomes apparent only in retrospect.",
      ],
      [
        "Die vermeintliche Idylle erweist sich als trügerisch.",
        "The supposed idyll proves deceptive.",
      ],
    ],
    [
      "Idioms in context",
      "Figurative German",
      "💡",
      "Den Finger in die Wunde legen means to draw attention to a sore point. The expression can imply necessary but uncomfortable criticism.",
      [
        "Sie legt den Finger in die Wunde.",
        "She puts her finger on the sore spot.",
      ],
      [
        "Damit trifft sie den Nagel auf den Kopf.",
        "She hits the nail on the head.",
      ],
      [
        "Er redet sich um Kopf und Kragen.",
        "He talks himself into serious trouble.",
      ],
    ],
    [
      "Rhetorical precision",
      "Exposing a faulty conclusion",
      "⚖️",
      "A clause beginning with mag can concede a premise while rejecting the conclusion drawn from it.",
      [
        "Mag die These auch einleuchten, bewiesen ist sie keineswegs.",
        "Plausible as the thesis may be, it is by no means proven.",
      ],
      [
        "Hier werden Ursache und Wirkung verwechselt.",
        "Cause and effect are being confused here.",
      ],
      [
        "Der Schluss hält einer näheren Prüfung kaum stand.",
        "The conclusion scarcely stands up to closer scrutiny.",
      ],
    ],
    [
      "A pointed aside",
      "Detecting dry humour",
      "🎟️",
      "Ausgerechnet singles out a surprising choice. Das muss man erst einmal schaffen can sound admiring or mocking, depending on context.",
      [
        "Ausgerechnet der Vortrag über Pünktlichkeit begann mit Verspätung.",
        "The talk on punctuality, of all things, started late.",
      ],
      ["Das muss man erst einmal schaffen.", "That takes some doing."],
      [
        "An unfreiwilliger Komik war der Abend kaum zu überbieten.",
        "For unintentional comedy, the evening was hard to beat.",
      ],
    ],
    [
      "Choosing the right verb",
      "Distinguishing intent from oversight",
      "🔎",
      "Übersehen can suggest an oversight. Verschweigen suggests deliberate silence, while in Kauf nehmen implies consciously accepting a downside.",
      [
        "Sie hat den Widerspruch offenbar übersehen.",
        "She appears to have overlooked the contradiction.",
      ],
      [
        "Dem Ausschuss hat sie die Einwände bewusst verschwiegen.",
        "She deliberately withheld the objections from the committee.",
      ],
      [
        "Eine Verzögerung nahm sie dabei billigend in Kauf.",
        "In doing so, she was prepared to accept a delay.",
      ],
    ],
    [
      "Conceding a point",
      "Shifting the burden of proof",
      "🪶",
      "Zugestanden and gesetzt den Fall let you grant a premise for argument’s sake. The following question can then test what the premise actually implies.",
      [
        "Zugestanden, der Vorschlag hat seinen Reiz.",
        "Granted, the proposal has its appeal.",
      ],
      [
        "Gesetzt den Fall, er ließe sich umsetzen, wem wäre damit gedient?",
        "Supposing it could be implemented, whom would it benefit?",
      ],
      [
        "Noch steht der Nachweis aus, dass sich der Aufwand lohnt.",
        "It has yet to be demonstrated that the effort is worthwhile.",
      ],
    ],
    [
      "A matter of style",
      "Recasting the same judgement",
      "🖋️",
      "Um den heißen Brei herumreden sounds conversational. Sich einer Frage entziehen is more formal. Eine Antwort schuldig bleiben often conveys disappointment.",
      [
        "Er redete die ganze Zeit um den heißen Brei herum.",
        "He beat about the bush the whole time.",
      ],
      [
        "Der entscheidenden Frage entzog er sich geschickt.",
        "He deftly sidestepped the crucial question.",
      ],
      [
        "Eine überzeugende Antwort blieb er uns schuldig.",
        "He failed to give us a convincing answer.",
      ],
    ],
    [
      "A narrator’s memory",
      "Reading shifts in perspective",
      "🪞",
      "Als hätte introduces a comparison the narrator cannot confirm. The future perfect form wird gewesen sein can express a guess about the past.",
      [
        "Mir war, als hätte ich diese Stimme schon einmal gehört.",
        "I had the feeling I’d heard that voice before.",
      ],
      ["Es wird wohl der Wind gewesen sein.", "It was probably just the wind."],
      [
        "Im Nachhinein vermag ich Erinnerung und Einbildung kaum zu trennen.",
        "Looking back, I can barely separate memory from imagination.",
      ],
    ],
    [
      "The final word",
      "Reconciling conflicting interpretations",
      "🧵",
      "Sich ausschließen describes mutually exclusive claims. Je nachdem, welchen … draws attention to the yardstick behind a judgement.",
      [
        "So gegensätzlich die Deutungen erscheinen mögen, sie schließen einander keineswegs aus.",
        "However contradictory the interpretations may seem, they are by no means mutually exclusive.",
      ],
      [
        "Je nachdem, welchen Maßstab man anlegt, fällt das Urteil anders aus.",
        "The verdict varies with the yardstick one applies.",
      ],
      [
        "Die eigentliche Kontroverse entzündet sich an der Wahl dieses Maßstabs.",
        "The real controversy centres on the choice of that yardstick.",
      ],
    ],
  ],
};

export const beginnerNotes: string[][] = [
  [
    "Use Guten Morgen to greet someone in the morning. Later in the day you can say Guten Tag.",
    "Ich heiße is the usual way to say “My name is.” The letter ß sounds like the s in “see.”",
    "Use du with friends. For a more formal introduction, ask “Wie heißen Sie?”",
  ],
  [
    "Kaffee is masculine. When you order one, ein becomes einen because the coffee is the object of your request.",
    "Ich möchte means “I’d like.” Use ein with the neuter noun Wasser.",
    "Die Rechnung, bitte is a common way to ask for the bill in a restaurant.",
  ],
  [
    "Wo asks where something is. Wohin asks where someone or something is going.",
    "Gehen Sie is a polite instruction. Geradeaus means straight ahead.",
    "Hält comes from halten. Here it means the bus stops to let people on and off.",
  ],
  [
    "Use meine with a feminine noun such as Schwester. My sister is meine Schwester.",
    "Bruder is masculine, so use mein when he is the subject of the sentence.",
    "Use meine with a plural noun. Morgen means tomorrow here, while der Morgen means the morning.",
  ],
  [
    "Was kostet das? is a useful question when pointing to an item. The verb kostet comes from kosten.",
    "Kilo stays the same after a number. The plural of Apfel is Äpfel.",
    "A cashier might say das macht before telling you the total. Euro stays the same after fünf.",
  ],
  [
    "Hast du Zeit? literally asks “Do you have time?” Put the verb first for a yes-or-no question.",
    "Use um for a time and am for a day. Am Samstag um drei means on Saturday at three.",
    "Bis means until. You can also say “Bis morgen!” to mean “See you tomorrow!”",
  ],
  [
    "Eine Fahrkarte is a ticket for a journey. Use nach before the name of the city you’re going to.",
    "Wann means “when”. The verb fahren changes to fährt with der Zug.",
    "Um neun means “at nine”. To say “at nine o’clock”, add Uhr after neun.",
  ],
  [
    "Woher asks about origin. Use wo instead to ask where someone is now.",
    "After aus, say the country name directly for most countries, including Indien and Deutschland.",
    "Ein bisschen means “a little”. Capitalise Deutsch when naming the language.",
  ],
  [
    "Aufstehen splits into stehe and auf. Keep auf at the end, even when adding a time.",
    "Dann takes the first position, so the verb frühstücke goes before ich.",
    "Um acht counts as one unit. It comes first here, so gehe follows it and ich comes next.",
  ],
  [
    "Gern means you enjoy an activity. Essen changes to isst when you address someone with du.",
    "Use gern with a verb. You can also say Ich koche gern for “I like cooking.”",
    "Putting Fisch first draws attention to the food. Nicht gern tells us how you feel about eating it.",
  ],
  [
    "Wie means “how”. The full German question asks how the weather is.",
    "Keep es in the sentence even when you start with heute.",
    "Regnen means “to rain”. There’s no need to add a separate verb for “is”.",
  ],
  [
    "Das points back to what the other person said. Use nicht here to make the statement negative.",
    "Können Sie is a polite way to ask for help. Put the action, wiederholen, at the end.",
    "Langsamer means “more slowly”. A polite instruction keeps Sie after the verb.",
  ],
];
