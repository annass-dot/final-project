# Low-fidelity wireframes

These wireframes were drawn before implementation to agree on layout and navigation. The implemented screens follow them, with responsive adaptations noted under each one.

## 1. Home / search (public)

```
┌──────────────────────────────────────────────────────────────┐
│ 🚗 SiarHub     Home  Browse  Sell  Login          [🔔] [☰]   │  header (☰ on ≤900px)
├──────────────────────────────────────────────────────────────┤
│              FIND YOUR NEXT CAR IN EGYPT                      │
│  ┌──────────┬──────────┬────────┬──────────┬──────────┐      │
│  │ Brand ▾  │ Model    │ Year ▾ │ Max price│ [Search] │      │  stacks vertically on mobile
│  └──────────┴──────────┴────────┴──────────┴──────────┘      │
├──────────────────────────────────────────────────────────────┤
│  Recently added                                               │
│  ┌────────┐  ┌────────┐  ┌────────┐                           │  3 → 2 → 1 columns
│  │ photo  │  │ photo  │  │ photo  │                           │
│  │ title  │  │ title  │  │ title  │                           │
│  │ price  │  │ price  │  │ price  │                           │
│  └────────┘  └────────┘  └────────┘                           │
└──────────────────────────────────────────────────────────────┘
```

## 2. Browse listings

```
┌───────────────┬──────────────────────────────────────────────┐
│ FILTERS       │ 128 cars          Sort: [Newest ▾]           │
│ Brand  [▾]    │ ┌──────┐ ┌──────┐ ┌──────┐                   │
│ City   [▾]    │ │ card │ │ card │ │ card │                   │
│ Cond.  [▾]    │ └──────┘ └──────┘ └──────┘                   │
│ Year ≥ [  ]   │ ┌──────┐ ┌──────┐ ┌──────┐                   │
│ [Reset]       │ │ card │ │ card │ │ card │                   │
│               │ └──────┘ └──────┘ └──────┘                   │
│               │        ‹ Prev   Page 2 of 15   Next ›        │  server-side pagination
└───────────────┴──────────────────────────────────────────────┘
  mobile: filters collapse above the grid
```

## 3. Car details

```
┌──────────────────────────────────────────────────────────────┐
│                 [ main photo — click to zoom ]               │
│  [thumb][thumb][thumb][thumb]                                 │
├────────────────────────────────────────┬─────────────────────┤
│ Toyota Corolla 2020 — Automatic        │ ┌─────────────────┐ │
│ 950,000 EGP                            │ │ (avatar) Seller  │ │
│ ┌────┬────┬────┬────┐ spec grid        │ │ ⭐ 4.5 (12)      │ │
│ └────┴────┴────┴────┘                  │ │ [📞 Show number] │ │
│ Description …                          │ │ [💬 Chat]        │ │
│ Seller reviews                         │ └─────────────────┘ │
│  ★★★★☆ "Honest seller"                 │ [🤍 Save car]       │
│  [Rate this seller form]               │ ⚑ Report listing    │
└────────────────────────────────────────┴─────────────────────┘
  mobile: side column moves below the description
```

## 4. Staff dashboard (moderator / admin)

```
┌────────────┬─────────────────────────────────────────────────┐
│ Admin   🔔 │ Admin overview          [↻ Refresh] [Email me]  │
│ ▣ Overview │ ┌──────┐┌──────┐┌──────┐┌──────┐                │  KPI cards (4 → 2 cols)
│ ▢ Listings │ │Users ││Active││Pending││Reports│               │
│ ▢ Reports  │ └──────┘└──────┘└──────┘└──────┘                │
│ ▢ Users*   │ ┌──────────────────────────────────┐            │
│ ▢ Audit*   │ │  line chart: listings per month   │            │
│ ▢ Messages │ └──────────────────────────────────┘            │
│ ▢ Settings │ ┌───────────────┐ ┌───────────────┐             │  charts 2 → 1 column
│            │ │ doughnut      │ │ bar: brands   │             │
│ ⌂ Site     │ └───────────────┘ └───────────────┘             │
│ ⎋ Logout   │                                                 │
└────────────┴─────────────────────────────────────────────────┘
 * admin only.  Tablet: sidebar → icon rail.  Phone: bottom navigation bar.
```

## 5. Moderation queue

```
┌──────────────────────────────────────────────────────────────┐
│ Listings moderation                                           │
│ [Search……] [Status▾] [City▾] [Min] [Max] [Sort▾] [Reset]      │  debounced live filtering
│ 13 listing(s) found                                           │
│ ┌────────────┬────────┬──────┬────────┬────────┬───────────┐ │
│ │ Car        │ Seller │ City │ Price  │ Status │ Actions   │ │
│ ├────────────┼────────┼──────┼────────┼────────┼───────────┤ │
│ │ Kia Cerato │ Sara Z │ Giza │505,000 │Pending │[Approve]  │ │
│ │            │        │      │        │        │[Reject]   │ │  reject → modal with reason
│ └────────────┴────────┴──────┴────────┴────────┴───────────┘ │
│                    ‹ Prev  Page 1 of 1  Next ›                │
└──────────────────────────────────────────────────────────────┘
```

## 6. Messages (real-time)

```
┌───────────────────────┬──────────────────────────────────────┐
│ (img) Salma Nabil  ②  │ ‹ Salma Nabil · Peugeot 3008         │
│      Peugeot 3008     │ ─────────────────────────────────────│
│      "Is the price…"  │  ┌──────────────────┐                │
│ (img) Omar Fathy      │  │ Hi, is it still… │                │
│      BMW 320i         │  └──────────────────┘                │
│                       │                ┌─────────────────┐   │
│                       │                │ Yes, it is!     │   │
│                       │                └─────────────────┘   │
│                       │  typing…                             │
│                       │ [ Write a message…        ] [Send]   │
└───────────────────────┴──────────────────────────────────────┘
  mobile: list and thread are separate screens (‹ back button)
```
