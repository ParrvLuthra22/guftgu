@AGENTS.md

# Guftgu

An iPhone app for practising an investor pitch out loud. The AI interrupts the moment you get vague. That interruption is the product: protect how it feels above everything else.

## Design rules
- Near-black, Instrument Sans, lots of empty space. All colours and fonts come from `src/theme.ts`.
- Amber means "pay attention": today's question, the voice line, the interruption, weak phrases, the selected option. Never decoration.
- No orbs, chat bubbles, gradients, emoji, confetti, streaks or mascots.
- Copy is short, plain and direct. The verdict is one honest sentence: tough on the answer, never cruel about the person.
- Respect Reduce Motion, VoiceOver and larger text. Touch targets are at least 44pt.

## Technical rules
- Expo SDK 58, TypeScript. Install native packages with `npx expo install`. Read the current docs before using an API.
- The Groq key lives only on the server. Never put it in the app or in an `EXPO_PUBLIC_` variable.
- Groq's free tier is small. Published limits: 10 requests a minute and 100 a day per model. Aim for 4 or fewer calls per session, and never call it in a loop while the user talks.
- Speech recognition runs on the phone, not through an API.
- Test on a real iPhone. The Mac has 8 GB of RAM, so avoid the simulator.

## Working rules
- Run `npx tsc --noEmit` before saying something is done. Say plainly what you could not test.
- No Co-Authored-By lines or other AI attribution in commits or pull requests.
