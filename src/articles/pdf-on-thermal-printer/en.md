---
title: Printing a PDF on an 80 mm thermal printer from Flutter
description: Thermal printers don't read PDFs or shape Arabic. How the app turns a page into dots, what 576 dots really give you, and why an A4 invoice comes out unreadable.
tag: Flutter
---
A client needed to print PDF files on a small Bluetooth receipt printer, straight from an Android phone. The printer has no idea what a PDF is. It accepts ESC/POS, a set of byte commands older than the smartphone, and that's all.

This is how [the app](/projects/xprinter/) does it, and what I measured about paper size that I'd want to know before starting.

## Text or picture

ESC/POS can print text: you send characters and the printer draws them with its built-in font. For a receipt in English that is fast and sharp.

For Arabic it gets hard. The letters have to join, the line runs right to left, and the character table differs between printer models. And the input here is a PDF, where the layout is already done by somebody else.

So the app doesn't send text at all. It draws the page as a picture and sends the dots. Whatever the phone can show, the printer can print.

## Counting dots

These printers have 203 dots per inch. The paper is 80 mm wide, but the head covers 72 mm of it, which gives 576 dots. That number decides everything: each line on the paper is 576 dots that are either black or white. There is no gray.

```dart
final gen = Generator(PaperSize.mm80, await CapabilityProfile.load());

await for (final page in Printing.raster(pdfBytes, dpi: 203)) {
  final image = img.decodePng(await page.toPng())!;
  final fitted = img.copyResize(image, width: 576);
  final bytes = [
    ...gen.image(img.grayscale(fitted)),
    ...gen.feed(3),
  ];
  await send(mac, bytes);
}
```

`printing` renders the page, `image` fits it to the width, and `esc_pos_utils_plus` turns it into commands. Anything darker than the middle becomes a black dot.

## The same invoice on two page sizes

I made one test invoice as two PDFs, an 80 mm page and an A4 page, and ran both through those steps. These are the dots the printer would get:

![The same invoice as dots: readable from an 80 mm page on the left, tiny and broken from an A4 page on the right](/assets/articles/thermal-80mm-vs-a4.png =1180x520)

On the right the text is 10 pt in the PDF. An A4 page is 210 mm wide and has to fit in 72, so 10 pt becomes about 3.4 pt on paper. Letters are left with a few dots each, and Arabic dots and joins are the first things to go.

I expected the resize method to matter, so I also tried averaging the pixels and rendering at exactly 576 dots with no resize. On the 80 mm page I couldn't tell the three apart. On A4 all three were bad. No filter brings back detail that has no dots to live in.

So if you control the PDF, make it 80 mm wide. If you don't, crop the empty margins before you shrink the page.

## How much data that is

One dot is one bit, so a page 792 dots high is 576 × 792 ÷ 8 = 57,024 bytes. With the commands around it, about 57 KB. The phone has to push all of it over classic Bluetooth for less than 10 cm of paper. It's also why the app sends page by page and doesn't build the whole document in memory.

## The Bluetooth part

The plugin I use lists the paired printers. For sending I wrote a small Kotlin channel, because the job is only this: open a serial socket, write the bytes, close it.

```kotlin
val device = adapter.getRemoteDevice(mac)
socket = device.createInsecureRfcommSocketToServiceRecord(SPP_UUID)
socket.connect()
socket.outputStream.write(bytes)
socket.outputStream.flush()
```

It runs on its own thread, since `connect()` blocks until the printer answers or the attempt fails. `SPP_UUID` is the standard serial port id, `00001101-0000-1000-8000-00805F9B34FB`.

Remember what success means here: the bytes left the phone. A printer that is out of paper can still accept them.

## What I took from it

- Sending a picture costs more data than text, and removes every font and Arabic problem at once.
- Start from the printer's dots and work back to the page, not the other way round.
- Ask to see the client's real PDF before you promise anything. A4 on a receipt printer is a design problem, and code won't solve it.
