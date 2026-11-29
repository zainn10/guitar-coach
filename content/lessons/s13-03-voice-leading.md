---
id: s13-03-voice-leading
title: "Voice leading"
stage: 13
minutes: 20
summary: "Move between chords so each note (each 'voice') travels as little as possible: common tones, step-wise lines, the line cliché and guide-tone shells."
chords: [Dmmaj7, Dm6, Dm7shell, G7shell, Cmaj7shell]
skills: [skill:voice-leading]
checks:
  - type: quiz
    title: "Follow the voices"
    questions:
      - q: "What is a 'common tone' between two chords?"
        options: ["A note both chords contain, which can stay where it is", "The root of the first chord", "A note that's out of tune"]
        answer: 0
      - q: "In Dm7 (D F A C) to G7 (G B D F), where should the C go?"
        options: ["Up to D", "Down a half step to B", "Stay on C"]
        answer: 1
        explain: "C is the 7th of Dm7. It falls one fret to B, the 3rd of G7."
      - q: "In G7 to Cmaj7, the F (7th of G7) moves to…"
        options: ["E, the 3rd of Cmaj7 (down a half step)", "G", "C"]
        answer: 0
      - q: "Which two notes of a seventh chord are its 'guide tones'?"
        options: ["Root and 5th", "3rd and 7th", "5th and 9th"]
        answer: 1
        explain: "The 3rd and 7th say major, minor or dominant. The root is often played by the bass, and the 5th adds little."
      - q: "In the line cliché Dm → Dm(maj7) → Dm7 → Dm6, the moving voice goes…"
        options: ["D, C♯, C, B (down by half steps)", "D, E, F, G", "A, B, C, D"]
        answer: 0
  - type: change
    title: "Shell change: Dm7 to G7"
    from: Dm7shell
    to: G7shell
  - type: self
    items:
      - "I can play the line cliché (Dm, Dm(maj7), Dm7, Dm6) as a p-i-m-a arpeggio at 70 bpm, two bars each, with the moving line on the 2nd string clearly louder than the other notes."
      - "I can play the shell ii-V-I (Dm7, G7, Cmaj7 shells) at 70 bpm, four strums each, four times round, with only three strings sounding."
      - "I rewrote C - Am - F - G (four open chords) as triads on the top three strings so that every voice moves by no more than two frets, and I can play it in time."
---
## Why this matters

Think of each note in a chord as a **singer** in a choir. When the chord changes, each singer moves to a note of the next chord. If every singer leaps around, the music sounds clumsy. If each one moves the shortest distance, the harmony flows like one breath. This is **voice leading**, and it's the difference between "playing chords" and "playing music". You've already used it: triads in Stage 12, and the Dm9-G13-Cmaj9 move in lesson 1.

## The three rules

1. **Keep common tones.** If a note is in both chords, the voice holding it stays still.
2. **Move by step.** Other voices go to the nearest note of the next chord, a half step or a whole step (one or two frets) if possible.
3. **Let the bass do the leaping.** The lowest voice can jump (D to G, G to C); the upper voices glide.

## 1. One moving voice: the line cliché

Hold a D minor chord and let just **one voice** walk down by half steps on the 2nd string: **D, C♯, C, B**. The rest of the chord stays. This famous move is called the **line cliché**.

::chord Dm Dmmaj7 Dm7 Dm6

::tab bpm=70 per=2 title=Line_cliche_(p-i-m-a)
e|-------1-------1-|-------1-------1-|-------1-------1-|-------1-------1-|
B|-----3-------3---|-----2-------2---|-----1-------1---|-----0-------0---|
G|---2-------2-----|---2-------2-----|---2-------2-----|---2-------2-----|
D|-0-------0-------|-0-------0-------|-0-------0-------|-0-------0-------|
A|-----------------|-----------------|-----------------|-----------------|
E|-----------------|-----------------|-----------------|-----------------|
::end

**Fingering**: Dm as usual (index on the 1st string 1st fret, middle on the 3rd string 2nd fret, ring on the 2nd string 3rd fret). For Dm(maj7), slide the ring finger back one fret. For Dm7, lift the ring finger and lay the index flat across strings 2 and 1 at the 1st fret. For Dm6, the 2nd string is open: the index goes back to just the 1st string. Play the moving note (with **m**) a little louder than the others so the line sings.

## 2. Guide tones: the 3rd and the 7th

In seventh chords the **3rd and 7th** (the "guide tones") do the important work. In a ii-V-I (Dm7 - G7 - Cmaj7 in C) they move in a beautiful chain:

- Dm7 → G7: the 7th of Dm7 (**C**) falls a half step to **B**, the 3rd of G7. The 3rd of Dm7 (**F**) stays: it becomes the 7th of G7.
- G7 → Cmaj7: the 7th of G7 (**F**) falls a half step to **E**, the 3rd of Cmaj7. The 3rd of G7 (**B**) stays: it becomes the 7th of Cmaj7.

Rule of thumb: **the 7th falls a half step to become the next chord's 3rd.**

Guitarists play this with three-note **shell voicings**: root, 3rd and 7th, nothing else.

::chord Dm7shell G7shell Cmaj7shell

::change Dm7shell G7shell

Watch the 4th and 3rd strings: F stays on the 4th string (3rd fret) while C (3rd string, 5th fret) slips to B (4th fret). Then F slips to E (4th string, 2nd fret) while B stays. Only the bass really moves.

::strum D-D-D-D- bpm=70 chords=Dm7shell,G7shell,Cmaj7shell,Cmaj7shell title=Shell_ii-V-I

**Muting**: shells only work if the other strings stay silent. Let the fretting fingers lean lightly on the strings next to them, and strum just the bottom four strings with the thumb, or pluck with p-i-m.

## 3. Rewrite a progression yourself

Take **C - Am - F - G** (open chords, the hand jumping every bar). Rewrite it with triads on the top three strings so each voice moves two frets at most. Start from C as 0-1-0 (G C E) or 5-5-3 (C E G) and ask, for every voice: "what's the nearest note in the next chord?" There's more than one good answer. (Hint: Am can be 5-5-5, F can be 5-6-5, G can be 4-3-3.)

## Practice routine (15 minutes)

1. **Line cliché** (5 min): the tab at **60 bpm**, two notes per click. Clean means a steady p-i-m-a, every note ringing, and the moving line clearly heard. **+5 bpm after two clean runs**, to 70.
2. **Shells** (5 min): four strums per chord at **60 bpm**. Say "stays" or "moves" for each finger before each change. Then do the change drill on its own: Dm7 shell to G7 shell and back.
3. **Your rewrite** (5 min): play your triad version of C - Am - F - G, two bars per chord, then one. Record it next to the open-chord version and compare.

::metronome bpm=60

## Common mistakes

- **Leaping when you don't need to.** Before each change, look for the shared note first.
- **Shells with ringing open strings.** The whole point is three clear voices. If an open string rings below the root (the open 6th or 5th string), the bass is wrong.
- **Burying the moving line.** In a line cliché or a guide-tone chain, the moving voice is the melody of the harmony. Let it be heard.

::trouble muted-strings

## Where this leads

Next: **secondary dominants**, chords borrowed from outside the key that pull towards the next chord, and voice leading is what makes them sound so strong.
