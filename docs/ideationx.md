# KavachSync · IdeationX project notes

## Final Round 1 concept

When a floating-rate loan changes, a borrower may receive a new EMI or repayment date while their credit life benefit follows a separate schedule. KavachSync compares projected debt with the selected death benefit month by month. It shows the largest gap from the reset through the last covered month and the balance when cover ends. The borrower can try another EMI or prepayment and take a comparison to an adviser.

The proposed service starts with the lender's reset notice. The borrower checks the revised repayment schedule and confirms the applicable benefit with the insurer. The prototype models one reset and accepts manually entered benefit schedules. The default example assumes a benefit based on the original repayment schedule. Check any floating-rate options in the certificate before drawing conclusions about an actual policy.

The [RBI FAQ on resets](https://rbi.org.in/commonman/Upload/English/FAQs/PDFs/FAQRFIR10012025.pdf) describes borrower communications around changes in EMI and tenure. [Excalapp Calculator](https://github.com/excalapp/Calculator) already provides interest, amortization and CSV tools. The question for the KavachSync pilot is whether reviewing the insurance benefit alongside those loan figures helps borrowers identify an uncovered period or amount.

## Historical rate scenarios

Under Loan details, use **Try a historical rate change** to apply one published change to the original rate. The calculator applies the change once after the selected years paid. The dates identify the source observations. Editing the revised rate switches back to manual entry.

- [SBI historical EBLR table](https://sbi.bank.in/hi/web/interest-rates/eblr-historical-data) lists a benchmark component of 8.05% on 15 August 2022, 9.15% on 15 February 2023 and 8.15% on 15 June 2025. The examples hold borrower-specific additions constant.
- [RBI Table 1, Housing row](https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=23800) reports weighted average rates of 8.70% in January 2025 and 7.61% in February 2026. This aggregate includes changes in loan mix. The simulator uses the difference as a hypothetical rate change.

These dated observations are bundled in `static/app.js` for offline use. Updating them requires verifying the source data, updating the scenario tests and rebuilding the standalone file.

## IdeationX screening and proposed pilot

**Round 1 story.** Slide 1 can show the same family at month 239 and at cover expiry under the demo's original-schedule benefit. Slide 2 can show the adjusted EMI, the remaining in-cover gap, and the proposed review workflow. Describe every rupee figure as a model output for one example. The effect on actual families is unmeasured.

**Proposed pilot.** A partner loan-servicing team invites borrowers who have received a rate-reset notice and hold credit life cover to an optional adviser review. Start manually. The borrower brings the revised repayment schedule and certificate. The adviser checks expiry, benefit basis and schedule against the documents before running the illustration. If its benefit cannot be represented by a model or entered schedule or its terms are unclear, refer the case to the insurer and withhold a model-based conclusion. Participation and any coverage decision remain separate.

**What to measure.** Record counts with consent outside the demo. Report the share of invited borrowers completing a review, the share of reviewed certificates that fit a supported model, and the share of participants who correctly identify both their expiry date and a possible in-cover gap before and after the walkthrough. Compare simulator balances and benefits against partner schedules for the same months. Investigate unexplained discrepancies before expanding. No partner, participant results, underwriting approval or commercial return has been established.

**What would weaken the case.** If few eligible certificates fit the models, prioritise verified certificate schedules. If borrowers already understand both gaps from existing notices, test whether a separate review adds value. Measure adviser time per completed review before proposing integration costs or pricing.

## Comparison with published tools and products

- HDFC Bank's [home loan EMI calculator](https://homeloans.hdfc.bank.in/home-loan-emi-calculator) already estimates the monthly payment. KavachSync uses a repayment projection to answer a different borrower question: how much debt could remain after an eligible life claim in a particular month?
- HDFC Life [Group Loan Suraksha](https://www.hdfclife.com/group-insurance-plans/protection-plans/group-loan-suraksha) offers level and reducing cover. To illustrate either shape, select **EMI, prepayment & cover → Death benefit model → Enter certificate schedule**. One row can represent constant cover. Use more rows only when the document provides the amounts and their effective periods.
- SBI Life's [RiNn Raksha policy wording, UIN 111N078V03](https://www.sbilife.co.in/documents/20118/909506/14_SBI%2BLife_RiNn%2BRaksha_%2BPolicy%2BDocument-%2BForm%2B317_website_upload.pdf/bf91e607-f913-8ac2-139b-230ba2951734) distinguishes insurance schedule assumptions from loan interest and describes conditional treatment of rate changes. For an option recalculated at a reset, obtain the applicable updated amounts before entering a schedule.

The fictional example contains four five-year periods. A borrower with an actual document enters amounts manually. Month 0 corresponds to inception and expiry occurs after the specified monthly payment. A schedule with different effective dates, an unknown benefit, or conditional terms requires adviser review. Usability and agreement with real lender and insurer schedules still need field testing.
