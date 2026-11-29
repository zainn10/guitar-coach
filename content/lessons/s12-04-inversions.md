---
id: s12-04-inversions
title: "Inversions and smooth movement"
stage: 12
minutes: 20
summary: "Root position, first and second inversions, slash chords, and moving between chords with the smallest possible hand movement."
chords: [GoverB, AmoverG]
skills: [skill:triads, skill:inversions]
checks:
  - type: quiz
    title: "Name the inversion"
    questions:
      - q: "A C major chord with E as its lowest note is in…"
        options: ["Root position", "First inversion", "Second inversion"]
        answer: 1
        explain: "3rd in the bass = first inversion. It's written C/E (\"C over E\")."
      - q: "What is the lowest note of G major in second inversion?"
        options: ["G", "B", "D"]
        answer: 2
        explain: "Second inversion puts the 5th in the bass. The 5th of G is D, so it's G/D."
      - q: "Which chord is written Am/C?"
        options: ["A minor in first inversion", "A minor in second inversion", "C major with an A on top"]
        answer: 0
        explain: "C is the 3rd of A minor, so Am with C in the bass is first inversion."
      - q: "Moving from C (C E G) to Am (A C E), which notes can stay exactly where they are?"
        options: ["None", "C and E", "Only G"]
        answer: 1
        explain: "C and E belong to both chords. Keep them; only G needs to move (up one step to A)."
  - type: notes
    title: "Am-F-C-G in one place"
    label: "Arpeggiate Am, F, C and G on the top three strings without leaving the 3rd-6th frets (5-5-5, 5-6-5, 5-5-3, 4-3-3), low string to high:"
    notes:
      - { string: 3, fret: 5 }
      - { string: 2, fret: 5 }
      - { string: 1, fret: 5 }
      - { string: 3, fret: 5 }
      - { string: 2, fret: 6 }
      - { string: 1, fret: 5 }
      - { string: 3, fret: 5 }
      - { string: 2, fret: 5 }
      - { string: 1, fret: 3 }
      - { string: 3, fret: 4 }
      - { string: 2, fret: 3 }
      - { string: 1, fret: 3 }
  - type: chord
    title: "G/B"
    chord: GoverB
---
## Why this matters

Beginners change chords by jumping the whole hand. Good players move as little as possible: notes that two chords share **stay put**, and the rest move to the **nearest** note of the next chord. It sounds smoother, it's easier, and it's faster. Inversions are the tool that makes it possible.

## Naming the three orders

Last lesson you stacked a triad's three notes in three different orders. They have names:

- **Root position**: the root is the lowest note. C major = C E G (bottom to top).
- **First inversion**: the **3rd** is the lowest note. E G C.
- **Second inversion**: the **5th** is the lowest note. G C E.

When the lowest note of a whole chord isn't the root, we write a **slash chord**: C/E means "C chord, E in the bass" (first inversion); C/G is second inversion. Read the slash as "over".

## One area, four chords

Here's the most-used progression in pop (Am-F-C-G, the vi-IV-I-V you met in Stage 6), played on the top three strings **without your hand leaving the 3rd-6th frets**:

::tab bpm=60 per=1 title=Am_F_C_G_on_strings_3-2-1
e|-5---5---|-5---5---|-3---3---|-3---3---|
B|-5---5---|-6---6---|-5---5---|-3---3---|
G|-5---5---|-5---5---|-5---5---|-4---4---|
D|---------|---------|---------|---------|
A|---------|---------|---------|---------|
E|---------|---------|---------|---------|
::end

Look at what each finger does:

1. **Am → F**: only the 2nd string moves, one fret (E up to F). C and A stay.
2. **F → C**: 3rd string stays (C), 2nd string slides back (F to E), 1st string drops two frets (A to G).
3. **C → G**: 1st string stays (G); C steps down to B and E steps down to D.

The C on the 3rd string is held through three chords. That held note is a **common tone**, and it's the glue of smooth playing.

The same progression on the middle strings, around the 5th fret:

::tab bpm=60 per=1 title=Am_F_C_G_on_strings_4-3-2
e|---------|---------|---------|---------|
B|-5---5---|-6---6---|-5---5---|-3---3---|
G|-5---5---|-5---5---|-5---5---|-4---4---|
D|-7---7---|-7---7---|-5---5---|-5---5---|
A|---------|---------|---------|---------|
E|---------|---------|---------|---------|
::end

### The two rules

1. **Keep the common tones.** If a note is in both chords, don't move it.
2. **Move every other note to the nearest note of the next chord**, usually one or two frets.

## Inversions in the bass: walking lines

Inversions also make **bass lines** walk smoothly. Play this with full open chords and listen to the lowest note step down, one note at a time: **C, B, A, G, F**.

::chord C GoverB Am AmoverG

1. **C**: bass C (5th string, 3rd fret).
2. **G/B**: G with its 3rd, B, in the bass (5th string, 2nd fret). Index on the 5th string 2nd fret; ring and little on the 2nd and 1st strings, 3rd fret.
3. **Am**: bass A (open 5th string).
4. **Am/G**: Am plus the little finger on the 6th string, 3rd fret (G).
5. **F** (full barre, bass F on the 6th string), then **G**, back to **C**.

::strum D-DU-UDU bpm=70 chords=C,GoverB,Am,AmoverG title=The_walking_bass

## Practice routine (15 minutes)

1. **Slow motion** (5 min): the top-string tab at **50 bpm**, one pinch per beat, two beats per chord. Before each change, say which strings stay and which move. Clean means no gap between chords and no extra strings.
2. **Arpeggiate** (3 min): play each triad one note at a time, low to high, one note per beat (this is the check). Up **5 bpm after two clean runs**.
3. **Middle strings** (3 min): the second tab, the same way.
4. **Walking bass** (4 min): C, G/B, Am, Am/G, F, G, C with the strumming pattern above at **60 bpm**, two bars per chord, then one. Make the bass note on beat 1 clearly louder.

::metronome bpm=50

## Common mistakes

- **Lifting the whole hand between triads.** Leave the common-tone finger down; let it be your anchor.
- **Strumming all six strings on a slash chord.** On G/B the 6th string must stay silent (or the bass is G again). Let the index tip touch it.
- **Blurring the bass line.** In the walking bass, aim the thumb at the bass note first; the strum follows.

::trouble wrong-strings

## Where this leads

Next you'll take the CAGED shapes and play their notes one at a time: **arpeggios** across the neck, the bridge between chords and solos.
