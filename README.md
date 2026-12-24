# Crochet stall

Website for a one-person crochet stall. This is the preview: three looks to choose from, order tracking, a back office and a page of ideas.
The name "Gola", the pieces, the prices and the orders are all stand-ins. Orders are saved only in the visitor's own browser.

| Page | What it is |
|---|---|
| `index.html` | Start page: choose a look |
| `blanket.html`, `stall.html`, `single.html` | The three looks |
| `track.html` | Order tracking and feedback |
| `backoffice.html` | Orders, weekly slots, feedback, visitors, Excel, settings |
| `faster.html` | Animated guide for the owner: how to make more in a week |
| `ideas.html` | Next steps, costs, questions for the owner |

## Change things

- Name, pieces, prices, colours: `js/config.js`
- Queue rules (slots, weeks off, late orders, Excel file): `js/queue.js`, tested by `npm test`
- Crochet drawings: `js/yarn.js`

Run it with `npm start`, then open http://localhost:8080. There is no build step.

## Going live

`js/store.js` is the only file that knows where data is kept. The real site replaces it with calls to a Cloudflare Worker and a D1 database, which runs the same `js/queue.js`.
Before that, the back office needs a sign-in, and the `noindex` line comes out of the chosen page.
