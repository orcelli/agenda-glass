# Agenda Glass

**English** · [Português](README.pt-BR.md)

A small, glassy desktop widget for **Windows** and **macOS** that shows your upcoming **Google Calendar** events and your **Google Tasks**, reminds you before events, and refreshes itself.

<!-- download -->
<p>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-Windows-x64.zip"><img alt="Download for Windows" src="https://img.shields.io/badge/Download_for_Windows-x64_·_zip-2b6fd6?style=for-the-badge&logo=windows&logoColor=white"></a>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-macOS.dmg"><img alt="Download for Mac" src="https://img.shields.io/badge/Download_for_Mac-Intel_+_Apple_Silicon_·_dmg-2b6fd6?style=for-the-badge&logo=apple&logoColor=white"></a>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest"><img alt="Latest version" src="https://img.shields.io/github/v/release/Orcelli/agenda-glass?style=for-the-badge&label=version&color=1b2233"></a>
</p>

**Download:** click a button above, or grab the latest zip (Windows) or dmg (Mac) from the [Releases](https://github.com/Orcelli/agenda-glass/releases) page (every version is there, with what changed). Then follow [Install](#install) below. Free and open source.
<!-- /download -->

<!-- telas -->
![Agenda Glass: upcoming events, creating an event and tasks](docs/images/screens-en.png)

![Deleting an event with confirmation, editing a task and setting a reminder](docs/images/acoes-en.png)
<!-- /telas -->

## Features

- **Upcoming events** for today and the next 14 days. The next one is highlighted ("In 25 min", "Now").
- **Free time** between events ("Free · 1 h 30"), for gaps of 15 minutes or more.
- **Click an event** to open it in Google Calendar.
- **Create an event** right in the widget: **+** button or **Ctrl+Alt+N** (**⌘⌥N** on Mac) from anywhere opens a small form (title, date, time, calendar). No browser needed.
- **Delete an event**: hover it, click the trash can and confirm. For a repeating event, only that occurrence is deleted.
- **Reminders**: click the **bell** on an event and pick 5, 10, 15, 30 min, 1 h or any time. You get a system notification.
- **Tasks**: the **Tasks** button shows your Google Tasks (overdue, today, upcoming, no date). Click the circle to complete one, click the task to edit it (title, notes, date), **+** to add one, or the trash can to delete it.
- **Pin** it on top of all windows, or let it sit on your desktop. Drag it anywhere; it remembers the spot.
- Lives in the **system tray** on Windows or the **menu bar** on Mac (no taskbar or Dock icon), **opens when you log in**, and refreshes every 3 minutes and after sleep.
- **English and Portuguese**, following your system language (you can change it in the tray menu).
- **Private by design**: it only changes your calendar and tasks when you ask (create, edit, delete), and your keys and login are stored encrypted on your PC. Nothing is sent anywhere except to Google.

## Install

You need Windows 10 or 11 (64-bit) or macOS 12 or later (Intel or Apple Silicon), and a Google account. The first setup takes about 15 minutes, and you only do it once.

### 1. Download and open

**On Windows:**

1. Download **[Agenda-Glass-Windows-x64.zip](https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-Windows-x64.zip)** (from the [Releases](https://github.com/Orcelli/agenda-glass/releases) page).
2. Right-click the zip › **Extract All…** and choose a permanent folder, for example `C:\Apps`. Don't leave it in Downloads.
3. Open the **Agenda Glass** folder and double-click **`Agenda Glass.exe`**.
4. If Windows shows **"Windows protected your PC"**, click **More info** › **Run anyway**. This appears because the app is not code-signed (signing certificates are paid). It only happens once.

**On Mac:**

1. Download **[Agenda-Glass-macOS.dmg](https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-macOS.dmg)**. One file works on Intel and Apple Silicon Macs.
2. Open the dmg and drag **Agenda Glass** onto **Applications**.
3. Open **Agenda Glass** from Applications. macOS says it *can't be opened* because it's from an unidentified developer (the app is not notarized; that needs a paid Apple account). Click **Done**, then go to **System Settings › Privacy & Security**, scroll down and click **Open Anyway** next to Agenda Glass. It only happens once.
4. The widget has no Dock icon: look for the **calendar icon in the menu bar**, at the top of the screen. Click it to show or hide the widget; right-click (or Control-click) it for the menu.

> On Mac this is a floating desktop widget plus a menu bar icon, not a Notification Center widget (those need a native Swift app).

The widget opens in the top-right corner of your screen and shows a **setup screen with 4 steps**.

### 2. Create your free Google keys

Google only lets an app read your calendar if it has its own keys. You create them yourself, for free, in your own Google account. Nobody else uses them.

In the widget, each step is a button that opens the right Google Cloud page. Do them in order, signed in with the **same Google account as your calendar**:

<!-- tela-config -->
<img src="docs/images/setup-en.png" alt="Setup screen" width="300" align="right">
<!-- /tela-config -->

1. **Create the project and enable Calendar and Tasks.** Choose **Create project**, name it `Agenda Glass`, then click **Next** and **Enable**. (First time in Google Cloud? Accept the terms. No credit card is needed.)
2. **Set up access.** Click **Get started** and fill in: App name `Agenda Glass` · User support email: yours · Audience: **External** · Contact email: yours. Accept the policy and click **Create**.
3. **Allow your email.** On the **Audience** page, under **Test users**, click **+ Add users**, enter your Gmail address and **Save**. Skipping this causes *"Error 403: access_denied"*.
4. **Create the keys.** Click **+ Create client** › Application type **Desktop app** › **Create**. Copy the **Client ID** and the **Client secret** into the widget and click **Save and connect**.

> ⚠️ Google shows the client secret only once. Click **Download JSON** to keep a copy.

<br clear="right">

### 3. Allow access

1. Your browser opens the Google sign-in page. Choose the same account.
2. You will see **"Google hasn't verified this app"**. That's expected, because the app is yours. Click **Advanced** › **Go to Agenda Glass (unsafe)**.
3. Leave **all boxes checked** (see your calendar, create and delete events, see and edit your tasks) and click **Continue**.
4. When you see **"All set!"**, close the tab. Your events appear in the widget within seconds.

> While your Google project is in **Testing** mode, Google asks you to sign in again **every 7 days**. The widget shows a **Connect** button; one click and you're back.

## How to use

| To… | Do this |
|---|---|
| Move the widget | Drag it by any empty area. |
| Open an event | Click it. |
| Create an event | **+** button or **Ctrl+Alt+N**, fill in the form, **Create event**. |
| Delete an event | Hover it, click the **trash can**, then **Delete**. |
| Set a reminder | Click the **bell** on an event and pick a time. |
| See tasks | Click **Tasks**. Click **Calendar** to go back. |
| Complete a task | Click the circle next to it. |
| Add, edit or delete a task | On the tasks screen: **+** to add, click a task to edit, **trash can** to delete. |
| Keep it on top | Click the **pin**. |
| Show or hide it | Click the tray icon (Windows: near the clock, maybe under the **^** arrow; Mac: in the menu bar). |
| More options | Right-click the tray icon: refresh, reminders, start with Windows / open at login, language, Google account, quit. |

**Reminder modes** (tray icon › **Reminders**): every event, only events you mark with the bell (default), or follow your Google Calendar reminders. A time set on an event's bell always wins.

## Troubleshooting

| Problem | Fix |
|---|---|
| *"Error 403: access_denied"* in the browser | Add your Gmail under **Test users** (setup step 3), then click **Try again**. |
| *"Error 401: invalid_client"* | The secret was pasted wrong. Tray icon › **Google account** › **Change Google Cloud keys** and paste again. |
| *"The Google Calendar/Tasks API is not enabled"* | Click **Enable the API** in the widget, then **Enable** in Google Cloud. Wait a minute and click **Try again**. |
| No notifications | Tray icon › **Reminders** › **Send a test notification**. If nothing shows, turn on notifications for Agenda Glass in **Windows Settings › System › Notifications** and check **Do not disturb**. |
| A calendar is missing | In Google Calendar, make sure that calendar is checked under **My calendars**. |
| The widget disappeared | Click its tray icon near the clock. |
| Ctrl+Alt+N does nothing | Another app uses that shortcut. Use the **+** button. |
| Mac: *"Agenda Glass is damaged"* or it won't open | Use **System Settings › Privacy & Security › Open Anyway** (install step 3). If it still refuses, run `xattr -cr "/Applications/Agenda Glass.app"` in Terminal and open it again. |
| Mac: the keychain asks for a password | macOS asks once to let Agenda Glass use the keychain, where your login is stored encrypted. Type your Mac password and click **Always Allow**. |

**Start over:** quit from the tray, delete the folder `%APPDATA%\Agenda Glass` (Windows: paste it in the File Explorer address bar; Mac: `~/Library/Application Support/Agenda Glass`) and open the app again.

**Update:** quit from the tray, download the new zip and extract it over the old folder, replacing the files. Your keys, login and settings are kept.

**Uninstall:** uncheck **Start with Windows** (Mac: **Open at login**) in the tray menu, quit, then delete the app (folder on Windows, `Agenda Glass.app` on Mac) and the settings folder above.

## Privacy and security

- The app talks **only to Google**, using your own keys. There is no server, no tracking, no analytics.
- The app only changes your calendar or tasks when you do it in the widget (create, edit, complete, delete). Deleting always asks for confirmation.
- Signed in before version 1.7? Creating or deleting asks you to **Connect again** once, to allow editing.
- Your keys and Google login are encrypted with Windows (Electron `safeStorage`) in `%APPDATA%\Agenda Glass`.
- Sign-in uses OAuth 2.0 with PKCE through your own browser. The app never sees your password.

## Build from source

Requires [Node.js](https://nodejs.org) LTS.

```bash
git clone https://github.com/Orcelli/agenda-glass.git
cd agenda-glass
npm install
npm start          # run it
npm run build      # build Windows app into dist/win-unpacked
npm run build:mac  # build the Mac dmg (run it on a Mac; GitHub Actions does it for each release)
npm run instalar   # build and install it into app/ (close the widget first)
npm run atualizar  # copy only the code into app/; the open widget restarts by itself
```

Instead of pasting the keys in the widget, you can copy `.env.example` to `.env` and fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

| File | What it does |
|---|---|
| `main.js` | Window, tray menu, reminders, auto-start, shortcut. |
| `calendar.js` | Google sign-in (OAuth + PKCE), encrypted storage, Calendar and Tasks API calls. |
| `preload.js` | Safe bridge between the widget screen and the app. |
| `renderer/` | The widget screen: `index.html`, `styles.css`, `app.js` and texts in `i18n.js`. |

Built with [Electron](https://www.electronjs.org). Code comments are in Portuguese.

## License

[MIT](LICENSE). Not affiliated with Google. Google Calendar and Google Tasks are trademarks of Google LLC.
