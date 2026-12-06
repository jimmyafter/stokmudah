# StokMudah

Home stock tracking for Malaysian households: what you have, how much is left, what expires soon, and what to buy next payday. English and Bahasa Melayu.

Built with Expo (SDK 58) and Expo Router.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` / `i` for an emulator. Check types with `npm run typecheck`.

## What works today

- **Home:** stock health ring (the whole "Your home stock" card opens My stock when tapped), "use first" list and an Add an item button with a plus icon (it opens the camera on Barcode, where you can also swipe to Receipt or AI Scan). While nothing is close to expiring, a walking potato fills the space below the button with a speech bubble that nudges you to My garden (plant a seed, water it, or start again, depending on your plant); tapping the bubble or the potato opens the garden. Once "use first" items appear, the potato and bubble go away. Updating stock lives in the item sheet (Update stock). With no items yet it shows a larger animated empty box above "Nothing here yet" and a single "Add your first item" button (plus icon) instead of Add an item.
- **Stock:** search, item detail with batches and expiry dates. Two filter rows work together: places (All, Kitchen, Bathroom and your own) sit in one row that swipes sideways, and below it the status chips Low (amber dot), Expiry soon (red dot) and Finished (grey dot); tap a status again to clear it, or tap All to clear everything (All is highlighted only when no place and no status is chosen). "Kitchen" plus "Low" shows the low items in the kitchen.
- **Finished:** an item with 0 packs is "Finished" (Malay: Habis), not "Low". It has an empty level bar and a red badge, is suggested on the shopping list with the reason Finished, and still counts with "running low" in the home ring and the low-stock reminder. "Low" now means some left but running short.
- **Add item (centre camera button):** scans a barcode, looks it up on Open Food Facts, then you confirm packs, how full it is, the expiry date (a swipeable row of quick chips, or typed in manually with a faded DD/MM/YYYY guide that stays while you type, right below the slider), category, place and price. "Counted in" is also a single swipeable row, with a fade on the right edge that shows there is more. Expiry dates are entered by hand; there is no expiry-photo mode. If the barcode is unknown you type the name once. Adding the same item again creates a new batch. If you tap Cancel, press the back button or swipe back after entering anything (a scanned item counts too), a "Discard this item?" sheet asks first; an empty form and a saved item leave without asking. While you type the name, items you already track appear under it as "You already have these. Tap to reuse"; the form scrolls by itself (keyboard up or not) so that list is fully visible above the Save item bar, never going further than putting the Name field at the top.
- **Count stock:** level slider or exact number, one item at a time. The batches are kept in step with the count (soonest-expiring batches shrink first; extra packs become a batch with no expiry date, listed in the summary). The summary also lists items used faster than expected.
- **Weekly use:** every pack taken off in Update, Throw away, and count that finds fewer packs is logged (120 days kept). The item sheet shows a four-week bar chart of packs used, an average per week and an estimate of when it runs out. The estimate appears only after about two weeks of history; until then it says there is not enough data. Thrown-away packs are counted separately and not in the average.
- **First-items celebration:** a full-screen success screen (confetti plus the jumping mascot Lottie animation in `assets/animations`, haptic, respects reduce-motion) shows once, right after the second new item is saved. It replaces the usual saved toast that time. It never shows for people who already have two or more items.
- **Shopping list:** built from items that are low or about to expire, plus anything you add. Send it on WhatsApp to up to 3 saved contacts, or to a group through the WhatsApp picker. Each line has a small − and + to change how many to buy (1 to 99); the RM estimate and the WhatsApp message follow it. A changed number is only for this trip: it is not remembered as the item's usual quantity, and it resets when you restock the item. Items you added yourself show "Yours · swipe left to remove": swipe the row left to reveal a red Remove button (long-press also removes, and screen readers get a Remove action); an Undo message puts the item back in the same place. "Add another item" opens a name box with a close button; closing the keyboard with nothing typed puts the dashed button back.
- **Settings:** language, payday, WhatsApp contacts, reminder switches.
- **About (Settings, last row):** one slim "About StokMudah" row showing the version. It opens a sheet with the version, "Report a problem" and "Suggest an idea" (both open an email to support@stokmudah.com with a template and the app version, phone, system, plan and language filled in, never any stock), "Chat on WhatsApp" (+60 11-3375 4814) and the line "Proudly made in Malaysia" with a small flag. Code: `src/components/about-sheet.tsx`, `src/lib/support.ts`.
- **Insights:** your real spending. Every purchase (from Add an item, a receipt, or more packs in Update stock) is saved with its date, price per pack and category (`purchases`, kept 13 months, part of backup and restore), so it still counts after the pack is used up. The green card shows what you spent this month and the difference from last month; below are spending by category (this month), the last 6 months as bars (the current month is darker), and a yellow card with what you threw away this month (packs × the item's last price). Purchases with no price are left out of every total, and a small note says how many. There is no month picker. Purchases made before this version are not counted. With nothing recorded yet, an empty state shows the walking potato, an Add an item button and a **See an example** link; the example shows sample numbers under a yellow "Example numbers, not yours" bar with a Back to my data link. Code: `src/lib/insights.ts`, `src/app/(tabs)/insights.tsx`.

Data is stored on the device with AsyncStorage. A fresh install starts empty after onboarding (Settings still has "Reset to demo items" for looking around).

## Not built yet

- Real payments. The Premium screen is built, but the Continue button only explains that billing is switched on in a store build (see below).
- Sign-in (each install uses an anonymous account for AI quota).
- Sync across devices.

## Free plan, Premium and first run

- **Free limits:** 40 tracked items (adding to an item you already track never counts) and 10 AI scans a month, enforced on the server. Premium is 150 scans a month and no item cap.
- **Paywall:** opens when you hit the item cap or run out of scans, and from Settings, Plan. Prices shown are RM 79 a year and RM 9.90 a month. There is no billing yet: connect RevenueCat or the store billing in a development or store build, then call `setPlan('premium')` from the purchase result. In development builds the paywall has a "Preview Premium (testing only)" button. Note that the preview only lifts the item cap; the AI scan limit is set on the server in `profiles.plan`.
- **Backup and restore (Settings > Backup):** "Back up now" writes one JSON file (items with their small photo thumbnails, places, contacts, settings, usage history) and opens the phone's share sheet, so it can be saved to Files or iCloud Drive or sent on WhatsApp. "Restore from backup" picks a file, checks it is a StokMudah backup (and not from a newer app version), shows a preview, then either **Replace everything** or **Merge** (adds only items not already there). The plan and the large photo files are not included. "Last backup" shows in Settings. Uses `expo-sharing` and `expo-document-picker` (run `npm install` after pulling). Code: `src/lib/backup.ts`, `src/components/restore-sheet.tsx`. Home shows one slim reminder row ("Back up your stock list. You can also find Backup in Settings.") when there are 5 or more items and no backup has been made; tapping the cross hides it for good. "Clear everything" first offers "Back up first".
- **Home shopping card:** the "Your list is ready" card has a one-line title, with the list size and the View list button on the row below. It has no minimize button.
- **My garden (tap the slim "My garden" row under the health card, the potato's bubble, or Settings > My garden):** the row's status line follows the plant (day count, water today, watered today, thirsty, plant a new seed). a small habit game. Plant a seed and water it once a day by holding the button for 3 seconds (the button fills like a progress bar and a watering can pours on the plant). After 30 days of watering it is a full tree. Miss 3 days in a row and it dies (it looks thirsty after 1 or 2 missed days); you can plant a new seed any time. It keeps a streak, a longest streak and a count of trees grown, sends a daily 8:00 reminder while a plant is growing (switch on the garden screen), and is included in backups. Screen readers and reduce-motion get a plain tap instead of the hold. Rules live in `src/lib/garden.ts`, the picture in `src/components/garden/plant-scene.tsx` (react-native-svg, no extra assets).
- **Onboarding:** six screens on first launch: snap it and language, ways to add items (barcode, AI capture, receipt, manual), why expiry dates matter, payday, your name, and an all-set screen with a dancing Lottie character and confetti. Every screen after the first has a back arrow; Skip jumps straight home. It always ends on an empty Home. People who already had data skip it. The name you give is used in the Home greeting and can be changed in Settings. Settings has a "Replay onboarding" button that opens the same screens again (Close in the corner, back arrow throughout); finishing it only updates language, payday and name, and never touches items. The name screen uses a green mushroom Lottie animation (`assets/animations/mushroom.json`).

## Item photos

Every item can have a thumbnail: take one or pick one from the gallery with the photo tile in the add form, or tap the picture on the item sheet to change or remove it. Photos are squared, shrunk to about 6 KB and stored on the device only. Item-mode AI scans set it automatically. Taking a photo this way does not use an AI scan.

## Reminders

Near-expiry, running-low and weekly-count reminders are scheduled on the phone itself (expo-notifications), rebuilt whenever stock or the switches change. They work offline. The reminder switches for expiry and running low are on by default, so the phone's permission prompt appears by itself as soon as there is stock (only if the phone has never been asked; a "no" is not asked again, and Settings explains how to allow it later). Turning a switch on also asks. The Android channel is created before anything is scheduled. They are local reminders, not server push, so they refresh when the app is opened.

## AI photo scan

The camera has three modes, in this order: **Barcode**, **Receipt** (receipt or shopping haul) and **AI Scan** (photo of the product). Tap a mode button or swipe sideways on the camera to switch (swipe left for the next mode, right for the previous; it stops at the ends, gives a light haptic tick, and is ignored while a lookup or scan is running). Receipt and AI Scan share one monthly pool of AI scans (10 free, 150 Premium), and both show a small note under the mode buttons with the plan and how many scans are left (amber at 3 or fewer; at 0 the shutter is dimmed and "Get more scans" opens the paywall). The count comes from the server, so offline the note shows only the monthly limit. Photos are shrunk on the phone, sent to the `scan` Supabase Edge Function, which calls an Anthropic vision model and returns JSON. An Item photo also reads a visible expiry date, and a small thumbnail is saved with the item and shown in lists. Receipt results open a review list; nothing changes stock until you confirm, and low-confidence lines start unticked.

Limits are enforced on the server: 10 scans a month on the free plan, 150 on premium (`profiles.plan`). A failed AI call refunds the scan.

One-time setup in the Supabase project `fywgvppbvisvchwbyffz`:

1. Authentication, Sign In / Providers: switch on **Anonymous sign-ins**.
2. Edge Functions, Secrets: add `ANTHROPIC_API_KEY`. Optionally add `ANTHROPIC_MODEL` to change the model (default `claude-sonnet-5-5`).

The app reads the project URL and publishable key from `.env` (public values only). The Anthropic key never goes in the app.

Applied schema: `supabase/migrations/0002_ai_scan.sql` (usage counter and profiles). `0001_init.sql` is the planned sync schema and is not applied.

## Project layout

```
src/app          routes only (tabs, camera, count, settings, item/[id])
src/components   shared UI
src/lib          pure logic: stock status, shopping list, WhatsApp links, dates
src/store        app state and storage
src/i18n         English and Bahasa Melayu strings
src/data         demo data
supabase         migrations and functions/scan (the deployed edge function)
```

## Before a store release

- Replace the default Expo app icon and splash image in `assets/`.
- Set `ios.bundleIdentifier` and `android.package` in `app.json`.
- Choose a licence for the repository.

- **Enlarge photos:** tap an item's thumbnail (in lists or the item sheet) to view it full screen. A larger copy is kept on the phone next to the small thumbnail.
- **Units:** when adding an item choose Pack (default), Carton (whole), Kg, Piece or Litre. Carton asks how many packs are in one carton and stocks the total in packs.
- **Places:** besides Kitchen, Bathroom and Store room, you can add your own place (for example "Mom's house") from Add item or the item edit sheet. Added places can be renamed or removed with "Manage places"; items in a removed place move to Store room. They also work as Stock filters and as sections in the shopping list.
- **Saved message:** after saving an item or confirming a receipt, a short message appears above the tab bar ("Fresh milk 1L added · 24 packs") with an Undo button. It disappears by itself after 4 seconds.
- **Change the unit later:** the item edit sheet has a "Counted in" row, so an older item can be switched to Pieces (or any other unit).
- **Counted by piece:** items counted in Pieces (for example a box of eggs) have no "how full" slider. The number is the whole story, so Update shows only the packs stepper, so the count is the whole story (10 eggs, use one, 9).
- **Update (replaces Count now, Bought more and Used it):** the item sheet has a full-width **Update stock** button (thin up and down arrows icon), with a plain red text button under it, "Throw away 1 pack" (bin icon, the item's own unit), and a small line saying it counts as wasted, not used. The info row on top (Open pack, Current packs, Units left) is plain text, not boxes. Tapping Update opens Update stock as its own full-height sheet over the item sheet (`src/app/update/[id].tsx`), so the whole panel shows without scrolling; the grabber still drags it down or away, and with unsaved changes it asks first (Cancel, the Android back button, and an iPhone swipe-down; on Android a drag-down closes the sheet without asking, because Android cannot stop a sheet that has started closing, so the numbers, expiry and price you had set are kept in memory and come back for 10 minutes the next time Update is opened for that item, with a yellow "Your unsaved changes were kept" bar and a Start over link; Save, Cancel and Discard clear them, and they are dropped if the item's pack count changed in the meantime). After saving a reduce, the Used it animation plays on that sheet and it closes with the Undo message. Update opens a dark green card, "Add or reduce packs?", with a large stepper that starts at the current number. The panel works out what the change means: **more packs** = bought more (a pulsing box says "You've just added N new packs" and asks for the expiry date and price; saved as a new batch, with Undo); **fewer packs** = used (logged as used, counts in Weekly use; reducing by several packs, such as 5 to 2, logs that many in one go; the open-pack slider shows and starts at Full because the next sealed pack becomes the open one); **same packs but a different open-pack level** = a recount. Items counted by piece show only the packs stepper. The summary line and the Cancel / Save update buttons are pinned at the bottom of the sheet while the panel scrolls. Save stays grey until something changes. All wording in Update follows the item's own unit: "Add or reduce bottles?", "You've just added 1 new bottle", "Open bottle", and the animation label ("−2 bottles"); in Malay: pek, biji, botol. "Add to list" is a small cart icon above the edit pencil. The expiry choices (None, 3 days, 1 week…) sit in one row that swipes sideways, with a fade on the right edge. The − and + are drawn from bars so the sign is exactly centred; holding one keeps stepping (130 ms apart, then 60 ms after eight steps, with a tick each step; it stops at 0 and 99); pressing one shrinks it and springs back, gives a light haptic tap, and the number pops. **Leaving with unsaved changes** (Cancel, Android back or swipe-back) asks "Discard this update?" with a big green Keep updating and a plain red Discard; with no changes it just closes. Code: `src/components/update-stock.tsx`. The full-stock Count screen (`src/app/count.tsx`) is no longer linked from the item sheet.
- **Delete item:** the "Delete item" link at the bottom of the item sheet asks first ("Delete {name}?", big green Keep item, red Delete) because it also removes the item's batches and usage history and cannot be undone. The same confirm sheet (`src/components/confirm-sheet.tsx`) is used for the Add item "Discard this item?" warning.
- **Used it animation:** reducing packs in Update and saving dims the screen for about a second while a one-colour line hand slides in from the right, takes the pack and slides away with it, with a short "−1 pack" (or "−3 packs") under it, played once however many packs went. Tap anywhere to skip; it is skipped when the phone's reduce-motion setting is on. Drawn with react-native-svg and Animated (`src/components/used-animation.tsx`), no image files.
- **Throw away animation:** the same overlay with a deep red dim: the pack outline tumbles into a small bin, the lid opens and shuts, and "−1 pack thrown away" shows briefly. Same rules: tap to skip, skipped with reduce-motion. Both animations live in `src/components/used-animation.tsx` (`kind` is used or thrown).
- **Undo for a reduce in Update and Throw away:** when the animation ends, a message such as "Fresh milk: 1 used · 1 left" (or "3 used") appears with Undo. Undo restores the item's count, open-pack level and batches and removes the usage event, so Weekly use stays correct. If the item had nothing left, nothing happens and no message shows.
- **Message bars (toasts):** every message that floats above the tab bar (added, updated, used, thrown away, with Undo) is a yellow bar with dark amber text, an amber outline and an underlined Undo, so it is easy to see. Defined once in `src/components/toast.tsx`.
