# ISS AIMS restyle (userscript)

A Violentmonkey userscript that shows the AIMS **test site** (isstest.aimsapp.com) in the ISS Design System: a side menu grouped by job with Settings and the account at the bottom, the same layout on every page, and summaries for Applications, Enrolments, family records, Places (intakes) and Contracts.

- Restyles and rearranges only. Every button it adds clicks AIMS's own button; the script saves nothing itself and holds no data, passwords or tokens.
- Delete, Archive, putting a contract back to Pending, rejecting a contract, cancelling an enrolment and generating contracts in a batch need a second click.
- If AIMS changes its pages, the script steps aside and AIMS shows as normal.

## Install
1. Install Violentmonkey in Chrome and turn on **Allow User Scripts** in its extension details.
2. Live AIMS (iss.aimsapp.com): open [iss-aims-restyle.live.user.js](https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.live.user.js) and press **Install**. It is released only after the same code ran on the test site (`tools/promote.js`, log in RELEASES.md).
3. Test site (isstest.aimsapp.com): [iss-aims-restyle.user.js](https://raw.githubusercontent.com/liangyinh-iss/iss-aims-userscript/main/iss-aims-restyle.user.js). New versions arrive here first.

Violentmonkey updates each install from this repository. To turn the restyle off at once, switch the script off in Violentmonkey.

Google Drive is a trademark of Google LLC.
