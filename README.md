# Budget 2027

A simple monthly budget and savings tracker, in AED. Made with React, HTML, CSS and JavaScript. No login.

## Put it online with Render

1. Upload everything in this folder to a GitHub repository.
2. In Render, click **New > Static Site** and connect the repository.
3. Fill in:
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Click **Deploy Static Site**. You get a link ending in `onrender.com`.

## Run it on your computer (optional)

Install [Node.js](https://nodejs.org) version 22 or newer, open a terminal in this folder, then:

```
npm install
npm run dev
```

Open the link it prints. The page updates by itself when you save a file. Double-clicking `index.html` will not work, because React code has to be built first.

## Change things yourself

You can edit a file right on GitHub: open it, click the pencil, then **Commit changes**. Render rebuilds the site by itself.

| I want to change... | Open this file |
|---|---|
| Page colours, fonts, spacing | `styles.css` (colours are at the top) |
| Chart colours, starting categories, currency | `config.js` |
| The month page | `MonthPage.jsx` |
| Fixed Costs and Spending tables | `BudgetTable.jsx` |
| Savings goals | `SavingsGoals.jsx` |
| Charts | `Charts.jsx` |
| 2027 at a Glance | `YearPage.jsx` |
| The purchase popup | `AddPurchase.jsx` |
| The month picker | `MonthPicker.jsx` |
| Any calculation | `calculations.js` |

`App.jsx` holds the data and switches between pages. `storage.js` saves it.
To check the maths after changing it, run `npm test`.

## Using it without internet

Open the site once with internet. When the bottom of the page says "Works without internet", it is ready. After that it opens offline, and what you type is saved as usual.

`offline-worker.js` does this, and `offline-plugin.js` adds it when the site is built. When you change the site, phones with internet pick up the new version the next time they open it.

## Where your numbers live

In the browser you typed them in, on that device. They are never sent anywhere.

- Phone and laptop do not sync. Use **Backup** to export on one and import on the other.
- Export a backup once a month. Clearing the browser's site data deletes your numbers.
- Do not upload backup files to GitHub, because they contain your numbers.

## How it calculates

- **Left** = budget - actual
- **Left to Spend** = last month's Left to Spend + income received - fixed costs - spending - money saved + (savings released by a purchase - price paid)
- **Bank balance** = Left to Spend + savings for goals not yet bought
- **Suggested this month** = (price - saved in earlier months) / months remaining, counting this month and the buy-by month
- **Saved before now** is money already in your bank account, so it moves out of Left to Spend and into the goal.
- Names and budgets carry into later months and never change earlier ones. They stop at a later month where you typed something different.
