/* ------------------------------------------------------------------
   THE WORDS THE SITE SHOWS. Write your details in DETAILS.md instead;
   they are copied from there into this file (see AGENTS.md).

   If you do edit this file by hand:

   - Change only the text between the "quote marks" (or `backticks`).
   - Keep the commas at the end of the lines.
   - You can add or remove paragraphs, cards, lines and pairs freely.
   ------------------------------------------------------------------ */

window.LETTERS = {
  herName: "[her name]",
  yourName: "[your name]",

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

    { type: "chat", recap: "First talked", label: "It started on Discord", title: "The first time we talked", date: "",
      messages: [
        { from: "her", text: "[The first thing she said]" },
        { from: "me", text: "[What you said back]" },
      ],
      note: "[The server you were in, and what was going on]" },

    { type: "chat", recap: "First DM", label: "Then I got brave", title: "My first DM to you", date: "",
      messages: [
        { from: "me", text: "[Your first DM, word for word]" },
        { from: "her", text: "[Her reply]" },
      ],
      note: "[What you were really thinking when you sent it]" },

    { type: "count", recap: "Started courting", label: "The best decision I made", title: "I started courting you", date: "",
      note: "[One line about that day]" },

    { type: "meet", recap: "First meet", label: "The first time we met", date: "", place: "[Where you met]", photo: "",
      note: "[The first thing you noticed in person]" },

    { type: "meet", recap: "Second meet", label: "And then we met again", date: "", place: "[Where you went]", photo: "",
      note: "[Your favorite moment from that day]" },

    { type: "top", label: "We're more alike than we thought", title: "Our top 5 similarities",
      items: ["[Your biggest similarity]", "[Similarity two]", "[Similarity three]", "[Similarity four]", "[Similarity five]"] },

    { type: "funny", label: "We laughed a lot", title: "Our funniest moments",
      items: ["[A funny thing that happened]", "[An inside joke]", "[Something you still tease each other about]"] },

    { type: "facts", label: "And the best part", title: "All about you",
      items: [["Your favorite food", "[Food]"], ["The song that is so you", "[Song]"], ["What you say all the time", "[Her phrase]"], ["What makes you smile", "[Something small]"]] },

    { type: "recap", label: "And we're only getting started", title: "Us, so far" },
  ],

  // 1. Why I love you: a long letter
  why: {
    greeting: "My love,",
    paragraphs: [
      "[Your letter goes here. Start with the first thing you want her to know, in the same words you would say to her.]",
      "[Then tell her about one small moment only the two of you would remember, and why it stayed with you.]",
      "[Keep going for as long as you like. The page scrolls with your words, so nothing has to be cut short.]",
      "[This is the end of your letter. Finish with what you hope for the two of you.]",
      "[One last line before your name.]",
    ],
    closing: "Yours,",
  },

  // 2. What drew me to you: cards she flips over
  drew: [
    { front: "[The first thing I noticed]", back: "[Write the reason here. Two or three short sentences work best, so each card feels like a small surprise.]" },
    { front: "[The second thing]", back: "[Write the reason here.]" },
    { front: "[The third thing]", back: "[Write the reason here.]" },
    { front: "[The fourth thing]", back: "[Write the reason here.]" },
    { front: "[The thing that made me stay]", back: "[Write the reason here.]" },
  ],

  // 3. How you make me feel: one short line at a time
  feel: [
    "[One short line fills the screen]",
    "[The second line]",
    "[The third line]",
    "[The fourth line]",
    "[The fifth line]",
    "[The last line]",
  ],

  // 4. The parts you're shy about
  shy: [
    { worry: "[Something she has told you, said gently.]", see: "[What you see instead. Be specific, and take your time with this one.]" },
    { worry: "[Another worry she has shared with you.]", see: "[What you love about it, in your own words.]" },
  ],

  // The surprise note, after she has read all four
  last: {
    message: "[Your last message, two or three lines]",
    closing: "Always,",
  },
};
