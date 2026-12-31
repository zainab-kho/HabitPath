# HabitPath

A daily planner built around habits, with a journal, notes, coursework, and rewards in the same app. Built solo with React Native, Expo, Supabase, and Swift, and **live on the App Store**.

<p align="center">
  <a href="https://apps.apple.com/us/app/habitpath-daily-planner/id6758259207?itscg=30200&itsct=apps_box_badge&mttnsubad=6758259207" style="display: inline-block;">
    <img src="https://toolbox.marketingtools.apple.com/api/v2/badges/download-on-the-app-store/black/en-us?releaseDate=1797552000" alt="Download on the App Store" style="width: 220px; height: 82px; vertical-align: middle; object-fit: contain;" />
    </a>
</p>

<p align="center">
  <img width="250" alt="1 Habits@1x 10 47 29 AM" src="https://github.com/user-attachments/assets/92a165c6-0f36-4417-913b-fe11ed10ff6c" />
  <img width="250" alt="2 Paths@1x" src="https://github.com/user-attachments/assets/8796da65-587e-4110-80e9-f167a3c85da6" />
  <img width="250" alt="3 Journal@1x 10 47 29 AM" src="https://github.com/user-attachments/assets/3a69c674-00b1-4945-acc2-4a919663c513" />
</p>
<p align="center">
  <img width="250" alt="4 Rewards@1x" src="https://github.com/user-attachments/assets/2a7dac74-f44e-4ba3-a1d6-4bfaa71d85a8" />
  <img width="250" alt="5 Assignments@1x 10 47 26 AM" src="https://github.com/user-attachments/assets/42c48c6e-5aa1-4523-91a9-aca493295290" />
  <img width="250" alt="6 Meal plan@1x 10 47 26 AM" src="https://github.com/user-attachments/assets/4e0e9f3d-cf08-45f8-a5eb-59f9b7d46eb2" />
</p>

## At a glance

| | |
| --- | --- |
| **Scope** | 9 modules, 36 screens, 19 Postgres tables |
| **Code** | ~34K lines of TypeScript, ~1K lines of Swift, 350+ commits |
| **Platform** | iOS (App Store), with home and lock screen widgets |
| **Backend** | Supabase: Postgres, Auth, row-level security |
| **Security** | Client-side encrypted journal (XChaCha20-Poly1305, Argon2id) |
| **Shipping** | EAS Build for App Store releases, EAS Update for over-the-air fixes |

## Why I built it

Most habit apps assume every habit is the same shape: do this every day, don't break the streak. Mine aren't like that. Some are "three times this week, I don't care which days." Some carry over until they're actually done. Some happen in whatever week the 16th falls in. I wanted a tracker that could express those without flattening them into daily streaks.

The other half is Paths, and it's the part I actually care about. A checklist tells you what you did today. It doesn't tell you whether you've been putting real time into the parts of your life you said mattered — and it's easy to keep checking off the easy stuff while an entire area goes quiet for a month without you noticing. Paths group habits into areas you're trying to invest in, then show you how each one is trending, so that going quiet is visible instead of invisible.

## What it does

**Habits** run on daily, weekly, monthly, or every-N-days schedules. Monthly ones can anchor to a date or to a weekday-of-month ("third Tuesday"). Beyond plain checkboxes there are subtasks, counters with goals, time tracking, snooze, skip, reminders, and habits that keep carrying forward until you actually finish them. Habits without a date wait in an inbox until you schedule them. Each one can be worth reward points.

**Week goals** are scoped to a whole week instead of a day — "read 3 times this week" fills up as you go and resets when the week rolls over. They can repeat weekly, or only in the week containing a particular day of the month.

**Paths** are the organizing layer. Each one is an area of your life — Fitness, School, whatever you're working on — and habits belong to it. The detail page gives that area a completion heat map, week-over-week and month-over-month trends, and its own week goals, so you can tell at a glance whether you're actually investing in it or just telling yourself you are. Paths can be paused when you're deliberately setting one down for a while, and archived when you're done with them.

**Rewards** are what the points are for. You write the wishlist yourself — real things you want, priced in dollars and converted to points at an exchange rate you set — and redeem them when you've earned it. The idea is that showing up for an area of your life pays for something you're looking forward to, instead of the app handing you a badge for it.

**Journal** has moods, optional client-side encryption, offline support, and lets you attach the song, book, or show you're into that day. **Notes** is a rich-text editor with folders and checklists. **Assignments** tracks courses, due dates with reminders, and a week plan for deciding what to work on when. **Countdowns** have home and lock screen widgets, the **meal plan** has its own home screen widget, and the grocery list fills itself in from the week's planned meals.

## The parts that were actually interesting

### Client-side encrypted journal

Journal entries are encrypted on the device, so Supabase only ever stores ciphertext. I can't read them either — that was the point.

Turning it on generates a random 256-bit master key and wraps it twice: once under a key derived from your passphrase with Argon2id, once under a randomly generated recovery code. Both wrapped copies go in Postgres, and neither is worth anything without the matching secret. The master key itself lives in the iOS Keychain (this device only, never synced), so day to day the journal just opens normally — you only re-enter the passphrase on a new device, after signing out, or after reinstalling. That last one took extra work: iOS keeps Keychain items even after an app is deleted, so the app marks each key with a note in regular storage (which deleting the app does wipe) and throws away any key left over from an old install.

Entries are encrypted field by field with XChaCha20-Poly1305 before they leave the phone, and the offline cache is encrypted as a whole blob under the same key. Ciphertext carries a version prefix (`enc1:`), which is what let me migrate the plaintext entries I'd already written in the background while both formats coexisted.

The tradeoff worth naming: there's no password reset. Lose both the passphrase and the recovery code and those entries are gone for good. That's what "I can't read them either" actually costs.

### Fast taps and stale data

Checking off habits quickly used to make some of them "un-check" themselves. Each tap updated the screen right away and saved in the background, but a reload that started before the saves finished would come back with old data and overwrite the newer state. Now every change is applied synchronously before anything is awaited, saves are tracked, and a load that started before a change is thrown away and re-run once the saves are done.

### Widgets in Swift

The countdown and meal plan widgets are native SwiftUI (WidgetKit), built as a separate target with [`@bacons/apple-targets`](https://github.com/EvanBacon/expo-apple-targets). The app writes the data each widget needs into a shared App Group, and the widgets read it from there, so they stay up to date without the app running. Picking which countdown a widget shows uses an App Intent configuration.

### Dates are harder than they look

A habit day doesn't end at midnight, it ends at whatever hour you set (4 AM by default), so something you check off at 1 AM still counts for the day before. Weeks start on whichever day you pick, which matters more than it sounds — week goals and "move this habit to Thursday" are both keyed to the start of the week, so if that setting hasn't loaded by the time the habit list renders, moved habits quietly snap back to their original day.

All of it goes through `utils/dateUtils.ts` instead of raw `Date` math. Every time I've bypassed that I've gotten an off-by-one, usually around midnight or the week rollover.

### Reminders under iOS's limit

iOS only keeps 64 scheduled local notifications per app. Habit, assignment, and countdown reminders all share that budget, so the app schedules the soonest 60 and tops them up each time habits load, instead of scheduling everything up front and silently losing the rest.

### Offline-first

Reads come from an AsyncStorage cache first and sync to Supabase in the background. Writes hit local state immediately and get flagged `pendingSync` if the request fails, then retry on the next load. It isn't real-time — there are no subscriptions — but the app opens instantly and keeps working with no connection.

## Stack

- **React Native** 0.88 / **Expo** SDK 58, **TypeScript**, **React** 19
- **expo-router** for file-based navigation
- **Supabase** — Postgres, Auth, and row-level security on every table
- **Swift / SwiftUI** (WidgetKit) for the widgets, via [`@bacons/apple-targets`](https://github.com/EvanBacon/expo-apple-targets)
- **AsyncStorage** for the offline cache, **expo-secure-store** for the encryption key
- [`@noble/ciphers`](https://github.com/paulmillr/noble-ciphers) and [`@noble/hashes`](https://github.com/paulmillr/noble-hashes) for XChaCha20-Poly1305 and Argon2id
- [`@10play/tentap-editor`](https://github.com/10play/10tap-editor) for the notes editor
- **expo-notifications** for reminders, **EAS Build** and **EAS Update** for releases

## Running it

You'll need Node 18+, Xcode, and a Supabase project with the app's tables. The database schema isn't published in this repo yet.

```bash
git clone https://github.com/zainab-kho/HabitPath.git
cd HabitPath
npm install
```

Add a `.env` in the root:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Then:

```bash
npx expo run:ios
```

This needs a development build rather than Expo Go, since it uses native modules (secure storage, the editor WebView, the widgets). On macOS, CocoaPods can fail on a locale issue — running `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` first fixes it.

## Layout

```
app/                    Expo Router screens
  (tabs)/habits/        habit list, new/edit habit, inbox
  (tabs)/paths/         path list and detail with heat map
  (tabs)/more/          journal, notes, assignments, countdowns, goals,
                        meal plan, rewards, settings
  auth/                 login, forgot/reset password
  onboarding.tsx        first-launch tutorial
components/             habit rows, assignment cards, journal pieces
hooks/                  useHabits, useAssignmentData, useAssignmentActions
lib/
  crypto/               journal encryption — key derivation, vault, keychain
  journal/              entry encryption, migration, offline cache
  notifications.ts      reminder scheduling within the iOS limit
  supabase/queries/     all database access
modals/                 detail and picker modals
targets/countdown-widget/  SwiftUI widgets (countdowns, meal plan)
utils/
  dateUtils.ts          all date math (day reset, week starts, formatting)
  habitUtils.ts         scheduling, visibility, status, streaks
```

## Status

[Live on the App Store](https://apps.apple.com/us/app/habitpath-daily-planner/id6758259207) (iPhone). In progress:

- A focus timer for time habits, with daily and weekly time goals
- A Live Activity on the lock screen for the running timer
- Data export and dark mode

## License

MIT — see [LICENSE](LICENSE).

Icons from [Icons8](https://icons8.com). Fonts are Apercu and Inter.
