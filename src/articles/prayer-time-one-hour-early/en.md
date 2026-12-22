---
title: The prayer time that was one hour wrong, one day a year
description: A DateTime rounding bug in Dart that only shows on the night the phone's clock goes back, how to reproduce it in three lines, and the test that catches it.
tag: Dart
---
On 7 November 2027, a phone set to Los Angeles time that shows prayer times for Cairo will say Dhuhr is at 10:40. The correct time is 11:40. The day before is right, the day after is right, and a phone in Cairo never shows the problem.

I ran into this in the prayer-time engine of [Miqat](/projects/miqat/), which is now a package of its own. The cause is a line that looks harmless in any code review.

## Three lines that lose an hour

The calculation gives an exact instant in UTC. The library then converts it to local time and rounds it to the minute, by building a new `DateTime` from the parts of the old one:

```dart
final t = DateTime.utc(2027, 11, 7, 9, 5).toLocal(); // 01:05 in Los Angeles
final rounded = DateTime(t.year, t.month, t.day, t.hour, t.minute);

print(rounded.toUtc()); // 08:05Z, not 09:05Z
```

On that night in Los Angeles the clock reaches 2:00 and goes back to 1:00, so 01:05 happens twice. `t` knows which one it is, because it carries the instant. The parts do not. When `DateTime` gets "01:05" with nothing else, it picks the first one, and the time moves back an hour.

You can run it yourself with `TZ=America/Los_Angeles dart run file.dart`. In a zone without daylight saving it prints the right answer, which is why it is easy to miss.

## Who gets the wrong time

Someone awake at 1 a.m. doesn't care much about this. But the repeated hour on the phone is a normal hour somewhere else, and people follow the times of another city: their family's, or the one they are travelling to.

I compared `adhan` 2.0.0+1 with the corrected times for 17 cities, over every day of 2027. These are some of the times that came out an hour early:

```
Phone set to    City       Date     Prayer
Los Angeles     Cairo      7 Nov    Dhuhr
Los Angeles     Makkah     7 Nov    Dhuhr
Los Angeles     Istanbul   7 Nov    Dhuhr
Los Angeles     Delhi      7 Nov    Asr
London          Dubai      31 Oct   Fajr
Cairo           Jakarta    29 Oct   Fajr
Cairo           New York   28 Oct   Maghrib
```

One phone, one city, one prayer, one day. Nobody files a clear bug report for that.

## The fix

If the rounding is in your own code, round the instant and leave the calendar parts alone:

```dart
DateTime roundToMinute(DateTime t) {
  const minute = 60 * 1000;
  final ms = (t.millisecondsSinceEpoch / minute).round() * minute;
  return DateTime.fromMillisecondsSinceEpoch(ms, isUtc: t.isUtc);
}
```

Here the rounding was inside a library I depend on. I didn't want to maintain a fork, so [global_prayer_times](https://pub.dev/packages/global_prayer_times) works around it: near the night of the change, it asks the library to calculate from two weeks away, where no hour repeats, and then brings the result back to the right day.

## A test that doesn't need the right answers

I had no table of correct times for that night in every city. But I know how the sun behaves: it crosses one degree of longitude every four minutes. So the test walks around the world one degree at a time and checks that every prayer moves by about four minutes at each step:

```dart
final step = (west[i].difference(east[i]).inMinutes + 720) % 1440 - 720;
if (step < 2 || step > 6) slips.add('$longitude° #$i: $step min');
```

An hour that disappears shows up as a jump of about 60 minutes. The sweep puts every prayer inside the repeated hour at some longitude, so nothing can hide.

The test reads the machine's own time zone. If that zone has no daylight saving, the test skips itself, so it has to run with `TZ` set to a zone that has it. A green run on a server in UTC proves nothing here.

## What I took from it

- Building a `DateTime` from the parts of another one loses information. Search your code for `DateTime(x.year, x.month, …)` and check each one.
- Keep instants in UTC until the moment you show them.
- When you don't have the right answers, test a rule the answers must follow.
