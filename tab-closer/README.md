# Close what is done

A small Chrome extension. It closes tabs nobody uses any more.

AI agents that work in a browser open a tab for each job. When a run ends or breaks off, its tab stays, and the next run cannot see it. After a week the browser is full of pages that no one needs. Telling the agents to close their tabs was tried again and again and did not hold. So this is code.

## What it closes

Once a minute it looks at all tabs:

- **Not used for 30 minutes**: closed. Used means opened, sent to another page, or in front of a person who is at the computer.
- **A newer tab has the same page**: the older one goes after 15 minutes.
- **Sites you name under "keep one"**: the newest tab stays open, the others go after 15 minutes.
- **Hard limit, off by default**: after so many hours a tab goes whatever it holds, also a pinned one, a kept site or a half-written form. It still waits while the tab is in use.

## What it leaves alone

- a page in which something was typed or attached, also inside frames and web components
- a page it could not look into: that is not the same as "nothing there"
- pinned tabs, tabs that play sound, the tab you are looking at, sites under "never close"
- a tab that already hangs at the question "Leave site?": nobody can look inside, so only the hard limit closes it
- the last tab: a blank one takes its place, so the browser stays open

Pages that ask "Leave site?" are a main reason why tabs pile up: a program closes the tab, the page asks, nobody answers. Here the question is switched off, after the look for unsaved text.

The button shows what was closed, with a click to open it again, and what was left open and why. Closing a tab does not sign you out: the sign-in belongs to the browser.

## Install

Chrome 121 or newer. In each Chrome profile: open `chrome://extensions`, switch on **Developer mode**, press **Load unpacked** and choose this folder. Tabs that are open already get their full time first.

To give several profiles the same settings, change `settings.json` before you load the folder. `"maxHours": 24` means nothing stays open longer than a day.

## What it reads

It asks for access to all sites, because it has to see whether a form is half written. It keeps no text from pages. The list of the last 100 closed tabs, with title and address, stays in the browser. Nothing is sent anywhere.

## Limits

- A job that stays on one page for more than 30 minutes without typing looks like an unused tab. Give it more minutes.
- It counts a tab as used by its page loads, not by what happens inside the page.
