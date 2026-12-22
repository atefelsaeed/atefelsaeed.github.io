---
title: The empty inbox that wasn't empty
description: When an app asks several servers at once, some of them fail. How RepoSphere stopped showing a short list as if it were the whole list.
tag: Architecture
---
[RepoSphere](/projects/reposphere/) has one screen that answers one question: what needs my attention? It gathers review requests, assignments, mentions and failing builds from GitHub, GitLab, Azure DevOps and Gitea.

For one account that means several requests at the same time. On a bad day some come back and some don't. The easy way to handle that is also the worst one:

```dart
try {
  return await query();
} catch (_) {
  return []; // the app never crashes!
}
```

The app never crashes. It shows an empty list, you read "nothing to do", and a colleague waits two days for your review. On this screen an empty list is a statement, and the app must not make it unless it's true.

## Three outcomes, not two

At first I only handled the extreme case: if every request for an account failed, show the error. If at least one worked, show what came back.

That still hides something. If mentions fail and assignments load, the list looks complete and isn't. So there are three outcomes: everything loaded, nothing loaded, and *some of it loaded*. The third needs a type of its own:

```dart
class InboxBatch {
  final List<InboxItem> items;
  final List<Object> failures;
  const InboxBatch(this.items, [this.failures = const []]);

  bool get isPartial => failures.isNotEmpty;
}
```

The function that runs the requests keeps what worked, remembers what didn't, and throws only when there is nothing to show:

```dart
if (failures.isNotEmpty && failures.length == outcomes.length) {
  throw failures.first.error!;
}
return InboxBatch(
  InboxItem.mergeAndSort(outcomes.expand((o) => o.items)),
  failures.map((f) => f.error!).toList(),
);
```

Changing the return type from a list to `InboxBatch` was the useful part. The compiler took me to every place that had assumed a list means a complete list.

On screen it is one line above the results: some results from this account may be missing, and the reason. You still get the items that loaded.

## Other ways to be quietly wrong

Once I was looking for this kind of mistake, I found three more on the same day:

- **Only the first page.** The search asked for 50 results and stopped. With 51, one was missing and nothing said so. It now follows the pages, up to 200.
- **The wrong reason.** GitHub has a second rate limit that answers 403 without the usual header. The app told people to check their token's permissions, when all they had to do was wait. It now says to wait, and for how long if GitHub gives a number.
- **An alarm that wasn't.** GitLab's `ci_must_pass` status means the build failed, or is still running, or hasn't started. I showed all three as "CI failed". Now the app checks the pipeline itself before saying so.

None of these crash. None would show up in Sentry.

## Testing for honesty

The test I like most here has one request fail with a rate limit while the others succeed, and checks both halves:

```dart
expect(batch.items.map((i) => i.number), [9]);
expect(batch.isPartial, isTrue);
expect(inboxErrorText(batch.failures.first), contains('42s'));
```

The item that loaded is there, the batch admits that it's incomplete, and the message carries the real waiting time.

## What I took from it

- An empty list and a failed request are different answers. Don't let them share a return value.
- "Some of it worked" is a normal state when you depend on other people's servers. Give it a type.
- Say the real reason. "Wait 42 seconds" is useful, "something went wrong" isn't.

The code is open: [RepoSphere on GitHub](https://github.com/atefelsaeed/RepoSphere).
