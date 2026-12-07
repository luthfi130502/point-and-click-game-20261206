// Dialogue: a small queue of spoken lines. A line is shown in the dialogue
// box at the bottom of the scene; clicking (or pressing Space) advances it.
// The queue is how the cat remembers the player: the world picks different
// lines depending on what has already happened.

/** Queue one line. `speaker` is shown in the box's name tag. */
export function say(game, speaker, text) {
  game.dialogue.push({ speaker, text });
}

/** Queue several lines in order. */
export function sayLines(game, speaker, lines) {
  for (const line of lines) say(game, speaker, line);
}

/** The line currently on screen, or null when the box is empty. */
export function currentLine(game) {
  return game.dialogue.length > 0 ? game.dialogue[0] : null;
}

/** Advance past the current line. Returns true when a line was showing. */
export function advanceDialogue(game) {
  if (game.dialogue.length === 0) return false;
  game.dialogue.shift();
  return true;
}

/** Clear the whole queue (used when changing rooms mid-conversation). */
export function clearDialogue(game) {
  game.dialogue.length = 0;
}
