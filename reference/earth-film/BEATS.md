# Beats

## Story
- **Person:** a viewer whose town is sliding into night.
- **Goal:** understand why night comes, and whether anywhere escapes it.
- **Input:** one town on a spinning Earth, lit from one side by the Sun.
- **Actions:** the town crosses the line into night; one full spin brings it back; the pull-back shows the lit half faces the Sun; Earth circles the Sun; the tilt appears; the camera rises over the North Pole, which stays in light while the whole world turns under it; half a year on, the light slides off the pole.
- **Result:** a day at the pole lasts six months.
- One sentence: Night comes because Earth spins, *until* we look at the tilted pole, *then* the Sun circles without setting, *so* one day there lasts half a year.

Concept: **one camera, one world (a continuous dolly through a single scene)**, because the whole explanation is one geometry seen from different places; rejected: before/after split screens (breaks the single light direction), a day-in-the-life of the town (cannot reach the pole).

## Devices
- Opening: macro on the limb; the town's marker crosses the terminator at 1.8 s (the first event is the subject itself).
- Type: one centred line at the top, words rise in by word (`Words rise`); the day/night line is a `Build` swap ("day" rolls to "night").
- Joins: all carried by the one camera (log zoom pull-back B1->B2, pull-back to orbit B3->B4, push-in B4->B5, swing over the pole B5->B6, pull-back B7->B8). No cuts, nothing crossfades.
- Spectacle: B6, the world turning under a pole that never leaves the light.
- Data: the hour figure as an `Odometer` (step roll) during the one spin.
- Ending: the year closes, light returns to the pole, the claim holds 3.6 s with the Earth still turning.

## Beats (60 fps)
| # | frames | composition | sees | moves | join | sound |
|---|---|---|---|---|---|---|
| 1 | 0-200 | macro (limb) | town marker near the terminator, "Why does night come?" | Earth turns, marker crosses to night at 110 | log pull-back | music enters f0 low |
| 2 | 200-480 | object right, Sun rim left | whole Earth, "Earth spins once a day", hours 0->24 | one full spin | continuous | soft tick at the town's sunrise |
| 3 | 480-760 | split (Sun / Earth) | "Facing the Sun: day" -> "night" | spin slows, terminator traced | pull-back | — |
| 4 | 760-1060 | wide (orbit) | Sun, orbit, Earth; "It also circles the Sun" -> "once a year" | one orbit | push-in | low swell under the pull-back |
| 5 | 1060-1300 | diagram close | axis, arc, "Its axis tilts 23.4°" | axis draws, arc opens | swing over the pole | — |
| 6 | 1300-1700 | top-down macro (poster) | pole in light, world turning; "At the North Pole" / "the Sun never sets" / "for about six months" | continents circle the lit pole | continuous | — |
| 7 | 1700-1960 | top-down | light slides off the pole; "Then six months of night" | season advances | pull-back | — |
| 8 | 1960-2220 | object centre | Earth tilted, light returns, "One day, six months long" | slow spin | end | music only, rings out |

Poster frame: f1560, the lit North Pole from above with the continents circling it.

## As built (changes from the plan)
- B3 line became two lines, "Sun side: day" then "Far side: night", with gold and white arcs tracing the lit and dark halves of the limb (Build's swap cut its words on in one frame).
- B4 gained the month names (June, September, December, March) as Earth passes each, and a trail Earth draws along its orbit; the camera turns 22° round the Sun during the year.
- B5 the tilt beat starts at 1150, once the camera has arrived; the swing over the pole runs 1330-1460.
- Type moves: BlurSweep (the opening question), Words rise/blur/slide, RiseLine (circles, night), InkLine in warm light (the claim). Why no library turn: the film has no cuts; every join is the one camera moving through one scene.

## Join test
| join | frames | carries | covered at the switch | reason for any change of ground/accent |
|---|---|---|---|---|
| macro -> whole Earth | 200-300 | the Earth and the town marker (log pull-back) | yes, continuous | none |
| whole Earth -> Sun and Earth | 480-620 | the Earth; the Sun grows into frame | yes | none |
| Earth -> orbit | 780-960 | the Earth, carried onto its orbit as the camera pulls back | yes | none |
| orbit -> tilt | 1070-1200 | the Earth (parked at June) | yes | none |
| tilt -> pole | 1330-1460 | the pole marker, swung to the centre | yes | none |
| pole -> ending | 1960-2100 | the pole marker, back to the side view | yes | none |

## Fix log
| frame | what was wrong | fix | re-checked on |
|---|---|---|---|
| 514-756 | day/night line clipped to one letter | gave the mask a width | sheet out/main-moment.png |
| 640 | "Facing the away: night" | rephrased to two lines | still f640 |
| 1349 | 23.4° label under the next line | axis fades by 1345, swing moved to 1330 | sheet |
| 1130 | tilt shown before the camera arrived | tilt starts 1180 | still f1250 |
| 1735-1930 | the Sun crossing the corner of the pole view | Sun fades out for the pole beats | sheet |
| 490, 622, 638 | one-frame pops (Build cut-on) | replaced with masked rises | motion: 0 pops |
| 600-780 | 3 s with almost nothing changing | spin 0.006 -> 0.016 rad/f, arcs | check: no FIX |
| 1040 | "June" label touching Earth | side labels pushed out | still f1040 |
| 1560 | white haze over Arctic coasts | land ice only on Greenland and Antarctica; coastlines unwrapped at the antimeridian | still f1560 |
| 1560 | graticule spikes at the limb | lines fade toward the limb at constant width | still f1560 |
| 1986-2000 | faint half-transparent Sun at the top during the swing back | the Sun fades only while out of frame (1700-1716, 1936-1952) | strip from the final, out/strip-ghost.jpg |
