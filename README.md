# Roofdays

**Can a wet year leave a school garden dry for 106 days in a row?**

[Run the experiment](https://qhuynguyen0812-cyber.github.io/roofdays/) · [Find a daily limit](https://qhuynguyen0812-cyber.github.io/roofdays/#capacity) · [Classroom activity](LAB.md) · [Data and credits](SOURCES.md)

In the Ho Chi Minh City example, the roof collects **121,024 L** over 2024. The sheltered nursery needs **36,600 L**. Yet a 2,000 L tank supplies only **71.1%** of that demand. Rain arriving after a dry spell cannot travel back in time, and a full tank loses the excess.

![The simulated school roof, design controls and daily water balance in Ho Chi Minh City](images/school.png)

## A tank can pass both years and still exceed a weekly limit

[Try a seven-day limit](https://qhuynguyen0812-cyber.github.io/roofdays/#week). Imagine the school can draw only 500 L of backup water over any seven consecutive days. The 9,000 L tank covers 90.20% of demand in 2024 and all of it in 2025. Yet the garden still needs **693.6 L from 6 to 12 April 2024**. That is 193.6 L more than the assumed limit.

| Tank | Highest seven-day backup | Windows above 500 L | Both goals met |
|---|---:|---:|---|
| 9,000 L | 693.6 L | 35 | No |
| 12,000 L | 587.2 L | 2 | No |
| 12,250 L | 337.2 L | 0 | Yes |

These 725 windows overlap. Six span New Year. Two windows can capture the same shortage. Select a size to see all seven daily amounts, then jump to the first day on the chart. The peak dates may change when the tank changes.

The model checks annual demand separately for each year and computes rolling totals in integer millilitres. Increasing storage cannot reduce the water available on any day under the same inputs, so neither rule can switch from passing to failing. The test suite also tries all 60 tank sizes using a separate water balance and direct sums for each week. The 500 L limit is an adjustable example, not a measured school capacity.

**Keep the tank fixed.** Select **12,250 L** in the [weekly comparison](https://qhuynguyen0812-cyber.github.io/roofdays/#week) and raise the limit to **700 L**. A smaller tank now meets both targets, but the selected tank stays in the table. Its peak is still 337.2 L. Try **337 L** and then **338 L**. The count above the limit changes from four windows to zero. Only the rule changed. The water balance stayed the same.

## What if the school already owns the 9,000 L tank?

[Keep the tank and change daily watering](https://qhuynguyen0812-cyber.github.io/roofdays/#capacity). Both designs below deliver more than 90% of the water from rain in each year. Only one stays within the same 500 L backup limit for every seven-day period.

| Daily demand | Tank share in 2024 | Tank share in 2025 | Earliest peak week | Peak backup | Windows above 500 L |
|---|---:|---:|---|---:|---:|
| 80 L | 97.87% | 100% | 25 Apr – 1 May 2024 | 496 L | 0 |
| 85 L | 95.64% | 100% | 20–26 Apr 2024 | 543.8 L | 12 |

Choose **Try 80 L/day** to put the marker on 25 April. The seven backup amounts are 80, 54.4, 80, 54.4, 80, 80 and 67.2 L. They add to **496 L**. Open **Find a daily limit for this tank** and lower the cap to 495 L. The largest passing amount drops to 75 L/day. Raise it by one litre and 80 L/day passes again.

The lab searches 57 daily amounts from 20 to 300 L/day in 5 L steps. Higher demand can only leave the same or less water for tomorrow. With identical collection, the fraction of demand supplied by the tank cannot increase, and daily backup cannot decrease. This makes a binary search possible. The tests cross-check the boundary against an independent daily calculation for every amount, five configurations, three cities and seven limits.

Try the same tank in Hà Nội. The limiting week for 110 L/day occurs in **April 2025**. The chart switches years automatically. The historical limit says how much water the model can supply under these rules. A teacher still needs to check how much water the plants require.

## A year-end report can miss the whole shortage

[Follow the December repair into January](https://qhuynguyen0812-cyber.github.io/roofdays/#carry). In the Ho Chi Minh City model, select **Through 2024**. Disconnecting the roof on 22–28 December adds zero litres of backup that year. Switch to **Through 2025** without moving the slider. The first extra shortage appears on 6 January. Five of the 360 possible 2024 starts increase the next year's backup use.

| Repairs at the default settings | Extra in 2024 | Extra in 2025 | Combined |
| --- | ---: | ---: | ---: |
| 2–8 May 2024 | 1,003.2 L | 0 L | 1,003.2 L |
| 22–28 December 2024 | 0 L | 1,174.4 L | 1,174.4 L |

The highest-impact week changes when we follow both tanks past New Year. The gap closes on 23 January. Choose **Trace the storage gap** to reconcile the litres.

Try a counterexample in Hà Nội. Set the tank to 9,000 L and keep the other default inputs. Choose 2024, then **Test a week of roof repairs → Through 2025 → Most extra backup**. Of the 1,260 L gap on New Year's Day, 560.8 L is recovered by catching water that would have spilled. Only 699.2 L becomes extra backup demand.

These comparisons use the supplied daily rain series and seven-day interruptions entirely inside 2024. The bars use a common scale for both years within each week. The record stops in December 2025. No extra year is inferred for repairs in 2025. A separate BigInt implementation replays all 1,096 days for 360 starts in three cities at two capacities, checking 2,160 scenarios including first shortage and recovery dates.

## Try a controlled experiment

1. Choose **Reset**. The roof is 80 m², collection is 80%, and watering uses 100 L/day.
2. Choose **106 days · go to start**, then **Day calculation**. On 17 January just 2.4 L remain at dawn. Backup water supplies 97.6 L. A day with even a partial shortage counts toward the streak.
3. Switch to **Even spread**. Keep the opening storage and annual rain fixed. Coverage rises to 100%. This artificial scenario isolates the effect of timing.
4. Choose **Compare tanks**. With daily rain, 8,750 L covers 89.52% in 2024 and 100% in 2025. The next step, 9,000 L, clears 90% in both. Try the same question in Hà Nội or Đà Nẵng.
5. Drag the chart, or focus it and use the arrow keys. **Export CSV** saves the selected year and pattern, with one row per local date. Press Escape to close a dialog.

## Which week would you choose for repairs?

Choose **Reset → Test a week of roof repairs**. The school can still draw water but loses all new collection for seven days. Compare **Most rain** with **Most extra backup**. The model tries all 360 possible start dates in 2024.

| Ho Chi Minh City, 2024 | Collection missed | Overflow avoided | Extra backup through December |
| --- | ---: | ---: | ---: |
| 12–18 September | 9,440 L | 9,440 L | 0 L |
| 2–8 May | 1,292.8 L | 289.6 L | 1,003.2 L |

In the wettest week the extra water would all have overflowed. In May the tank would have kept much of it for later. For a delayed effect try Đà Nẵng, 2024. The largest additional demand starts after the repair crew leaves. Each trial replays the daily record from the same opening storage, even if the main chart shows Even spread. The data represent modeled rain. These are classroom scenarios.

The check suite compares 2,157 windows across both years and all three cities at the default settings with a separate BigInt calculation. It also tests zero rain and an interruption that causes a shortage only after reconnection.

## Run and verify

Download the repository ZIP, extract it and open `index.html`. There is no build, key, account, tracking or runtime data service. Alternatively, run `python -m http.server 8000 --bind 127.0.0.1` in this directory and open [localhost](http://127.0.0.1:8000/). After loading, the lab runs offline. External source links require a connection.

Run `node --test check.cjs` with Node 22 or newer. No dependencies are required. The test suite includes an independent BigInt implementation, day-by-day conservation, a leap year, boundary conditions and an exhaustive search across all 60 capacities for six configurations in three cities. The tests check the calculation. They cannot validate precipitation at an individual roof.

## The model

One millimetre over one square metre gives one litre. Multiply horizontal roof area by daily precipitation and the fraction collected. Each day the tank fills, excess spills, then the garden draws water. Backup supplies any unmet demand directly.

```text
collected = rain_mm × roof_m² × efficiency_pct / 100
available = min(capacity, opening + collected)
overflow  = opening + collected − available
draw      = min(available, demand)
closing   = available − draw
backup    = demand − draw
```

Coverage measures **litres supplied divided by litres needed**. The orange marks show days with any shortfall. The chart shows storage at dusk relative to tank capacity.

The tank starts empty on 1 January 2023. Each scenario replays all earlier days with that design. Both experiments start the selected year with identical water. Only the even experiment replaces that year's daily inputs by their mean. Integer millilitres, scaled by the number of days when necessary, keep the annual total exact. CSV values round independently to six decimal places.

For sizing, the same roof, demand and collection efficiency must reach at least 90% in **each** daily year. A larger capacity cannot reduce storage after a given day's identical inflow and withdrawal. Induction from the same empty start makes coverage monotone. Binary search finds the first passing capacity from 250 to 15,000 L in 250 L steps. The next smaller size gives a check on that result. If none passes, the lab says so.

## Where the model stops

These are three grid locations and two evaluation years. A longer local record could change the result. The covered plants receive no direct rain. Demand stays fixed every day. The model omits leaks, evaporation, water quality, costs and the timing of rain within each day. Use it to compare designs in class. A real installation requires local measurements and engineering review.

## Project and acknowledgments

Quang Huy is the project owner. OpenAI Codex generated the application code, SVG artwork, tests, documentation and video workflow for STEM For Tomorrow. The demo uses synthetic narration. The rainfall estimates come from ERA5 through Open-Meteo. See [sources, transformations, tools and attribution](SOURCES.md).
