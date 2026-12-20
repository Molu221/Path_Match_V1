# Email features: privacy test plan

*Loïg, Dec 20, 2026. Turns the 10 rules in [`email-rules.md`](email-rules.md) into checks the team runs before any real
person connects a mailbox. The email features (link, sorter, tracker, features 6–8) are built by Clémence; this plan is what
they must pass. Nothing here needs the features to exist yet: the setup (part 1) can start now.*

**When to run it:** in full before the first test round with real people, then the short list (part 4) after every change to the
email code. **Who:** anyone on the team except the person who wrote the change. **Pass:** every check in part 3 passes. One
failure stops the round until it is fixed and the check is run again.

## 1. Setup

### Gmail (Google Cloud project "Path Match")

- [ ] OAuth consent screen: **User type External, publishing status "Testing"**. Never press "Publish app": that starts Google's
      verification (weeks, about US$15,000–75,000 for the security assessment).
- [ ] Testers added by hand under "Test users", **100 at most**. Keep the list in the team drive, not in this repository.
- [ ] Scope: `https://www.googleapis.com/auth/gmail.metadata` only. `gmail.readonly` is added only if the team decides headers are
      not enough (rule table in `email-rules.md`).
- [ ] Tell testers: in Testing mode Google ends the access after **7 days**, so they will be asked to reconnect each week.

### Outlook (Microsoft Entra app registration)

- [ ] Supported accounts: **personal Microsoft accounts** (outlook.com, hotmail.com, live.com).
- [ ] Delegated permission `Mail.ReadBasic` only; `Mail.Read` only on the same team decision as for Gmail.
- [ ] Concordia accounts: try one. If the university blocks third-party apps (expected), testers use a personal account.

### Test mailboxes (no real people yet)

- [ ] Two new Gmail accounts and one new Outlook account, used only for testing. Their passwords stay in the team password
      manager.
- [ ] Fill each with the **test set**: 20 job emails (2 per status: confirmation, assessment, interview, offer, rejection, plus
      unclear ones, in English and French), 20 other emails (bank, shopping, newsletter, a personal message, one with an
      attachment, one with a CV attached), and 1 email from an employer that is **not** about a job (a store receipt from a
      company the tester applied to).

## 2. What to record for each check

Date, tester, browser, mailbox (Gmail 1 / Gmail 2 / Outlook), build (commit id), result (pass / fail), and the evidence: a
screenshot with **no email content, token or address visible**, or the browser's network list. Any personal data that shows up
where it should not is an incident: follow [`incident-log.md`](incident-log.md) the same day.

## 3. The checks

| # | Rule | Check | Pass when |
|---|---|---|---|
| **Consent (rules 1 and 8)** ||||
| C1 | 1, 8 | Open the site with a fresh browser profile. | No mailbox is connected and nothing asks Google or Microsoft for access. |
| C2 | 1 | Open the email link screen. | It is its own screen, separate from the CV; the consent box is **not ticked**. |
| C3 | 1 | Press "Connect" without ticking the box. | Nothing happens except a message; no request leaves for Google or Microsoft (network list). |
| C4 | 1 | Press "Not now". | Find, the Top 10, All jobs and Grow all still work. |
| C5 | 1 | Read the consent text in English and in French. | It says what is read, why, how long it is kept, and how to stop, in plain words. |
| **Permissions (rule 3)** ||||
| P1 | 3 | Connect Gmail 1; read the Google consent screen. | It asks for **"View your email message metadata"** only (or read-only if decided), nothing to send, delete or manage. |
| P2 | 3 | After connecting, open Google Account > Security > Third-party connections > Path Match. | The listed access matches P1. |
| P3 | 3 | Same for Outlook (account.live.com/consent/Manage). | Only `Mail.ReadBasic` (or `Mail.Read` if decided). |
| P4 | 3 | Run the sorter, then look at the mailbox. | No email is moved, labelled, deleted, sent or marked as read (compare unread counts before and after). |
| **Only job emails, minimum data (rules 2 and 4)** ||||
| D1 | 2 | Run the sorter on the test set. | All 20 job emails are found or offered as "Is this about an application?"; none of the 20 other emails appears. |
| D2 | 2, 4 | Open the browser's storage (DevTools > Application) and any server copy. | Only sender, subject, date, employer, job title and status are stored. No body text, no attachment, no other email. |
| D3 | 4 | Check the network list while the sorter runs. | No attachment is downloaded; with `gmail.metadata` no body is downloaded. |
| D4 | 2 | The store receipt from an employer. | Not treated as an application (or asked about, and dropped on "No"). |
| D5 | — | Correct a wrong status by hand. | The correction is kept and the email is not re-sorted over it. |
| **Security (rules 7 and 9)** ||||
| S1 | 9 | Search the repository, the browser console, the Actions logs and any screenshot for the token. | No access or refresh token anywhere. |
| S2 | 9 | Look at the stored token (browser storage or server). | It is encrypted, not readable as plain text. |
| S3 | 7 | List every outside address the page calls while email features run (network list). | Only Google or Microsoft sign-in and mail APIs, plus Path Match itself: no analytics, ads or AI service gets email data. |
| **Stopping (rules 5 and 6)** ||||
| X1 | 6 | Press "Export my data". | A file downloads with everything stored about that mailbox, and nothing more. |
| X2 | 6 | Press "Disconnect". | The access disappears from the Google / Microsoft page of P2–P3 **at once**. |
| X3 | 6 | 24 hours after X2, check browser storage and any server copy. | **Nothing** about that mailbox is left. Record the time of X2 and of the check. |
| X4 | 6 | After X2, reload the site. | The site works and shows no email data; reconnecting asks for consent again (C2). |
| X5 | 5 | Set a test account's last sign-in to 91 days ago (or wait for the scheduled clean-up). | Its email data is deleted. |
| X6 | — | Gmail only: wait 7 days without reconnecting. | The site shows "Reconnect your mailbox" and keeps what it stored, without errors. |
| **Responsibility (rule 10)** ||||
| R1 | 10 | Ask a teammate to report a fake incident (a token pasted in a chat). | It is written in the private log the same day with every column filled. |

## 4. Short list after each change

C2, C3, P1, P4, D2, S1, X2, X3. If the change touches what is stored or the permissions, run the whole of part 3.

## 5. Before real testers (outside the team)

- [ ] Part 3 passed on all three test mailboxes, results saved in the team drive.
- [ ] Prof. Ali asked about research-ethics approval for testing with real CVs and emails (`email-rules.md`, "To decide").
- [ ] Each tester gets the consent text and the "Disconnect" steps before connecting.
- [ ] The team decisions in `email-rules.md` ("To decide together") are ticked.
