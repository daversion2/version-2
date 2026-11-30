// =============================================================================
// YOUR VOICE: the approved presets (founder, 2026-11-30; final, in this order).
// Spec: docs/voice-and-receipts.md. The first of each list is the default.
//
// Three independent choices, no packs. The style the founder wants: blunt,
// literal, how you'd actually say it. "Hell no" and "Hell" are mild swearing:
// check the App Store age rating before these leave the Lab.
// =============================================================================

export type Words = readonly [string, string, string];

export const VOICE_NAMES: readonly string[] = [
  'The pull',
  'The quitting voice',
  'Inner B!?$&',
  'The “skip it” voice',
  'The excuse voice',
  'The quitter',
  'Inner quitter',
  'Inner slacker',
  'The “tomorrow” voice',
];

/** How hard was it to start? 1 / 2 / 3. */
export const START_WORDS: readonly Words[] = [
  ['Easy', 'Took effort', 'Almost bailed'],
  ['Easy', 'Medium', 'Hard'],
  ['Fine', 'Meh', 'Ugh'],
  ['None', 'A few', 'A whole list'],
  ['Fine', 'Meh', 'Hell no'],
  ['Easy', 'Kind of rough', 'Brutal'],
];

/** How hard was it to keep going? 1 / 2 / 3. One set covers every app. */
export const KEEP_GOING_WORDS: readonly Words[] = [
  ['Easy', 'Some pull, I held', 'Wanted to quit'],
  ['Easy', 'Medium', 'Hard'],
  ['Fine', 'Rough', 'Brutal'],
  ['Light', 'Heavy', 'Dragging'],
  ['Easy', 'Pushed through', 'Wanted to quit'],
  ['Fine', 'Tough', 'Brutal'],
  ['Easy', 'Had to dig', 'Almost stopped'],
  ['Kept going', 'Thought of stopping', 'Wanted to stop'],
  ['Fine', 'Hard', 'Hell'],
  ['No quitting talk', 'Some', 'A lot'],
  ['Smooth', 'Rough', 'Ugly'],
  ['Easy', 'Gritted my teeth', 'Nearly quit'],
  ['Fine', 'Struggled', 'Barely finished'],
];
