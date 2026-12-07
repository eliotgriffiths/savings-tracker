# Changelog

All changes to Vault (`index.html`), newest first.

Version numbers follow [Semantic Versioning](https://semver.org/) and were assigned retroactively from the git history. The footer showed different numbers at the time, so each entry also lists the version it used to show ("was"). The first 11 releases came before the footer existed, and releases from v6.10.1 on were numbered this way from the start. Commits that kept the same footer version are grouped into one release.

- **Major:** breaks compatibility. Older data, backup or sync files no longer load without a migration, a storage or data format changes, or a feature is removed.
- **Minor:** adds a feature or user-visible capability without breaking anything.
- **Patch:** bug fixes, small tweaks, styling or wording changes.

The first release is v1.0.0. A major bump resets minor and patch to 0, a minor bump resets patch to 0, and patch rolls over into the next minor after .99. Types marked \* are judgement calls, explained in [Notes](#notes) at the end.

## v8.2.8 — 2026-12-07

Patch · `685a18a`

- Changing your main currency with Convert amounts no longer strips your transactions of their account, interest type and recurring rule
- Convert amounts now converts only what's in your old currency: accounts in another currency keep their amounts, and recurring rules and goal targets are converted too
- The converted amounts reach your other devices instead of being overwritten by the old ones
- With Reformat only, accounts in your old currency move to the new one, so your totals stay as they were

## v8.2.7 — 2026-12-07

Patch · `bd72538`

- The sample data in Claude's preview is now made up, with accounts in four currencies, recurring rules and goals, so every feature has something to show. Nothing changes in your own Vault

## v8.2.6 — 2026-12-07

Patch · `50d109c`

- The header shows the Vault logo before the name, and your balance (in white, red below zero) on every screen but Home
- Home is calmer: gold only for the big balance, interest figures in blue, flatter sections, sentence-case labels and a drawn collapse arrow
- This Month says "Nothing yet" until your first transaction of the month, instead of comparing an empty month
- Transactions opens newest first until you pick another order
- Transactions rows are calmer: grey account pills with their colour dot and outlined type pills, still tappable to filter. On a phone each row is two lines
- Currency codes show only for amounts not in your own currency
- Chart axes say "Dec", with the year where it changes
- Accounts using the brass colour move to teal, so they no longer look like the gold accent
- Printed transactions use the same calmer look
- Smaller tidy-ups to the Menu, Add, Upcoming, Currency Exposure, Drawdown and chart legends

## v8.2.5 — 2026-12-06

Patch · `6ea87e1`

- iPhone app: the status bar takes Vault's colour instead of a blur. Add Vault to the Home Screen again to pick this up

## v8.2.4 — 2026-12-06

Patch · `5d98b87`

- iPhone app: the status bar is solid in Vault's colour from launch, without opening the Menu first
- The Menu's and Filters' dimmed backgrounds are fully hidden once closed, so they no longer cover the top bar

## v8.2.3 — 2026-12-06

Patch · `9611d16`

- Google Drive sign-in now goes through signin.vaultsavings.app, Vault's own address. Nothing changes for you

## v8.2.2 — 2026-12-06

Patch · `bc3ffeb`

- iPhone app: the top bar is added fresh once Vault has opened, and again each time you come back, the way it was when the status bar last went solid
- The debug log also shows how many times the top bar was added

## v8.2.1 — 2026-12-06

Patch · `7b165b8`

- iPhone app: the status bar is solid in Vault's colour from launch. Vault's page now runs under it, so the top bar can fill it
- The debug log also shows the status bar setting and the page's size, to help if the top still isn't right

## v8.2.0 — 2026-12-06

Minor\* · `73c0dd5`

- Charts are drawn by Vault itself, so they're sharper, follow your colours and work the same everywhere
- Eight kinds of chart: Over time, Compare, Split, Calendar, Flow, Spread, Goals and Accounts
- Compare any two periods, like this month against the same days last year, and it says when they're different lengths
- Customise has four parts (Chart, Dates, What's included, Lines and display), and the chart changes as you go
- Dates work as in Transactions: any months, years or your own dates
- Chips under the title show what's drawn: tap one to hide it for now, or ✕ to take it out
- Tap a point to see its figures, then See these transactions to open them in Transactions
- Three new built-in presets: This month vs last year, Where my money is and Year in days
- An edited chart is called Custom with a gold dot until you save it as a preset; presets can be renamed
- Pinch and drag on the chart are gone: it always shows the whole period you picked
- Export from Charts puts the chart itself in the spreadsheet, for Numbers, Excel and Google Sheets, with every transaction as an option
- iPhone app: the top bar is there from the first moment Vault opens
- Tap the version in the Menu five times to open a log that helps track down display problems

## v8.1.5 — 2026-12-05

Patch · `69551a5`

- iPhone app: the status bar is solid in the app's colour from the moment Vault opens, not only after opening the Menu

## v8.1.4 — 2026-12-05

Patch · `743e194`

- Transactions: the search bar scrolls with the list instead of staying at the top
- iPhone: trays move up above the keyboard, so the field you're typing in (like renaming an account) stays in view
- iPhone app: the gap above the top bar is gone, and the status bar is a solid bar in the app's colour, with no blur over the page. Vault in Safari's browser is unchanged

## v8.1.3 — 2026-12-02

Patch · `eedab42`

- iPhone: the top bar sits a little lower, below the darkened blur iOS adds at the top, so it's clear at rest and the page still scrolls under the blur (replaces v8.1.2's strip, which left a solid band)

## v8.1.2 — 2026-12-01

Patch · `99d0002`

- iPhone: the top bar isn't blurred at rest, and the darkened blur comes back over the page once you scroll, as in Safari
- Each transaction's account is now a coloured tag; tap it to show only that account
- Dates in Filters opens its own list in Vault's style: tick several months or years, and Choose dates… works properly

## v8.1.1 — 2026-12-01

Patch · `a7eb0ba`

- Backup status on an empty app offers "Reconnect existing Vault", which opens every backup place (not just Google Drive), and "Set up new backup"
- Loading a Vault file from a network location or a local file into an empty app no longer asks whether to merge or replace

## v8.1.0 — 2026-12-01

Minor · `43e0f93`

- Dates in Filters: Choose dates… is now in Quick, whole years have their own section, and each year lists its months
- Last 30 days has left the Quick picks; type "last 30 days" instead
- Pick several dates at once, such as two Octobers to compare. A transaction shows if it's in any of them, and each has its own chip
- Choose dates… can hold several date ranges: + Add range adds one, ✕ removes one
- Search for several amounts at once: "250 50" finds either, and a year like 2026 still narrows
- Type a period: "last 6 months", "past 2 weeks", "this year", "last month", "today", "yesterday"
- Type dates the way Vault shows them: "18 nov", "18/11/2026", "nov 2026"
- Type a withdrawal the way the list shows it: "-139.07"
- Type a financial year: "fy26", "2025-26". If Vault shows calendar years, it offers to switch
- Amount ranges: "over 100", "under 50", "100-500", "between 100 and 500"
- "50" finds $50, $150 and $1,250 before $139.50; "50c" or ".50" finds the cents
- Currencies: "£50", "50 pounds", "gbp50" find pounds; "$50" finds every dollar account; "AU$50" or "aud 50" finds Australian dollars; "1.200,50" is 1,200.50
- Commas between words work in search ("ing, june"), a full stop at the end doesn't count, and small words like "in", "or" and "the" are ignored next to other words
- Accents don't matter ("cafe" finds Café), and "ing sav" finds ING Savings as you type
- More words: "once", "earned", "removed", "regular" and others
- A word Vault can't search for now shows straight away, with "Did you mean": "nng" suggests ING
- The "Remove …" suggestions show the right count, and two unrecognised words are removed together
- Tap a transaction's Deposit, Interest or Withdrawal tag to show only that type; ✕ on its chip shows them all again
- Transactions no longer has the Saved / Withdrawn / Net cards: the total is in the Total row under the list
- Home's 🔍 quick find is back on the phone, and the keyboard opens straight away
- Print and Export of a filtered list are titled "Transactions" (or the dates), not "All transactions", and so is the file name
- Exported spreadsheets show a negative Net with one minus sign in Numbers
- iPhone: the top bar should no longer look half blurred when the page is at the top

## v8.0.0 — 2026-11-20

Major · `3806391`

- Search and the transaction list are now one Transactions screen: search, filters and the list in one place
- The tab bar is Home · Transactions · + · Charts · Menu, and Charts has left the Menu
- Filters has everything: dates (any month, any year, This FY, Last FY, this calendar year or your own dates), type, accounts, amount, recurring and currency, in one list with simple menus
- Filters apply when you tap “Show N results”, and stay while Vault is open
- What's active shows as chips at the top of the list, each with ✕ to remove it; the year and month picker, the Saved/Withdrawn tabs and the account pills are gone
- Every word you search for is its own chip: “ubank 250” shows UBank and Contains 250
- Tap ⇄ on a number's chip to switch between “contains” and “exactly”; Number search in Filters sets the default
- Misspelt something? “Did you mean UBank?” suggests your account names, currencies, types and months, on Home's search too
- Search understands more words: deposits, withdrawals, withdrawn and saved (deposits and interest), and “interest” always means interest even if an account is called that
- An account picked in Filters and one typed in the search both show (ING picked + “ubank” typed = both accounts)
- From Home, See all, a transaction, an account or Recent Activity opens Transactions with the right filters
- Back goes to the previous screen, not to the previous filter
- A foreign-currency account's totals show in its own currency again
- Big totals now fit their cards on small phones

## v7.3.1 — 2026-11-20

Patch · `623980a`

- No more red banner flashing at start-up when a backup is set up; the banner shows only when there's actually no backup, and it's orange
- With NAS or a local file, the backup pill no longer says “No backup” for a moment when Vault opens
- Fewer pop-up messages: changes you can see on screen (a colour, a saved preset, an edited transaction, a new account) no longer show a message
- Mistakes in a form (“Enter a valid amount”, “End date must be after start date”) now show under the field instead of at the top of the screen
- An Undo is no longer pushed out by other messages; tap a message to close it
- Messages are worded more plainly, and orange now means something happened without you, red means an error
- AI provider: “Enable encryption” opens the right place, and testing a key shows “Testing…” on the button
- OneDrive, Dropbox and Holdings are marked Soon and can't be tapped
- Home: the same sections no longer sit at the top all the time; news lifts a section once, routine withdrawals aren't news, and the first place changes
- Home: a streak “ended” only when one actually ended, records use finished months, and This Month compares the month so far fairly
- Home: Upcoming is lifted when something is due today or tomorrow, and Goals when a goal is reached or a deadline passes

## v7.3.0 — 2026-11-16

Minor · `c7caba5`

- Every Home section now rotates, including This Month, Goals, Recent Activity, Upcoming, Allocation and Trend
- Pin a section to keep it in a place on Home, for example Goals in second, while the other places keep rotating
- In Customise Home, tap a section's pin to keep it where it is, or drag it to the place you want; drag it below the places to let it rotate again
- If a pinned section has nothing to show, the next section takes its place for that time, so your other pins don't move
- Unpin all (in Home's ⋯ menu and Customise Home) puts everything back to rotating and brings back hidden sections
- If you'd arranged Home in your own order, it now rotates; pin the sections you want to keep in place

## v7.2.1 — 2026-11-16

Patch · `181259a`

- The Menu, the period picker, Add and every tray stop at the top and bottom instead of bouncing, so the handle stays on the edge when you flick back up
- The handle no longer has a strip behind it: the list scrolls right up to the top edge, and the handle floats over it
- The “changes since your last backup” reminder no longer appears when Google Drive (or another backup) is set up, and it now counts real changes rather than every time the screen redraws
- Charts: dragging sideways moves the chart and up and down scrolls the page, never both; the line can't be dragged off the screen; the figures go back to the latest when you let go
- Charts: the scale stays still while you drag and adjusts when you let go; the range button turns off once you've moved away, and a double tap snaps back
- Charts: one Customise button, and Customise is now a shorter panel in three tabs (Chart, Lines, Display) that keeps the chart in view and doesn't move the page

## v7.2.0 — 2026-11-16

Minor · `0c5395d`

- Charts is now one big chart you can set up however you like: balance, net saved, in and out, deposits, withdrawals or interest, for all accounts or one, by week, month, quarter or year
- Choose area, line, steps, candles or columns, and add an average, a trend line, a projection to your next goal, your typical range, the same time last year, or each account as its own line
- Presets: switch between Balance, Net saved, In and out and Year by year, or save your own setups. Yours are kept in your backup, so they're on every device
- Everything is in one Customise panel, and the box under the chart says what it's showing
- Pinch to zoom, drag to look back in time, and touch and hold to see the figures for any period
- Print prints the chart as you've set it up

## v7.1.1 — 2026-11-16

Patch · `7d21c8a`

- Pulling down on the Menu, the period picker, Add or any tray now moves the whole sheet once it's scrolled to the top, so the handle stays on its edge instead of bouncing away
- Home's Reset to default is now Arrange automatically, and says what that means: This Month, Goals, Recent Activity and Upcoming stay at the top, and the rest reorder every few hours
- Customise Home says whether Home is arranged automatically or in your order, and that dragging a section switches to your order

## v7.1.0 — 2026-11-16

Minor · `1b8386d`

- Export spreadsheet now opens its own screen first. It shows what you're exporting (how many transactions, the dates, and your Search filters or the list you're on), then you choose Spreadsheet or Plain text
- On your iPhone, Share file opens the share sheet, so you can save the file to Files, send it, or open it straight in Excel, Numbers or Google Sheets. On a computer it downloads
- The spreadsheet looks the same in every app: dates are real dates, amounts always show two decimal places, the header row stays at the top and is bold, and long account names aren't cut off
- Plain text (.csv) has just the transactions, for importing into other apps
- Vault remembers which format you chose last on each device

## v7.0.1 — 2026-11-15

Patch · `125e7ac`

- The handle at the top of the Menu, the period picker and Add now stays in place when you scroll, instead of scrolling away with the list

## v7.0.0 — 2026-11-15

Major · `55f281e`

- New passwords are protected with a random salt and 600,000 rounds of key stretching, which makes them much harder to guess from a copy of your backup. Your existing password is upgraded automatically the next time you enter it. Your recovery key doesn't change
- Removing encryption on one device now removes it on your other devices too, instead of one device encrypting the backup again and the other asking for the password you'd removed
- Only a device that had your password or recovery key can switch encryption off elsewhere. An unencrypted file placed in your Drive can't
- Vault versions before 7.0 can't open backups made with a new password, so update every device

## v6.20.1 — 2026-11-15

Patch · `72cb4a9`

- While Vault is locked, nothing is backed up. Before, a background sync could save your backup unencrypted, either to a new backup location or when Vault locked part-way through a sync
- After you open Vault with your recovery key, it asks for a new password straight away and backs nothing up until you set one, so your backup isn't saved unencrypted. You can choose to back up without encryption instead
- Using your recovery key in the Encrypted backup popup no longer switches off a password you've already set on this device
- If your password doesn't work, Vault mentions that it may have been changed on another device

## v6.20.0 — 2026-11-15

Minor · `78453fc`

- With encryption on, Vault now asks for your password when it opens, and nothing can be read before it is entered. Your transactions, accounts, goals, recurring rules, AI keys and recent searches are encrypted on the device too, not just in your backups
- Backups made straight after opening Vault are encrypted. Before, they could be saved unencrypted until you unlocked your backup
- With encryption off, Vault opens as it always has
- The lock screen shows a padlock

## v6.19.1 — 2026-11-15

Patch · `9c1501c`

- Your vault-recovery.json keeps working after Vault locks or restarts. Before, backups made after a lock or restart could only be opened with your password
- Another device that opens your backup with the password now keeps the recovery key working too
- The lock screen now checks your password and recovery file. Before, it accepted anything
- Use recovery key file in the Encrypted backup popup now opens the file picker
- After recovering with the file, your backup is read and merged instead of staying locked
- If a device's backups lost the recovery key, Encryption settings now offer Make a new recovery key

## v6.19.0 — 2026-11-15

Minor · `6538092`

- Vault now picks up changes from your other devices when you open it, when you come back to it (at most every 5 minutes), and every hour while it's open
- Recurring transactions are posted after that first sync, so a rule changed or deleted on another device isn't posted again

## v6.18.6 — 2026-11-15

Patch · `6605220`

- Syncing never writes over a backup it couldn't read. A failed read, or a backup this device can't open, is left alone instead of being overwritten
- If another device turned on encryption, Vault asks for the password ("Backup locked") instead of saving your backup unencrypted over it
- Closing or reloading Vault no longer overwrites your backup with this device's older data
- Edits to a recurring rule (amount, schedule, end date, account) now reach your other devices
- A change of year format now reaches your other devices
- Changing an account's currency with conversion now syncs the converted amounts
- Undo after an import stays undone
- Reset Home layout now sticks across devices
- A deleted AI key stays deleted, and a new key is no longer replaced by an old one
- A new vault with only a few transactions no longer syncs with Google Drive non-stop
- Choosing which currency to keep when your backup uses a different one now settles it, instead of asking again on every sync
- Network location backups: encrypted files merge, connecting asks what to do with a file that's already there, and loading no longer reports a false error
- Replacing this device's data with an older file no longer brings back transactions you deleted
- Clear all data now removes everything Vault keeps in the browser, including accounts, goals, API keys and backup connections

## v6.18.5 — 2026-11-15

Patch · `4088b60`

- Opening Vault is smoother: no grey flash or half-drawn list before Home. The screen stays dark and Home fades in once it's ready

## v6.18.4 — 2026-11-15

Patch · `1305115`

- The handle at the top of a tray stays in place while you move between trays. It no longer disappears and comes back
- Swiping a tray down only closes it once you've dragged it past half its height. A shorter swipe springs it back open

## v6.18.3 — 2026-11-15

Patch · `908f7a7`

- Totals no longer double after a device with old data syncs. Transactions on an account you deleted on another device are removed instead of coming back, and both devices clean up the backup on their next sync
- A recurring rule deleted on another device no longer leaves extra transactions from a device that hadn't caught up yet
- Moving an account's transactions to another account sticks, even if another device still has the old copy

## v6.18.2 — 2026-11-11

Patch · `5b26457`

- Edit transaction: Type is now a heading above the Deposit, Interest and Withdrawal buttons, like Account and Date. Save changes to (This only / All in series) matches

## v6.18.1 — 2026-11-11

Patch · `8e57fa4`

- Moving from one tray to another keeps the background steady. It no longer darkens for a moment, or stays darker with three trays open
- Reset Home layout and Remove encryption ask in the same tray as every delete
- After cancelling a new goal or account, the tray closes again with ✕, a swipe or a tap outside

## v6.18.0 — 2026-11-11

Minor · `4beb8ac`

- Every delete now asks in the same tray: tap how you want to delete it, then Delete. Cancel, ✕, swiping down or tapping outside keeps everything
- Edit transaction's Delete shows every option in that tray: this transaction, the series, or the recurring rule with or without its transactions
- Deleting an account offers each account to move its transactions to, or deleting them with it
- Deleting a goal or an AI key, and disconnecting Google Drive, a network location or the local file, now ask first
- A recurring rule deleted from Edit transaction no longer comes back after a sync, and deleting a rule's transactions removes only the ones it added

## v6.17.1 — 2026-11-11

Patch · `c7a966c`

- On a phone, trays slide up solid when they open, and only the background darkens. They used to fade in as they rose
- What each status means in Backup status, the New goal and New account forms, and error messages fold open smoothly instead of jumping
- Goals › Target date: tapping the calendar opens the date picker on iPhone

## v6.17.0 — 2026-11-09

Minor · `4fa9682`

- On a phone, moving from one tray to another slides sideways with a gentle fade, and the tray glides to its new height. Back and ‹ slide back the other way
- Trays only move up and down when you open the first one or close them all. ✕, swiping down or tapping outside now closes every open tray at once
- Recurring history and Save & backup's options slide the same way inside their tray, with one ‹
- Tapping a date in Recurring history opens it straight away, and ‹ comes back to the history
- Accounts and Goals open from the Menu without a pause

## v6.16.5 — 2026-11-09

Patch · `b861017`

- Trays open in one smooth motion, without the stutter
- A tray opened from another tray has ‹ to go back to it, and the phone's Back gesture steps back one tray at a time
- Back closes the Menu, Add and period trays again
- Closing About or Privacy no longer closes Settings as well
- Save & backup's back buttons match the other trays

## v6.16.4 — 2026-11-09

Patch · `f38165a`

- Switching Add transaction to or from Interest no longer makes the tray jump. The recurring option folds away smoothly
- Years in the period picker fold open and shut
- Home, Transactions and Search titles are the same size on a phone
- The summary cards on Transactions match Search: centred, with how many transactions are behind each total
- Six-figure totals fit on smaller phones

## v6.16.3 — 2026-11-09

Patch · `269f24f`

- Trays follow your finger when you drag them down, instead of lagging behind
- Settings uses the same rows as the Menu

## v6.16.2 — 2026-11-09

Patch · `20d5907`

- A new app icon: a bolder vault door in rich gold that fills the Home Screen tile. The browser tab shows the same icon

## v6.16.1 — 2026-11-09

Patch · `9052245`

- Settings, About and Privacy open as trays on a phone, and as the same card as other popups on a computer
- Save & backup is in the Menu, and shows how your backup is doing
- Google Drive stays connected when the connection drops. If Google signs Vault out, the status says Reconnect Drive, and one tap reconnects to the same backup without asking how to merge
- If your browser clears Vault, the backup status offers Restore from Google Drive, which brings everything back in one step
- Vault asks the browser to keep its data, and opens as its own app from a Home Screen icon
- The arrow that opens the period picker on Transactions is bigger

## v6.16.0 — 2026-11-09

Minor · `7b739d7`

- Popups share one look: on a phone they slide up from the bottom as trays, and on a computer they're the same centred card
- Short yes/no questions are a small box in the middle of the screen
- Swipe a tray down to close it. Anything you've typed is kept, and Vault tells you how to leave without saving
- The Menu, period picker and Add trays slide in and out, and the page behind them stays still
- The period picker has no title; its quick picks sit at the top
- Adding or editing a transaction: the type shows in its colour, and Add and Save are gold
- You can now close Currency mismatch, Encrypted backup, Encrypt your backup? and Existing Vault file found. Closing skips safely, so nothing is merged, overwritten or loaded
- About and Privacy slide in like Settings

## v6.15.2 — 2026-11-09

Patch · `3105c24`

- The period picker opens with every year folded, and the button that opens a year is bigger
- This month on Home says which days of last month it's comparing with, such as “1–9 Oct”
- On iPhone, the tab bar sits clear of the home indicator, with room under its labels

## v6.15.1 — 2026-11-09

Patch · `58fbe7f`

- Numbers are easier to read: amounts and figures on Home, in Search and in chart pop-ups use a clearer, bolder font with evenly spaced digits
- Your Home balance and the titles keep the serif look

## v6.15.0 — 2026-11-09

Minor · `765261d`

- A new look: a deeper black, a richer gold with a gradient on your balance, and brighter greens, reds and blues
- Warnings and notices are orange, so gold only marks your own actions and what's selected
- Easier to read: all text meets the 4.5:1 contrast guideline, and text on coloured buttons and messages is dark
- Charts and the Safari toolbar follow the new colours; printouts keep their paper colours

## v6.14.0 — 2026-11-09

Minor · `1ed33b7`

- On a phone, a tab bar at the bottom (Home, Transactions, Add, Search and Menu) replaces the floating Menu and Add New buttons, so they no longer cover your amounts. Tap the tab you're on to jump back to the top
- Tap the title of the transaction list to pick a month or year, with quick picks for this month, last month and this year. It keeps the account you're looking at
- The Menu fits on one screen: Recurring, Accounts and Goals are together under Manage, and Settings has its own page
- On a computer, Home, Search and Charts are in the sidebar above your years, and the Menu keeps Manage, Data and Settings
- Advanced Search is called Search again

## v6.13.0 — 2026-11-09

Minor · `ba625ed`

- Back and swipe-back now take you to the previous screen, and close an open menu, sheet or popup first, instead of leaving Vault. A form you've typed into stays open
- The menu highlights the screen you're on, and a year or month only looks selected while the transaction list is showing
- Tapping the backup status shows where your backup stands now and the button that fixes it (Set up backup, Reconnect file or Try again). The full list of statuses is folded underneath
- Export on the transaction list covers what's on screen (period, tab and account), the same as Print, and both menu items say what they'll cover
- Home's ⋮ menu says "Customise Home" instead of "Edit", and help text points to Menu → Settings → Save & backup

## v6.12.1 — 2026-11-09

Patch · `bc47c56`

- Net is green when you're ahead and red when you're behind, everywhere it's shown. The header, Advanced Search, Home's This Month card and Print showed it in gold

## v6.12.0 — 2026-11-08

Minor · `a216136`

- Sync no longer duplicates transactions when another device uses a different year format or financial-year start, or when a date is moved into another year
- Recurring transactions no longer post twice when two devices open on the same day, and existing duplicates are cleaned up
- Monthly, quarterly and yearly rules starting on the 29th–31st now land on the last day of shorter months instead of drifting to the 3rd
- The Add form shows today's date before 10 am (it showed yesterday), and rules with an end date finish on time
- Undo after deleting a transaction or a whole recurring series
- Change a transaction between deposit, interest and withdrawal from Edit
- Hold any transaction on Home (Recent Activity and search) to edit it; hold an Upcoming item to edit its rule
- Charts tab: an account filter, interest shown separately, and rounded axes in dollars
- Works offline: fonts and spreadsheet export are built in, and the app no longer waits on a download to open
- Home and search are about 5 times faster on a long history
- One style for buttons and popups: every popup has a close button, Escape closes popups, and tapping outside never loses what you've typed
- Vault's own pop-ups replace the browser's alerts and confirmations
- Toasts fit on a phone screen, errors stay up longer, and an Undo isn't wiped by the next message
- Withdrawals show a minus sign everywhere, dates read "3 Jan 2025", and currencies without cents (like the won) show none
- Rates and method notes on Home fold away under "Rates & notes"; Interest footnotes are numbered top to bottom
- Print shows the Account column whenever you have more than one account, unless the view is filtered to one
- Home says when a currency has no exchange rate yet, and a new or restored device shows its full Home layout straight away
- Searching "60" no longer matches $659.96
- Privacy policy and About corrected: the real backup file name, every outside service Vault uses (including the Google sign-in relay and AI providers), and a working contact email
- Wording fixes across the app: sentence case, clearer errors, and nothing promised that isn't available yet

## v6.11.0 — 2026-11-07

Minor · `76b918a`

- Search is now Advanced Search: one search bar that understands amounts, accounts, months, types and "recurring", plus a Filters panel for dates (including a custom range), types, accounts, amounts, recurring rules and currencies
- Results use the same table and sort as your transaction list, and a number you type shows the closest matches first (or turn on Exact only)
- Hold a result to edit it without losing your search
- Recent searches, and suggestions for what to remove when nothing matches
- Print and Export Spreadsheet cover exactly what Advanced Search shows
- Home search: two words of the same kind now mean either, so "ing ubank" shows both accounts
- Fixed the transaction list's Total on the All tab adding withdrawals instead of subtracting them
- Fixed the transaction list's account pills showing on the search page

## v6.10.4 — 2026-11-07

Patch · `6b0584e`

- Fixed iPhone zooming in when you tap the financial-year start day or month

## v6.10.3 — 2026-11-07

Patch · `2585873`

- Printing a transaction list keeps your sort order, and the printout says how it's sorted

## v6.10.2 — 2026-11-07

Patch · `4bfebec`

- Fixed the Advanced search link on Home overlapping the greeting beneath it
- The Advanced search link slides in with the search bar instead of appearing all at once

## v6.10.1 — 2026-11-07

Patch · `61c0986`

- Interest rate notes are marked ¹ ² ³ instead of † * ~

## v6.10.0 — 2026-11-07

Minor · was v5.11.10 · `15a86d0`

- Fixed the transaction list jumping to another year or month after adding or editing a transaction
- Sort order is remembered and syncs across devices

## v6.9.0 — 2026-10-06

Minor · was v5.11.9 · `e5c2912`

- Savings goals
- Customisable Home layout (reorder and hide sections)
- FX impact and currency exposure
- Activity calendar, milestones, records and last-month recap
- Search from Home
- Filter reports by account

## v6.8.0 — 2026-07-14

Minor · was v5.5.61 · `8eec5d9`

- Home dashboard: overview, this month, trend, projection, interest earned, savings streak, upcoming and comparisons
- Account colours
- Deleting an account syncs across devices
- When deleting an account, move its transactions or delete them
- Print charts

## v6.7.1 — 2026-05-08

Patch · was v5.4.93 · `076066c`

- Fixed duplicate transaction IDs that made deleted or recurring transactions reappear

## v6.7.0 — 2026-05-07

Minor · was v5.4.92 · `2effa99`

- Transaction list is paginated
- Recurring rule history, with the option to re-add skipped dates
- Edit or delete "this only" or "all in series"
- Warning when browser storage is full

## v6.6.8 — 2026-04-23

Patch · was v5.4.59 · `5a65b73`

- SVG files skip image conversion

## v6.6.7 — 2026-04-23

Patch · was v5.4.58 · `cf87bd4`

- Retries when the AI returns no transactions

## v6.6.6 — 2026-04-23

Patch · was v5.4.57 · `3caf97e`

- SVG imports send only the text content

## v6.6.5 — 2026-04-23

Patch · was v5.4.56 · `e8dd2f3`

- AI import interest rule tweak

## v6.6.4 — 2026-04-23

Patch · was v5.4.55 · `b463ee9`

- Fixed Grok request format

## v6.6.3 — 2026-04-23

Patch · was v5.4.54 · `9ee771f`

- PDF import works with Grok

## v6.6.2 — 2026-04-23

Patch · was v5.4.53 · `35bfedd`

- Progress bar animation restyled

## v6.6.1 — 2026-04-23

Patch · was v5.4.52 · `e69213c`

- Progress bar code tidy-up

## v6.6.0 — 2026-04-23

Minor\* · was v5.4.51 · `1c15985`

- AI import accepts TXT and SVG files
- Images converted automatically for providers that only accept JPG/PNG
- Fallback for Numbers files that can't be read directly

## v6.5.16 — 2026-04-22

Patch · was v5.4.49 · `f961a39`

- Removed AI keys are no longer restored by sync

## v6.5.15 — 2026-04-22

Patch · was v5.4.48 · `346f0b9`

- Stray spaces trimmed from AI keys

## v6.5.14 — 2026-04-22

Patch · was v5.4.42 · `dafc875`, `1df2439`, `9ce5523`, `83dfd55`

- Smoother per-file import progress
- Backup reminder hidden when cloud sync is active
- Clearer AI provider errors
- Updated Grok model and API

## v6.5.13 — 2026-04-21

Patch · was v5.4.39 · `8bb308f`

- AI import handles statements with separate Debit and Credit columns

## v6.5.12 — 2026-04-21

Patch · was v5.4.38 · `2b11c30`

- AI import prompt wording tweak

## v6.5.11 — 2026-04-20

Patch · was v5.4.37 · `e0c304d`

- AI import detects pending transactions

## v6.5.10 — 2026-04-20

Patch · was v5.4.36 · `a718b9f`

- Spreadsheet imports read every sheet, not just the first

## v6.5.9 — 2026-04-20

Patch · was v5.4.35 · `02ad970`

- AI import no longer skips rows just because they mention interest

## v6.5.8 — 2026-04-20

Patch · was v5.4.34 · `dfe54d2`

- AI import is stricter about what counts as interest

## v6.5.7 — 2026-04-20

Patch · was v5.4.33 · `02a2d73`

- Switched to Gemini 2.5 Flash-Lite

## v6.5.6 — 2026-04-20

Patch · was v5.4.32 · `0601f28`

- Switched to Gemini 2.0 Flash
- Combined retry handling for busy and rate-limited responses

## v6.5.5 — 2026-04-20

Patch · was v5.4.31 · `876e5e7`

- AI retries back off gradually
- Animated import progress bar

## v6.5.4 — 2026-04-20

Patch · was v5.4.29 · `7d0f43c`

- Hidden export shortcut restored as Ctrl+Shift+X

## v6.5.3 — 2026-04-20

Patch · was v5.4.28 · `845d0d6`

- Hidden export shortcut removed
- Gemini test model changed

## v6.5.2 — 2026-04-20

Patch · was v5.4.27 · `9e024ef`

- Hidden shortcut to export AI import results as JSON

## v6.5.1 — 2026-04-20

Patch · was v5.4.26 · `72194fa`

- Retries when the AI provider is overloaded

## v6.5.0 — 2026-04-20

Minor · was v5.4.25 · `3e7f6c0`

- Import (AI) added to the menu

## v6.4.4 — 2026-04-20

Patch · was v5.4.24 · `4d6edce`

- AI connection test falls back to the main model if the test model is retired

## v6.4.3 — 2026-04-20

Patch · was v5.4.22 · `7445e21`

- Clearer AI quota error
- Error messages stay on screen longer

## v6.4.2 — 2026-04-20

Patch · was v5.4.21 · `1258dbb`

- Saved AI keys are shown collapsed
- Billing hint on AI quota errors

## v6.4.1 — 2026-04-20

Patch · was v5.4.19 · `b442641`

- AI connection test no longer retries when rate-limited

## v6.4.0 — 2026-04-19 to 2026-04-20

Minor · was v5.4.18 · `d4be840`, `6752b71`

- Multiple savings accounts, each with its own currency
- AI provider settings and AI statement import (not yet in the menu)
- Drive sign-in handled by a server so no secret is stored in the app
- Fixed a loop when resolving a currency mismatch
- Mobile table layout fixes

## v6.3.0 — 2026-04-07

Minor · was v4.7.7 · `5fadbe4`

- Choose your currency, with conversion at live exchange rates
- Interest transaction type
- About page
- Edit or delete all transactions created by a recurring rule

## v6.2.1 — 2026-04-05

Patch · was v4.4.5 · `1b40334`

- Save-status guide made more compact

## v6.2.0 — 2026-04-05

Minor · was v4.4.2 · `b5c8325`

- Privacy Policy page
- Tap the save-status indicator for a guide to what each status means

## v6.1.4 — 2026-04-04

Patch · was v4.2.1 · `a81bb12`

- New home-screen icon for iPhone and iPad

## v6.1.3 — 2026-04-04

Patch · was v4.2.0 · `970f53e`

- Linking a local file offers the same merge/overwrite choice as Drive
- Unused code removed

## v6.1.2 — 2026-04-04

Patch · was v4.1.7 · `f1470b1`

- Deleted recurring rules no longer come back after syncing
- New favicon

## v6.1.1 — 2026-04-04

Patch · was v4.1.5 · `36a6a41`

- Merge choice is kept when switching to Drive (survives the sign-in redirect)

## v6.1.0 — 2026-04-04

Minor\* · was v4.1.3 · `3756b69`

- Add, edit and delete recurring rules in dialogs
- Choose to merge or overwrite when a backup location already has a Vault file
- Confirmation before switching backup location
- Manual Drive Load and Save now buttons removed (sync is automatic)

## v6.0.1 — 2026-04-03

Patch · was v3.8.2 · `89c80c7`

- Desktop menu grouped into sections
- PDF preview restyled

## v6.0.0 — 2026-04-03

Major\* · was v3.7.7 · `d399360`

- **Breaking:** migration for pre-v5.0.0 data removed, so transactions without IDs are skipped when merging or syncing
- Edit recurring rules (amount, frequency, next date, end date)

## v5.0.10 — 2026-04-01

Patch · was v3.5.0 · `415c385`

- Prevents migration duplicates when connecting Drive on a new device

## v5.0.9 — 2026-04-01

Patch · was v3.4.8 · `33a7375`

- Removes duplicate transactions created when two devices migrated old data separately

## v5.0.8 — 2026-03-31

Patch · was v3.4.7 · `a796f8b`

- Fixed Drive sign-in token exchange

## v5.0.7 — 2026-03-31

Patch · was v3.4.6 · `a80d406`

- Clearer Drive sign-in errors

## v5.0.6 — 2026-03-31

Patch\* · was v3.4.5 · `5f4c55b`

- First-run welcome screen turned off (storage options remain in the menu)

## v5.0.5 — 2026-03-31

Patch · was v3.4.4 · `008b246`

- Further fix for the welcome screen appearing during Drive sign-in
- Drive connection remembered across sessions

## v5.0.4 — 2026-03-31

Patch · was v3.4.3 · `912e0a1`

- Further fix for the welcome screen appearing during Drive sign-in

## v5.0.3 — 2026-03-31

Patch · was v3.4.2 · `c6e1026`

- Further fix for the welcome screen appearing during Drive sign-in

## v5.0.2 — 2026-03-31

Patch · was v3.4.1 · `9cd4f27`

- Welcome screen no longer appears during the Drive sign-in redirect

## v5.0.1 — 2026-03-31

Patch · was v3.4.0 · `88cdec2`

- Drive sign-in redirect moved to vaultsavings.app

## v5.0.0 — 2026-03-31

Major · was v3.3.9 · `9e42abe`

- **Breaking:** transactions now carry an ID and timestamp, and existing data is migrated automatically
- **Breaking:** backup files are wrapped in a new format that also stores deletions and settings
- Google Drive backup is back, plus network location (NAS/WebDAV) backup
- Charts
- Search with amount filter
- Auto-lock screen
- Warning when Vault is open in two tabs

## v4.2.1 — 2026-03-29

Patch · was v2.9.3 · `040bed8`, `49ec3f7`

- Linked-file panel wording and styling

## v4.2.0 — 2026-03-29

Minor · was v2.9.2 · `07533b1`

- Export Spreadsheet and Print in the menu
- Banner for browsers that can't auto-save to a file
- Reminder to back up after several changes

## v4.1.1 — 2026-03-29

Patch · was v2.8.6 · `f2e1099`

- Clearing browser data no longer overwrites the linked file with empty data

## v4.1.0 — 2026-03-29

Minor · was v2.8.5 · `8feba2e`

- First-run welcome screen: save to a file, load a file, or use browser storage
- Prompt to encrypt when choosing a file
- Clear all browser data option

## v4.0.2 — 2026-03-29

Patch · was v2.8.1 · `13b92db`

- Sync & Backup renamed Storage & Backup
- Layout tweaks

## v4.0.1 — 2026-03-29

Patch · was v2.7.8 · `bcc9e29`

- Save-status indicator in the header

## v4.0.0 — 2026-03-29

Major · was v2.7.5 · `88541c9`

- **Breaking:** Google Drive sync removed, replaced by automatic saving to a local file you choose
- Encryption moved to its own menu
- Setup tutorial and sync-status popup removed

## v3.0.2 — 2026-03-28

Patch · was v2.6.8 · `512ac5e`

- Sync & Backup screen reorganised into cards

## v3.0.1 — 2026-03-28

Patch · was v2.6.7 · `d75e157`

- Restored the Google script needed to connect Drive

## v3.0.0 — 2026-03-28

Major\* · was v2.6.6 · `53d3635`

- **Breaking:** Google sign-in screen and Log Out removed
- Save to and load from a local file

## v2.5.0 — 2026-03-28

Minor · was v2.6.3 · `cf58a31`

- Optional password encryption for the Drive backup, with a downloadable recovery key
- Menu item renamed Sync & Backup

## v2.4.0 — 2026-03-28

Minor · was v2.5.5 · `704aab9`

- Disconnecting Drive asks whether to keep or clear local data

## v2.3.0 — 2026-03-28

Minor · was v2.5.3 · `9fec064`

- When connecting Drive and a Vault file already exists, choose to load it or start fresh

## v2.2.0 — 2026-03-28

Minor · was v2.5.0 · `26918f4`

- Log Out option that syncs to Drive first
- Menu reachable on phones in landscape

## v2.1.1 — 2026-03-28

Patch · was v2.4.8 · `b5ad691`

- Code clean-up
- Table fills the full width
- Row hover style

## v2.1.0 — 2026-03-28

Minor\* · was v2.4.6 · `33a7fb6`

- Recurring transactions (weekly to yearly)
- Calendar-year or financial-year mode with a custom FY start date
- Excel spreadsheet export (replaces CSV export)
- Desktop Add Transaction dialog
- Transactions are filed into the correct year automatically

## v2.0.2 — 2026-03-26

Patch · was v1.3.3 · `4c82836`

- Clearer error when creating the Drive file fails

## v2.0.1 — 2026-03-26

Patch · was v1.3.2 · `0d742f0`

- Drive sync only uploads local data when the Drive file doesn't exist yet
- Clearer Drive error messages

## v2.0.0 — 2026-03-26

Major · was v1.3.1 · `763c284`

- **Breaking:** Google Sheets sync removed and replaced by Google Drive sync (`vault-data.json`), and the Apps Script URL setting is gone
- All tab showing deposits and withdrawals together
- Deposit/withdrawal toggle when adding on mobile
- Setup tutorial, desktop menu and sync-status popup

## v1.4.2 — 2026-03-26

Patch · was v1.0.0 · `4694978`

- Version number shown in the footer

## v1.4.1 — 2026-03-26

Patch · no version shown · `9246f7a`

- Sign-in is remembered for 30 days instead of per session
- Sidebar layout fix

## v1.4.0 — 2026-03-26

Minor · no version shown · `ce6e50b`

- Export any report range to CSV (replaces the per-year Export CSV button)
- Report moved to a sidebar button

## v1.3.0 — 2026-03-26

Minor · no version shown · `e18bd62`

- Report tab with totals for any date range and quick presets (all time, this FY, this year, this month)
- Mobile menu

## v1.2.1 — 2026-03-26

Patch\* · no version shown · `3563e99`

- Saves to the Sheet include a write token that must match the Apps Script

## v1.2.0 — 2026-03-26

Minor\* · no version shown · `bc4c267`

- Google sign-in screen (restricted to one account)
- Tap a transaction to edit or delete it
- Sortable columns
- Collapsible sidebar
- Debug button removed

## v1.1.0 — 2026-03-26

Minor · no version shown · `e1100e4`

- Renamed to Vault with a new design
- Mobile layout with slide-up sheets for adding transactions and picking years
- Background sync picks up changes made on other devices

## v1.0.4 — 2026-03-26

Patch · no version shown · `b247aff`

- Saves are sent by POST with a JSONP fallback, fixing timeouts on large data

## v1.0.3 — 2026-03-26

Patch\* · no version shown · `e84d990`

- Debug log panel for troubleshooting sync

## v1.0.2 — 2026-03-26

Patch · no version shown · `58027d2`

- Changes are saved to the Sheet immediately

## v1.0.1 — 2026-03-26

Patch · no version shown · `0147752`

- Google Sheets sync uses JSONP to avoid CORS errors

## v1.0.0 — 2026-03-26

Initial release · no version shown · `170f013`

- First version: track deposits and withdrawals grouped by financial year
- Sync to Google Sheets via an Apps Script, or use local-only mode
- Export to CSV

## Notes

These classifications were judgement calls:

- **v1.0.3, Patch:** the debug log panel is a troubleshooting tool, not a feature. It would be Minor if the visible Debug button counts. For the same reason, removing it in v1.2.0 and the hidden export shortcut in v6.5.2 to v6.5.4 aren't treated as feature changes.
- **v1.2.0, Minor:** the sign-in screen only let one Google account in. It would be Major if anyone else was using the app.
- **v1.2.1, Patch:** an Apps Script that enforces the new write token rejects older app versions, which could count as a sync break (Major).
- **v2.1.0, Minor:** CSV export was replaced by Excel export. It would be Major if losing CSV counts as removing a feature.
- **v3.0.0, Major:** removes sign-in and Log Out, which is a feature removal. But no data is affected, and the sign-in only ever let one account in, so Minor is arguable.
- **v5.0.6, Patch:** the welcome screen was turned off, but every option on it is still in the menu. A strict "feature removed" reading would make it Major.
- **v6.0.0, Major:** only affects data that was never opened by v5.0.0 or later, and choosing Replace (rather than Merge) when loading a file still loads it.
- **v6.1.0, Minor:** the manual Drive Load and Save now buttons were removed, but automatic sync covers what they did.
- **v6.6.0, Minor:** adds new import file types. It could be Patch if that's too small to count as a feature.
- **v8.2.0, Minor:** pinch and drag on the chart were removed with the charts library. A strict "feature removed" reading would make it Major, but every period can still be picked in Dates, and the chart always shows it whole.

If v3.0.0 and v6.0.0 were Minor instead, the current release would be v4.12.0 rather than v6.11.0.
