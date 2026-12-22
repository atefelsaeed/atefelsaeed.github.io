---
title: Why Asr was five minutes late in Reykjavik
description: One input read at midnight instead of noon moved a prayer time by up to six minutes. How a second calculator found it, and what it changes from Makkah to Iceland.
tag: Testing
---
On 15 January 2027 the `adhan` library puts Asr in Reykjavik at 14:23. The NOAA solar formulas and praytime.js both say 14:18. In Cairo on the same day there is no gap.

Five minutes is too much for rounding, and too little for anyone to notice. It is the kind of error I would never have found by looking at the app.

## How Asr is defined

Most prayer times are about the sun's angle below the horizon. Asr is about shadows. It starts when the shadow of an object equals its length plus the shadow it already had at noon (twice its length in the Hanafi school).

So you need the noon shadow first, and that depends on two things: your latitude, and the sun's declination, which is how far north or south of the equator the sun is that day.

```dart
final noonShadow = tan(radians((latitude - declination).abs()));
final altitude = degrees(atan(1 / (shadowLength + noonShadow)));
```

## The input that was twelve hours old

The declination changes all the time. The formula needs its value at noon, because it describes the noon shadow. The library uses the value at 0h UTC.

In half a day in January the declination moves by about a tenth of a degree. In Cairo the sun is high enough at noon that this hardly matters. In Reykjavik the January sun is less than five degrees above the horizon at noon, shadows are more than ten times the height of the object, and a tenth of a degree changes them a lot.

## How big is it

I calculated every day of 2027 both ways, with the Muslim World League method:

```
City          Latitude   Days that differ   Largest gap
Makkah          21.4°           73             1 min
Cairo           30.0°           94             1 min
Istanbul        41.0°          100             1 min
London          51.5°          195             1 min
Copenhagen      55.7°          211             2 min
Stockholm       59.3°          241             2 min
Reykjavik       64.2°          285             6 min
```

It isn't always late, either. In January, while the sun is climbing back north, Reykjavik's Asr comes out late. In early December, while it is still sinking, it comes out up to six minutes early. A fixed "+2 minutes" setting can't correct that.

## What found it

My own tests were green. Most of them compared the engine with results I had recorded earlier, so they could only tell me that something had *changed*, never that it was *wrong* from the start.

The error appeared when I added a second calculator, written by other people in another language. The test runs a set of cities and dates through both and lists every gap. Where two calculators disagree, the NOAA formulas decide.

At first I wrote the gap down in the test as a known difference and released the package without changing it. Prayer times are not something to adjust on a hunch. The next version, 0.2.0, takes the declination at solar noon, and the list of known Asr gaps is now empty.

## What I took from it

- Snapshot tests protect you from change. They don't tell you the first answer was right.
- For anything you can calculate, look for a second implementation that shares no code with yours.
- Test at the edges. Cairo would have hidden this from me for years.
- Write a difference down before you fix it, and say in the changelog who it affects.

The code is in [global_prayer_times](https://pub.dev/packages/global_prayer_times), which started as the prayer-time engine of [Miqat](/projects/miqat/).
