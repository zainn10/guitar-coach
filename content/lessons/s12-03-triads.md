---
id: s12-03-triads
title: "Triads on three string sets"
stage: 12
minutes: 20
summary: "Major and minor triads on the top three strings, then the middle three: small, light chord shapes all over the neck."
skills: [skill:triads]
checks:
  - type: quiz
    title: "Triad building"
    questions:
      - q: "Which three notes make a C major triad?"
        options: ["C E G", "C E♭ G", "C F A"]
        answer: 0
      - q: "How do you turn a major triad into a minor triad?"
        options: ["Raise the root one fret", "Lower the 3rd one fret", "Lower the 5th one fret"]
        answer: 1
        explain: "Major 3rd (4 semitones) becomes a minor 3rd (3 semitones). Root and 5th stay."
      - q: "Which notes make a D major triad?"
        options: ["D F A", "D F♯ A", "D G A"]
        answer: 1
        explain: "D to F♯ is 4 semitones (a major 3rd); F♯ to A is 3 semitones."
      - q: "Which notes make an E minor triad?"
        options: ["E G B", "E G♯ B", "E A B"]
        answer: 0
      - q: "On the top three strings, the shape 5-5-5 (3rd, 2nd and 1st strings all at the 5th fret) is which chord?"
        options: ["C major", "A minor", "D major"]
        answer: 1
        explain: "C (3rd string), E (2nd string), A (1st string): the notes of A minor with C at the bottom."
  - type: notes
    title: "C major up the top three strings"
    label: "C major triads on strings 3-2-1, low string to high, moving up the neck (frets 5-5-3, then 9-8-8, then 12-13-12):"
    notes:
      - { string: 3, fret: 5 }
      - { string: 2, fret: 5 }
      - { string: 1, fret: 3 }
      - { string: 3, fret: 9 }
      - { string: 2, fret: 8 }
      - { string: 1, fret: 8 }
      - { string: 3, fret: 12 }
      - { string: 2, fret: 13 }
      - { string: 1, fret: 12 }
  - type: notes
    title: "A minor up the middle three strings"
    label: "A minor triads on strings 4-3-2, low string to high (frets 2-2-1, then 7-5-5, then 10-9-10):"
    notes:
      - { string: 4, fret: 2 }
      - { string: 3, fret: 2 }
      - { string: 2, fret: 1 }
      - { string: 4, fret: 7 }
      - { string: 3, fret: 5 }
      - { string: 2, fret: 5 }
      - { string: 4, fret: 10 }
      - { string: 3, fret: 9 }
      - { string: 2, fret: 10 }
---
## Why this matters

A six-string chord is big and heavy. Most of what makes it C major lives in just **three notes**. Those three-note chords, **triads**, are quick to change, sit nicely alongside other instruments, and let you put any note you like on top (that's how chord-melody works in Stage 13). You'll find them hiding inside every CAGED shape from the last lesson.

## What a triad is

A **triad** is three notes: a **root**, a **3rd** and a **5th**. The distance between two notes is called an **interval**; on the guitar you can measure it in frets (semitones).

- **Major triad**: root, then up **4 semitones** (a *major 3rd*), then up **3 more** (to the 5th). C major = **C E G**.
- **Minor triad**: root, then up **3 semitones** (a *minor 3rd*), then up **4 more**. A minor = **A C E**.

So the only difference between major and minor is the 3rd: **lower the 3rd by one fret and major becomes minor.**

## Three strings, three shapes

On any three neighbouring strings you can stack C, E and G in three orders: root at the bottom, 3rd at the bottom or 5th at the bottom. Each order makes a different little shape, and climbing through them takes you up the whole neck. (Next lesson gives these orders their names: root position and inversions.)

### C major on the top three strings (3, 2, 1)

In these maps the roots are orange (**R**); **3** and **5** are the 3rd and 5th.

::fretboard 3:0:5 2:1:R 1:0:3 3:5:R 2:5:3 1:3:5 3:9:3 2:8:5 1:8:R 3:12:5 2:13:R 1:12:3 from=0 to=13 root=C

- Frets **0-1-0**: the top of your open C chord (G C E).
- Frets **5-5-3**: root at the bottom (C E G). It's the top of the A-shape C.
- Frets **9-8-8**: 3rd at the bottom (E G C). The top of the E-shape C.
- Frets **12-13-12**: 5th at the bottom (G C E), the open shape again, an octave higher. The top of the D-shape C.

### A minor on the top three strings

::fretboard 3:2:R 2:1:♭3 1:0:5 3:5:♭3 2:5:5 1:5:R 3:9:5 2:10:R 1:8:♭3 from=0 to=10 root=A

Frets **2-1-0** (the top of open Am), **5-5-5** and **9-10-8**. (♭3 means "minor 3rd".) Compare them with **A major** on the same strings (**2-2-0**, **6-5-5**, **9-10-9**): in every shape only the 3rd has moved, down one fret (C♯ to C).

### The middle three strings (4, 3, 2)

The shapes change here, because the B string is tuned one fret "lower" than the pattern (the same reason the octave shape stretched in lesson 1). Learn them as new shapes:

::fretboard 4:2:3 3:0:5 2:1:R 4:5:5 3:5:R 2:5:3 4:10:R 3:9:3 2:8:5 from=0 to=10 root=C

C major: **2-0-1** (inside open C), **5-5-5**, **10-9-8**.

::fretboard 4:2:5 3:2:R 2:1:♭3 4:7:R 3:5:♭3 2:5:5 4:10:♭3 3:9:5 2:10:R from=0 to=10 root=A

A minor: **2-2-1** (inside open Am), **7-5-5**, **10-9-10**.

::tip Strings 6-5-4 and 5-4-3 don't include the B string, so they share one set of shapes. Once these two sets feel easy, try finding G major (G B D) on strings 5-4-3 yourself: it starts with the open shape 2-0-0.

## How to play them

- **Fingers**: pluck the three strings together with **i, m, a** (a "pinch"), or roll them quickly from low to high.
- **Fretting**: use whatever fingers keep the hand relaxed. A flat shape like 5-5-5 can be one finger rolled flat (a mini barre) or three fingertips.
- **Muting**: only three strings should sound. Let the thumb rest lightly on the bass strings.

## Practice routine (15 minutes)

1. **C major, top set** (4 min): metronome at **60 bpm**. Play each shape as a pinch on beat 1, hold for four beats, and say its name ("root at the bottom", "3rd at the bottom"...). Climb 0-1-0, 5-5-3, 9-8-8, 12-13-12 and come back down.
2. **Arpeggiate** (3 min): now play each shape one note at a time, low to high, one note per beat. This is exactly what the check listens for.
3. **A minor, top set** (3 min): the same two steps.
4. **Middle set** (5 min): C major, then A minor.

Speed up **5 bpm after two clean climbs**. Clean means: every note rings, the unused strings stay silent, and your hand lands on the next shape on the beat.

## Common mistakes

- **Moving the same shape up the neck.** Each triad has three *different* shapes on one string set. If you slide 5-5-3 up four frets you get E major, not C!
- **Forgetting the B-string shift.** Top-set shapes don't work on the middle set. Learn both sets separately.
- **Letting open strings ring.** Triads sound muddy with stray bass notes. Rest the thumb on the low strings.

## Where this leads

Next lesson you'll name these shapes properly (root position, first and second inversion) and use them to move between chords with almost no hand movement: the secret of smooth, professional-sounding playing.
