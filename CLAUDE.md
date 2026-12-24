@AGENTS.md

# Guftgu

An iPhone app for practising an investor pitch out loud. The AI interrupts the moment you get vague. That interruption is the product: protect how it feels above everything else.

## Design rules
The design lives in `guftgu-design/DESIGN.md`, with a PNG and an HTML file per screen in `guftgu-design/screens/`. The PNG is how it should look. The HTML holds the exact sizes, colours and spacing. Rebuild it natively. Never use a WebView.
- The idea is a voice that gets cut off: a waveform that runs loud, then drops to dots. It is the logo, the icon, the launch screen, and each session has its own.
- Warm dark background (`bg` #131211), cards one step lighter, the iPhone system font. No custom fonts. All colours, type and spacing come from `src/theme.ts`.
- Amber is the voice: today's card, the waveform, weak points. Cream is only for the investor card and the interruption sheet. Neither is decoration.
- No orbs, chat bubbles, emoji, confetti, streaks or mascots. No decorative gradients; the one fade behind the tab bar is there so content doesn't clash with it.
- Side margin 20 on app screens and 24 on opening screens. Buttons are pills, 56 to 58 high. Use safe area insets, not the fixed top values in the HTML. Every screen must fit an iPhone SE (375 x 667): scroll, never shrink or clip.
- Copy is short, plain and direct. Be tough on the answer, never cruel about the person.
- Real data only. Never show a score, gauge, verdict or better answer that was not measured. Until the AI judge exists, a live session shows what was measured, the transcript, and the phrase that triggered the question. Sample content appears only in demo mode and is labelled "Demo".
- The microphone screen promises speech is turned into text on the phone and the recording is never sent. Keep that true (on-device recognition, no audio uploads), or change the wording first.
- Respect Reduce Motion (fades only, no waveform movement), VoiceOver and larger text. Touch targets are at least 44pt.

## Technical rules
- Expo SDK 58, TypeScript. Install native packages with `npx expo install`. Read the current docs before using an API.
- The Groq key lives only on the server. Never put it in the app or in an `EXPO_PUBLIC_` variable.
- Groq's free tier is small. Published limits: 10 requests a minute and 100 a day per model. Aim for 4 or fewer calls per session, and never call it in a loop while the user talks.
- Speech recognition runs on the phone, not through an API.
- Test on a real iPhone. The Mac has 8 GB of RAM, so avoid the simulator.

## Working rules
- Run `npx tsc --noEmit` before saying something is done. Say plainly what you could not test.
- No Co-Authored-By lines or other AI attribution in commits or pull requests.
