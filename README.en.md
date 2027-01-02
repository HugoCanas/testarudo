<img src="extension/iconos/testarudo.svg" alt="" width="64">

# Testarudo

**A helper that uses the web for you, on your own computer.** It tells you whether a message is a scam, lets you know when a price drops, repeats what you show it once and finds what's broken on a website.

It's free, there's no account to create and it works on Windows, Mac and Linux. Before buying, sending or deleting anything, it always asks.

*[En español](README.md). The name means “stubborn”.*

![Testarudo's page: a box to type what you need, and examples of what you can ask for](fotos/home.jpg)

## Getting started

### On Windows, with a double click

1. Download the ZIP: at the top of this page, the green **Code** button and then **Download ZIP**.
2. Right-click the ZIP, choose **Extract all** and go into the folder you get. If you open it without extracting it, it doesn't work.
3. Double-click **Instalar Testarudo** (“Install Testarudo”). It tells you what it's going to do and waits for you to say yes.

You get an icon on the desktop and another in the Start menu. When you open it, its page shows up in your browser, and you type what you need there in your own words. You don't need administrator rights or to install anything first: if you don't have Node.js, which is what makes it run, it downloads it from its official website and keeps it in Testarudo's folder.

> [!NOTE]
> Windows will probably warn you that it doesn't know the program. That's because it has no digital signature, which costs money. The warning doesn't say it's bad, or that it's good: if you downloaded the ZIP from this page and want to go on, press “Run”, or “More info” and “Run anyway” if the window is blue. If you don't trust it, or your antivirus blocks it, don't install it, and don't turn off any protection.

- **To close it:** closing the tab isn't enough. Press “Close Testarudo”, at the bottom of its page.
- **To update it:** “Look for a new version”, at the bottom of its page, or `testarudo update`. It only offers versions that have passed their tests on GitHub, tells you where they come from and asks before changing anything. You can also download the ZIP again and repeat the steps. Your data and your guides stay.
- **To remove it:** Settings > Apps > Testarudo. What's yours isn't deleted, and it tells you which folders it's in.

### From the terminal, on Windows, Mac or Linux

1. Install [Node.js](https://nodejs.org), version 22 or newer. It's the program that makes it run.
2. Open a terminal. On Windows: press the Windows key, type `cmd` and press Enter.
3. Paste this and press Enter:

   ```sh
   npx -y github:HugoCanas/testarudo#mejoras
   ```

Its page opens in your browser.

> [!NOTE]
> The first time takes longer, because it's downloading. It uses the Chrome or Edge you already have. It speaks English or Spanish, whichever your computer uses; to choose, add `--language=en`.

## What it can do for you

| You want… | Type, for example |
|---|---|
| To know whether a message or a shop is a scam | Can I trust this message? Your parcel is on hold… |
| To know something, or the lowest price | How much is 32 GB of RAM? |
| To hear when something happens on a website | Let me know when shop.com/trainers drops below €50 |
| Something done every so often * | Every morning at 8 look at my-newspaper.com and give me a summary |
| Something done in a Windows program * | Open Notepad and write the shopping list |
| A guide with photos to show someone | Make me a guide to how to book an appointment on my-health.com |
| It to repeat what you've already shown it | Download the invoice |
| To know what's broken on a website | Check what's broken on my-site.com |

\* This needs an AI on your computer. [See how to set it up](#the-ai-if-you-want-it).

### Can I trust it?

Paste a strange message and it tells you whether it's a scam, why, and what to do. If there's a link, it opens it for you in a separate, empty browser, without your accounts or your details.

![The result for a message that asked for the card: “Don't trust it”, and below it what to do, step by step](fotos/trust.jpg)

> [!IMPORTANT]
> It doesn't recognise everything. “I don't see anything odd” doesn't mean it can be trusted.

### Windows programs

An AI can use the programs on your computer for you: Notepad, Word or the one from work. It moves the real mouse and keyboard. If you move the mouse, it stops.

Before saving, sending, deleting or closing anything, it shows you a photo and asks. It also asks before looking at a program you haven't named. It never touches the terminal, Windows settings, password managers, browsers or online games.

### Show it once

You do something yourself, on a website or in a Windows program, and out comes the guide with the steps and the photos, as a page and a PDF. If it was on a website, it can then repeat it for you with other details.

### What's broken on a website

It opens the site on a computer and on a phone, and in a minute shows you each fault with its photo and how to fix it. It doesn't need any AI.

## From the terminal

With Node.js installed, always type `npx -y github:HugoCanas/testarudo#mejoras` followed by one of these:

| Command | What it does |
|---|---|
| `check my-site.com` | Finds what's broken |
| `trust "MESSAGE OR SITE"` | Says whether it's a scam |
| `alert "WHEN…"` | Lets you know when it happens. With `--always`, also when Testarudo is closed |
| `every "morning at 8…"` | Does something by itself every so often |
| `teach my-site.com` | Learns something by watching you do it, and makes the guide |
| `do` | Repeats what you taught it |
| `watch GUIDE` | Checks that what you taught it still works |
| `phone` | Connects your phone: alerts reach you there and you answer from it |
| `extension` | Puts it in Chrome, Edge or Brave: one button tells you whether to trust the page you have open |
| `help` | Shows them all |

## The AI, if you want it

To understand any sentence, summarise and run routines, it needs an AI on your computer. Any from [Ollama](https://ollama.com) or [LM Studio](https://lmstudio.ai) will do, and both are free. This command looks at which ones you have and picks the one that suits it best:

```sh
npx -y github:HugoCanas/testarudo#mejoras ai
```

### With the AI you already use

Claude Code, Cursor, VS Code and others can use Testarudo as a tool. In Claude Code:

```sh
claude mcp add testarudo -- npx -y github:HugoCanas/testarudo#mejoras mcp
```

In those set up with a file, it's usually like this:

```json
{
  "mcpServers": {
    "testarudo": { "command": "npx", "args": ["-y", "github:HugoCanas/testarudo#mejoras", "mcp"] }
  }
}
```

## Your data

What you do stays on your computer. Something goes out only in these cases:

- **The websites you ask it to open** get the visit, as if you opened them yourself. Opening the link in a message can tell whoever sent it that someone has opened it.
- **If you ask something that has to be looked up**, the search words go to DuckDuckGo and Wikipedia, with nothing about you, and the pages found are opened. If one doesn't let programs in, it doesn't insist: it tells you and gives you the link.
- **In “Can I trust it?”** the official register of addresses is asked how long that website has existed. Only its name is sent.
- **If you connect your phone**, alerts go through [ntfy](https://ntfy.sh). The name of your channel is the key: don't give it to anyone. You can also use your own server.
- **If you use it from another AI**, that AI sees what Testarudo tells it.

Your saved details, such as your name or email, aren't shown to any AI.

## What's still only in Spanish

- The long test, in which an AI uses a program until it finds what fails, and its report.
- The tools for schoolwork, described in [LEEME.md](LEEME.md).
- The code and its comments. [AGENTS.md](AGENTS.md) explains how it's made and how to test changes.

## Licence

[MIT](LICENSE): you can use it, change it and share it, also to make money, as long as you keep the notice with the author's name. It's offered as is, without any guarantee.

Not everything belongs to this project: `extension/axe.js` is [axe-core](https://github.com/dequelabs/axe-core), under the MPL 2.0 licence, and the skills in `.claude/skills/` have [their own](.claude/skills/LICENCIAS.md).
