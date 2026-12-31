/* ------------------------------------------------------------------
   THE WORDS THE SITE SHOWS. Write your details in DETAILS.md instead;
   they are copied from there into this file (see AGENTS.md).

   If you do edit this file by hand:

   - Change only the text between the "quote marks" (or `backticks`).
   - Keep the commas at the end of the lines.
   - You can add or remove paragraphs, cards, lines and pairs freely.
   ------------------------------------------------------------------ */

window.LETTERS = {
  herName: "Zaee",
  yourName: "Migs",

  // 0. OUR STORY SO FAR: the tap-through story before the envelopes
  //    - Write every date as year-month-day, like "2026-03-14". The site turns it
  //      into "March 14, 2026" and counts the days for you.
  //    - from: "me" is your message, from: "her" is hers.
  //    - To use a real photo of a meet, put it in the "photos" folder and write its
  //      file name, like photo: "first-meet.jpg". Leave it "" to show the keepsake
  //      lily card instead.
  //    - Delete any page you don't want, from its { to its }, including the comma.
  story: [
    { type: "intro", title: "Our story so far", note: "Tap to start" },

    { type: "chat", recap: "First talked", label: "It started on Discord", title: "The first time we talked", date: "2026-11-22",
      messages: [
        { from: "her", text: "Kiss muna" },
        { from: "me", text: "Hala nakakahiya, pero sige" },
      ],
      note: 'It was about her joking "Kiss muna" and me saying "Hala nakakahiya, pero sige"' },

    { type: "chat", recap: "First DM", label: "Then I got brave", title: "My first DM to you", date: "2026-11-23",
      messages: [
        { from: "me", text: "Ayan puyat pa more" },
        { from: "her", text: "Whatever" },
      ],
      note: "Nothing, it was just random banters." },

    { type: "count", recap: "Started courting", label: "The best decision I made", title: "I started courting you", date: "2026-12-15",
      note: "I felt like I was so sure with her, and I don't want anyone else to have her." },

    { type: "meet", recap: "First meet", label: "The first time we met", date: "2026-12-24", place: "Their House", photo: "",
      note: "She really looked pretty, and I noticed the way her eyes glow when she smiles." },

    { type: "meet", recap: "Second meet", label: "And then we met again", date: "2026-12-26", place: "SM Megamall", photo: "",
      note: "I was laughing at her while trying to ignore her because it was just a random, unplanned date." },

    { type: "top", label: "We're more alike than we thought", title: "Our top 3 similarities",
      items: ["She doesn't like using condiments", "She doesn't eat ampalaya", "She also likes slowburn"] },

    { type: "funny", label: "We laughed a lot", title: "Our funniest moments",
      items: ["Funny and cute at the same time for me when she always makes typo errors and then sometimes does a joke out of nowhere."] },

    { type: "facts", label: "And the best part", title: "All about you",
      items: [["Your favorite food", "Buldak"], ["The song that is so you", "Robbers by the 1975"], ["What you say all the time", "hoi"], ["What makes you smile", "sweet things"]] },

    { type: "recap", label: "And we're only getting started", title: "Us, so far" },
  ],

  // 1. Why I love you: a long letter
  why: {
    greeting: "My love,",
    paragraphs: [
      "I wrote and made this to express my affection for you and to celebrate our 1st day in 2027 together. I love u because I never felt this sure in life before. I never thought that I would end my year having someone who looks so pretty and so kind. You always made it clear to me na you want me and you want us seriously, and to me, that is something I will cherish and fall in love with. I love you cuz u never made me feel na I was a burden to you, even though I have some things in my head that really bother me when they're triggered. I love that u always listened and reassured me, you never made me feel unheard or unvalidated. I'll always love the way u treat me and the way we love each other.",
    ],
    closing: "Yours,",
  },

  // 2. What drew me to you: cards she flips over
  drew: [
    { front: "You're kind", back: "I was always looking at the way you interact, and you really are kind." },
    { front: "You don't get pressured even though u have different ideals", back: "It was fascinating for me to meet someone na ganon, and I like the way u think in situations na ganon. It's something I look up to." },
    { front: "You're funny", back: "You have a natural way of being funny. It's not like your intention was to make me laugh, but like you always do with those randoms and kind of corny jokes." },
    { front: "You feel genuine and true", back: "Ever since we talked, I already knew na you're very genuine and only want to love someone real again." },
    { front: "Your personality and your life", back: "Ever since we talked, I learned a lot of things about you, including that you're a president of an org, and that piques my interest even more." },
  ],

  // 3. How you make me feel: one short line at a time
  feel: [
    "I feel heard and validated",
    "I feel loved and cared for",
    "I feel safe and secure",
    "I feel happy every single day",
    "I feel emotions that I thought I wouldn't feel anymore",
    "I feel alive when I'm with you",
  ],

  // 4. The parts you're shy about
  shy: [
    { worry: "She thinks she looks different in photos and in person", see: "I don't see the difference at all. I was so shy to look at you because you look so pretty, and I still can't believe na I'm courting you." },
    { worry: "She doesn't know how to do lambing or be open with me about her feelings", see: "For me it's fine as long as we can talk about it later and learn how to handle each other." },
  ],

  // The surprise note, after she has read all four
  last: {
    message: "I don't mind if we're going to have problems or misunderstandings in the future. I am sure that my love would overpower that. Thank you for always being there for me, baby! I promise that I will always choose you no matter how hard our problems may become. Happy 1st day of 2027 to us, baby! I love you so much!",
    closing: "Always,",
  },
};
