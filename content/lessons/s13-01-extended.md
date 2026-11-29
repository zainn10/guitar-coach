---
id: s13-01-extended
title: "Extended chords: 9, 11 and 13"
stage: 13
minutes: 20
summary: "How 9th, 11th and 13th chords are built by stacking 3rds, and seven guitar-friendly voicings: maj9, m9, 9, 13, m11 and add11."
chords: [Cmaj9, Am9, Dm9, C9, G13, Am11, Emadd11]
skills: [skill:extended-chords]
checks:
  - type: quiz
    title: "Build the chord"
    questions:
      - q: "The 9th of a chord is the same note name as which other degree?"
        options: ["The 2nd", "The 4th", "The 6th"]
        answer: 0
        explain: "Count past the octave: 8 is the root again, so 9 = 2, 11 = 4, 13 = 6."
      - q: "Which notes are in Cmaj9?"
        options: ["C E G B D", "C E G B♭ D", "C E G D"]
        answer: 0
        explain: "Major 7th (B) plus the 9th (D). C E G B♭ D is C9; C E G D is Cadd9."
      - q: "What is the difference between Cadd9 and C9?"
        options: ["None, they're the same", "C9 also has the minor 7th (B♭); Cadd9 has no 7th", "Cadd9 has a B♭"]
        answer: 1
      - q: "When a guitar voicing can't fit every note, which is usually left out first?"
        options: ["The 3rd", "The 5th", "The 7th"]
        answer: 1
        explain: "The 5th adds little colour. The 3rd (major or minor) and the 7th define the chord, so they stay."
      - q: "The G13 shape here contains G, F, B and E. Which one is the 13th?"
        options: ["F", "B", "E"]
        answer: 2
        explain: "13 = 6: the 6th note above G is E. F is the minor 7th, B the 3rd."
      - q: "In Am11 (A D G C E), which note is the 11th?"
        options: ["D", "G", "E"]
        answer: 0
        explain: "11 = 4: the 4th note above A is D."
  - type: chord
    title: "Cmaj9"
    chord: Cmaj9
  - type: chord
    title: "G13"
    chord: G13
  - type: self
    items:
      - "I can play the Dm9 - G13 - Cmaj9 loop at 70 bpm, four strums per chord, four times round without stopping, every chord sounding clean (muted strings silent)."
      - "I can name the notes in each of the seven chords in this lesson and say which number (3, 7, 9, 11 or 13) each one is."
---
## Why this matters

Plain major and minor chords are like primary colours. Add one or two more notes and you get the soft, glowing harmony of jazz, soul, bossa nova, film music and a lot of modern flamenco. On a nylon-string guitar these chords sound especially beautiful. You already know the first step: seventh chords (Stages 5 and 6).

## Stacking 3rds

Chords are built by stacking every other note of a scale (in other words, 3rds). In C major: start on C and skip one note each time:

**C** (1) → **E** (3) → **G** (5) → **B** (7) → **D** (9) → **F** (11) → **A** (13)

Past the octave the numbers carry on, so **9 = 2, 11 = 4, 13 = 6**, just an octave higher. The higher number tells you the note sits *on top of* a 7th chord.

## Reading the names

- **maj9** (Cmaj9): major 7th chord + 9th. C E G B D.
- **m9** (Am9): minor 7th chord + 9th. A C E G B.
- **9** on its own (C9): **dominant** 7th chord (minor 7th, B♭) + 9th. C E G B♭ D.
- **13** (G13): dominant 7th + 13th. The 9th is optional and the 11th is left out (it clashes with the 3rd).
- **m11** (Am11): minor 7th + 11th (the 9th is optional).
- **add9 / add11**: a plain triad with one extra note and **no 7th**. You met Cadd9 in Stage 3.

On six strings (and five fingers!) we can't play every note, so we leave some out. **The 5th goes first**, and the root can go if a bass player has it. The **3rd and 7th stay**: they decide major, minor or dominant.

## Seven voicings

::chord Cmaj9 Am9 Am11

- **Cmaj9** (C E B D E): middle finger on the 5th string 3rd fret, index on the 4th string 2nd fret, little finger on the 3rd string 4th fret, ring finger on the 2nd string 3rd fret, 1st string open. Dreamy.
- **Am9** (A E B C G): open A string, then 2-4-1-3 across strings 4 to 1. A stretch: keep the thumb low behind the neck.
- **Am11** (A D G C E): one finger, on the 2nd string 1st fret. The open strings do the work.

::chord Dm9 C9 G13 Emadd11

- **Dm9** (D F C E): moveable, root under the middle finger on the 5th string. Mute the 6th string by letting the middle finger's tip touch it, and the 1st string with the tip of the little finger leaning onto it.
- **C9** (C E B♭ D G): moveable, root on the 5th string. The ring finger lies flat across strings 3-1. Funky.
- **G13** (G F B E): moveable, root on the 6th string. The index finger touches the 5th string to mute it.
- **Em(add11)** (E B E G B A): an Em chord with the little finger adding A on the 1st string, 5th fret. The A rings above the chord like a bell.

::tip Dm9 and G13 skip strings, and on a nylon-string guitar the easiest way to keep the x strings silent is not to touch them: pluck the four notes together, thumb on the bass and i-m-a on the three upper strings. Use this for the G13 check too.

Hear the difference a single note makes:

::listen C label=Plain_C
::listen Cmaj9 label=Cmaj9

## The progression that shows them off: ii - V - I

In C major, the chords Dm, G and C are ii, V and I (Stage 6's chord numbers). Play them as **Dm9 - G13 - Cmaj9** and listen to how little the fingers move:

::change Dm9 G13

- **Dm9 → G13**: the F (4th string, 3rd fret) stays; C on the 3rd string drops one fret to B; E on the 2nd string stays. Only the bass jumps, from D to G.

::change G13 Cmaj9

- **G13 → Cmaj9**: F drops to E, B stays, E drops to D. Again, every upper note moves by a fret or two, or not at all.

That smooth movement is called **voice leading**; it's the subject of lesson 3 of this stage.

::strum D-D-D-D- bpm=70 chords=Dm9,G13,Cmaj9,Cmaj9 title=ii-V-I_loop

## Practice routine (15 minutes)

1. **One chord at a time** (6 min): build each shape slowly, then pluck it string by string. Every note must ring; the "x" strings must be silent. Strum four times, release, and repeat ten times.
2. **The ii-V-I loop** (6 min): metronome at **50 bpm**, four strums per chord, Cmaj9 for two bars. Before each change, look at which fingers can stay. **+5 bpm after two clean loops**, up to 70.
3. **Colour test** (3 min): play C then Cmaj9, Am7 then Am9, Am then Am11. Describe each sound to yourself in one word ("warm", "sad", "floating"). Your ear is learning what each number does.

::metronome bpm=50

## Common mistakes

- **Muted strings ringing.** Extended voicings often skip strings. A stray open string can turn a lovely chord into mush. Plan which finger mutes each "x".
- **Pressing too hard on stretches** (Am9, Cmaj9). Lower the thumb, bring the elbow in, and press only enough.
- **Thinking "add9" and "9" are the same.** The plain 9 includes the minor 7th; it's a dominant chord that wants to move.

::trouble muted-strings stretch

## Where this leads

Next: suspended chords and the "altered" dominants (7♭9 and 7♯9) that give harmony its spice and tension.
