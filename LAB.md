# A 12-minute experiment for pairs

**Question**   A school wants to irrigate a covered garden. The roof collects more water than the garden needs over a year. Is the garden supplied every day?

One student changes the design. The other records predictions and checks the water balance. Swap roles after the first comparison.

## 1. Predict before switching

Start with **Reset** in [Roofdays](https://qhuynguyen0812-cyber.github.io/roofdays/). Record the initial settings. Write down which pattern you expect to need more backup water. Keep the city, year, opening storage, demand, tank, roof and total rainfall fixed.

| Rain pattern | Predicted coverage | Measured coverage | Backup in litres | Longest shortage in days |
| --- | --- | --- | --- | --- |
| Daily | | | | |
| Even | | | | |

Choose **Even spread** and fill in the second row. Explain why the daily pattern can overflow during some months and still leave a shortage in others.

## 2. Audit one dry day and one wet day

Reset, then open **Day calculation** for 20 June. Compare it with the start of the longest shortage. Use **Export CSV** to verify two identities in a spreadsheet. For the first data row, the formulas are `=I2+J2-K2-L2-N2` and `=F2-L2-M2`. Both values should be within 0.000003 L of zero after rounding. Fill down. Explain why spill is subtracted before the tank supplies the plants.

## 3. Defend a design

Pick the smallest tank you predict will cover 90% of demand in both daily years. Check **Compare tanks**. Name the year that rules out the next smaller tank. Repeat in another city. If the maximum tank fails, change just one other setting and explain why.

**Exit question**   Would the same tank still work if a dry year arrived first? Name a measurement you would ask the school to collect before spending any money.

## Teacher check

For the default design, 17 January 2024 needs 97.6 L of backup and 20 June spills 446.4 L. Total annual backup is 10,587.2 L with the daily record and zero with the even distribution. The 9,000 L design clears both years. The 8,750 L design misses the 2024 threshold. Results depend on the historical order and chosen assumptions.

## Extension · a seven-day repair

Predict which seven-day closure increases annual backup demand most. Open **Test a week of roof repairs** at the default design. Use **Most rain** and **Most extra backup**. Record the two dates, the missed collection, the avoided overflow and the drop in end-of-year storage. Check that the two deductions leave the extra backup volume.

Try Đà Nẵng in 2024. Use the arrow keys to shift the start by one day. Explain how running short after the roof reconnects is possible. In Hà Nội in 2025, why does losing stored water in December matter even when the shortage is measured only through New Year’s Eve?

The repairs stop inflow for seven dates. They never drain the tank. Only starts from 1 January to 25 December are included. The warm-up and demand stay fixed. Every trial uses the actual daily pattern of the selected gridded record. The initial result stops at year-end. If you chose 2024, switch to **Through 2025** for a further year of observations. Two years of estimates cannot establish a safe maintenance calendar.

## Would a different reporting date change your conclusion?

Keep the default inputs. [Select the December week](https://qhuynguyen0812-cyber.github.io/roofdays/#carry), switch to **Through 2024**, and predict the effect on January. Write down any lost storage at the end of December. Choose **Through 2025**. Did all of that gap become additional backup water? Use **Most extra backup** under each end date. Explain why the first peak changes.

For another test, set a 9,000 L tank in Hà Nội with the default roof and demand. Choose **Through 2025 → Most extra backup**. Explain the difference between 1,260 L of missing water in storage and 699.2 L of extra watering from backup. Use the following check on the two runs.

    New Year storage gap = next year's extra backup
                         + next year's avoided overflow
                         + remaining storage gap

Both tanks receive identical rain once repairs end. Name a physical process omitted here that could affect the balance at a real school. The two-year results describe this particular record. They cannot establish what the next year will bring.

## A school with a weekly limit

Assume the school can draw at most 500 litres of backup water in any seven consecutive days. Keep the default school in Ho Chi Minh City. Predict whether the first tank that meets both annual targets is enough.

1. Choose **Test a seven-day backup limit**. Select 9,000 L and add the seven daily figures. Explain why 35 windows over the limit need not mean 35 different emergencies.
2. Compare 12,000 L and 12,250 L. Inspect 25 April 2024 on the chart. Record how much water is left at dusk. Repeat with the other tank.
3. Reopen **Test a seven-day backup limit**. Set the limit to 693 L, then raise it to 694 L. Which size first passes both tests now? Use the unrounded peak to explain the change.
4. Return the limit to **500 L** so the shortlist includes **12,250 L**. Select that tank. Predict which of the following will change as you move the limit through 700, 337 and 338 L. Record the selected tank’s peak backup, the number of windows above the limit and the smallest passing tank. Why can the recommendation change while the peak stays fixed?
5. Change city. Is the tank with the highest annual supply percentage always the smallest tank that meets both rules? Name a measurement you would need at a school before using this model outside the classroom.

## Extension · the school cannot replace the tank

The school already has a 9,000 L tank. It can change the size of the garden. Can it plan for 85 L/day if backup is limited to 500 L in any seven consecutive days? Use the default Ho Chi Minh City roof and daily rain. Keep the roof, efficiency and tank fixed.

1. Predict whether 80 and 85 L/day will each meet the annual and weekly goals. Explain your prediction before [opening the comparison](https://qhuynguyen0812-cyber.github.io/roofdays/#capacity).
2. Choose **Try 80 L/day**. Record the first day shown. Choose **Export CSV**. In an empty spreadsheet column, enter `=SUM(M2:M8)` on row 2. Fill down to the last row with seven dates. What is the largest sum? Check the same dates on the chart.
3. Choose **Find a daily limit for this tank**. Try 85 L/day and repeat. Does the peak occur on the same dates? Does annual coverage alone tell you which design works?
4. Predict the effect of lowering the cap to 495 L, then raising it to 496 L. Test both. Why can a one-litre change alter the recommended daily amount by five litres?
5. Restore the 500 L cap and keep the 9,000 L tank. Choose Hà Nội and open **Find a daily limit for this tank**. Which year now limits the design? What would you need to measure before changing a real school's garden?

The CSV covers only the displayed year. To reproduce all 725 windows, export both daily years with identical settings. Append 2025 below 2024, omitting the second header. Fill the same formula down through row 726. Six windows cross New Year. One dry spell can cause several overlapping windows to exceed the cap.

<details>
<summary>Teacher check · weekly limits</summary>

With the default roof and 100 L/day, the 12,000 L tank ends 25 April 2024 empty. The 12,250 L tank finishes with 198.8 L. The 9,000 L tank needs 693.6 L in its worst week, so raising the limit from 693 to 694 L changes the smallest passing size from 10,250 to 9,000 L.

| Seven-day limit | Peak for the same 12,250 L tank | Windows above the limit | Smallest passing tank |
| --- | --- | --- | --- |
| 700 L | 337.2 L | 0 | 9,000 L |
| 337 L | 337.2 L | 4 | 12,500 L |
| 338 L | 337.2 L | 0 | 12,250 L |

Changing the backup limit only changes which weeks pass. It has no effect on the water entering or leaving a given tank.

In Ho Chi Minh City, 80 L/day peaks at 496 L on 25 April–1 May 2024. The 85 L/day trial peaks at 543.8 L on 20–26 April 2024. Both meet the annual rule. Only the first meets the 500 L cap. A 495 L limit removes the 80 L/day option. At 496 L it qualifies because equality is allowed. The lab changes daily demand in 5 L steps.

In Hà Nội, 110 L/day peaks at 480.4 L on 16–22 April 2025. At 115 L/day the peak rises to 805 L. These answers depend on the supplied daily records and do not establish how much water a plant needs.

</details>
