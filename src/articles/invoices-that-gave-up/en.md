---
title: The invoices that gave up after five tries
description: An offline sales queue that dropped invoices without telling anyone, why my first fix had a bug of its own, and the rules it follows now.
tag: Offline
---
A sales rep saves an invoice with no signal. The app keeps it on the phone and sends it later. That is the promise of the field-sales app in [Belmally](/projects/belmally/), the ERP I'm building.

On 5 December I read that code from top to bottom, and found that after five failed attempts the app stopped sending the invoice and stopped counting it. No error, no badge, nothing on any screen. The goods are gone, the money is in the rep's pocket, and the books know about neither.

## One number that caused it

This was the query, and the counter of waiting invoices used the same condition:

```dart
final rows = await db.query(
  'pending_invoices',
  where: "status = 'PENDING' AND retry_count < 5",
  orderBy: 'created_at ASC',
);
```

A retry limit looks responsible. But `retry_count` went up on *any* failure, so five short drops on a weak network were enough. The row was still in the database. Nothing would ever read it again.

There was a second problem next to it. Sending started when the phone went from offline to online. If the Wi-Fi was fine and the server was the one that was down, that change never came, and the invoice waited for someone to switch the Wi-Fi off and on.

## First, make sending twice safe

You can't retry freely if a retry can create a second invoice. The worst case isn't a failed request. It's a request that worked, whose answer never arrived.

So the phone gives each sale an id before the first attempt, and every attempt carries the same one. The server keeps it under a unique index, next to a hash of the data:

- same id, same data: return the invoice that already exists
- same id, different data: answer 409, because something is wrong
- new id: create the invoice

This part was already in place, and it is what made the rest possible. When I removed the limit, the database upgrade also woke up any invoice the old version had given up on. If the server had saved one of them after all, sending it again would do no harm.

## A refusal is not a failure

The old code treated two situations as one. "The server can't be reached" fixes itself. "This customer is over the credit limit" doesn't, however many times you ask.

In the new version a network problem keeps the invoice waiting, with no limit. A refusal moves it to a separate state, with the server's own message, on a screen where a person can deal with it. The queue also tries when the app opens and every 30 seconds, whatever the Wi-Fi icon says.

## My first fix had a bug too

Nine days later I had to change it again. A server error (500) counted as "the server is down", so the queue stopped and waited. That is right when the server really is down. But if one particular invoice made the server fail every time, it sat at the front of the queue and everything behind it waited forever.

I had replaced an invoice that disappears with an invoice that blocks all the others.

Now each kind of answer has its own rule:

```
What happened              What the queue does
No connection, 429         Stop, try later, count nothing
401, 402, 403              Stop and say why
Other 4xx                  Set this invoice aside, send the rest
5xx or timeout             Skip this one for now, send the rest
Three 5xx in a row         Pause for two minutes
Ten 5xx on one invoice     Stop retrying, ask a person
```

There is a limit again, on the last line. The difference is what happens when it's reached: the invoice stays on the screen and asks for a decision.

## Tests that describe a bad day

The tests for this queue read like a list of things that go wrong in a shop: the server is down, one invoice is refused, the reply is lost after the server saved it, the phone restarts halfway, a colleague signs in on the same phone. Each one ends with the same question: is every invoice recorded exactly once, or visible to someone?

That question is the real specification. "Retry five times" never was.

## What I took from it

- A retry limit needs an answer to "and then what?". If the answer is nothing, it's data loss with a delay.
- Give the operation its id on the device, before the first attempt.
- Separate "can't reach" from "refused". They need opposite reactions.
- After fixing a queue, ask what one bad item does to the items behind it.

I found this by reading the code, not because someone lost a sale. The app looked fine the whole time, and that's the part that stays with me.
