# Storefront

A one-page list of affiliate links with category filters, search and sorting. It is plain HTML, CSS and JavaScript, served by GitHub Pages from the `main` branch.

## Add or change an item

Edit [`products.json`](products.json). The site updates a minute or two after you commit.

| Field | What it does |
| --- | --- |
| `name` | Item name (required) |
| `url` | Your affiliate link. Without one, the card says "Link coming soon" |
| `links` | Use instead of `url` when an item is sold in more than one place: a list like `[{"store": "TikTok Shop", "url": "…"}, {"store": "Amazon", "url": "…"}]`. The first one gets the main button. Add `"expires": "YYYY-MM-DD"` to hide a link after that day; TikTok Shop links stop earning after 100 days |
| `colors` | A list of color names. A color sold as its own listing can be `{"name": "Grey", "links": [ … ]}`, which turns the colors into buttons |
| `categories` | List of categories. New ones become filter buttons on their own |
| `store` | Shown on the button, as in "View at Amazon" |
| `price` | A number, used for display and price sorting. Leave it out to show no price; those items sort last, and the price sorts are hidden until at least one item has a price. Amazon links show "See price on Amazon" instead, because [Amazon's policy](https://affiliate-program.amazon.com/help/operating/policies) doesn't allow hand-typed prices; the number is still used for sorting |
| `added` | `YYYY-MM-DD`, used for Newest |
| `featured` | `true` puts it at the top of the Featured order |
| `note` | One line on why you like it |
| `image` | A path such as `images/backpack.jpg`, or left empty for a drawing. Use your own photos; Amazon restricts copying its product images |
| `example` | Marks a placeholder. Leave it out on real items |

## Link to one category

Add the category to the address: `?category=Filming`. Sorting works too: `?category=Filming&sort=price-low`.
