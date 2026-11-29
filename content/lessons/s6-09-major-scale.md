---
id: s6-09-major-scale
title: The major scale and intervals
stage: 6
minutes: 18
summary: How the major scale is built from whole and half steps, a moveable one-octave shape, and naming intervals by sound.
skills: [skill:major-scale, skill:ear, skill:theory]
checks:
  - type: notes
    label: "Play G major, one octave up, with the moveable shape (middle finger on the 6th string, 3rd fret):"
    notes:
      - { string: 6, fret: 3 }
      - { string: 6, fret: 5 }
      - { string: 5, fret: 2 }
      - { string: 5, fret: 3 }
      - { string: 5, fret: 5 }
      - { string: 4, fret: 2 }
      - { string: 4, fret: 4 }
      - { string: 4, fret: 5 }
  - type: quiz
    questions:
      - q: "What is the pattern of steps in a major scale (W = whole step, H = half step)?"
        options: ["W W H W W W H", "W H W W H W W", "W W W H W W H"]
        answer: 0
      - q: "How many frets is a whole step?"
        options: ["One", "Two", "Three"]
        answer: 1
      - q: "Using the pattern from C (C D E F G A B C), which two pairs are only a half step apart?"
        options: ["E-F and B-C", "C-D and F-G", "D-E and A-B"]
        answer: 0
      - q: "Play 'Mystery interval 1' above. What is it?"
        options: ["Major 3rd", "Perfect 5th", "Octave"]
        answer: 1
        explain: "G up to D: seven frets, the strong, open sound of 'Twinkle Twinkle'."
      - q: "Play 'Mystery interval 2' above. What is it?"
        options: ["Major 2nd", "Major 3rd", "Perfect 4th"]
        answer: 1
        explain: "G up to B: four frets, the bright start of 'Oh When the Saints'."
      - q: "Play 'Mystery interval 3' above. What is it?"
        options: ["Perfect 4th", "Major 6th", "Octave"]
        answer: 0
        explain: "G up to C: five frets, like 'Here Comes the Bride'."
      - q: "How many frets is a perfect 5th?"
        options: ["Five", "Seven", "Twelve"]
        answer: 1
---
## Why it matters

In "Keys, and why chords go together" you met the major scale as the family of seven notes behind a key. This lesson looks inside it: **how it's built**, how to **play it** anywhere on the neck, and how to recognise the distances between notes, called **intervals**. These are the building blocks of every chord, melody and solo. Every theory lesson from here on (capo and transposing, chord numbers, and later reading music and improvising) leans on this one.

## Half steps and whole steps

You know that each fret is a **semitone**. Musicians also call it a **half step** (H). Two frets make a **whole step** (W).

A major scale is the same pattern of steps, always:

**W W H W W W H**

Start on any note, follow the pattern and you get that note's major scale. From C:

- C to D: W (two frets)
- D to E: W
- E to F: **H** (one fret)
- F to G: W
- G to A: W
- A to B: W
- B to C: **H**

That's why C major has no sharps or flats: the natural half steps E-F and B-C fall exactly where the pattern needs them.

## See it on one string

Here's C major on the 2nd string alone. Look at the gaps: two frets, two frets, **one**, two, two, two, **one**.

::fretboard 2:1:C 2:3:D 2:5:E 2:6:F 2:8:G 2:10:A 2:12:B 2:13:C from=0 to=13

::listen notes=60,62,64,65,67,69,71,72 label=Hear_C_major

Playing up one string is great for *seeing* the pattern, but slow for playing. So guitarists use position shapes.

## A moveable one-octave shape

Put your **middle finger** on the 6th string, 3rd fret (G). With one finger per fret (index on the 2nd fret, middle 3rd, ring 4th, little 5th), the G major scale goes:

::fretboard 6:3:G 6:5:A 5:2:B 5:3:C 5:5:D 4:2:E 4:4:F♯ 4:5:G from=1 to=6

- **6th string**: middle (3rd fret, G), little (5th fret, A)
- **5th string**: index (2nd fret, B), middle (3rd, C), little (5th, D)
- **4th string**: index (2nd fret, E), ring (4th, F♯), little (5th, G)

::tab bpm=60 per=1 title=G_major,_one_octave
e|---------------------------|
B|---------------------------|
G|---------------------------|
D|-------------------2--4--5-|
A|----------2--3--5----------|
E|-3--5----------------------|
::end

It has no open strings, so it's **moveable**: start with the middle finger on the 5th fret and it's A major; on the 8th fret, C major. The root is always under the middle finger on the 6th string, exactly like naming barre chords.

Notice where the half steps are: B to C (index to middle) and F♯ to G (ring to little). Neighbouring fingers, neighbouring frets.

## Intervals: the distance between two notes

An **interval** is how far apart two notes are. Counting up the major scale from its root gives each interval its name: the 2nd note is a **2nd** above the root, the 3rd note a **3rd**, and so on. From the root of a major scale they're called **major** (2nd, 3rd, 6th, 7th) or **perfect** (4th, 5th, octave).

- **Major 2nd**: 2 frets. *Frère Jacques* (first two notes).
- **Major 3rd**: 4 frets. *Oh When the Saints* (first two notes).
- **Perfect 4th**: 5 frets. *Here Comes the Bride*.
- **Perfect 5th**: 7 frets. *Twinkle Twinkle Little Star* (first "twinkle" to second).
- **Major 6th**: 9 frets. *My Bonnie Lies Over the Ocean* ("My Bon-").
- **Octave**: 12 frets. The same note, higher: the open 6th string and the 4th string at the 2nd fret.

One more you already know by sound: the **minor 3rd** (3 frets), the first two notes of *Greensleeves*. A major chord has a major 3rd above its root; a minor chord has a minor 3rd. That one fret is the whole difference between happy and sad.

::listen notes=48,50 label=Major_2nd
::listen notes=48,52 label=Major_3rd
::listen notes=48,53 label=Perfect_4th
::listen notes=48,55 label=Perfect_5th
::listen notes=48,57 label=Major_6th
::listen notes=48,60 label=Octave
::listen notes=57,60 label=Minor_3rd

## Quiz yourself

::listen notes=43,50 label=Mystery_interval_1
::listen notes=43,47 label=Mystery_interval_2
::listen notes=43,48 label=Mystery_interval_3

These start on a different note (low G) from the examples above, so you have to recognise the *sound*, not the pitch. Sing the two notes back, then think of the song that starts that way.

## Practice routine (about 18 minutes)

1. **Pattern (3 min)**: say "W W H W W W H" while playing C major up the 2nd string. Then G major up the 3rd string from the open G.
2. **The shape (6 min)**: G major up and down at 60 bpm, one note per click, saying the note names. Clean means each note rings fully into the next, with one finger per fret. Two clean runs, then +5 bpm, up to 90. Then move it: A major (5th fret) and C major (8th fret).
3. **Intervals (6 min)**: play each interval from G on your guitar, sing it, and link it to its song. Then the mystery buttons.
4. **Ear (3 min)**: the Ear training tab in Practice.

## Common mistakes

- **Shifting the hand.** The shape fits in four frets: if your hand moves, you're using the wrong finger. Middle finger on the root.
- **Forgetting the half steps.** If a scale sounds "off", check B-C and E-F (or F♯-G in G major).
- **Learning shapes without sounds.** Always sing or say the notes. A scale is a sound, not just a finger pattern.

::tip Interval recognition is slow to build and then suddenly clicks. A couple of minutes every day works far better than a long session once a week.

::trouble plateau
