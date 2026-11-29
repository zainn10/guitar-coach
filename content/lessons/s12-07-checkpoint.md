---
id: s12-07-checkpoint
title: "Checkpoint: the whole fretboard"
stage: 12
minutes: 25
summary: "Name notes instantly, play one chord in five places, and arpeggiate a progression without leaving one area of the neck."
skills: [skill:fretboard-map, skill:caged, skill:arpeggio-shapes]
checks:
  - type: quiz
    title: "The map of the neck"
    strict: true
    questions:
      - q: "Which note is at the 8th fret of the 5th string?"
        options: ["F", "F♯", "G"]
        answer: 0
        explain: "5th string: E at the 7th fret, and E-F is a half step, so F is at the 8th."
      - q: "Which note is at the 9th fret of the 6th string?"
        options: ["C", "C♯", "D"]
        answer: 1
        explain: "C is at the 8th fret of the 6th string, so the 9th is C♯ (D♭)."
      - q: "E♭ on the 5th string is at…"
        options: ["the 6th fret", "the 7th fret", "the 5th fret"]
        answer: 0
        explain: "E is at the 7th fret; E♭ is one fret lower."
      - q: "A is at the 7th fret of the 4th string. Where is the A one octave higher on the 2nd string?"
        options: ["9th fret", "10th fret", "7th fret"]
        answer: 1
        explain: "Two strings over, crossing the B string: three frets up."
      - q: "Which CAGED shape plays D major with its root on the 5th string, 5th fret?"
        options: ["The A shape", "The E shape", "The D shape"]
        answer: 0
        explain: "The A shape (and the C shape) have their root on the 5th string. The A shape puts the barre right on the root."
      - q: "Which notes make an F major triad?"
        options: ["F A C", "F A♭ C", "F G C"]
        answer: 0
      - q: "On strings 3-2-1, the shape 9-8-8 is C major with which note in the bass?"
        options: ["C (root position)", "E (first inversion)", "G (second inversion)"]
        answer: 1
        explain: "3rd string 9th fret = E, the 3rd of C. 3rd in the bass = first inversion."
      - q: "Going from Am (A C E) to F (F A C), which notes can stay where they are?"
        options: ["A and C", "Only E", "None"]
        answer: 0
  - type: notes
    title: "C on every string"
    label: "Play C on every string, from the 6th to the 1st:"
    notes:
      - { string: 6, fret: 8 }
      - { string: 5, fret: 3 }
      - { string: 4, fret: 10 }
      - { string: 3, fret: 5 }
      - { string: 2, fret: 1 }
      - { string: 1, fret: 8 }
  - type: chord
    title: "G with the D shape (5th fret)"
    chord: G_Dshape
  - type: chord
    title: "G with the C shape (7th fret)"
    chord: G_Cshape
  - type: notes
    title: "Am - Dm - E - Am in one position"
    label: "Arpeggiate Am, Dm, E and Am, four notes each, without leaving the 5th-9th frets (see the tab):"
    notes:
      - { string: 6, fret: 5 }
      - { string: 6, fret: 8 }
      - { string: 5, fret: 7 }
      - { string: 4, fret: 7 }
      - { string: 5, fret: 5 }
      - { string: 5, fret: 8 }
      - { string: 4, fret: 7 }
      - { string: 3, fret: 7 }
      - { string: 5, fret: 7 }
      - { string: 4, fret: 6 }
      - { string: 4, fret: 9 }
      - { string: 3, fret: 9 }
      - { string: 4, fret: 7 }
      - { string: 3, fret: 5 }
      - { string: 2, fret: 5 }
      - { string: 1, fret: 5 }
  - type: self
    title: "Five places, any key"
    items:
      - "I can play G major in all five CAGED shapes up the neck and back down, four strums each at 70 bpm, without stopping, every string ringing."
      - "I can do the same for D major (open D, C shape at 2, A shape at 5, G shape at 7, E shape at 10), working the positions out myself from the root notes."
      - "I can play the Am-Dm-E-Am arpeggio tab at 80 bpm, two notes per click, three times in a row without a mistake."
---
## What this checkpoint proves

Stage 12 turned the neck from a set of separate shapes into one map. This checkpoint tests the three skills that matter most: **finding notes instantly**, **seeing one chord everywhere**, and **playing through chord changes without jumping around**. The checks are stricter than in a normal lesson. Take them when the practice below feels comfortable, not before.

## 1. Notes, instantly

Warm up with a minute of the "note of the day" from lesson 1, using **C**. Remember the octave shapes: two strings over and two frets up, or three frets up when you cross onto the B string. Then do the quiz and the "C on every string" check. Don't count from the nut; jump to a landmark.

::fretboard 6:8:C 5:3:C 4:10:C 3:5:C 2:1:C 1:8:C from=0 to=10

(Cover this picture with your hand before you take the check!)

## 2. One chord, five places

Climb through G major: open **G**, **E shape** at the 3rd fret, **D shape** at the 5th, **C shape** at the 7th, **A shape** at the 10th. The chord checks pick the two shapes people find hardest.

::chord G_Dshape G_Cshape

Then do the same in **D major** on your own, starting from the open D chord. Find each shape's root first (C shape: 5th string, 5th fret; A shape: 5th string, 5th fret; G shape: 6th string, 10th fret, though you'll play its top part around the 7th fret; E shape: 6th string, 10th fret). Working this out yourself *is* the skill.

## 3. A progression in one place

Four arpeggios, four notes each, all inside the 5th-9th frets. Am and Dm you know from lesson 5. **E major** here is the A-shape arpeggio with its root on the 5th string, 7th fret: E, G♯ (4th string, 6th fret), B (4th string, 9th fret), E (3rd string, 9th fret).

::tab bpm=80 per=2 title=Am_Dm_E_Am_(5th_position)
e|---------|---------|---------|-------5-|
B|---------|---------|---------|-----5---|
G|---------|-------7-|-------9-|---5-----|
D|-------7-|-----7---|---6-9---|-7-------|
A|-----7---|-5-8-----|-7-------|---------|
E|-5-8-----|---------|---------|---------|
::end

**Fingering**: 5th position for Am and Dm (index on the 5th fret). For the E bar, move the index to the 6th fret for the G♯ and let the little finger take the 9th-fret notes; then come straight back to 5th position for the last Am.

## Practice plan before you take the checks (two or three short sessions)

1. **Notes** (5 min): the note of the day with C, F♯ and B♭; one click per string at **60 bpm**.
2. **CAGED climb** (5 min): G, then D, four strums per shape at **60 bpm**, then **70**.
3. **Arpeggio progression** (5 min): the tab at **60 bpm**, two notes per click, looping round without a gap. **+5 bpm after two clean loops** until 80.

::metronome bpm=60

Clean means the same as all stage long: every note clear and separate, no stray strings, and changes landing on the beat.

## If a check says "not yet"

- **Wrong notes in "C on every string"**: go back to the octave shapes in lesson 1 and practise only the B-string crossing.
- **A CAGED chord with dead strings**: look at the diagram for the barre, and press with arm weight rather than squeezing.
- **Arpeggio stumbles at the E bar**: practise the last note of Dm into the first two notes of E, ten times slowly.

::trouble barre-dead

## Next

Stage 13 builds on this map: richer chords (9ths, 11ths, 13ths), voice leading, secondary dominants, modes and chord-melody arranging.
